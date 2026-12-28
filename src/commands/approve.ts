import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { effectiveRisk, EMPTY_WHAT, emptyReason, isEmptyChange, touchedCapabilities } from '../change/capabilities.js';
import { storedRisk } from '../change/merged.js';
import { currentRisk, isCanonical, statementFor } from '../change/risk-statements.js';
import { carriedLines, changedWhileAsked, flowGates, recordIntentApproval } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { Refusal } from '../change/approvals.js';
import { type Fired, fireEvent, withWarnings } from '../events.js';
import { capabilitiesUnder, capabilityFilesIn, type Change, EarlierChangeError, loadChange } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askName, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { sinceApproval } from '../since.js';
import { changedIntents, intentBrief, type IntentItem, intentItems, intentSummary } from '../summary.js';
import { choicesOf, type OwnerPrompt } from '../owner-prompts.js';
import { wrapLines } from '../wrap.js';
import { acceptanceRule } from '../risk-policy.js';
import { gatePolicy } from '../change/policy.js';
import { canonicalFolders, OwnerStep, type PublishOptions, waitLine, WROTE_ONLY } from '../owner-step.js';
import { validateFiles } from './validate.js';
import { readEvents } from '../loop/record.js';
import { describeNoProgress } from '../loop/progress.js';
import { loopState } from '../loop/state.js';
import { EMPTY_STEP, nextStepVerified } from '../status.js';
import { intentFilesOf, openChangeIds, runLine, verifiedInputOf } from './status.js';
import { agentNext, failure, ownerNext, refused, terminalHint, waitHint } from '../hints.js';

/** What comes after the refusal of a change that changes nothing. */
const emptyNext = (id: string) => agentNext(`${EMPTY_STEP} for ${id}, then ivk validate`);

export interface ApproveOptions {
  cwd: string;
  change: string;
  /** `intent`, the one step a person approves; it may be left out. */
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

const changeYaml = (id: string) => `ivk/changes/${id}/change.yaml`;
const changeFolder = (id: string) => `ivk/changes/${id}`;

/** The pull request body of an owner step. */
function prBody(what: string, command: string): string {
  return (
    `${what}\n\nRecorded by \`${command}\` from a person's answers at an interactive terminal, ` +
    `and published by it. ${WROTE_ONLY} Merging it is the owner's.`
  );
}

/** What the approval of a `flow: 2` change covers: `change.yaml` and every file under `intents/`. */
function coveredIntent(change: Change): string[] {
  const base = `ivk/changes/${change.id}`;
  const effective = effectiveRisk(change);
  const facts = [
    `id "${change.id}"`,
    `risk "${change.risk}"`,
    ...(effective !== change.risk ? [`effective risk "${effective}"`] : []),
    ...(change.corrects.length > 0 ? [`corrects ${change.corrects.join(', ')}`] : []),
    ...(change.capabilities.length > 0 ? [`capabilities ${change.capabilities.join(', ')}`] : []),
    ...((change.riskStatements ?? []).length > 0 ? [`risk statements for ${(change.riskStatements ?? []).map((s) => s.capability).join(', ')}`] : []),
  ];
  return [
    `${base}/change.yaml (${facts.join(', ')})`,
    ...capabilitiesUnder(join(change.dir, 'intents')).flatMap((c) =>
      capabilityFilesIn(join(change.dir, 'intents', ...c.split('/'))).map((name) => `${base}/intents/${c}/${name}`),
    ),
  ];
}

/**
 * Every move of a stored risk the change makes, for both prompts: each risk statement with
 * its classes and stated reason, then each existing capability the change's risk raises.
 * Nothing when nothing moves, so such a prompt is as before (stored-risk).
 */
function storedRiskLines(change: Change): string[] {
  const stated = (change.riskStatements ?? []).map((s) => `  ${s.capability}: ${s.from} -> ${s.to}. Stated: ${s.reason}`);
  const raised = touchedCapabilities(change).flatMap((capability) => {
    if (statementFor(change.riskStatements ?? [], capability) || !isCanonical(change.root, capability)) return [];
    const now = currentRisk(change.root, capability);
    const after = storedRisk(change, capability, true);
    return now === after ? [] : [`  ${capability}: ${now} -> ${after}, raised by this change's risk`];
  });
  const lines = [...stated, ...raised];
  return lines.length === 0 ? [] : ['Stored risk:', ...lines, ''];
}

/** The sentence that tells the person what else they will be asked, at the change's effective risk. */
export function askedNext(change: Change): string {
  const rule = acceptanceRule(gatePolicy(change).policy, effectiveRisk(change));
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
  if (maxRounds !== null) {
    lines.push(`The agent may loop for up to ${maxRounds} round${maxRounds === 1 ? '' : 's'} (loop.max_rounds in ${changeYaml(change.id)}).`);
  }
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

/** The edits of other archives an open intent gate is kept by, under a line that says so; none when there are none. */
function keptLines(change: Change): string[] {
  const carried = carriedLines(flowGates(change, changeHashes(change), []).intent);
  if (carried.length === 0) return [];
  return ['The approval is kept: the intent differs from what was approved only by these edits of other archives.', ...carried];
}

/**
 * What the approval of a `flow: 2` change shows before the name and the choice: a
 * summary of every intent the change holds, then the files the approval covers,
 * wrapped to `width`. The width is read once, when the prompt is shown, and the same
 * width is used when the prompt is compared before recording, so a resize is not an edit.
 * A person who is asked again reads last what differs from what they approved before.
 */
export function intentPrompt(change: Change, regrant: boolean, width: number): string {
  return approvalPrompt(change, regrant, width).lines.map((line) => `${line}\n`).join('');
}

/** An outcome or constraint the approval prompt names; `text` is null where it shows only what differs. */
export interface ApprovalItem {
  kind: IntentItem['kind'];
  name: string;
  mark: IntentItem['mark'];
  text: string | null;
}

/** The approval prompt of a change (owner-prompts-json): what `approve <change>` shows and offers. */
export interface ApprovalPrompt extends OwnerPrompt<'approve' | 'no'> {
  prompt: 'approve';
  risk: string;
  effective_risk: string;
  /** The digest the approval records: the hash of the files it covers. */
  digest: string;
  capabilities: Array<{ capability: string; state: 'new' | 'changes'; items: ApprovalItem[] }>;
}

const APPROVE_ANSWERS: ApprovalPrompt['answers'] = [
  { value: 'approve', label: 'Approve', leads_to: 'the agent may derive the spec and build it', reasons: null },
  { value: 'no', label: 'Do not approve', leads_to: 'nothing is recorded', reasons: null },
];

/**
 * The capabilities the prompt shows, with the outcomes and constraints it names: of a new
 * capability every one whole; of an existing one those the change adds, whole, and those
 * it alters, by name (the prompt shows what differs).
 */
function approvalCapabilities(change: Change): ApprovalPrompt['capabilities'] {
  return changedIntents(change).map((m) => {
    const changes = m.exists && !m.oldFormat && m.intent.text !== null && m.intent.canonical !== null;
    const items = m.intent.text === null ? [] : intentItems(m);
    return {
      capability: m.capability,
      // As the prompt names it: an existing capability in the present format "changes the canonical intent", also when its intent cannot be put together.
      state: !m.exists || m.oldFormat ? 'new' : 'changes',
      items: items
        .filter((item) => !changes || item.mark !== '')
        .map((item) => ({
          kind: item.kind,
          name: item.name,
          mark: item.mark,
          text: !changes || item.mark === 'new' ? item.statement : null,
        })),
    };
  });
}

/**
 * The one source of the approval prompt: the lines `approve` prints and compares before
 * recording, the facts they are stated from, and the answers it offers.
 */
export function approvalPrompt(change: Change, regrant: boolean, width: number): ApprovalPrompt {
  const effective = effectiveRisk(change);
  const risk = effective === change.risk ? `risk ${change.risk}` : `risk ${change.risk}, effective ${effective}`;
  const digest = changeHashes(change).approval;
  const lines = [
    `Approving the intent of "${change.id}" (${risk}).`,
    '',
    ...intentSummary(change, width),
    ...storedRiskLines(change),
    'This approval covers:',
    ...coveredIntent(change).map((item) => `  - ${item}`),
    `Digest: ${digest}`,
    ...loopLines(change, regrant),
    askedNext(change),
    ...(regrant ? keptLines(change) : sinceApproval(change)),
  ];
  return {
    prompt: 'approve',
    change: change.id,
    risk: change.risk,
    effective_risk: effective,
    digest,
    capabilities: approvalCapabilities(change),
    lines: wrapLines(lines, width),
    name: true,
    answers: APPROVE_ANSWERS,
  };
}

/**
 * The approval prompt `approve <change>` would show, read without a terminal; a Refusal
 * where `approve` refuses because of the change, or has nothing to approve. Reads only.
 */
export function readApprovalPrompt(root: string, id: string, width: number): ApprovalPrompt {
  const change = loadChange(root, id);
  const regrant = flowGates(change, changeHashes(change), []).intent.open;
  if (regrant && !loopStopped(change)) {
    throw new Refusal([`${change.id}: nothing to approve`, ...keptLines(change)].join('\n'), agentNext(`ivk status ${change.id}`));
  }
  if (isEmptyChange(change)) throw new Refusal(`${emptyReason(change.id)} Nothing is approved.`, emptyNext(change.id));
  return approvalPrompt(change, regrant, width);
}

/** What `approve --all` shows about the change at place `n` of `total` before its choice. */
export function briefPrompt(change: Change, n: number, total: number, width: number): string {
  const effective = effectiveRisk(change);
  const risk = effective === change.risk ? `risk ${change.risk}` : `risk ${change.risk}, effective ${effective}`;
  return [
    '',
    ...wrapLines([`[${n}/${total}] "${change.id}" (${risk})`], width),
    ...intentBrief(change, width),
    ...wrapLines(storedRiskLines(change), width),
    ...wrapLines(sinceApproval(change), width),
    '',
  ].join('\n');
}

/** The one approval of a change, of its intent. */
async function approveIntent(
  change: Change,
  opts: ApproveOptions,
  refuse: (message: string, hint: string) => CommandResult,
): Promise<CommandResult> {
  const { terminal } = opts;
  if (opts.step !== undefined && opts.step !== 'intent') {
    throw new UsageError(
      `"${opts.step}" cannot be approved in this change: only its intent is approved ("ivk approve ${change.id}")`,
      ownerNext(`ivk approve ${change.id}`),
    );
  }
  // The intent gate does not read verify runs, so verify.yaml is not read here.
  const open = (c: Change) => flowGates(c, changeHashes(c), []).intent.open;
  // With the gate open there is something to approve only when the loop is stopped for
  // its budget, a block or no progress: the state as computed, never a recorded stop event.
  const regrant = open(change);
  if (regrant && !loopStopped(change)) {
    // An approval kept by other archives' edits says which, so the owner sees what was carried.
    return { exitCode: 0, stdout: [`${change.id}: nothing to approve`, ...keptLines(change)].join('\n'), stderr: '' };
  }
  // A change that changes nothing would be approved for nothing (first-run).
  if (isEmptyChange(change)) return refuse(`${emptyReason(change.id)} Nothing is approved.`, emptyNext(change.id));

  const step = new OwnerStep(change.root, opts.publish);
  const wait = step.waitFor([changeYaml(change.id)], `ivk approve ${change.id}`);
  if (wait) return refuse(`${change.id}: ${wait}`, waitHint(`ivk approve ${change.id}`));

  // The approval is bound to what is shown here: the hashes and the listed facts.
  const shown = changeHashes(change);
  const width = terminal.width();
  const shownPrompt = approvalPrompt(change, regrant, width);
  const prompt = shownPrompt.lines.map((line) => `${line}\n`).join('');
  terminal.write(prompt);
  // What follows the approval on this project's route, before anything is asked (first-run).
  terminal.write(`${wrapLines([step.afterApproval], width).join('\n')}\n`);

  const name = await askName(terminal, opts.defaultName?.() ?? null);
  const again = ownerNext(`ivk approve ${change.id} again, when the intent should be approved`);
  if (name === null) return refuse('No approval recorded: the reviewer name is empty', ownerNext(`ivk approve ${change.id}, giving a name`));
  const choice = await askChoice(terminal, choicesOf(shownPrompt.answers));
  if (choice === null) return refuse('No approval recorded: no choice was made', again);
  if (choice !== 'approve') return refuse('No approval recorded: not approved', again);

  // Reload, so neither an edit made while the person was asked is approved unseen
  // nor a concurrent edit of change.yaml overwritten by the copy loaded earlier.
  const current = loadChange(change.root, change.id);
  // The stop lines are part of the prompt, so a lift, a round or a run made meanwhile is caught too.
  if (open(current) !== regrant || (regrant && !loopStopped(current)) || intentPrompt(current, regrant, width) !== prompt) {
    return refuse(changedWhileAsked(change.id), ownerNext(`ivk approve ${change.id}`));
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
    body: prBody(`The owner's approval of the intent of \`${change.id}\`.`, `ivk approve ${change.id}`),
  });
  // A publish that failed before the push took the approval back (owner-step-preflight).
  if (step.takenBack) return refuse(published.join('\n'), ownerNext(`ivk approve ${change.id} once that is fixed`));
  // `approved` fires after the approval is recorded and published.
  const fired = fireEvent(change.root, 'approved', { change: change.id, risk: current.risk, at: approval.at }, { steps: ['intent'], by: approval.by });
  return {
    exitCode: 0,
    stdout: [`${change.id} intent: approved by ${approval.by} at ${approval.at}`, ...published, ...step.nextAfterApproval].join('\n'),
    stderr: withWarnings('', fired),
  };
}

/** Why `approve --all` does not ask about a change, or null when it asks; undefined when it is not listed at all. */
function skipReason(root: string, id: string, step: OwnerStep): string | null | undefined {
  const command = `ivk approve ${id}`;
  let change: Change;
  try {
    change = loadChange(root, id);
  } catch (cause) {
    if (cause instanceof EarlierChangeError) return `${cause.reason}; ${cause.wayOn}`;
    if (cause instanceof UsageError) return cause.reason;
    throw cause;
  }
  if (flowGates(change, changeHashes(change), []).intent.open) {
    return loopStopped(change) ? `its loop stopped: "${command}" asks about it` : undefined;
  }
  if (isEmptyChange(change)) return `it changes nothing: ${EMPTY_WHAT}`;
  const { reports, errors } = validateFiles(root, intentFilesOf(change));
  if (errors > 0) {
    const first = reports.flatMap((r) => r.issues.filter((i) => i.level === 'error').map((i) => `${r.path}: ${i.message}`))[0];
    return `its intent does not validate (${first}); fix it, then "ivk validate"`;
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
    wrapLines(
      [`${asked.length} intent(s) wait for your approval. Each is asked about on its own.`, ...skipLines, step.afterApproval, ''],
      width,
    ).join('\n'),
  );
  const name = await askName(terminal, opts.defaultName?.() ?? null);
  if (name === null) {
    return refuse('No approval recorded for any change: the reviewer name is empty', ownerNext('ivk approve --all, giving a name'));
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
        ownerNext('ivk approve --all, answering for each change'),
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
      !flowGates(c, changeHashes(c), []).intent.open &&
      JSON.stringify(changeHashes(c)) === JSON.stringify(s.hashes) &&
      briefPrompt(c, s.n, asked.length, width) === s.prompt;
    if (!same) {
      return refuse(
        `No approval recorded for any change: "${c.id}" was edited while you were asked; run "ivk approve --all" again`,
        ownerNext('ivk approve --all'),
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
            'ivk approve --all',
          ),
        });
  if (step.takenBack) return refuse(published.join('\n'), ownerNext('ivk approve --all once that is fixed'));
  // `approved` fires once per change approved, after every approval is recorded and published.
  const fired: Fired[] = approvals.map((a) =>
    fireEvent(root, 'approved', { change: a.change.id, risk: a.change.risk, at: a.at }, { steps: ['intent'], by: a.by }),
  );
  return {
    exitCode: 0,
    stdout: [...lines, ...skipped.map((l) => l.trim()), ...published, ...step.nextAfterApproval].join('\n'),
    stderr: withWarnings('', fired),
  };
}

/** `approve <change> <change>...`: the named changes, each asked about in full, in the order named. */
export interface ApproveSeveralOptions {
  cwd: string;
  /** The change IDs as named; a name given twice is asked about once. */
  changes: string[];
  terminal: Terminal;
  defaultName?: () => string | null;
  now?: Date;
  publish?: PublishOptions;
}

/** Whether the `intent` gate of a change is open. The gate does not read verify runs. */
const intentOpen = (change: Change) => flowGates(change, changeHashes(change), []).intent.open;

/**
 * Why a run over several named changes cannot ask about this one, with what to do, or
 * null when it can: what `ivk approve <change>` refuses or has nothing to approve for,
 * an intent that does not validate, and a folder the default branch does not hold.
 */
function cannotAsk(root: string, change: Change, step: OwnerStep): string | null {
  const id = change.id;
  const alone = `ivk approve ${id}`;
  const open = intentOpen(change);
  if (open && !loopStopped(change)) return 'nothing to approve: its intent is approved; name the other changes without it';
  if (isEmptyChange(change)) return `it changes nothing: ${EMPTY_WHAT}; ${EMPTY_STEP}, then "ivk validate"`;
  if (!open) {
    const { reports, errors } = validateFiles(root, intentFilesOf(change));
    if (errors > 0) {
      const first = reports.flatMap((r) => r.issues.filter((i) => i.level === 'error').map((i) => `${r.path}: ${i.message}`))[0];
      return `its intent does not validate (${first}); fix it, then "ivk validate"`;
    }
  }
  const pr = step.openPr([changeYaml(id)]);
  if (pr) return waitLine(pr, alone);
  if (step.absentFromDefaultBranch(changeFolder(id))) {
    return `${changeFolder(id)} is not on the default branch: approve it alone with "${alone}", which publishes its files with the approval`;
  }
  return null;
}

/**
 * `approve <change> <change>...` (approve-several): asks about each named change in turn,
 * each with the whole prompt `approve <change>` shows for it alone, the name asked once.
 * Every named change is checked before anything is asked; the approvals are recorded
 * together after the last answer, each as `approve <change>` would record it alone, and
 * published in one pull request. A failure after the answers records nothing for any change.
 */
async function approveSeveral(root: string, opts: ApproveSeveralOptions, refuse: (message: string, hint: string) => CommandResult): Promise<CommandResult> {
  const { terminal } = opts;
  const ids = [...new Set(opts.changes)];
  const again = `ivk approve ${ids.join(' ')}`;

  // A name of no change is a usage error, before anything else is said about the others.
  const named: Change[] = [];
  const earlier: Array<{ id: string; reason: string }> = [];
  const unusable: UsageError[] = [];
  for (const id of ids) {
    try {
      named.push(loadChange(root, id));
    } catch (cause) {
      if (cause instanceof EarlierChangeError) earlier.push({ id, reason: `${cause.reason}; ${cause.wayOn}` });
      else if (cause instanceof UsageError) unusable.push(cause);
      else throw cause;
    }
  }
  if (unusable.length === 1) throw unusable[0];
  if (unusable.length > 1) throw new UsageError(unusable.map((u) => u.reason).join('\n'), unusable[0].hint);

  // Every named change is checked as `approve <change>` would check it alone: one that
  // cannot be asked about stops the run, so the list approved is the list the owner named.
  const step = new OwnerStep(root, opts.publish);
  const stopped = [
    ...earlier,
    ...named.flatMap((change) => {
      const reason = cannotAsk(root, change, step);
      return reason === null ? [] : [{ id: change.id, reason }];
    }),
  ].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  if (stopped.length > 0) {
    return refuse(
      [
        `Nothing was asked or recorded: ${stopped.length} of the ${ids.length} named changes cannot be asked about.`,
        ...stopped.map((s) => `  ${s.id}: ${s.reason}`),
      ].join('\n'),
      ownerNext('ivk approve with the changes that can be asked about, once the list is as you mean it'),
    );
  }

  // The width is read once and used for every prompt and for the comparison before
  // recording, so a resize while the person answers is not an edit.
  const width = terminal.width();
  terminal.write(
    wrapLines([`${named.length} named changes are asked about, each on its own and in full.`, step.afterApproval, ''], width).join('\n'),
  );
  const name = await askName(terminal, opts.defaultName?.() ?? null);
  if (name === null) return refuse('No approval recorded for any change: the reviewer name is empty', ownerNext(`${again}, giving a name`));

  const shown: Array<{ change: Change; regrant: boolean; hashes: ReturnType<typeof changeHashes>; prompt: string; approve: boolean }> = [];
  for (const [i, change] of named.entries()) {
    // The approval is bound to what is shown here: the hashes and the listed facts.
    const regrant = intentOpen(change);
    const hashes = changeHashes(change);
    const prompt = intentPrompt(change, regrant, width);
    terminal.write(`\n[${i + 1}/${named.length}]\n${prompt}`);
    const choice = await askChoice(terminal, [
      { value: 'approve', label: 'Approve', detail: 'the agent may derive the spec and build it' },
      { value: 'no', label: 'Do not approve', detail: 'nothing is recorded for this change' },
    ]);
    if (choice === null) {
      return refuse(`No approval recorded for any change: no choice was made for "${change.id}"`, ownerNext(`${again}, answering for each change`));
    }
    shown.push({ change, regrant, hashes, prompt, approve: choice === 'approve' });
  }
  const chosen = shown.filter((s) => s.approve);
  if (chosen.length === 0) {
    return refuse('No approval recorded: no change was approved', ownerNext(`${again} again, when an intent should be approved`));
  }

  // Every change shown must be as it was shown, its loop too, or nothing is recorded for any.
  const edited = (id: string) =>
    refuse(`No approval recorded for any change: "${id}" was edited while you were asked; run "${again}" again`, ownerNext(again));
  const current = new Map<string, Change>();
  for (const s of shown) {
    let c: Change;
    try {
      c = loadChange(root, s.change.id);
    } catch (cause) {
      if (cause instanceof UsageError) return edited(s.change.id);
      throw cause;
    }
    const now = changeHashes(c);
    const same =
      intentOpen(c) === s.regrant &&
      (!s.regrant || loopStopped(c)) &&
      now.approval === s.hashes.approval &&
      now.base === s.hashes.base &&
      intentPrompt(c, s.regrant, width) === s.prompt;
    if (!same) return edited(c.id);
    current.set(c.id, c);
  }

  const before = step.watch(chosen.map((s) => changeFolder(s.change.id)));
  const at = opts.now ?? new Date();
  const approvals: Array<{ change: Change; by: string; at: string }> = [];
  try {
    for (const s of chosen) {
      const c = current.get(s.change.id)!;
      const approval = recordIntentApproval(c, name, at, s.hashes);
      approvals.push({ change: c, by: approval.by, at: approval.at });
    }
  } catch (cause) {
    // An approval that cannot be recorded takes back the ones recorded before it.
    for (const s of chosen) {
      const was = before.files.get(changeYaml(s.change.id));
      if (was !== undefined) writeFileSync(join(root, ...changeYaml(s.change.id).split('/')), was);
    }
    if (cause instanceof Refusal) return refuse(`No approval recorded for any change: ${cause.reason}`, cause.hint);
    throw cause;
  }

  // Two or more approvals take the branch and the subject of `approve --all`, one those of `approve <change>`.
  const approved = chosen.map((s) => s.change.id);
  const one = approved.length === 1 ? approved[0] : null;
  const published = step.finish({
    step: 'approve',
    changes: approved,
    before,
    madeOn: approved.flatMap((id) => [`${changeFolder(id)}/intents`, changeYaml(id), ...canonicalFolders(current.get(id)!)]),
    branch: one === null ? 'approve-all' : `${one}-intent`,
    subject: one === null ? `change: approve ${approved.length} intents` : `change: approve ${one}`,
    body: prBody(
      one === null
        ? `The owner's approval of the intent of:\n\n${approved.map((id) => `- \`${id}\``).join('\n')}`
        : `The owner's approval of the intent of \`${one}\`.`,
      again,
    ),
    currentOrNothing: true,
  });
  // A publish that failed before the push, or a tip that does not hold what was shown, took every approval back.
  if (step.takenBack) return refuse(published.join('\n'), ownerNext(`${again} once that is fixed`));
  // `approved` fires once per change approved, after every approval is recorded and published.
  const fired: Fired[] = approvals.map((a) =>
    fireEvent(root, 'approved', { change: a.change.id, risk: a.change.risk, at: a.at }, { steps: ['intent'], by: a.by }),
  );
  const lines = shown.map((s) => {
    const a = approvals.find((x) => x.change.id === s.change.id);
    return a ? `${a.change.id} intent: approved by ${a.by} at ${a.at}` : `${s.change.id}: not approved, nothing recorded`;
  });
  return { exitCode: 0, stdout: [...lines, ...published, ...step.nextAfterApproval].join('\n'), stderr: withWarnings('', fired) };
}

/**
 * Record a person's approval of the intent of each of several named changes. Refuses
 * without an interactive terminal before doing anything else.
 */
export async function runApproveSeveral(opts: ApproveSeveralOptions): Promise<CommandResult> {
  const { terminal } = opts;
  try {
    if (!terminal.isTTY) throw new UsageError(`approve ${NEEDS_TERMINAL}`, terminalHint(`ivk approve ${opts.changes.join(' ')}`));
    return await approveSeveral(requireProjectRoot(opts.cwd), opts, refused);
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}

/**
 * Record a person's approval of every intent that waits for one. Refuses without an
 * interactive terminal before doing anything else.
 */
export async function runApproveAll(opts: ApproveAllOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = refused;
  try {
    if (!terminal.isTTY) throw new UsageError(`approve --all ${NEEDS_TERMINAL}`, terminalHint('ivk approve --all'));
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
 * Record a person's approval of a change's intent. Refuses without an interactive
 * terminal before doing anything else; there is no way around that check.
 */
export async function runApprove(opts: ApproveOptions): Promise<CommandResult> {
  const { terminal } = opts;
  try {
    if (!terminal.isTTY) throw new UsageError(`approve ${NEEDS_TERMINAL}`, terminalHint(`ivk approve ${opts.change}`));
    return await approveIntent(loadChange(requireProjectRoot(opts.cwd), opts.change), opts, refused);
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}
