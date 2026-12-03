import { join } from 'node:path';
import { Refusal } from '../change/approvals.js';
import { mergedCapabilities } from '../change/capabilities.js';
import {
  ACCEPT_NEEDS_CHECKED,
  latestRun,
  recordDecision,
  reviewBlocker,
  reviewRows,
  type ReviewShown,
} from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Decision, DECISIONS, loadChange, readIfExists } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askName, askValid, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { readRuns } from '../verify/record.js';
import { countChanged } from '../verify/report.js';

export interface ReviewOptions {
  cwd: string;
  change: string;
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  now?: Date;
}

const parseReason = (answer: string) =>
  answer.trim() === '' ? { invalid: 'A short reason is needed: it is kept with the decision.' } : answer.trim();

const decisionParser = (everyRowChecked: boolean) => (answer: string) => {
  const decision = answer.trim();
  if (!(DECISIONS as readonly string[]).includes(decision)) {
    return { invalid: `Type one of: ${DECISIONS.join(', ')}.` };
  }
  if (decision === 'accept' && !everyRowChecked) return { invalid: `Not accepted: ${ACCEPT_NEEDS_CHECKED}.` };
  return decision as Decision;
};

/** The `## Failures` section of a `fidelity.md`, without its heading. */
function failuresSection(fidelity: string | null): string {
  const at = fidelity?.search(/^## Failures[ \t]*$/m) ?? -1;
  if (fidelity === null || at < 0) return 'None.';
  return fidelity.slice(at).replace(/^## Failures[ \t]*\r?\n/, '').trim() || 'None.';
}

/** What happens next after a decision. */
function nextLine(id: string, decision: Decision): string {
  switch (decision) {
    case 'accept':
    case 'accept-deviation':
      return `The review gate is open. Next: "openintend archive ${id}".`;
    case 'correct':
      return `Next: correct the work, run "openintend verify ${id}", then "openintend review ${id}" again.`;
    case 'reopen':
      return `The intent gate is closed: edit the intent, then "openintend approve ${id}".`;
  }
}

/**
 * Record a person's review of a verified high-risk `flow: 2` change. Refuses without
 * an interactive terminal before doing anything else. The decision is bound to the
 * hashes, the verify run and the `fidelity.md` shown, and refused if any changed
 * while the person was asked.
 */
export async function runReview(opts: ReviewOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = (message: string): CommandResult => ({ exitCode: 1, stdout: '', stderr: message });
  try {
    if (!terminal.isTTY) throw new UsageError(`review ${NEEDS_TERMINAL}`);

    const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
    const hashes = changeHashes(change);
    // Only review reads verify.yaml here; the intent and review gates never do.
    const runs = change.flow === 2 ? readRuns(change.dir) : [];
    const blocker = reviewBlocker(change, hashes, runs);
    if (blocker) return refuse(blocker);

    const run = latestRun(runs)!;
    const fidelity = readIfExists(join(change.dir, 'fidelity.md'));
    const shown: ReviewShown = { intent: hashes.intent, spec: hashes.spec, run: run.n, fidelity };

    // Rows and counts are recomputed from the merged files the run was made on.
    const rows = reviewRows(change);
    const counts = countChanged(mergedCapabilities(change));
    const notPassed = rows.filter((row) => row.status !== 'passed');
    const lines = [
      `Reviewing "${change.id}": verify run ${run.n} passed at ${run.at}, ${run.passed} of ${run.checks} checks passed`,
      `Changed by this change: ${counts.outcomes} outcome(s), ${counts.criteria} criterion(s), ` +
        `${counts.checks} check(s), ${counts.unchecked} unchecked, ${counts.assumptions} assumption(s)`,
      `Read openintend/changes/${change.id}/fidelity.md for every row.`,
      ...(notPassed.length === 0
        ? ['Every row passed.']
        : [
            `${notPassed.length} row(s) not passed:`,
            ...notPassed.map(
              (row) =>
                `  ${row.capability} / ${row.kind} / ${row.item}: ${row.status || 'not checked'}${row.via ? ` (${row.via})` : ''}`,
            ),
          ]),
      'Failures:',
      failuresSection(fidelity),
    ];
    terminal.write(`${lines.join('\n')}\n`);

    const abandoned = refuse('No review recorded: the answers were incomplete');
    const by = await askName(terminal, opts.defaultName?.() ?? null);
    if (by === null) return abandoned;
    const decision = await askValid(
      terminal,
      `Decision (${DECISIONS.join(', ')}): `,
      decisionParser(!rows.some((row) => row.status === 'unchecked')),
    );
    if (decision === null) return abandoned;
    let reason: string | undefined;
    if (decision !== 'accept') {
      const answer = await askValid(terminal, 'Reason: ', parseReason);
      if (answer === null) return abandoned;
      reason = answer;
    }

    // Reload, so a concurrent edit of change.yaml is not overwritten by the copy loaded earlier.
    const current = loadChange(change.root, change.id);
    const record = recordDecision(current, { by, decision, reason }, opts.now ?? new Date(), shown);
    return {
      exitCode: 0,
      stdout: `${change.id}: review ${record.n} recorded (${record.decision})\n${nextLine(change.id, record.decision)}`,
      stderr: '',
    };
  } catch (cause) {
    if (cause instanceof UsageError) return { exitCode: 2, stdout: '', stderr: cause.message };
    if (cause instanceof Refusal) return refuse(cause.message);
    throw cause;
  } finally {
    terminal.close();
  }
}
