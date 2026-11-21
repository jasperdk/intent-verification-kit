import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Refusal } from '../change/approvals.js';
import { capabilitiesUnder, type Change, type Decision, loadChange, readIfExists } from '../change/load.js';
import {
  formatScore,
  mergeRows,
  newReport,
  parseReport,
  renderReport,
  rowsFromIntents,
  scoreRows,
} from '../fidelity/report.js';
import { loadReport, recordReview } from '../fidelity/review.js';
import { parseIntent } from '../intent/parse.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { NEEDS_TERMINAL, type Terminal } from '../prompt.js';

export interface FidelityOptions {
  cwd: string;
  change: string;
}

function guard(body: () => CommandResult): CommandResult {
  try {
    return body();
  } catch (cause) {
    if (cause instanceof UsageError) return { exitCode: 2, stdout: '', stderr: cause.message };
    if (cause instanceof Refusal) return { exitCode: 1, stdout: '', stderr: cause.message };
    throw cause;
  }
}

function intentRows(change: Change) {
  return rowsFromIntents(
    capabilitiesUnder(join(change.dir, 'intents')).map((capability) => ({
      capability,
      doc: parseIntent(
        readFileSync(join(change.dir, 'intents', ...capability.split('/'), 'intent.md'), 'utf8'),
      ),
    })),
  );
}

/** Create or refresh the report from the change's intent. Never touches the review. */
function prepare(opts: FidelityOptions): CommandResult {
  return guard(() => {
    const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
    const fresh = intentRows(change);
    const existing = readIfExists(join(change.dir, 'fidelity.md'));
    const report =
      existing === null
        ? newReport(change.id, fresh)
        : { ...parseReport(existing), id: change.id, rows: mergeRows(fresh, parseReport(existing).rows) };
    writeFileSync(join(change.dir, 'fidelity.md'), renderReport(report));

    const scores = scoreRows(report.rows);
    const open = report.rows.filter((row) => row.status === 'not addressed').length;
    return {
      exitCode: 0,
      stdout:
        `openintend/changes/${change.id}/fidelity.md: ${report.rows.length} row(s), ${open} not addressed, ` +
        `completeness ${scores.completeness}, correctness ${formatScore(scores.correctness)}`,
      stderr: '',
    };
  });
}

/**
 * Ask a person for their scores and decision on the current implementation.
 * Refuses without an interactive terminal before doing anything else.
 */
async function review(opts: FidelityOptions, terminal: Terminal): Promise<CommandResult> {
  try {
    if (!terminal.isTTY) {
      return { exitCode: 2, stdout: '', stderr: `fidelity --review ${NEEDS_TERMINAL}` };
    }
    return await guardAsync(async () => {
      const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
      const report = loadReport(change);
      const scores = scoreRows(report.rows);
      const ask = async (question: string) => (await terminal.ask(question)) ?? '';
      const score = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN);

      terminal.write(
        `Reviewing "${change.id}" (implementation: ${report.implementation || 'none recorded'})\n` +
          `Completeness: ${scores.completeness}\nCorrectness: ${formatScore(scores.correctness)}\n`,
      );
      const consistency = score(await ask('Consistency, 0-100 (does it fit its constraints and surroundings?): '));
      const consistencyNote = await ask('Why: ');
      const alignment = score(await ask('Alignment, 0-100 (does the result serve the purpose?): '));
      const alignmentNote = await ask('Why: ');
      const decision = (await ask('Decision (accept, accept-deviation, correct, reopen): ')).trim() as Decision;
      const reason = decision === 'accept' ? undefined : await ask('Reason: ');
      const by = await ask('Your name: ');

      const record = recordReview(
        change,
        { by, consistency, consistencyNote, alignment, alignmentNote, decision, reason },
        new Date(),
      );
      return {
        exitCode: 0,
        stdout: `${change.id}: review ${record.n} recorded (${record.decision}, overall ${formatScore(record.overall)})`,
        stderr: '',
      };
    });
  } finally {
    terminal.close();
  }
}

async function guardAsync(body: () => Promise<CommandResult>): Promise<CommandResult> {
  try {
    return await body();
  } catch (cause) {
    return guard(() => {
      throw cause;
    });
  }
}

export function runFidelity(opts: FidelityOptions & { review?: false }): CommandResult;
export function runFidelity(opts: FidelityOptions & { review: true; terminal: Terminal }): Promise<CommandResult>;
export function runFidelity(
  opts: FidelityOptions & { review?: boolean; terminal?: Terminal },
): CommandResult | Promise<CommandResult> {
  return opts.review && opts.terminal ? review(opts, opts.terminal) : prepare(opts);
}
