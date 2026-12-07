import { join } from 'node:path';
import { effectiveRisk } from '../change/capabilities.js';
import { changedWhileAsked, flowGates, recordIntentApproval } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { approvalBlocker, approvalTargets, gateStatus, recordApproval, Refusal } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { capabilitiesUnder, capabilityFilesIn, type Change, loadChange, type Step } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askName, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { intentSummary } from '../summary.js';
import { readEvents } from '../loop/record.js';
import { loopState } from '../loop/state.js';
import { nextStepVerified } from '../status.js';
import { requireStep } from './gate.js';
import { runLine, verifiedInputOf } from './status.js';

export interface ApproveOptions {
  cwd: string;
  change: string;
  /** Omit to approve what is next: the plan, or the archive once the work is accepted. */
  step?: string;
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  now?: Date;
}

/** What the reviewer is asked to have read before approving a step. */
function covered(change: Change, step: Step): string[] {
  const base = `openintend/changes/${change.id}`;
  switch (step) {
    case 'intent':
      return [
        `${base}/change.yaml (id "${change.id}", risk "${change.risk}")`,
        ...capabilitiesUnder(join(change.dir, 'intents')).flatMap((c) =>
          capabilityFilesIn(join(change.dir, 'intents', ...c.split('/'))).map((name) => `${base}/intents/${c}/${name}`),
        ),
      ];
    case 'design':
      return [`${base}/design.md`];
    case 'tasks':
      return [`${base}/tasks.md`];
    case 'fidelity':
      return [`${base}/fidelity.md, including the latest review`];
    case 'archive':
      return [
        'the approved fidelity report',
        ...capabilitiesUnder(join(change.dir, 'intents')).map(
          (c) => `openintend/intents/${c}/ as it is now (it will be created or replaced)`,
        ),
      ];
  }
}

function describe(steps: Step[]): string {
  if (steps.join() === 'intent,design,tasks') return 'the plan (intent, design, tasks)';
  return steps.length === 1 ? `the ${steps[0]} step` : `the ${steps.join(' and ')} steps`;
}

/** What the approval of a `flow: 2` change covers: `change.yaml` and every file under `intents/`. */
function coveredIntent(change: Change): string[] {
  const base = `openintend/changes/${change.id}`;
  const effective = effectiveRisk(change);
  const facts = [
    `id "${change.id}"`,
    `risk "${change.risk}"`,
    ...(effective !== change.risk ? [`effective risk "${effective}"`] : []),
    ...(change.corrects.length > 0 ? [`corrects ${change.corrects.join(', ')}`] : []),
    ...(change.capabilities.length > 0 ? [`capabilities ${change.capabilities.join(', ')}`] : []),
  ];
  return [
    `${base}/change.yaml (${facts.join(', ')})`,
    ...capabilitiesUnder(join(change.dir, 'intents')).flatMap((c) =>
      capabilityFilesIn(join(change.dir, 'intents', ...c.split('/'))).map((name) => `${base}/intents/${c}/${name}`),
    ),
  ];
}

/** The sentence that tells the person what else they will be asked, at the change's effective risk. */
export function askedNext(change: Change): string {
  return effectiveRisk(change) === 'high'
    ? 'You will be asked once more only if the agent leaves something unchecked; otherwise the change is archived when its checks pass.'
    : 'You will not be asked again: the change is archived when its checks pass.';
}

/**
 * What the approval says about the change's loop: the budget it grants, and why the
 * loop stopped. With the `intent` gate open (`regrant`) the loop is stopped for its
 * budget or a block, as the next step says, and the latest verify run is shown; with
 * the gate closed only a standing block is shown, and `verify.yaml` is not read.
 */
function loopLines(change: Change, regrant: boolean): string[] {
  const lines: string[] = [];
  const { maxRounds, round, blocked } = loopState(change, readEvents(change.dir));
  if (maxRounds !== null) lines.push(`The agent may loop for up to ${maxRounds} round${maxRounds === 1 ? '' : 's'}.`);
  const block = blocked
    ? ['The loop stopped: blocked.', `  Reason: ${blocked.reason}`, ...(blocked.item === undefined ? [] : [`  About: ${blocked.item}`])]
    : [];
  if (!regrant) return [...lines, ...block];

  const input = verifiedInputOf(change);
  const stop = nextStepVerified(input).stop;
  if (stop === 'blocked') {
    lines.push(...block, runLine(input), 'Approving again tells the agent to go on with the intent as it is.');
  } else if (stop === 'budget') {
    lines.push(`The loop stopped: budget (${round} of ${maxRounds} rounds used).`, runLine(input), 'Approving again grants the rounds anew.');
  }
  return lines;
}

/** Whether the loop of a change whose `intent` gate is open is stopped for its budget or a block. */
function loopStopped(change: Change): boolean {
  // Read the loop alone first: a change that never looped is answered without reading verify.yaml, as before.
  const { blocked, budgetSpent } = loopState(change, readEvents(change.dir));
  if (!blocked && !budgetSpent) return false;
  return nextStepVerified(verifiedInputOf(change)).stop !== undefined;
}

/**
 * What the approval of a `flow: 2` change shows before the name and the choice: a
 * summary of every intent the change holds, then the files the approval covers.
 */
function intentPrompt(change: Change, regrant: boolean): string {
  const effective = effectiveRisk(change);
  const risk = effective === change.risk ? `risk ${change.risk}` : `risk ${change.risk}, effective ${effective}`;
  return [
    `Approving the intent of "${change.id}" (${risk}).\n\n`,
    ...intentSummary(change).map((line) => `${line}\n`),
    'This approval covers:\n',
    ...coveredIntent(change).map((item) => `  - ${item}\n`),
    ...loopLines(change, regrant).map((line) => `${line}\n`),
    `${askedNext(change)}\n`,
  ].join('');
}

/** `approve` for a `flow: 2` change: its one approval, of the intent. */
async function approveIntent(
  change: Change,
  opts: ApproveOptions,
  refuse: (message: string) => CommandResult,
): Promise<CommandResult> {
  const { terminal } = opts;
  if (opts.step !== undefined && opts.step !== 'intent') {
    throw new UsageError(
      `"${opts.step}" cannot be approved in this change: only its intent is approved ("openintend approve ${change.id}")`,
    );
  }
  // The intent gate does not read verify runs, so verify.yaml is not read here.
  const open = (c: Change) => flowGates(c, changeHashes(c), []).intent.open;
  // With the gate open there is something to approve only when the loop is stopped for
  // its budget or a block: the state as computed, never a recorded stop event.
  const regrant = open(change);
  if (regrant && !loopStopped(change)) {
    return { exitCode: 0, stdout: `${change.id}: nothing to approve`, stderr: '' };
  }

  // The approval is bound to what is shown here: the hashes and the listed facts.
  const shown = changeHashes(change);
  const prompt = intentPrompt(change, regrant);
  terminal.write(prompt);

  const name = await askName(terminal, opts.defaultName?.() ?? null);
  if (name === null) return refuse('No approval recorded: the reviewer name is empty');
  const choice = await askChoice(terminal, [
    { value: 'approve', label: 'Approve', detail: 'the agent may derive the spec and build it' },
    { value: 'no', label: 'Do not approve', detail: 'nothing is recorded' },
  ]);
  if (choice === null) return refuse('No approval recorded: no choice was made');
  if (choice !== 'approve') return refuse('No approval recorded: not approved');

  // Reload, so neither an edit made while the person was asked is approved unseen
  // nor a concurrent edit of change.yaml overwritten by the copy loaded earlier.
  const current = loadChange(change.root, change.id);
  // The stop lines are part of the prompt, so a lift, a round or a run made meanwhile is caught too.
  if (current.flow !== 2 || open(current) !== regrant || (regrant && !loopStopped(current)) || intentPrompt(current, regrant) !== prompt) {
    return refuse(changedWhileAsked(change.id));
  }
  const approval = recordIntentApproval(current, name, opts.now ?? new Date(), shown);
  return { exitCode: 0, stdout: `${change.id} intent: approved by ${approval.by} at ${approval.at}`, stderr: '' };
}

/**
 * Record a person's approval. Refuses without an interactive terminal before
 * doing anything else; there is no way around that check.
 */
export async function runApprove(opts: ApproveOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = (message: string): CommandResult => ({ exitCode: 1, stdout: '', stderr: message });
  try {
    if (!terminal.isTTY) throw new UsageError(`approve ${NEEDS_TERMINAL}`);

    let change: Change;
    try {
      change = loadChange(requireProjectRoot(opts.cwd), opts.change);
    } catch (cause) {
      // An unknown step is reported before a missing project or change, as before.
      if (opts.step !== undefined) requireStep(opts.step);
      throw cause;
    }
    if (change.flow === 2) return await approveIntent(change, opts, refuse);

    const named = opts.step === undefined ? undefined : requireStep(opts.step);
    const digests = changeDigests(change);

    let steps: Step[];
    if (named) {
      steps = [named];
    } else {
      steps = approvalTargets(change, digests);
      if (steps.length === 0) {
        return gateStatus(change, digests, 'fidelity').ok
          ? {
              exitCode: 0,
              stdout: `${change.id}: nothing to approve; ready for "openintend archive ${change.id}"`,
              stderr: '',
            }
          : refuse(
              `${change.id}: nothing to approve yet; the plan is approved and the next step is "openintend fidelity ${change.id} --review"`,
            );
      }
    }

    const blocker = approvalBlocker(change, digests, steps[0]);
    if (blocker) return refuse(blocker);

    const what = describe(steps);
    terminal.write(`Approving ${what} of "${change.id}". This approval covers:\n`);
    for (const step of steps) for (const item of covered(change, step)) terminal.write(`  - ${item}\n`);

    const name = await askName(terminal, opts.defaultName?.() ?? null);
    if (name === null) return refuse('No approval recorded: the reviewer name is empty');

    // The archive of a high-risk change is the last point at which a mistake
    // can be stopped, so it keeps the typed change ID.
    const typedId = change.risk === 'high' && steps.includes('archive');
    const answer = await terminal.ask(
      typedId
        ? `Type the change ID (${change.id}) to approve as ${name}: `
        : `Approve ${what} of "${change.id}" as ${name}? [y/N]: `,
    );
    const confirmed = typedId
      ? answer?.trim() === change.id
      : ['y', 'yes'].includes(answer?.trim().toLowerCase() ?? '');
    if (!confirmed) return refuse('No approval recorded: not confirmed');

    const now = opts.now ?? new Date();
    const recorded = steps.map((step) => recordApproval(change, step, name, now));
    return {
      exitCode: 0,
      stdout: named
        ? `${change.id} ${named}: approved by ${recorded[0].by} at ${recorded[0].at}`
        : `${change.id}: approved ${steps.join(', ')} by ${name} at ${recorded[0].at}`,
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
