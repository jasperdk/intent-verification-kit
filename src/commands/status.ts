import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ledgerFile } from '../archive/publish.js';
import { type GateStatus, gateStatus, latestReview } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import {
  capabilitiesUnder,
  capabilityFilesIn,
  type Change,
  changesDir,
  loadChange,
  readIfExists,
  type Step,
  STEPS,
} from '../change/load.js';
import { formatScore, parseReport, scoreRows } from '../fidelity/report.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import { type CommandResult, requireProjectRoot, usageGuard } from '../project.js';
import { type Next, nextStep, type StatusInput, type StatusReport } from '../status.js';
import { validateFiles } from './validate.js';

export interface StatusOptions {
  cwd: string;
  change?: string;
  json?: boolean;
}

interface ChangeStatus {
  change: Change;
  input: StatusInput;
  progress: string[];
  next: Next;
}

/** IDs of the open changes, sorted: folders under `changes/` with a `change.yaml`, except `archive`. */
function openChangeIds(root: string): string[] {
  const dir = changesDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, 'change.yaml')))
    .map((e) => e.name)
    .sort();
}

/** The intent and delta files of a change, as absolute paths. */
function intentFilesOf(change: Change): string[] {
  const intents = join(change.dir, 'intents');
  return capabilitiesUnder(intents).flatMap((capability) => {
    const folder = join(intents, ...capability.split('/'));
    return capabilityFilesIn(folder).map((name) => join(folder, name));
  });
}

function readReport(change: Change): StatusReport | null {
  const text = readIfExists(join(change.dir, 'fidelity.md'));
  if (text === null) return null;
  const report = parseReport(text);
  const scores = scoreRows(report.rows);
  return {
    implementation: report.implementation,
    rows: report.rows.length,
    notAddressed: report.rows.filter((row) => row.status === 'not addressed').length,
    completeness: scores.completeness,
    correctness: scores.correctness,
  };
}

function readProgress(change: Change): string[] {
  const text = readIfExists(join(change.dir, 'progress.md')) ?? '';
  return text
    .split(/\r?\n/)
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim());
}

function statusOf(root: string, id: string): ChangeStatus {
  const change = loadChange(root, id);
  const digests = changeDigests(change);
  const gates = Object.fromEntries(STEPS.map((step) => [step, gateStatus(change, digests, step)])) as Record<
    Step,
    GateStatus
  >;
  const input: StatusInput = {
    id,
    validationErrors: validateFiles(root, intentFilesOf(change)).errors,
    gates,
    review: latestReview(change),
    report: readReport(change),
  };
  return { change, input, progress: readProgress(change), next: nextStep(input) };
}

function nextJson(next: Next) {
  return {
    command: next.command,
    who: next.who,
    ...(next.then ? { then: { command: next.then.command, who: next.then.who } } : {}),
    ...(next.note !== undefined ? { note: next.note } : {}),
  };
}

function toJson({ change, input, progress, next }: ChangeStatus) {
  const gates = Object.fromEntries(
    STEPS.map((step) => {
      const gate = input.gates[step];
      return [step, gate.ok ? { open: true } : { open: false, reason: gate.reason }];
    }),
  );
  const review = input.review;
  return {
    change: change.id,
    risk: change.risk,
    gates,
    review: review
      ? {
          n: review.n,
          decision: review.decision,
          ...(review.reason !== undefined ? { reason: review.reason } : {}),
          by: review.by,
          at: review.at,
          overall: review.overall,
        }
      : null,
    report: input.report
      ? {
          implementation: input.report.implementation,
          rows: input.report.rows,
          notAddressed: input.report.notAddressed,
          completeness: input.report.completeness,
          correctness: input.report.correctness,
        }
      : null,
    progress,
    next: nextJson(next),
  };
}

function toHuman({ change, input, progress, next }: ChangeStatus): string {
  const lines = [`${change.id} (risk ${change.risk})`];
  for (const step of STEPS) {
    const gate = input.gates[step];
    lines.push(gate.ok ? `  ${step}: open` : `  ${step}: closed (${gate.reason})`);
  }

  const review = input.review;
  if (review) {
    const overall = review.overall === null ? 'N/A' : String(review.overall);
    const reason = review.reason ? `: ${review.reason}` : '';
    lines.push(`Review ${review.n}: ${review.decision} by ${review.by} at ${review.at} (overall ${overall})${reason}`);
  } else {
    lines.push('Review: none');
  }

  const report = input.report;
  lines.push(
    report
      ? `Report: ${report.rows} row(s), ${report.notAddressed} not addressed; ` +
          `completeness ${report.completeness}, correctness ${formatScore(report.correctness)}`
      : 'Report: none',
  );
  lines.push(`Tasks done: ${progress.length}`);
  lines.push(`Next (${next.who}): ${next.command}`);
  if (next.then) lines.push(`Then (${next.then.who}): ${next.then.command}`);
  if (next.note) lines.push(`Note: ${next.note}`);
  return lines.join('\n');
}

/**
 * Where a change stands and its single next step, or every open change with its
 * next step. Reads only: writes nothing and records nothing.
 */
export function runStatus(opts: StatusOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const print = (value: unknown, human: string): CommandResult => ({
      exitCode: 0,
      stdout: opts.json ? JSON.stringify(value, null, 2) : human,
      stderr: '',
    });

    if (opts.change === undefined) {
      const all = openChangeIds(root).map((id) => statusOf(root, id));
      return print(
        { changes: all.map((s) => ({ change: s.change.id, risk: s.change.risk, next: nextJson(s.next) })) },
        all.length === 0
          ? 'No open changes.'
          : all.map((s) => `${s.change.id}  ${s.change.risk}  ${s.next.who}: ${s.next.command}`).join('\n'),
      );
    }

    const id = opts.change;
    if (!openChangeIds(root).includes(id)) {
      const entry = findEntry(readLedgerFile(ledgerFile(root)), id);
      if (entry) {
        const date = String(entry.data.date ?? '');
        return print({ change: id, archived: true, date }, `${id}: archived on ${date}`);
      }
    }
    // Not open and not in the ledger: loadChange reports it as unknown (exit 2).
    const status = statusOf(root, id);
    return print(toJson(status), toHuman(status));
  });
}
