import { approverRefusals, refusalLines } from '../change/approver.js';
import { movedItemsOf } from '../change/moved-items.js';
import { IN_FLIGHT_NONE, type InFlight, inFlight, inFlightLines } from '../change/in-flight.js';
import { rulesLine } from '../rules/display.js';
import { statusLine as readmeLine } from '../readme/render.js';
import { contextsLine } from '../context/display.js';
import { decisionsLine } from '../decision/display.js';
import { itemStatusLine } from '../items/change.js';
import { afterAcceptance, type AfterAcceptance, afterAcceptanceLine, latestAcceptance } from '../change/accepted.js';
import { join } from 'node:path';
import { ledgerFile } from '../archive/publish.js';
import { effectiveRisk, isEmptyChange, mergedCapabilities } from '../change/capabilities.js';
import { type ClassedItem, classifyItems, countClasses } from '../change/classes.js';
import { describeUncovered, uncoveredItems } from '../change/coverage.js';
import { acceptanceAsked, carriedLines, FLOW2_STEPS, approverGateRecords, flowGates, type Gate2, latestRun, policyRecords, reviewNeeded, reviewRows } from '../change/gates.js';
import { acceptanceRule } from '../risk-policy.js';
import { gatePolicy } from '../change/policy.js';
import { changeHashes } from '../change/hashes.js';
import {
  answerOf,
  capabilitiesUnder,
  capabilityFilesIn,
  type Change,
  changesDir,
  EarlierChangeError,
  loadChange,
  openChangeIds,
  readIfExists,
  refuseLinkedChange,
} from '../change/load.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import type { Risk } from '../intent/types.js';
import { asText, type CommandResult, loopNoProgressRounds, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { type Next, nextStepVerified, type QueueState, type VerifiedInput } from '../status.js';
import { isQueued, queuingCommit, readRefusal, readRefusalRecord } from '../archive/queue.js';
import { readEvents } from '../loop/record.js';
import { noProgress, roundsText } from '../loop/progress.js';
import { loopState } from '../loop/state.js';
import { droppedChecks, fewerTests, removedItems } from '../verify/evidence.js';
import { readRuns } from '../verify/record.js';
import { replayOwed } from '../verify/replay-owed.js';
import { itemName, redLabel, redStatus, type RedStatus } from '../verify/red.js';
import { changeFiles } from '../verify/verify.js';
import { validateFiles } from './validate.js';
import { waitingForVerdict, waitingLines } from '../verdicts-waiting.js';

export interface StatusOptions {
  cwd: string;
  change?: string;
  json?: boolean;
  /** The day the overview counts the days a change is in use from; today by default. */
  now?: Date;
}

/** What `status` has read about a change. */
interface ChangeStatus {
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
  /** Queued for the archive job (archive-after-merge), with the refusal it recorded for the current queuing commit. */
  queue: QueueState | null;
  /** Queued changes whose archive waits for this one to be corrected (archive-keeps-main-green). */
  holds: Array<{ id: string; error: string }>;
  /** The other open changes that share a capability or a zone (draft-checks): a list, never a step. */
  inFlight: InFlight[];
  next: Next;
}

/**
 * Whether a change is queued, and the job's refusal when it names the commit that queued it now: an
 * older one is stale. A refusal record that does not read is a UsageError, never "no refusal".
 */
function queueStateOf(change: Change): QueueState | null {
  if (!isQueued(change.dir)) return null;
  const refusal = readRefusalRecord(change.dir);
  const queuedAt = refusal === null ? null : queuingCommit(change.root, change.id);
  return { refusal: refusal !== null && queuedAt !== null && refusal.queued_at === queuedAt ? refusal : null };
}

function queueLines(queue: QueueState | null, id: string): string[] {
  if (queue === null) return [];
  if (queue.refusal === null) return [`Queued: ivk/changes/${id}/queued.yaml; the archive job archives it after the merge`];
  if (queue.refusal.waits_for !== undefined) {
    return [
      `Waits for ${queue.refusal.waits_for} (queued by ${queue.refusal.queued_at.slice(0, 12)}); the change stays queued:`,
      ...queue.refusal.reason.split('\n').map((line) => `  ${line}`),
    ];
  }
  return [`Refused after the merge (queued by ${queue.refusal.queued_at.slice(0, 12)}); the change stays queued:`, ...queue.refusal.reason.split('\n').map((line) => `  ${line}`)];
}

/**
 * Whether a person will be asked to accept a high-risk change, in words. Before
 * there is a spec nothing is settled: the spec decides whether a row is left unchecked.
 */
function reviewLine(change: Change, risk: Risk, hasSpec: boolean): string | null {
  if (!acceptanceAsked(change, risk)) return null;
  const always = acceptanceRule(gatePolicy(change).policy, risk) === 'always';
  const byPolicy = `asked: the risk policy asks at risk "${risk}"`;
  if (!hasSpec) return always ? byPolicy : 'asked only if the spec leaves a row unchecked';
  if (!reviewNeeded(change, risk)) return 'not asked: every row is checked';
  const unchecked = reviewRows(change).filter((row) => row.status === 'unchecked').length;
  if (unchecked > 0) return `asked: ${unchecked} row(s) not shown by any check`;
  const last = change.decisions.reduce<Change['decisions'][number] | undefined>((b, d) => (!b || d.seq > b.seq ? d : b), undefined);
  return last && answerOf(last.decision) === 'fix' ? 'asked: the last acceptance answered fix' : byPolicy;
}

// The one list of open changes is the change module's (linked-change-folders); kept as an export of this module too.
export { openChangeIds };

/** The intent and delta files of a change, as absolute paths. */
export function intentFilesOf(change: Change): string[] {
  const intents = join(change.dir, 'intents');
  return capabilitiesUnder(intents).flatMap((capability) => {
    const folder = join(intents, ...capability.split('/'));
    return capabilityFilesIn(folder).map((name) => join(folder, name));
  });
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

/** The validation errors of a change and the items its delta names that an archive moved. */
function validationOf(change: Change): { validationErrors: number; movedItems: string[] } {
  const { reports, errors } = validateFiles(change.root, changeFiles(change));
  return { validationErrors: errors, movedItems: movedItemsOf(reports, change.id).map(({ issue }) => issue.message) };
}

/**
 * What `status` and `loop` read about a change, the loop of its `loop.yaml`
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
    ...validationOf(change),
    empty: isEmptyChange(change),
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
    queue: queueStateOf(change),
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

/**
 * The queued changes whose archive waits for this change (archive-keeps-main-green): each with
 * the error its archive would cause here, from the refusal the job recorded for its current queuing.
 */
function heldBackBy(change: Change): Array<{ id: string; error: string }> {
  return openChangeIds(change.root)
    .filter((id) => id !== change.id)
    .flatMap((id) => {
      const dir = join(changesDir(change.root), id);
      if (!isQueued(dir)) return [];
      const refusal = readRefusal(dir);
      if (refusal?.waits_for !== change.id) return [];
      if (refusal.queued_at !== queuingCommit(change.root, id)) return [];
      return [{ id, error: refusal.error ?? refusal.reason }];
    });
}

function statusOf(change: Change): ChangeStatus {
  const input = verifiedInputOf(change);
  const queue = input.queue ?? null;
  const holds = heldBackBy(change);
  const own = nextStepVerified(input);
  const next: Next =
    holds.length === 0
      ? own
      : withHeldNote(
          {
            command: `correct ${holds.map((h) => h.error).join('; ')} in a pull request, so that it validates before and after the archive of ${holds.map((h) => h.id).join(', ')}`,
            who: 'implementer',
          },
          own,
        );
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
    queue,
    holds,
    inFlight: inFlight(change.root, change.id),
    next,
  };
}

/** The correction a held-back archive waits for comes first; the change's own step follows it. */
const withHeldNote = (first: Next, own: Next): Next => ({ ...first, note: `then: ${own.command} (${own.who})` });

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

function gate2Json(gate: Gate2) {
  const { open, ...rest } = gate;
  return { open, ...rest };
}

function toJson({ change, input, progress, classes, acceptedFiles, red, queue, holds, inFlight: flying, next }: ChangeStatus) {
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
    queue: queue === null ? null : { queued: true, refusal: queue.refusal },
    ...(holds.length === 0 ? {} : { holds_back: holds }),
    in_flight: flying,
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
 * `Loop: round 2 of 3`, without `of` for a change with no budget; a standing block, a
 * spent budget and a loop without progress are named.
 */
function loopLine({ loop, noProgress: stalled, gates }: VerifiedInput): string {
  const { round, maxRounds, blocked, budgetSpent } = loop;
  const progress = stalled ? `; no progress at ${roundsText(stalled)}: ${stalled.checks.join(', ')}` : '';
  return (
    `Loop: round ${round}${maxRounds === null ? '' : ` of ${maxRounds}`}` +
    // A block waits for a person whatever the risk policy (configurable-gates): said where the policy opened the gate.
    (blocked ? (gates.intent.open && gates.intent.policy !== undefined ? '; blocked, waiting for a person' : '; blocked') : '') +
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

function toHuman({ change, input, effectiveRisk: risk, progress, accept, classes, acceptedFiles, red, queue, holds, inFlight: flying, next }: ChangeStatus): string {
  const effective = risk === change.risk ? '' : `, effective ${risk}`;
  const lines = [`${change.id} (risk ${change.risk}${effective}, flow 2)`];
  for (const step of FLOW2_STEPS) {
    const gate = input.gates[step];
    lines.push(
      gate.open
        ? `  ${step}: open (${gate.note ?? `approved by ${gate.by} at ${gate.at}`})`
        : `  ${step}: closed (${gate.reason})`,
    );
    if (step === 'intent') lines.push(...carriedLines(gate).map((line) => `    ${line}`));
  }
  const contexts = contextsLine(change);
  if (contexts !== null) lines.push(contexts);
  // The decisions where the change applies (decision-records).
  const decisions = decisionsLine(change);
  if (decisions !== null) lines.push(decisions);
  // What the change does with the items it touches (item-states).
  const items = itemStatusLine(change);
  if (items !== null) lines.push(items);
  const rules = rulesLine(change);
  if (rules !== null) lines.push(rules);
  // The project README after a change to its format (project-readme): the next change's agent runs ivk init.
  const readme = readmeLine(change.root);
  if (readme !== null) lines.push(readme);
  lines.push(runLine(input));
  if (accept !== null) lines.push(`Accept: ${accept}`);
  if (acceptedFiles !== null) lines.push(acceptedFilesLine(acceptedFiles));
  if (classes.length > 0) {
    const n = countClasses(classes);
    lines.push(`Classes: ${n.new} new, ${n.baseline} baseline, ${n.regression} regression`);
  }
  const redText = redLine(red);
  if (redText !== null) lines.push(redText);
  // The work in flight beside this change (draft-checks): for the drafter to read; it is never a step.
  lines.push(...(flying.length === 0 ? [IN_FLIGHT_NONE] : inFlightLines(flying)));
  lines.push(loopLine(input));
  if (progress !== null) lines.push(`Tasks done: ${progress.length}`);
  lines.push(...queueLines(queue, change.id));
  for (const held of holds) lines.push(`Holds back the archive of ${held.id}: ${held.error}; its owner corrects it here`);
  lines.push(...nextLines(next));
  return lines.join('\n');
}

/** One line of the list for a change whose change.yaml cannot be used: the owner's step, with why. */
/** The gates of an open change the risk policy opened, as `intent (risk.standard.intent: policy)` (with `, request #12` where one was required); `[]` when none or unreadable. */
/** The gates of a change an approver's recorded review opened, as the overview names them (ai-approver). */
function openedByApprover(change: Change): string[] {
  try {
    return approverGateRecords(change)
      .filter((r) => r.answer === 'approved')
      .map((r) => `${r.step} (${r.login}, ${r.review.url})`);
  } catch {
    return [];
  }
}

function opened(change: Change): string[] {
  try {
    return policyRecords(change).map((r) => `${r.step} (${r.key}: ${r.value}${r.request === undefined ? '' : `, request #${r.request}`})`);
  } catch {
    return [];
  }
}

function unreadable(id: string, error: UsageError) {
  const earlier = error instanceof EarlierChangeError;
  // change.yaml is approved, and rule 2 keeps the implementer out of it: the repair is the owner's.
  const next: Next = {
    command: earlier ? error.wayOn : `repair ivk/changes/${id}/change.yaml, then ivk approve ${id}`,
    who: 'owner',
    note: error.reason,
  };
  return { id, risk: null, state: earlier ? 'earlier workflow' : 'unreadable', next, policy: [] as string[], approver: [] as string[] };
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
      // A change whose change.yaml cannot be read, or of the earlier workflow, is listed as such; it does not hide
      // the others. Any other broken project file still stops the list.
      const all = openChangeIds(root).map((id) => {
        let change: Change;
        try {
          change = loadChange(root, id);
        } catch (cause) {
          if (cause instanceof UsageError) return unreadable(id, cause);
          throw cause;
        }
        const s = statusOf(change);
        return { id, risk: s.change.risk, state: s.change.risk, next: s.next, policy: opened(change), approver: openedByApprover(change) };
      });
      const open =
        all.length === 0
          ? ['No open changes.']
          : all.map((s) => `${s.id}  ${s.state}  ${s.next.who}: ${s.next.command}${s.risk === null ? ` (${s.next.note})` : ''}`);
      // The owner's list ends the human overview only: no next step and no JSON names it (verdict-sitting).
      const waiting = opts.json ? [] : waitingLines(waitingForVerdict(root, opts.now ?? new Date()));
      // The open changes the risk policy opened a gate of, instead of a person (configurable-gates).
      const byPolicy = all.flatMap((s) => (s.policy.length > 0 ? [`  ${s.id}  ${s.policy.join(', ')}`] : []));
      const policyLines = byPolicy.length > 0 ? ['', 'Opened by policy, not by a person:', ...byPolicy] : [];
      // ai-approver: the open changes an approver's recorded review opened a gate of, and those it refused a step of.
      const byApprover = all.flatMap((s) => (s.approver.length > 0 ? [`  ${s.id}  ${s.approver.join(', ')}`] : []));
      const refused = opts.json ? [] : refusalLines(approverRefusals(root));
      const approverLines = [
        ...(byApprover.length > 0 ? ['', 'Opened by an approver, not by a person:', ...byApprover] : []),
        ...(refused.length > 0 ? ['', ...refused] : []),
      ];
      return print(
        { changes: all.map((s) => ({ change: s.id, risk: s.risk, next: nextJson(s.next) })) },
        [...open, ...policyLines, ...approverLines, ...(waiting.length > 0 ? ['', ...waiting] : [])].join('\n'),
      );
    }

    const id = opts.change;
    // A change folder that is a link is no change, archived under that ID or not (linked-change-folders).
    refuseLinkedChange(root, id);
    if (!openChangeIds(root).includes(id)) {
      const entry = findEntry(readLedgerFile(ledgerFile(root)), id);
      if (entry) {
        const date = asText(entry.data.date ?? '');
        return print({ change: id, archived: true, date }, `${id}: archived on ${date}`);
      }
    }
    // Not open and not in the ledger: loadChange reports it as unknown (exit 2).
    const status = statusOf(loadChange(root, id));
    return print(toJson(status), toHuman(status));
  });
}
