import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gateStatus, isAcceptance, Refusal } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import {
  type Change,
  type Decision,
  DECISIONS,
  loadChange,
  readIfExists,
} from '../change/load.js';
import { mergedIntents } from '../change/merged.js';
import {
  changedRows,
  formatScore,
  mergeRows,
  newReport,
  parseReport,
  renderReport,
  scoreRows,
} from '../fidelity/report.js';
import { ACCEPT_NEEDS_MET, loadReport, recordReview } from '../fidelity/review.js';
import { parseIntent } from '../intent/parse.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askName, askValid, NEEDS_TERMINAL, type Terminal } from '../prompt.js';

export interface FidelityOptions {
  cwd: string;
  change: string;
}

export interface ReviewOptions extends FidelityOptions {
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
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

/** Rows for what the change alters in each capability's intent; refuses while a delta has errors. */
function intentRows(change: Change) {
  const merged = mergedIntents(change);
  if (merged.some(({ issues }) => issues.some((issue) => issue.level === 'error'))) {
    throw new Refusal(`"${change.id}" has delta errors: run "openintend validate"`);
  }
  return merged.flatMap(({ capability, text, canonical }) =>
    changedRows(capability, canonical === null ? null : parseIntent(canonical), parseIntent(text)),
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

const SCORE_NEEDED = 'A whole number from 0 to 100 is needed.';
const parseScore = (answer: string) => {
  const text = answer.trim();
  return /^\d+$/.test(text) && Number(text) <= 100 ? Number(text) : { invalid: SCORE_NEEDED };
};
const parseText = (answer: string) =>
  answer.trim() === '' ? { invalid: 'A short reason is needed: it is kept with the decision.' } : answer.trim();
const decisionParser = (everyRowMet: boolean) => (answer: string) => {
  const decision = answer.trim();
  if (!(DECISIONS as readonly string[]).includes(decision)) {
    return { invalid: `Type one of: ${DECISIONS.join(', ')}.` };
  }
  if (decision === 'accept' && !everyRowMet) {
    return { invalid: `Not accepted: ${ACCEPT_NEEDS_MET}.` };
  }
  return decision as Decision;
};

/**
 * Ask a person for their scores and decision on the current implementation.
 * Refuses without an interactive terminal before doing anything else. Each
 * answer is checked as it is given.
 */
async function review(opts: ReviewOptions): Promise<CommandResult> {
  const { terminal } = opts;
  try {
    if (!terminal.isTTY) {
      return { exitCode: 2, stdout: '', stderr: `fidelity --review ${NEEDS_TERMINAL}` };
    }
    return await guardAsync(async () => {
      const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
      const report = loadReport(change);
      const scores = scoreRows(report.rows);

      terminal.write(
        `Reviewing "${change.id}" (implementation: ${report.implementation || 'none recorded'})\n` +
          `Completeness: ${scores.completeness}\nCorrectness: ${formatScore(scores.correctness)}\n`,
      );
      const notMet = report.rows.filter((row) => row.status !== 'met');
      if (notMet.length === 0) {
        terminal.write('Every row is met.\n');
      } else {
        terminal.write(`${notMet.length} row(s) not met:\n`);
        for (const row of notMet) {
          terminal.write(
            `  ${row.capability} / ${row.kind} / ${row.item}: ${row.status} — ${row.evidence || 'no evidence'}\n`,
          );
        }
      }

      const abandoned: CommandResult = {
        exitCode: 1,
        stdout: '',
        stderr: 'No review recorded: the answers were incomplete',
      };
      const consistency = await askValid(
        terminal,
        'Consistency, 0-100 (does it fit its constraints and surroundings?): ',
        parseScore,
      );
      if (consistency === null) return abandoned;
      const consistencyNote = await askValid(terminal, 'Why: ', parseText);
      if (consistencyNote === null) return abandoned;
      const alignment = await askValid(terminal, 'Alignment, 0-100 (does the result serve the purpose?): ', parseScore);
      if (alignment === null) return abandoned;
      const alignmentNote = await askValid(terminal, 'Why: ', parseText);
      if (alignmentNote === null) return abandoned;
      const decision = await askValid(
        terminal,
        `Decision (${DECISIONS.join(', ')}): `,
        decisionParser(notMet.length === 0),
      );
      if (decision === null) return abandoned;
      let reason: string | undefined;
      if (decision !== 'accept') {
        const answer = await askValid(terminal, 'Reason: ', parseText);
        if (answer === null) return abandoned;
        reason = answer;
      }
      const by = await askName(terminal, opts.defaultName?.() ?? null);
      if (by === null) return abandoned;

      const record = recordReview(
        change,
        { by, consistency, consistencyNote, alignment, alignmentNote, decision, reason },
        new Date(),
      );

      const lines = [
        `${change.id}: review ${record.n} recorded (${record.decision}, overall ${formatScore(record.overall)})`,
      ];
      if (isAcceptance(record.decision)) {
        const digests = changeDigests(change);
        if (gateStatus(change, digests, 'fidelity').ok) {
          lines.push(`The fidelity gate is open. Next: "openintend approve ${change.id}" for the archive.`);
        } else {
          const stale = (['intent', 'design', 'tasks'] as const).find(
            (step) => !gateStatus(change, digests, step).ok,
          );
          lines.push(
            `The fidelity gate is still closed: the ${stale ?? 'plan'} step is not approved. ` +
              `Run "openintend approve ${change.id}", then "openintend approve ${change.id} fidelity".`,
          );
        }
      }
      return { exitCode: 0, stdout: lines.join('\n'), stderr: '' };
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
export function runFidelity(opts: ReviewOptions & { review: true }): Promise<CommandResult>;
export function runFidelity(
  opts: FidelityOptions & { review?: boolean; terminal?: Terminal; defaultName?: () => string | null },
): CommandResult | Promise<CommandResult> {
  return opts.review && opts.terminal
    ? review({ ...opts, terminal: opts.terminal })
    : prepare(opts);
}
