import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gateStatus, isAcceptance, recordApproval, Refusal } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { type Change, type Decision, loadChange, readIfExists } from '../change/load.js';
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
import { findingRows, loadReport, recordReview } from '../fidelity/review.js';
import { parseIntent } from '../intent/parse.js';
import { canonicalFolders, OwnerStep, type PublishOptions } from '../owner-step.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askName, askReasons, type Choice, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { agentNext, failure, ownerNext, refused, terminalHint, usage, waitHint } from '../hints.js';

export interface FidelityOptions {
  cwd: string;
  change: string;
}

export interface ReviewOptions extends FidelityOptions {
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  /** Publishing the recorded review as a pull request; on by default. */
  publish?: PublishOptions;
}

function guard(body: () => CommandResult): CommandResult {
  try {
    return body();
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  }
}

/** Rows for what the change alters in each capability's intent; refuses while a delta has errors. */
function intentRows(change: Change) {
  const merged = mergedIntents(change);
  if (merged.some(({ issues }) => issues.some((issue) => issue.level === 'error'))) {
    throw new Refusal(
      `"${change.id}" has delta errors: run "openintend validate"`,
      agentNext('run openintend validate and resolve each error it names, or stop when the delta is approved'),
    );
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

/** What happens after a decision on a change without `flow: 2`. */
function closeLines(change: Change, decision: Decision, archived: boolean): string[] {
  if (!isAcceptance(decision)) {
    return decision === 'correct'
      ? [`Next: correct the work, update fidelity.md, then "openintend fidelity ${change.id} --review" again.`]
      : [`The intent gate is closed: revise the plan, then "openintend approve ${change.id}".`];
  }
  if (archived) return [`The fidelity and archive gates are open. Next: "openintend archive ${change.id}".`];
  const digests = changeDigests(change);
  const stale = (['intent', 'design', 'tasks'] as const).find((step) => !gateStatus(change, digests, step).ok);
  return [
    `The fidelity gate is still closed: the ${stale ?? 'plan'} step is not approved. ` +
      `Run "openintend approve ${change.id}", then "openintend fidelity ${change.id} --review" again.`,
  ];
}

/**
 * Ask a person for their decision on the current implementation of a change without
 * `flow: 2`: their name and a numbered decision, and a reason only when it is not a
 * plain accept. No score is asked. An accepting decision also approves the archive, so
 * the next step is "openintend archive". Refuses without an interactive terminal
 * before doing anything else.
 */
async function review(opts: ReviewOptions): Promise<CommandResult> {
  const { terminal } = opts;
  try {
    if (!terminal.isTTY) {
      return usage(`fidelity --review ${NEEDS_TERMINAL}`, terminalHint(`openintend fidelity ${opts.change} --review`));
    }
    return await guardAsync(async () => {
      const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
      const report = loadReport(change);
      const text = readIfExists(join(change.dir, 'fidelity.md')) ?? '';
      const scores = scoreRows(report.rows);
      const { findings, others } = findingRows(text);
      const notMet = [...findings, ...others];
      const notAddressed = report.rows.some((row) => row.status === 'not addressed');
      const step = new OwnerStep(change.root, opts.publish);
      const wait = step.waitFor([`openintend/changes/${change.id}/change.yaml`], `openintend fidelity ${change.id} --review`);
      if (wait) return refused(`${change.id}: ${wait}`, waitHint(`openintend fidelity ${change.id} --review`));

      const lines = [
        `Reviewing "${change.id}" (implementation: ${report.implementation || 'none recorded'})`,
        `Completeness: ${scores.completeness}`,
        `Correctness: ${formatScore(scores.correctness)}`,
        ...(notMet.length === 0
          ? ['Every row is met.']
          : [
              `${notMet.length} row(s) not met:`,
              ...notMet.map(
                (row) =>
                  `  ${row.capability} / ${row.kind} / ${row.item}: ${row.status}${findings.includes(row) ? ' (recorded as a finding)' : ''} — ${row.evidence || 'no evidence'}`,
              ),
            ]),
        `Every row: openintend/changes/${change.id}/fidelity.md`,
      ];
      terminal.write(`${lines.join('\n')}\n`);

      const abandoned = refused(
        'No review recorded: the answers were incomplete',
        ownerNext(`openintend fidelity ${change.id} --review, answering every question`),
      );
      const by = await askName(terminal, opts.defaultName?.() ?? null);
      if (by === null) return abandoned;

      // Accept is offered when nothing stands in its way: every row met, or every row
      // not met recorded as a finding for later changes.
      const choices: Array<Choice<Decision>> = [];
      if (!notAddressed && others.length === 0) {
        choices.push({
          value: 'accept',
          label: 'accept',
          detail:
            findings.length === 0
              ? 'the work is done; the archive is approved with it'
              : 'the work is done, the rows not met are recorded as findings for later changes; the archive is approved with it',
        });
      }
      if (notMet.length > 0) {
        choices.push({
          value: 'accept-deviation',
          label: 'accept-deviation',
          detail: 'accept it with the rows not met, for a reason you give; the archive is approved with it',
        });
      }
      choices.push(
        { value: 'correct', label: 'correct', detail: 'send it back; the work is wrong or incomplete' },
        { value: 'reopen', label: 'reopen', detail: 'the intent was wrong; the plan is revised and approved again' },
      );
      const decision = await askChoice<Decision>(terminal, choices);
      if (decision === null) return abandoned;

      let reason: string | undefined;
      if (decision !== 'accept') {
        // Offered reasons name the rows not met; no file supplies their wording.
        const row = (r: (typeof notMet)[number]) => `${r.kind} "${r.item}" (${r.status})`;
        const offered =
          decision === 'accept-deviation'
            ? notMet.map((r) => `Accepted although not met: ${row(r)}`)
            : decision === 'correct'
              ? notMet.map((r) => `Needs work: ${row(r)}`)
              : notMet.map((r) => `The intent is wrong for: ${row(r)}`);
        const answer = await askReasons(terminal, offered);
        if (answer === null) return abandoned;
        reason = answer;
      }

      const now = new Date();
      const base = `openintend/changes/${change.id}`;
      const before = step.watch([base]);
      const record = recordReview(loadChange(change.root, change.id), { by, decision, reason }, now);

      // The same person's acceptance of the same report also approves the archive.
      let archived = false;
      if (isAcceptance(record.decision)) {
        const current = loadChange(change.root, change.id);
        if (gateStatus(current, changeDigests(current), 'fidelity').ok) {
          recordApproval(current, 'archive', by, now);
          archived = true;
        }
      }
      const result = [
        `${change.id}: review ${record.n} recorded (${record.decision}, overall ${formatScore(record.overall)})`,
        ...(record.decision !== decision ? [`Reason recorded: ${record.reason}`] : []),
        ...closeLines(loadChange(change.root, change.id), record.decision, archived),
        ...step.finish({
          step: 'fidelity',
          changes: [change.id],
          before,
          madeOn: [`${base}/intents`, `${base}/design.md`, `${base}/tasks.md`, `${base}/fidelity.md`, `${base}/change.yaml`, ...canonicalFolders(change)],
          branch: `${change.id}-fidelity`,
          subject: `change: fidelity review ${change.id}`,
          body:
            `The owner's review ${record.n} of \`${change.id}\`: ${record.decision}` +
            `${archived ? ', with the archive approval' : ''}.\n\n` +
            `Recorded by \`openintend fidelity ${change.id} --review\` from a person's answers at an interactive terminal, ` +
            "and published by it. This pull request holds only the files that step wrote. Merging it is the owner's.",
        }),
      ];
      return { exitCode: 0, stdout: result.join('\n'), stderr: '' };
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
  opts: FidelityOptions & { review?: boolean; terminal?: Terminal; defaultName?: () => string | null; publish?: PublishOptions },
): CommandResult | Promise<CommandResult> {
  return opts.review && opts.terminal
    ? review({ ...opts, terminal: opts.terminal })
    : prepare(opts);
}
