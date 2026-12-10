import { afterAcceptance, type AfterAcceptance, afterAcceptanceLine, latestAcceptance } from '../change/accepted.js';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ledgerFile } from '../archive/publish.js';
import { type GateStatus, gateStatus, latestReview } from '../change/approvals.js';
import { effectiveRisk, mergedCapabilities } from '../change/capabilities.js';
import { type ClassedItem, classifyItems, countClasses } from '../change/classes.js';
import { describeUncovered, uncoveredItems } from '../change/coverage.js';
import { changeDigests } from '../change/digest.js';
import { acceptanceAsked, FLOW2_STEPS, flowGates, type Gate2, latestRun, reviewNeeded, reviewRows } from '../change/gates.js';
import { acceptanceRule, riskPolicy } from '../risk-policy.js';
import { changeHashes } from '../change/hashes.js';
import {
  answerOf,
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
import type { Risk } from '../intent/types.js';
import { asText, type CommandResult, loopNoProgressRounds, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import {
  type Next,
  nextStep,
  nextStepVerified,
  type StatusInput,
  type StatusReport,
  type VerifiedInput,
} from '../status.js';
import { readEvents } from '../loop/record.js';
import { noProgress, roundsText } from '../loop/progress.js';
import { loopState } from '../loop/state.js';
import { droppedChecks, fewerTests, removedItems } from '../verify/evidence.js';
import { readRuns } from '../verify/record.js';
import { replayOwed } from '../verify/replay-owed.js';
import { itemName, redLabel, redStatus, type RedStatus } from '../verify/red.js';
import { changeFiles } from '../verify/verify.js';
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

/** What `status` has read about a `flow: 2` change. */
interface VerifiedStatus {
  change: Change;
  input: VerifiedInput;
  effectiveRisk: Risk;
  /** The tasks done, or `null` when the change has no `progress.md`: it was never split into tasks. */
  progress: string[] | null;
  /** At high effective risk, whether a person will be asked to accept the result and why; otherwise null. */
  accept: string | null;
  /** Every scenario and constraint check entry of the merged specs, with its class. */
  classes: ClassedItem[];
  /** At high effective risk, with an accepting latest acceptance: whether files changed after it. */
  acceptedFiles: AfterAcceptance | null;
  /** What the red runs say about each item. */
  red: RedStatus;
  next: Next;
}

/**
 * Whether a person will be asked to accept a high-risk change, in words. Before
 * there is a spec nothing is settled: the spec decides whether a row is left unchecked.
 */
function reviewLine(change: Change, risk: Risk, hasSpec: boolean): string | null {
  if (!acceptanceAsked(change, risk)) return null;
  const always = acceptanceRule(riskPolicy(change.root), risk) === 'always';
  const byPolicy = `asked: the risk policy asks at risk "${risk}"`;
  if (!hasSpec) return always ? byPolicy : 'asked only if the spec leaves a row unchecked';
  if (!reviewNeeded(change, risk)) return 'not asked: every row is checked';
  const unchecked = reviewRows(change).filter((row) => row.status === 'unchecked').length;
  if (unchecked > 0) return `asked: ${unchecked} row(s) not shown by any check`;
  const last = change.decisions.reduce<Change['decisions'][number] | undefined>((b, d) => (!b || d.seq > b.seq ? d : b), undefined);
  return last && answerOf(last.decision) === 'fix' ? 'asked: the last acceptance answered fix' : byPolicy;
}

/** IDs of the open changes, sorted: folders under `changes/` with a `change.yaml`, except `archive`. */
export function openChangeIds(root: string): string[] {
  const dir = changesDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, 'change.yaml')))
    .map((e) => e.name)
    .sort();
}

/** The intent and delta files of a change, as absolute paths. */
export function intentFilesOf(change: Change): string[] {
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

/** The `- ` lines of `progress.md`, or `null` when the change has none. */
function readProgress(change: Change): string[] | null {
  const text = readIfExists(join(change.dir, 'progress.md'));
  if (text === null) return null;
  return text
    .split(/\r?\n/)
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim());
}

/**
 * What `status` and `loop` read about a `flow: 2` change, the loop of its `loop.yaml`
 * included: both find the next step from this, so they cannot disagree.
 */
export function verifiedInputOf(change: Change): VerifiedInput {
  const hashes = changeHashes(change);
  const runs = readRuns(change.dir);
  const lastRun = latestRun(runs) ?? null;
  const merged = mergedCapabilities(change);
  const events = readEvents(change.dir);
  const red = redStatus(change, merged);
  return {
    id: change.id,
    validationErrors: validateFiles(change.root, changeFiles(change)).errors,
    gates: flowGates(change, hashes, runs),
    reviewAsked: acceptanceAsked(change),
    hasSpec:
      merged.some((m) => m.spec.source !== 'none') &&
      merged.every((m) => m.intent.source === 'none' || m.spec.source !== 'none'),
    uncovered: uncoveredItems(change, merged).map(describeUncovered),
    lastRun,
    runCurrent: lastRun !== null && lastRun.intent === hashes.intent && lastRun.spec === hashes.spec,
    decision: change.decisions.reduce<VerifiedInput['decision']>((best, d) => (!best || d.seq > best.seq ? d : best), undefined),
    loop: loopState(change, events),
    noProgress: noProgress(change, events, lastRun, loopNoProgressRounds(change.root)),
    missingRed: red.bound ? red.missing : [],
    unreproduced: red.reproduction === 'missing' ? change.corrects : [],
    replayOwed: replayOwed(change, hashes),
  };
}

/** Whether the files now are those the latest acceptance was made on; null when no acceptance is on record. */
function acceptedFilesOf(change: Change, risk: Risk): AfterAcceptance | null {
  const decision = acceptanceAsked(change, risk) ? latestAcceptance(change) : undefined;
  return decision ? afterAcceptance(change, decision) : null;
}

/** How many changed files `status` names before it counts the rest. */
const NAMED = 5;

/** The acceptance line as `status` prints it: the changed files named, up to a few. */
function acceptedFilesLine(a: AfterAcceptance): string {
  const line = afterAcceptanceLine(a);
  if (a.files === null || a.files.length === 0) return line;
  const named = a.files.slice(0, NAMED).map((f) => f.path).join(', ');
  const more = a.files.length > NAMED ? `, and ${a.files.length - NAMED} more (status --json names them)` : '';
  return `${line}: ${named}${more}`;
}

function verifiedStatusOf(change: Change): VerifiedStatus {
  const input = verifiedInputOf(change);
  const risk = effectiveRisk(change);
  return {
    change,
    input,
    effectiveRisk: risk,
    progress: readProgress(change),
    accept: reviewLine(change, risk, input.hasSpec),
    classes: classifyItems(mergedCapabilities(change)),
    acceptedFiles: acceptedFilesOf(change, risk),
    red: redStatus(change),
    next: nextStepVerified(input),
  };
}

function statusOf(root: string, id: string, loaded?: Change): ChangeStatus | VerifiedStatus {
  const change = loaded ?? loadChange(root, id);
  if (change.flow === 2) return verifiedStatusOf(change);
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
  // Without `flow: 2` the task list is part of the approved plan, so the count is always shown.
  return { change, input, progress: readProgress(change) ?? [], next: nextStep(input) };
}

/** A next step as `status --json` and `loop --json` print it. */
export function nextJson(next: Next) {
  return {
    command: next.command,
    who: next.who,
    ...(next.then ? { then: { command: next.then.command, who: next.then.who } } : {}),
    ...(next.note !== undefined ? { note: next.note } : {}),
    ...(next.stop !== undefined ? { stop: next.stop } : {}),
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

const isVerified = (status: ChangeStatus | VerifiedStatus): status is VerifiedStatus => status.change.flow === 2;

function gate2Json(gate: Gate2) {
  const { open, ...rest } = gate;
  return { open, ...rest };
}

function verifiedJson({ change, input, progress, classes, acceptedFiles, red, next }: VerifiedStatus) {
  const run = input.lastRun;
  const decision = input.decision;
  const runs = readRuns(change.dir);
  return {
    change: change.id,
    risk: change.risk,
    flow: 2,
    gates: Object.fromEntries(FLOW2_STEPS.map((step) => [step, gate2Json(input.gates[step])])),
    // A run recorded before check results existed has none: `results: null`.
    run: run ? { ...run, results: run.results ?? null, current: input.runCurrent } : null,
    removed: removedItems(mergedCapabilities(change)),
    dropped: droppedChecks(runs),
    fewer_tests: fewerTests(runs),
    decision: decision
      ? {
          n: decision.n,
          decision: answerOf(decision.decision),
          ...(decision.reason !== undefined ? { reason: decision.reason } : {}),
          by: decision.by,
          at: decision.at,
          ...(decision.run !== undefined ? { run: decision.run } : {}),
        }
      : null,
    accepted_files: acceptedFiles,
    loop: {
      round: input.loop.round,
      max_rounds: input.loop.maxRounds,
      blocked: input.loop.blocked !== null,
      budget_spent: input.loop.budgetSpent,
      no_progress: input.noProgress ?? null,
    },
    classes: classes.map((c, i) => ({
      capability: c.capability,
      kind: c.kind,
      criterion: c.criterion,
      name: c.name,
      class: c.class,
      reason: c.reason,
      red: redLabel(red.items[i].red, red),
    })),
    red: { bound: red.bound, seen: red.seen, missing: red.missing.length, red_to_baseline: red.turnedBaseline },
    reproduction: red.reproduction,
    progress,
    next: nextJson(next),
  };
}

/** The latest verify run as `status` prints it, and `approve` on a stopped loop. */
export function runLine(input: VerifiedInput): string {
  const run = input.lastRun;
  return run
    ? `Run ${run.n}: ${run.ok ? 'passed' : 'failed'} at ${run.at} ` +
        `(${run.checks} check(s): ${run.passed} passed, ${run.failed} failed, ${run.unchecked} unchecked)` +
        (input.runCurrent ? '' : '; made against other files')
    : 'Run: none';
}

/**
 * `Loop: round 4 of 20`, without `of` for a change with no budget; a standing block, a
 * spent budget and a loop without progress are named.
 */
function loopLine({ loop, noProgress: stalled }: VerifiedInput): string {
  const { round, maxRounds, blocked, budgetSpent } = loop;
  const progress = stalled ? `; no progress at ${roundsText(stalled)}: ${stalled.checks.join(', ')}` : '';
  return (
    `Loop: round ${round}${maxRounds === null ? '' : ` of ${maxRounds}`}` +
    (blocked ? '; blocked' : '') +
    (budgetSpent ? '; budget spent' : '') +
    progress
  );
}

function nextLines(next: Next): string[] {
  return [
    `Next (${next.who}): ${next.command}`,
    ...(next.then ? [`Then (${next.then.who}): ${next.then.command}`] : []),
    ...(next.note ? [`Note: ${next.note}`] : []),
  ];
}

/**
 * `Red: 2 of 3 new item(s) seen red; stale: cap > S` for a bound change or one with a
 * red run on record; `null` otherwise, so an unbound change shows what it showed before.
 */
function redLine(red: RedStatus): string | null {
  if (!red.bound && !red.recorded) return null;
  const owed = red.items.filter(({ red: r }) => r.state === 'red' || r.state === 'stale' || r.state === 'none' || r.state === 'error').length;
  const stale = red.missing.filter(({ red: r }) => r.state === 'stale').map(({ item }) => itemName(item));
  return (
    `Red: ${red.seen} of ${owed} new item(s) seen red` +
    (stale.length > 0 ? `; stale: ${stale.join(', ')}` : '') +
    (red.bound ? '' : ' (not required: the change is not bound to red before green)')
  );
}

function verifiedHuman({ change, input, effectiveRisk: risk, progress, accept, classes, acceptedFiles, red, next }: VerifiedStatus): string {
  const effective = risk === change.risk ? '' : `, effective ${risk}`;
  const lines = [`${change.id} (risk ${change.risk}${effective}, flow 2)`];
  for (const step of FLOW2_STEPS) {
    const gate = input.gates[step];
    lines.push(
      gate.open
        ? `  ${step}: open (${gate.note ?? `approved by ${gate.by} at ${gate.at}`})`
        : `  ${step}: closed (${gate.reason})`,
    );
  }
  lines.push(runLine(input));
  if (accept !== null) lines.push(`Accept: ${accept}`);
  if (acceptedFiles !== null) lines.push(acceptedFilesLine(acceptedFiles));
  if (classes.length > 0) {
    const n = countClasses(classes);
    lines.push(`Classes: ${n.new} new, ${n.baseline} baseline, ${n.regression} regression`);
  }
  const redText = redLine(red);
  if (redText !== null) lines.push(redText);
  lines.push(loopLine(input));
  if (progress !== null) lines.push(`Tasks done: ${progress.length}`);
  lines.push(...nextLines(next));
  return lines.join('\n');
}

/** One line of the list for a change whose change.yaml cannot be read: the implementer fixes it. */
function unreadable(id: string, error: UsageError) {
  // change.yaml is approved, and rule 2 keeps the implementer out of it: the repair is the owner's.
  const next: Next = {
    command: `repair openintend/changes/${id}/change.yaml, then openintend approve ${id}`,
    who: 'owner',
    note: error.reason,
  };
  return { id, risk: null, next };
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
      // A change whose change.yaml cannot be read is listed as such; it does not hide
      // the others. Any other broken project file still stops the list.
      const all = openChangeIds(root).map((id) => {
        let change: Change;
        try {
          change = loadChange(root, id);
        } catch (cause) {
          if (cause instanceof UsageError) return unreadable(id, cause);
          throw cause;
        }
        const s = statusOf(root, id, change);
        return { id, risk: s.change.risk as Risk | null, next: s.next };
      });
      return print(
        { changes: all.map((s) => ({ change: s.id, risk: s.risk, next: nextJson(s.next) })) },
        all.length === 0
          ? 'No open changes.'
          : all
              .map((s) =>
                s.risk === null
                  ? `${s.id}  unreadable  ${s.next.who}: ${s.next.command} (${s.next.note})`
                  : `${s.id}  ${s.risk}  ${s.next.who}: ${s.next.command}`,
              )
              .join('\n'),
      );
    }

    const id = opts.change;
    if (!openChangeIds(root).includes(id)) {
      const entry = findEntry(readLedgerFile(ledgerFile(root)), id);
      if (entry) {
        const date = asText(entry.data.date ?? '');
        return print({ change: id, archived: true, date }, `${id}: archived on ${date}`);
      }
    }
    // Not open and not in the ledger: loadChange reports it as unknown (exit 2).
    const status = statusOf(root, id);
    if (isVerified(status)) return print(verifiedJson(status), verifiedHuman(status));
    return print(toJson(status), toHuman(status));
  });
}
