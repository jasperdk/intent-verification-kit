import { join } from 'node:path';
import { effectiveRisk } from '../change/capabilities.js';
import { changedWhileAsked, flowGates, recordIntentApproval } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { approvalBlocker, approvalTargets, gateStatus, recordApproval, Refusal } from '../change/approvals.js';
import { type Fired, fireEvent, withWarnings } from '../events.js';
import { changeDigests } from '../change/digest.js';
import { capabilitiesUnder, capabilityFilesIn, type Change, loadChange, type Step } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askName, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { sinceApproval } from '../since.js';
import { intentBrief, intentSummary } from '../summary.js';
import { wrapLines } from '../wrap.js';
import { acceptanceRule, riskPolicy } from '../risk-policy.js';
import { canonicalFolders, OwnerStep, type PublishOptions, waitLine, WROTE_ONLY } from '../owner-step.js';
import { validateFiles } from './validate.js';
import { readEvents } from '../loop/record.js';
import { describeNoProgress } from '../loop/progress.js';
import { loopState } from '../loop/state.js';
import { nextStepVerified } from '../status.js';
import { requireStep } from './gate.js';
import { intentFilesOf, openChangeIds, runLine, verifiedInputOf } from './status.js';
import { failure, ownerNext, refused, terminalHint, waitHint } from '../hints.js';

export interface ApproveOptions {
  cwd: string;
  change: string;
  /** Omit to approve what is next: the plan, or the archive once the work is accepted. */
  step?: string;
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  now?: Date;
  /** Publishing the recorded approval as a pull request; on by default. */
  publish?: PublishOptions;
}

/** `approve --all`: every intent-driven change whose intent waits for approval, one after the other. */
export interface ApproveAllOptions {
  cwd: string;
  terminal: Terminal;
  defaultName?: () => string | null;
  now?: Date;
  publish?: PublishOptions;
}

const changeYaml = (id: string) => `openintend/changes/${id}/change.yaml`;
const changeFolder = (id: string) => `openintend/changes/${id}`;

/** The pull request body of an owner step. */
function prBody(what: string, command: string): string {
  return (
    `${what}\n\nRecorded by \`${command}\` from a person's answers at an interactive terminal, ` +
    `and published by it. ${WROTE_ONLY} Merging it is the owner's.`
  );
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
  const rule = acceptanceRule(riskPolicy(change.root), effectiveRisk(change));
  if (rule === 'always') return 'You will be asked once more, to accept the result after its checks pass.';
  return rule === 'when-unchecked'
    ? 'You will be asked once more only if the agent leaves something unchecked; otherwise the change is archived when its checks pass.'
    : 'You will not be asked again: the change is archived when its checks pass.';
}

/**
 * What the approval says about the change's loop: the budget it grants, and why the
 * loop stopped. With the `intent` gate open (`regrant`) the loop is stopped for its
 * budget, a block or no progress, as the next step says, and the latest verify run is shown; with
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
  } else if (stop === 'no-progress' && input.noProgress) {
    lines.push(
      `The loop stopped: no progress (${describeNoProgress(input.noProgress)}).`,
      runLine(input),
      'Approving again counts the rounds anew.',
    );
  }
  return lines;
}

/** Whether the loop of a change whose `intent` gate is open is stopped for its budget, a block or no progress. */
function loopStopped(change: Change): boolean {
  // Read the loop alone first: a change that never looped is answered without reading verify.yaml, as before.
  const events = readEvents(change.dir);
  const { blocked, budgetSpent } = loopState(change, events);
  const counted = events.some((event) => event.type === 'round' && event.failing !== undefined);
  if (!blocked && !budgetSpent && !counted) return false;
  return nextStepVerified(verifiedInputOf(change)).stop !== undefined;
}

/**
 * What the approval of a `flow: 2` change shows before the name and the choice: a
 * summary of every intent the change holds, then the files the approval covers,
 * wrapped to `width`. The width is read once, when the prompt is shown, and the same
 * width is used when the prompt is compared before recording, so a resize is not an edit.
 * A person who is asked again reads last what differs from what they approved before.
 */
export function intentPrompt(change: Change, regrant: boolean, width: number): string {
  const effective = effectiveRisk(change);
  const risk = effective === change.risk ? `risk ${change.risk}` : `risk ${change.risk}, effective ${effective}`;
  const lines = [
    `Approving the intent of "${change.id}" (${risk}).`,
    '',
    ...intentSummary(change, width),
    'This approval covers:',
    ...coveredIntent(change).map((item) => `  - ${item}`),
    ...loopLines(change, regrant),
    askedNext(change),
    ...(regrant ? [] : sinceApproval(change)),
  ];
  return wrapLines(lines, width).map((line) => `${line}\n`).join('');
}

/** What `approve --all` shows about the change at place `n` of `total` before its choice. */
export function briefPrompt(change: Change, n: number, total: number, width: number): string {
  const effective = effectiveRisk(change);
  const risk = effective === change.risk ? `risk ${change.risk}` : `risk ${change.risk}, effective ${effective}`;
  return [
    '',
    ...wrapLines([`[${n}/${total}] "${change.id}" (${risk})`], width),
    ...intentBrief(change, width),
    ...wrapLines(sinceApproval(change), width),
    '',
  ].join('\n');
}

/** `approve` for a `flow: 2` change: its one approval, of the intent. */
async function approveIntent(
  change: Change,
  opts: ApproveOptions,
  refuse: (message: string, hint: string) => CommandResult,
): Promise<CommandResult> {
  const { terminal } = opts;
  if (opts.step !== undefined && opts.step !== 'intent') {
    throw new UsageError(
      `"${opts.step}" cannot be approved in this change: only its intent is approved ("openintend approve ${change.id}")`,
      ownerNext(`openintend approve ${change.id}`),
    );
  }
  // The intent gate does not read verify runs, so verify.yaml is not read here.
  const open = (c: Change) => flowGates(c, changeHashes(c), []).intent.open;
  // With the gate open there is something to approve only when the loop is stopped for
  // its budget, a block or no progress: the state as computed, never a recorded stop event.
  const regrant = open(change);
  if (regrant && !loopStopped(change)) {
    return { exitCode: 0, stdout: `${change.id}: nothing to approve`, stderr: '' };
  }

  const step = new OwnerStep(change.root, opts.publish);
  const wait = step.waitFor([changeYaml(change.id)], `openintend approve ${change.id}`);
  if (wait) return refuse(`${change.id}: ${wait}`, waitHint(`openintend approve ${change.id}`));

  // The approval is bound to what is shown here: the hashes and the listed facts.
  const shown = changeHashes(change);
  const width = terminal.width();
  const prompt = intentPrompt(change, regrant, width);
  terminal.write(prompt);

  const name = await askName(terminal, opts.defaultName?.() ?? null);
  const again = ownerNext(`openintend approve ${change.id} again, when the intent should be approved`);
  if (name === null) return refuse('No approval recorded: the reviewer name is empty', ownerNext(`openintend approve ${change.id}, giving a name`));
  const choice = await askChoice(terminal, [
    { value: 'approve', label: 'Approve', detail: 'the agent may derive the spec and build it' },
    { value: 'no', label: 'Do not approve', detail: 'nothing is recorded' },
  ]);
  if (choice === null) return refuse('No approval recorded: no choice was made', again);
  if (choice !== 'approve') return refuse('No approval recorded: not approved', again);

  // Reload, so neither an edit made while the person was asked is approved unseen
  // nor a concurrent edit of change.yaml overwritten by the copy loaded earlier.
  const current = loadChange(change.root, change.id);
  // The stop lines are part of the prompt, so a lift, a round or a run made meanwhile is caught too.
  if (current.flow !== 2 || open(current) !== regrant || (regrant && !loopStopped(current)) || intentPrompt(current, regrant, width) !== prompt) {
    return refuse(changedWhileAsked(change.id), ownerNext(`openintend approve ${change.id}`));
  }
  const before = step.watch([changeFolder(change.id)]);
  const approval = recordIntentApproval(current, name, opts.now ?? new Date(), shown);
  const published = step.finish({
    step: 'approve',
    changes: [change.id],
    before,
    madeOn: [`${changeFolder(change.id)}/intents`, changeYaml(change.id), ...canonicalFolders(current)],
    branch: `${change.id}-intent`,
    subject: `change: approve ${change.id}`,
    opens: [changeFolder(change.id)],
    body: prBody(`The owner's approval of the intent of \`${change.id}\`.`, `openintend approve ${change.id}`),
  });
  // `approved` fires after the approval is recorded and published.
  const fired = fireEvent(change.root, 'approved', { change: change.id, risk: current.risk, at: approval.at }, { steps: ['intent'], by: approval.by });
  return {
    exitCode: 0,
    stdout: [`${change.id} intent: approved by ${approval.by} at ${approval.at}`, ...published].join('\n'),
    stderr: withWarnings('', fired),
  };
}

/** Why `approve --all` does not ask about a change, or null when it asks; undefined when it is not listed at all. */
function skipReason(root: string, id: string, step: OwnerStep): string | null | undefined {
  const command = `openintend approve ${id}`;
  let change: Change;
  try {
    change = loadChange(root, id);
  } catch (cause) {
    if (cause instanceof UsageError) return cause.reason;
    throw cause;
  }
  if (change.flow !== 2) {
    const targets = approvalTargets(change, changeDigests(change));
    return targets.length === 0 ? undefined : `not an intent-driven change: ${describe(targets)} is approved with "${command}"`;
  }
  if (flowGates(change, changeHashes(change), []).intent.open) {
    return loopStopped(change) ? `its loop stopped: "${command}" asks about it` : undefined;
  }
  const { reports, errors } = validateFiles(root, intentFilesOf(change));
  if (errors > 0) {
    const first = reports.flatMap((r) => r.issues.filter((i) => i.level === 'error').map((i) => `${r.path}: ${i.message}`))[0];
    return `its intent does not validate (${first}); fix it, then "openintend validate"`;
  }
  const pr = step.openPr([changeYaml(id)]);
  if (pr) return waitLine(pr, command);
  return null;
}

/**
 * `approve --all`: asks about every open intent-driven change whose intent waits for
 * approval, each on its own, with the name asked once. Approvals are recorded together
 * at the end, for the changes answered "approve", and published in one pull request.
 */
async function approveAll(root: string, opts: ApproveAllOptions, refuse: (message: string, hint: string) => CommandResult): Promise<CommandResult> {
  const { terminal } = opts;
  const step = new OwnerStep(root, opts.publish);
  const asked: Change[] = [];
  const skipped: string[] = [];
  for (const id of openChangeIds(root)) {
    const reason = skipReason(root, id, step);
    if (reason === null) asked.push(loadChange(root, id));
    else if (reason !== undefined) skipped.push(`  ${id}: skipped, ${reason}`);
  }
  const skipLines = skipped.length > 0 ? ['Not asked about:', ...skipped] : [];
  if (asked.length === 0) {
    return { exitCode: 0, stdout: [...skipLines, 'No intent waits for approval.'].join('\n'), stderr: '' };
  }

  // The width is read once and used for every change shown and for the comparison
  // before recording, so a resize while the person answers is not an edit.
  const width = terminal.width();
  terminal.write(
    wrapLines([`${asked.length} intent(s) wait for your approval. Each is asked about on its own.`, ...skipLines, ''], width).join('\n'),
  );
  const name = await askName(terminal, opts.defaultName?.() ?? null);
  if (name === null) {
    return refuse('No approval recorded for any change: the reviewer name is empty', ownerNext('openintend approve --all, giving a name'));
  }

  const shown: Array<{ change: Change; n: number; hashes: ReturnType<typeof changeHashes>; prompt: string; approve: boolean }> = [];
  for (const [i, change] of asked.entries()) {
    const prompt = briefPrompt(change, i + 1, asked.length, width);
    const hashes = changeHashes(change);
    terminal.write(prompt);
    const choice = await askChoice(terminal, [
      { value: 'approve', label: 'Approve', detail: 'the agent may derive the spec and build it' },
      { value: 'skip', label: 'Skip', detail: 'nothing is recorded for this change' },
    ]);
    if (choice === null) {
      return refuse(
        `No approval recorded for any change: no choice was made for "${change.id}"`,
        ownerNext('openintend approve --all, answering for each change'),
      );
    }
    shown.push({ change, n: i + 1, hashes, prompt, approve: choice === 'approve' });
  }

  // Every change answered "approve" must be as it was shown, or nothing is recorded.
  const chosen = shown.filter((s) => s.approve);
  const current = chosen.map((s) => ({ ...s, current: loadChange(root, s.change.id) }));
  for (const s of current) {
    const c = s.current;
    const same =
      c.flow === 2 &&
      !flowGates(c, changeHashes(c), []).intent.open &&
      JSON.stringify(changeHashes(c)) === JSON.stringify(s.hashes) &&
      briefPrompt(c, s.n, asked.length, width) === s.prompt;
    if (!same) {
      return refuse(
        `No approval recorded for any change: "${c.id}" was edited while you were asked; run "openintend approve --all" again`,
        ownerNext('openintend approve --all'),
      );
    }
  }

  const before = step.watch(current.map((s) => changeFolder(s.change.id)));
  const now = opts.now ?? new Date();
  const lines: string[] = [];
  const approvals: Array<{ change: Change; by: string; at: string }> = [];
  for (const s of shown) {
    if (!s.approve) {
      lines.push(`${s.change.id}: skipped, nothing recorded`);
      continue;
    }
    const approval = recordIntentApproval(loadChange(root, s.change.id), name, now, s.hashes);
    approvals.push({ change: s.change, by: approval.by, at: approval.at });
    lines.push(`${s.change.id} intent: approved by ${approval.by} at ${approval.at}`);
  }
  const ids = chosen.map((s) => s.change.id);
  const published =
    ids.length === 0
      ? []
      : step.finish({
          step: 'approve',
          changes: ids,
          before,
          madeOn: current.flatMap((s) => [`${changeFolder(s.change.id)}/intents`, changeYaml(s.change.id), ...canonicalFolders(s.current)]),
          branch: 'approve-all',
          opens: ids.map(changeFolder),
          subject: `change: approve ${ids.length} intents`,
          body: prBody(
            `The owner's approval of the intent of:\n\n${ids.map((id) => `- \`${id}\``).join('\n')}`,
            'openintend approve --all',
          ),
        });
  // `approved` fires once per change approved, after every approval is recorded and published.
  const fired: Fired[] = approvals.map((a) =>
    fireEvent(root, 'approved', { change: a.change.id, risk: a.change.risk, at: a.at }, { steps: ['intent'], by: a.by }),
  );
  return { exitCode: 0, stdout: [...lines, ...skipped.map((l) => l.trim()), ...published].join('\n'), stderr: withWarnings('', fired) };
}

/**
 * Record a person's approval of every intent that waits for one. Refuses without an
 * interactive terminal before doing anything else.
 */
export async function runApproveAll(opts: ApproveAllOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = refused;
  try {
    if (!terminal.isTTY) throw new UsageError(`approve --all ${NEEDS_TERMINAL}`, terminalHint('openintend approve --all'));
    return await approveAll(requireProjectRoot(opts.cwd), opts, refuse);
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}

/**
 * Record a person's approval. Refuses without an interactive terminal before
 * doing anything else; there is no way around that check.
 */
export async function runApprove(opts: ApproveOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = refused;
  try {
    if (!terminal.isTTY) throw new UsageError(`approve ${NEEDS_TERMINAL}`, terminalHint(`openintend approve ${opts.change}`));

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
              ownerNext(`openintend fidelity ${change.id} --review, once the agent has filled fidelity.md`),
            );
      }
    }

    const blocker = approvalBlocker(change, digests, steps[0]);
    if (blocker) return refuse(blocker.reason, blocker.hint);

    const step = new OwnerStep(change.root, opts.publish);
    const wait = step.waitFor([changeYaml(change.id)], `openintend approve ${change.id}${named ? ` ${named}` : ''}`);
    if (wait) return refuse(`${change.id}: ${wait}`, waitHint(`openintend approve ${change.id}${named ? ` ${named}` : ''}`));

    const what = describe(steps);
    terminal.write(`Approving ${what} of "${change.id}". This approval covers:\n`);
    for (const step of steps) for (const item of covered(change, step)) terminal.write(`  - ${item}\n`);

    const name = await askName(terminal, opts.defaultName?.() ?? null);
    if (name === null) return refuse('No approval recorded: the reviewer name is empty', ownerNext(`openintend approve ${change.id}, giving a name`));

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
    if (!confirmed) return refuse('No approval recorded: not confirmed', ownerNext(`openintend approve ${change.id} again, when the steps should be approved`));

    const now = opts.now ?? new Date();
    const before = step.watch([changeFolder(change.id)]);
    const recorded = steps.map((s) => recordApproval(change, s, name, now));
    const base = changeFolder(change.id);
    const madeOn = [`${base}/intents`, `${base}/design.md`, `${base}/tasks.md`, changeYaml(change.id), ...canonicalFolders(change)];
    if (steps.includes('fidelity') || steps.includes('archive')) madeOn.push(`${base}/fidelity.md`);
    const label = steps.join() === 'intent,design,tasks' ? 'plan' : steps.join('-');
    const published = step.finish({
      step: 'approve',
      changes: [change.id],
      before,
      madeOn,
      branch: `${change.id}-${label}`,
      subject: `change: approve ${change.id}`,
      body: prBody(`The owner's approval of ${what} of \`${change.id}\`.`, `openintend approve ${change.id}${named ? ` ${named}` : ''}`),
    });
    const fired = fireEvent(change.root, 'approved', { change: change.id, risk: change.risk, at: recorded[0].at }, { steps, by: name });
    return {
      exitCode: 0,
      stdout: [
        named
          ? `${change.id} ${named}: approved by ${recorded[0].by} at ${recorded[0].at}`
          : `${change.id}: approved ${steps.join(', ')} by ${name} at ${recorded[0].at}`,
        ...published,
      ].join('\n'),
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
