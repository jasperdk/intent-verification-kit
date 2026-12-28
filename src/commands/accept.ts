import { join } from 'node:path';
import { acceptedStateNow, runFiles } from '../change/accepted.js';
import { Refusal } from '../change/approvals.js';
import { mergedCapabilities } from '../change/capabilities.js';
import {
  latestRun,
  recordDecision,
  reviewBlocker,
  shownNow,
} from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Answer, type Change, loadChange, readIfExists } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askName, askReasons, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { choicesOf, type OwnerPrompt, type PromptAnswer, reasonsOf } from '../owner-prompts.js';
import { canonicalFolders, OwnerStep, type PublishOptions } from '../owner-step.js';
import { sinceAcceptance } from '../since.js';
import { type Assumption, assumptions, changedItems, type UncheckedRow, uncheckedRows } from '../summary.js';
import { wrapLines } from '../wrap.js';
import { readRuns, type VerifyRun } from '../verify/record.js';
import { countChanged } from '../verify/report.js';
import { failure, ownerNext, refused, terminalHint, waitHint } from '../hints.js';
import { fireEvent, withWarnings } from '../events.js';

export interface AcceptOptions {
  cwd: string;
  change: string;
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  now?: Date;
  /** Publishing the recorded answer as a pull request; on by default. */
  publish?: PublishOptions;
}


/** The `## Failures` section of a `fidelity.md`, without its heading. */
function failuresSection(fidelity: string | null): string {
  const at = fidelity?.search(/^## Failures[ \t]*$/m) ?? -1;
  if (fidelity === null || at < 0) return 'None.';
  return fidelity.slice(at).replace(/^## Failures[ \t]*\r?\n/, '').trim() || 'None.';
}

/** Whether the files the person accepts are those the run shown was made on; never a refusal. */
function filesLine(run: VerifyRun, state: string | null): string {
  if (run.state === undefined) return `Files: verify run ${run.n} recorded no state, so whether they changed since cannot be told`;
  switch (runFiles(state, run)) {
    case 'verified':
      return `Files: the same as verify run ${run.n} was made on`;
    case 'changed':
      return `Files: changed since verify run ${run.n} was made; an acceptance is recorded on the files as they are now`;
    case 'unknown':
      return `Files: a file cannot be read, so whether they changed since verify run ${run.n} cannot be told`;
  }
}

/** What happens next after an answer. */
function nextLine(id: string, answer: Answer): string {
  switch (answer) {
    case 'accept':
    case 'accept-with-gaps':
      return `The accept gate is open. Next: "ivk archive ${id}".`;
    case 'fix':
      return `Next: fix the work, run "ivk verify ${id}", then "ivk accept ${id}" again.`;
    case 'revise-intent':
      return `The intent gate is closed: revise the intent, then "ivk approve ${id}".`;
  }
}

/** The acceptance prompt of a change (owner-prompts-json): what `accept <change>` shows and offers. */
export interface AcceptancePrompt extends OwnerPrompt<Answer> {
  prompt: 'accept';
  run: { n: number; at: string; passed: number; checks: number };
  /** Whether the files are those the run was made on, and the line that says so. */
  files: { state: 'verified' | 'changed' | 'unknown' | 'unrecorded'; line: string };
  counts: { outcomes: number; criteria: number; checks: number; unchecked: number; assumptions: number; baselines: number };
  unchecked: UncheckedRow[];
  assumptions: Assumption[];
  /** The failures section of fidelity.md, as written; null when there are none. */
  failures: string | null;
}

/**
 * The one source of the acceptance prompt: what a person is shown before they are asked to
 * accept, all of it, wrapped to `width`, the facts it is stated from and the answers with the
 * reasons each offers. A person who is asked again reads last what changed since their
 * answer. The change has a verify run.
 */
export function acceptancePrompt(change: Change, width: number): AcceptancePrompt {
  const run = latestRun(readRuns(change.dir))!;
  const fidelity = readIfExists(join(change.dir, 'fidelity.md'));
  // Rows and counts are recomputed from the merged files the run was made on.
  const counts = countChanged(mergedCapabilities(change));
  const unchecked = uncheckedRows(change);
  const assumed = assumptions(change);
  const changed = changedItems(change);
  const failures = failuresSection(fidelity);
  const state = acceptedStateNow(change)?.state ?? null;
  const files = { state: run.state === undefined ? ('unrecorded' as const) : runFiles(state, run), line: filesLine(run, state) };
  const lines = [
    `Accept "${change.id}"? Verify run ${run.n} passed at ${run.at}, ${run.passed} of ${run.checks} checks passed`,
    files.line,
    `Changed by this change: ${counts.outcomes} outcome(s), ${counts.criteria} criterion(s), ` +
      `${counts.checks} check(s), ${counts.unchecked} unchecked, ${counts.assumptions} assumption(s), ${counts.baselines} baseline(s)`,
    '',
    ...(unchecked.length === 0
      ? ['Every row is shown by a check. The last acceptance answered fix, so a person says whether it is right now.']
      : ['Not shown by any check:', ...unchecked.map((row) => `  - ${row.capability} / ${row.kind} / ${row.item}: ${row.reason}`)]),
    ...(assumed.length === 0 ? [] : ['The agent assumed:', ...assumed.map((a) => `  - ${a.capability} / ${a.name}: ${a.statement}`)]),
  ];
  // The failures are command output, shown as written; the rest is wrapped. accept is
  // bound by hashes, the run and fidelity.md, never by the shown text or its width.
  const shownLines = [
    ...wrapLines(lines, width),
    ...(failures === 'None.' ? [] : ['Failures:', ...failures.split(/\r?\n/)]),
    ...wrapLines([`Every row: ivk/changes/${change.id}/fidelity.md`, ...sinceAcceptance(change)], width),
  ];
  // Always three answers: the accepting one is `accept` only when no row is unchecked.
  // Offered reasons are stated here from the intent and the spec; no file supplies their wording.
  const accepting: PromptAnswer<Answer> =
    unchecked.length === 0
      ? { value: 'accept', label: 'accept', leads_to: 'the result is right: it may be archived', reasons: null }
      : {
          value: 'accept-with-gaps',
          label: 'accept-with-gaps',
          leads_to: 'the result may be archived, with the unchecked rows on record as accepted without a check',
          reasons: reasonsOf(unchecked.map((row) => `Accepted without a check: ${row.kind} "${row.item}" (${row.reason})`)),
        };
  return {
    prompt: 'accept',
    change: change.id,
    run: { n: run.n, at: run.at, passed: run.passed, checks: run.checks },
    files,
    counts: { ...counts },
    unchecked,
    assumptions: assumed,
    failures: failures === 'None.' ? null : failures,
    lines: shownLines,
    name: true,
    answers: [
      accepting,
      {
        value: 'fix',
        label: 'fix',
        leads_to: 'the work is wrong although its checks pass: it goes back to be fixed and verified again',
        reasons: reasonsOf([
          ...unchecked.map((row) => `Needs a check: ${row.kind} "${row.item}"`),
          ...assumed.map((a) => `Wrong assumption: "${a.name}"`),
          ...changed.filter((item) => item.kind === 'outcome').map((item) => `Not met although its checks pass: outcome "${item.name}"`),
        ]),
      },
      {
        value: 'revise-intent',
        label: 'revise-intent',
        leads_to: 'the intent was wrong: it is revised and approved again before more work',
        reasons: reasonsOf(changed.map((item) => `Wrong or incomplete: ${item.kind} "${item.name}"`)),
      },
    ],
  };
}

/** What a person is shown before they are asked to accept, as printed. */
export function acceptPrompt(change: Change, width: number): string {
  return `${acceptancePrompt(change, width).lines.join('\n')}\n`;
}

/**
 * The acceptance prompt `accept <change>` would show, read without a terminal; a Refusal
 * where `accept` refuses because of the change. Reads only.
 */
export function readAcceptancePrompt(root: string, id: string, width: number): AcceptancePrompt {
  const change = loadChange(root, id);
  const blocker = reviewBlocker(change, changeHashes(change), readRuns(change.dir));
  if (blocker) throw new Refusal(blocker.reason, blocker.hint);
  return acceptancePrompt(change, width);
}

/**
 * Record a person's acceptance of a verified high-risk `flow: 2` change. Refuses without
 * an interactive terminal before doing anything else. The decision is bound to the
 * hashes, the verify run and the `fidelity.md` shown, and refused if any changed
 * while the person was asked.
 */
export async function runAccept(opts: AcceptOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = refused;
  const again = `ivk accept ${opts.change}`;
  try {
    if (!terminal.isTTY) throw new UsageError(`accept ${NEEDS_TERMINAL}`, terminalHint(again));

    const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
    const hashes = changeHashes(change);
    // Only accept reads verify.yaml here; the intent and accept gates never do.
    const runs = readRuns(change.dir);
    const blocker = reviewBlocker(change, hashes, runs);
    if (blocker) return refuse(blocker.reason, blocker.hint);

    const step = new OwnerStep(change.root, opts.publish);
    const wait = step.waitFor([`ivk/changes/${change.id}/change.yaml`], `ivk accept ${change.id}`);
    if (wait) return refuse(`${change.id}: ${wait}`, waitHint(again));

    const shown = shownNow(change);
    const shownPrompt = acceptancePrompt(change, terminal.width());
    terminal.write(`${shownPrompt.lines.join('\n')}\n`);

    const abandoned = refuse('No acceptance recorded: the answers were incomplete', ownerNext(`${again}, answering every question`));
    const by = await askName(terminal, opts.defaultName?.() ?? null);
    if (by === null) return abandoned;
    const decision = await askChoice<Answer>(terminal, choicesOf(shownPrompt.answers));
    if (decision === null) return abandoned;
    let reason: string | undefined;
    const offered = shownPrompt.answers.find((a) => a.value === decision)?.reasons ?? null;
    if (offered !== null) {
      const answer = await askReasons(terminal, offered.offered);
      if (answer === null) return abandoned;
      reason = answer;
    }

    // Reload, so a concurrent edit of change.yaml is not overwritten by the copy loaded earlier.
    const current = loadChange(change.root, change.id);
    const base = `ivk/changes/${change.id}`;
    const before = step.watch([base]);
    const record = recordDecision(current, { by, decision, reason }, opts.now ?? new Date(), shown);
    const published = step.finish({
      step: 'accept',
      changes: [change.id],
      before,
      madeOn: [`${base}/intents`, `${base}/specs`, `${base}/fidelity.md`, `${base}/verify.yaml`, `${base}/change.yaml`, ...canonicalFolders(current)],
      branch: `${change.id}-accept`,
      subject: `change: accept ${change.id}`,
      body:
        `The owner's acceptance ${record.n} of \`${change.id}\`: ${record.decision}.\n\n` +
        `Recorded by \`ivk accept ${change.id}\` from a person's answers at an interactive terminal, and published by it. ` +
        "This pull request holds only the files that step wrote. Merging it is the owner's.",
    });
    // A publish that failed before the push took the acceptance back (owner-step-preflight).
    if (step.takenBack) return refuse(published.join('\n'), ownerNext(`${again} once that is fixed`));
    // `accepted` fires after the acceptance is recorded and published.
    const fired = fireEvent(change.root, 'accepted', { change: change.id, risk: current.risk, at: record.at }, {
      answer: decision,
      reason: record.reason ?? null,
    });
    return {
      exitCode: 0,
      stdout: [`${change.id}: acceptance ${record.n} recorded (${record.decision})`, nextLine(change.id, decision), ...published].join('\n'),
      stderr: withWarnings('', fired),
    };
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}
