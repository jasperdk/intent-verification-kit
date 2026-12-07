import { join } from 'node:path';
import { Refusal } from '../change/approvals.js';
import { mergedCapabilities } from '../change/capabilities.js';
import {
  latestRun,
  recordDecision,
  reviewBlocker,
  type ReviewShown,
} from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Decision, loadChange, readIfExists } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askName, askReasons, type Choice, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { OwnerStep, type PublishOptions } from '../owner-step.js';
import { assumptions, changedItems, uncheckedRows } from '../summary.js';
import { readRuns } from '../verify/record.js';
import { countChanged } from '../verify/report.js';

export interface ReviewOptions {
  cwd: string;
  change: string;
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  now?: Date;
  /** Publishing the recorded review as a pull request; on by default. */
  publish?: PublishOptions;
}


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

    const step = new OwnerStep(change.root, opts.publish);
    const wait = step.waitFor([`openintend/changes/${change.id}/change.yaml`], `openintend review ${change.id}`);
    if (wait) return refuse(`${change.id}: ${wait}`);

    const run = latestRun(runs)!;
    const fidelity = readIfExists(join(change.dir, 'fidelity.md'));
    const shown: ReviewShown = { intent: hashes.intent, spec: hashes.spec, run: run.n, fidelity };

    // Rows and counts are recomputed from the merged files the run was made on.
    const counts = countChanged(mergedCapabilities(change));
    const unchecked = uncheckedRows(change);
    const assumed = assumptions(change);
    const changed = changedItems(change);
    const failures = failuresSection(fidelity);
    const lines = [
      `Reviewing "${change.id}": verify run ${run.n} passed at ${run.at}, ${run.passed} of ${run.checks} checks passed`,
      `Changed by this change: ${counts.outcomes} outcome(s), ${counts.criteria} criterion(s), ` +
        `${counts.checks} check(s), ${counts.unchecked} unchecked, ${counts.assumptions} assumption(s)`,
      '',
      ...(unchecked.length === 0
        ? ['Every row is shown by a check. The last review asked for a correction, so a person says whether it is right now.']
        : ['Not shown by any check:', ...unchecked.map((row) => `  - ${row.capability} / ${row.kind} / ${row.item}: ${row.reason}`)]),
      ...(assumed.length === 0
        ? []
        : ['The agent assumed:', ...assumed.map((a) => `  - ${a.capability} / ${a.name}: ${a.statement}`)]),
      ...(failures === 'None.' ? [] : ['Failures:', failures]),
      `Every row: openintend/changes/${change.id}/fidelity.md`,
    ];
    terminal.write(`${lines.join('\n')}\n`);

    const abandoned = refuse('No review recorded: the answers were incomplete');
    const by = await askName(terminal, opts.defaultName?.() ?? null);
    if (by === null) return abandoned;
    // Always three choices: the accepting one is `accept` only when no row is unchecked.
    const accepting: Choice<Decision> =
      unchecked.length === 0
        ? { value: 'accept', label: 'accept', detail: 'archive it' }
        : { value: 'accept-deviation', label: 'accept-deviation', detail: 'archive it, with the unchecked rows on record' };
    const decision = await askChoice<Decision>(terminal, [
      accepting,
      { value: 'correct', label: 'correct', detail: 'send it back; the work is wrong although its checks pass' },
      { value: 'reopen', label: 'reopen', detail: 'the intent was wrong; it is revised and approved again' },
    ]);
    if (decision === null) return abandoned;
    let reason: string | undefined;
    if (decision !== 'accept') {
      // Offered reasons are stated here from the intent and the spec; no file supplies their wording.
      const offered =
        decision === 'accept-deviation'
          ? unchecked.map((row) => `Accepted without a check: ${row.kind} "${row.item}" (${row.reason})`)
          : decision === 'correct'
            ? [
                ...unchecked.map((row) => `Needs a check: ${row.kind} "${row.item}"`),
                ...assumed.map((a) => `Wrong assumption: "${a.name}"`),
                ...changed.filter((item) => item.kind === 'outcome').map((item) => `Not met although its checks pass: outcome "${item.name}"`),
              ]
            : changed.map((item) => `Wrong or incomplete: ${item.kind} "${item.name}"`);
      const answer = await askReasons(terminal, offered);
      if (answer === null) return abandoned;
      reason = answer;
    }

    // Reload, so a concurrent edit of change.yaml is not overwritten by the copy loaded earlier.
    const current = loadChange(change.root, change.id);
    const base = `openintend/changes/${change.id}`;
    const before = step.watch([base]);
    const record = recordDecision(current, { by, decision, reason }, opts.now ?? new Date(), shown);
    const published = step.finish({
      before,
      madeOn: [`${base}/intents`, `${base}/specs`, `${base}/fidelity.md`, `${base}/verify.yaml`, `${base}/change.yaml`],
      branch: `${change.id}-review`,
      subject: `change: review ${change.id}`,
      body:
        `The owner's review ${record.n} of \`${change.id}\`: ${record.decision}.\n\n` +
        `Recorded by \`openintend review ${change.id}\` from a person's answers at an interactive terminal, and published by it. ` +
        "This pull request holds only the files that step wrote. Merging it is the owner's.",
    });
    return {
      exitCode: 0,
      stdout: [`${change.id}: review ${record.n} recorded (${record.decision})`, nextLine(change.id, record.decision), ...published].join('\n'),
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
