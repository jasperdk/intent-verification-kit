import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { writeAtomic } from '../atomic.js';
import { commands, parseSpec } from '../intent/spec-file.js';
import type { Risk } from '../intent/types.js';
import { acceptByRule, acceptanceRule, DEFAULT_POLICY, type AcceptanceRule, setsIntentGateRule } from '../risk-policy.js';
import { readRuns, type VerifyRun } from '../verify/record.js';
import { noReproduction, redStatus } from '../verify/red.js';
import { replayOwed } from '../verify/replay-owed.js';
import { buildRows, type VRow } from '../verify/report.js';
import type { CheckResult } from '../verify/run.js';
import { acceptedStateNow, runFiles, writeAcceptedFiles } from './accepted.js';
import { Refusal } from './approvals.js';
import { acceptanceBinding, type Binding, bindingOf, boundIds, changedSinceAcceptance, earlierRowBinding, hasDelta, movedSinceApproval, supersededSinceApproval, withSuperseded } from './binding.js';
import { effectiveRisk, mergedCapabilities } from './capabilities.js';
import { type CarriedEdit, carriedSince } from './carried.js';
import { changeHashes, type Hashes } from './hashes.js';
import {
  type Approval,
  type Change,
  type Answer,
  ANSWERS,
  answerOf,
  type Decision2,
  isBound,
  nextSeq,
  readIfExists,
  saveChange,
} from './load.js';
import { agentNext, ownerNext } from '../hints.js';
import { movedStatements } from './risk-statements.js';
import { type ApproverRecord, approverAcceptance, approverIntent, approverNote } from './approver.js';
import { gatePolicy, type PolicyRecord, policyIntent, policyNote } from './policy.js';

import { FLOW2_STEPS, isStep2, type Step2 } from './steps.js';

/** The gated steps of a `flow: 2` change: in `steps.ts`, which the CLI reads without the gates. */
export { FLOW2_STEPS, isStep2, type Step2 };
export type Gate2 =
  | {
      open: true;
      by?: string;
      at?: string;
      note?: string;
      /** The intent gate: the other archives' edits it stays open by (carried-edits). */
      carried?: CarriedEdit[];
      /** The gate was opened by the risk policy instead of a person (configurable-gates). */
      policy?: PolicyRecord;
      /** The gate was opened by an approver's recorded review instead of a person (ai-approver). */
      approver?: ApproverRecord;
    }
  | { open: false; reason: string; /** The approver's refusal the gate is closed by (ai-approver). */ refused?: ApproverRecord };

export type { VerifyRun };

const latest = <T extends { seq: number }>(items: T[]): T | undefined =>
  items.reduce<T | undefined>((best, item) => (!best || item.seq > best.seq ? item : best), undefined);

/** True when a person answered `revise-intent` after the latest intent approval, or with none. */
function revisedSinceApproval(change: Change): boolean {
  const approval = latest(change.approvals.filter((a) => a.step === 'intent'));
  // An approval must come strictly after the answer; a tied seq does not, as in personGate.
  return change.decisions.some((d) => answerOf(d.decision) === 'revise-intent' && (approval === undefined || d.seq >= approval.seq));
}

/** The `intent` gate as a person's approval opens it, the policy left out. */
function personGate(change: Change, hashes: Hashes): Gate2 {
  const approval = latest(change.approvals.filter((a) => a.step === 'intent'));
  if (!approval) return { open: false, reason: 'no approval' };
  const revisions = change.decisions.filter((d) => answerOf(d.decision) === 'revise-intent').map((d) => d.seq);
  // An approval must come strictly after every revise-intent; a tied seq does not.
  if (revisions.length > 0 && approval.seq <= Math.max(...revisions)) {
    return { open: false, reason: 'superseded by revise-intent' };
  }
  // Files that differ only by other archives' edits, carried word for word, keep the approval.
  const carried = approval.digest === hashes.approval ? null : carriedSince(change, approval);
  if (approval.digest !== hashes.approval && carried === null) return { open: false, reason: 'stale' };
  // A bound item an archive superseded closes the gate, also under its name and text (item-states-hardening).
  const superseded = hasDelta(change) ? supersededSinceApproval(change, approval) : [];
  // The merge covered every item the approval was bound to that the archives moved.
  if (carried === null && approval.base !== hashes.base) {
    // A delta is bound to its named items only: an unrelated archive leaves it open.
    const moved = movedSinceApproval(change, approval);
    if (moved === null) return { open: false, reason: 'canonical changed' };
    const lines = withSuperseded(moved, superseded);
    if (lines.length > 0) return { open: false, reason: `canonical changed: ${lines.join('; ')}` };
  } else if (superseded.length > 0) {
    return { open: false, reason: `canonical changed: ${superseded.join('; ')}` };
  }
  // The owner decided on the stored risk they saw: a statement whose `from` moved needs them again.
  const movedRisk = movedStatements(change.root, change.riskStatements ?? []);
  if (movedRisk.length > 0) return { open: false, reason: `${STORED_RISK_MOVED}: ${movedRisk.join('; ')}` };
  // An approval by review (approve-by-review) says so, with the review's link.
  const given = approval.via === 'review' ? `approved by ${approval.by} by review ${approval.review_url ?? ''} at ${approval.at}` : null;
  if (carried !== null) {
    const from = [...new Set(carried.map((edit) => edit.from))].join(', ');
    return { open: true, by: approval.by, at: approval.at, note: `${given ?? `approved by ${approval.by} at ${approval.at}`}; kept: carried edits from ${from}`, carried };
  }
  return given === null ? { open: true, by: approval.by, at: approval.at } : { open: true, by: approval.by, at: approval.at, note: given };
}

/**
 * The `intent` gate: open by a person's current approval, or else, where the risk policy on the
 * default branch hands the step over at the change's governing class, by the policy. A person's
 * `revise-intent` answer is not overridden by the policy: one given after the latest approval,
 * or with no approval at all, keeps the gate closed until a person approves. `risk` is the effective risk.
 */
function intentGate(change: Change, hashes: Hashes, risk?: Risk): Gate2 {
  const person = personGate(change, hashes);
  if (person.open || person.reason === 'superseded by revise-intent') return person;
  // Where the class hands the step to the approver, its recorded review opens the gate, or its refusal closes it (ai-approver).
  const approver = approverIntent(change, hashes.approval, risk);
  if (approver !== null) {
    if (revisedSinceApproval(change)) return { open: false, reason: 'superseded by revise-intent' };
    if (!approver.open) return approver.refused === undefined ? { open: false, reason: approver.reason } : { open: false, reason: approver.reason, refused: approver.refused };
    return { open: true, by: approver.record.login, at: approver.record.at, note: approverNote(approver.record), approver: approver.record };
  }
  const policy = policyIntent(change, risk);
  if (policy === null) return person;
  if (revisedSinceApproval(change)) return { open: false, reason: 'superseded by revise-intent' };
  if (!policy.open) return { open: false, reason: policy.reason };
  return { open: true, note: policyNote(policy.record), policy: policy.record };
}

/** The other archives' edits an open intent gate stays open by, one line each, as `status` and `approve` show them. */
export function carriedLines(gate: Gate2): string[] {
  if (!gate.open || gate.carried === undefined) return [];
  return gate.carried.map((e) => `carried from ${e.from}: ${e.capability}: ${e.item}: ${JSON.stringify(e.removed)} → ${JSON.stringify(e.added)}`);
}

/** The start of the intent gate's reason when a stored risk a risk statement names moved. */
export const STORED_RISK_MOVED = 'stored risk moved';

/**
 * Whether a person's approval opens the `intent` gate of a change now, read from its files
 * alone. The policy is left out: `validate` softens issues only for an intent a person settled.
 */
export function intentApproved(change: Change): boolean {
  return personGate(change, changeHashes(change)).open;
}

const accepts = (decision: Decision2): boolean => {
  const answer = answerOf(decision.decision);
  return answer === 'accept' || answer === 'accept-with-gaps';
};

/** The note of an `accept` gate that is open because nobody needs to be asked. */
export const REVIEW_NOT_NEEDED = 'not asked: every row is checked';

/**
 * Whether an acceptance may be asked at all for a change at an effective risk: the
 * project's risk policy (`risk.<class>.acceptance`) is not `never` for it. Today's rule,
 * without a policy: only at `high`.
 */
export function acceptanceAsked(change: Change, risk: Risk = effectiveRisk(change)): boolean {
  return acceptanceRule(gatePolicy(change).policy, risk) !== 'never';
}

/**
 * Whether a person must accept a `flow: 2` change before it is archived, by the
 * acceptance rule of its effective risk: never at `never`; always at `always`; at
 * `when-unchecked` (today's rule at `high`) when a row of its merged intent and spec is
 * unchecked, or the latest acceptance answered `fix` (a person found the result wrong
 * although its checks passed, so only a person can say it is right now). Read from the
 * files, `change.yaml` and `config.yaml` alone; `risk` is the effective risk, computed
 * when omitted.
 */
export function reviewNeeded(change: Change, risk: Risk = effectiveRisk(change)): boolean {
  return neededBy(change, acceptanceRule(gatePolicy(change).policy, risk));
}

/** Whether an acceptance rule asks a person to accept the change now. */
function neededBy(change: Change, rule: AcceptanceRule): boolean {
  if (rule === 'never') return false;
  if (rule === 'always') return true;
  const last = latest(change.decisions);
  if (last && answerOf(last.decision) === 'fix') return true;
  return reviewRows(change).some((row) => row.status === 'unchecked');
}

/**
 * What a decision was made on that changed since, one line each, or `[]`; `null` when it
 * was recorded without what it was made on.
 */
export function changedSinceDecision(change: Change, decision: Decision2): string[] | null {
  if (decision.bound === undefined) return null;
  const rows = reviewRows(change);
  return changedSinceAcceptance(decision.bound, acceptanceBinding(change, rows), earlierRowBinding(change, rows));
}

/**
 * The latest acceptance when it accepts and is current: the one that opens the gate. It
 * is current while what it was made on stands. One recorded without that is bound to the
 * whole merged intent and spec, as it was before acceptances recorded it.
 */
export function acceptingDecision(change: Change, hashes: Hashes): Decision2 | undefined {
  const decision = latest(change.decisions);
  if (!decision || !accepts(decision)) return undefined;
  const changed = changedSinceDecision(change, decision);
  const current = changed === null ? decision.intent === hashes.intent && decision.spec === hashes.spec : changed.length === 0;
  return current ? decision : undefined;
}

/**
 * What an approver's acceptance is bound to (ai-approver): what a person's acceptance is bound
 * to, with the merged hashes of the latest passing verify run made on the files as they are.
 * Null without such a run: there is nothing to accept yet.
 */
export function acceptanceDigest(change: Change, hashes: Hashes = changeHashes(change)): string | null {
  const run = latestRun(readRuns(change.dir));
  if (run === undefined || !run.ok || run.intent !== hashes.intent || run.spec !== hashes.spec) return null;
  const bound = acceptanceBinding(change, reviewRows(change));
  return createHash('sha256').update(JSON.stringify({ bound, run: { intent: run.intent, spec: run.spec } })).digest('hex');
}

/** The approver records the gates of a change are open by, or closed by (a refusal), `intent` first (ai-approver). */
export function approverGateRecords(change: Change, risk?: Risk): ApproverRecord[] {
  const gates = flowGates(change, changeHashes(change), [], risk);
  return [gates.intent, gates.accept].flatMap((gate) => (gate.open ? (gate.approver === undefined ? [] : [gate.approver]) : gate.refused === undefined ? [] : [gate.refused]));
}

/**
 * The record of an `accept` gate the risk policy opened: one today's rules would leave to a
 * person (`DEFAULT_POLICY`) that the policy's acceptance rule does not ask; null otherwise.
 * Only in a project that sets an intent rule: without one every record is as before.
 */
export function policyAcceptance(change: Change, risk: Risk = effectiveRisk(change)): PolicyRecord | null {
  const source = gatePolicy(change);
  if (!setsIntentGateRule(source.policy)) return null;
  const rule = acceptanceRule(source.policy, risk);
  if (neededBy(change, rule) || !neededBy(change, acceptanceRule(DEFAULT_POLICY, risk))) return null;
  // An acceptance a person recorded opens the gate itself.
  if (rule !== 'never' && acceptingDecision(change, changeHashes(change))) return null;
  return { step: 'accept', key: `risk.${risk}.acceptance`, value: rule, commit: source.commit };
}

function reviewGate(change: Change, hashes: Hashes, intent: Gate2, risk: Risk): Gate2 {
  if (!acceptanceAsked(change, risk)) {
    const record = intent.open ? policyAcceptance(change, risk) : null;
    return record === null ? { open: true, note: 'not asked at this risk' } : { open: true, note: policyNote(record), policy: record };
  }
  if (!intent.open) return { open: false, reason: 'intent closed' };
  const accepted = acceptingDecision(change, hashes);
  if (accepted) {
    const answer = answerOf(accepted.decision);
    return { open: true, by: accepted.by, at: accepted.at, note: `${answer} by ${accepted.by} at ${accepted.at}` };
  }
  if (!reviewNeeded(change, risk)) {
    const record = policyAcceptance(change, risk);
    return record === null ? { open: true, note: REVIEW_NOT_NEEDED } : { open: true, note: policyNote(record), policy: record };
  }
  const decision = latest(change.decisions);
  // A person's answer that does not accept stays a person's to change; otherwise the approver may answer (ai-approver).
  if (decision === undefined || accepts(decision)) {
    // The digest reads verify.yaml: only where the step is the approver's, so that a broken one stays the archive gate's.
    const approver = acceptByRule(gatePolicy(change).policy, risk) === 'approver' ? approverAcceptance(change, acceptanceDigest(change, hashes), risk) : null;
    if (approver !== null) {
      if (approver.open) return { open: true, by: approver.record.login, at: approver.record.at, note: approverNote(approver.record), approver: approver.record };
      return approver.refused === undefined ? { open: false, reason: approver.reason } : { open: false, reason: approver.reason, refused: approver.refused };
    }
  }
  if (!decision) return { open: false, reason: 'no acceptance' };
  if (!accepts(decision)) return { open: false, reason: `answered ${answerOf(decision.decision)}` };
  const changed = changedSinceDecision(change, decision);
  return { open: false, reason: changed === null ? 'stale' : `stale: ${changed.join('; ')}` };
}

function archiveGate(change: Change, hashes: Hashes, runs: VerifyRun[], before: Gate2[]): Gate2 {
  const closed = before.find((gate) => !gate.open);
  if (closed && !closed.open) return { open: false, reason: closed.reason };
  const run = latestRun(runs);
  if (!run) return { open: false, reason: 'no verify run' };
  if (!run.ok) return { open: false, reason: 'last verify run failed' };
  if (run.intent !== hashes.intent || run.spec !== hashes.spec) {
    return { open: false, reason: 'verified against other files' };
  }
  // A change bound to red before green: every new item seen red for its present text.
  if (isBound(change)) {
    const red = redStatus(change);
    if (red.missing.length > 0) return { open: false, reason: `no red: ${red.missing.length} new item(s)` };
    if (red.reproduction === 'missing') return { open: false, reason: `no reproduction: ${noReproduction(change.corrects)}` };
  }
  const owed = replayOwed(change, hashes);
  if (owed !== null) return { open: false, reason: owed };
  return { open: true, at: run.at, note: `verify run ${run.n} passed at ${run.at}` };
}

/**
 * The gates of a `flow: 2` change. `archive` reports the last recorded run;
 * the archive command runs the checks again itself. `risk` is the effective risk;
 * omitted, it is `effectiveRisk(change)`. `archive` passes it when a stored risk
 * cannot be read, so nothing reads it.
 */
export function flowGates(change: Change, hashes: Hashes, runs: VerifyRun[], risk?: Risk): Record<Step2, Gate2> {
  const effective = risk ?? effectiveRisk(change);
  const intent = intentGate(change, hashes, effective);
  const accept = reviewGate(change, hashes, intent, effective);
  return { intent, accept, archive: archiveGate(change, hashes, runs, [intent, accept]) };
}

/**
 * The gates the risk policy opened instead of a person, `intent` first (configurable-gates).
 * `risk` is the effective risk, computed when omitted.
 */
export function policyRecords(change: Change, risk?: Risk): PolicyRecord[] {
  const gates = flowGates(change, changeHashes(change), [], risk);
  return [gates.intent, gates.accept].flatMap((gate) => (gate.open && gate.policy !== undefined ? [gate.policy] : []));
}

/**
 * Write the change's policy records under `policy:` in `change.yaml`, replacing the list, and
 * take the key out when there are none. Only `verify` calls this; the approval hash does not read
 * the key, and no person's record is touched.
 */
export function recordPolicy(change: Change): void {
  const records = policyRecords(change);
  if (records.length === 0 && !change.doc.has('policy')) return;
  if (records.length === 0) change.doc.delete('policy');
  else change.doc.set('policy', records);
  // Only this key: approvals and reviews are written as they are.
  writeAtomic(join(change.dir, 'change.yaml'), change.doc.toString({ lineWidth: 0 }));
}

/** Why an approval is refused when what was shown changed before it was confirmed. */
export function changedWhileAsked(id: string): string {
  return `No approval recorded: the change was edited while you were asked; run "ivk approve ${id}" again`;
}

/**
 * Record the approval of a `flow: 2` change's intent. Internal: the only command
 * that reaches this is `approve`, after its interactive-terminal check.
 */
export function recordIntentApproval(
  change: Change,
  by: string,
  now: Date,
  /** The hashes of what the person was shown; the approval is refused if they no longer hold. */
  expected?: Pick<Hashes, 'approval' | 'base'>,
): Approval {
  const reviewer = by.trim();
  if (reviewer === '') {
    throw new Refusal('No approval recorded: the reviewer name is empty', ownerNext(`ivk approve ${change.id}, giving a name`));
  }

  const hashes = changeHashes(change);
  if (expected && (expected.approval !== hashes.approval || expected.base !== hashes.base)) {
    throw new Refusal(changedWhileAsked(change.id), ownerNext(`ivk approve ${change.id}`));
  }
  const approval: Approval = {
    seq: nextSeq(change),
    step: 'intent',
    by: reviewer,
    at: now.toISOString(),
    digest: hashes.approval,
    base: hashes.base,
    ...(hasDelta(change) ? boundRecord(change) : {}),
  };
  change.approvals.push(approval);
  saveChange(change);
  return approval;
}

/**
 * What an intent approval of a change with a delta records of the canonical items: their hashes
 * and the ids of those that have one, `{}` when none has: an absent `bound_ids` marks an approval
 * recorded before it was kept, which alone is judged by name.
 */
function boundRecord(change: Change): Pick<Approval, 'bound' | 'bound_ids'> {
  const bound = bindingOf(change);
  return { bound, bound_ids: boundIds(change, bound) };
}

/** Why the answer `accept` is not available while a row is unchecked; shown by `recordDecision` and the `accept` question. */
export const ACCEPT_NEEDS_CHECKED =
  'every row must be checked to accept: accept-with-gaps is needed, with a reason for the unchecked rows';

/**
 * The rows of a change's merged intent and spec, recomputed from the files rather than
 * read from `fidelity.md`. Meant for a change whose latest run passed on the current
 * hashes: every command then passed, so each row's status follows from the files.
 */
export function reviewRows(change: Change): VRow[] {
  const merged = mergedCapabilities(change);
  const passed = (command: string): CheckResult => ({ command, status: 'passed', exitCode: 0, durationMs: 0, tail: '' });
  const all = merged.flatMap((m) => commands(parseSpec(m.spec.text ?? '')));
  return buildRows(merged, new Map(all.map((command) => [command, passed(command)])));
}

/** The latest of a change's verify runs. Callers pass green runs (`readRuns`): a red run is never the latest. */
export function latestRun(runs: VerifyRun[]): VerifyRun | undefined {
  return runs.reduce<VerifyRun | undefined>((best, r) => (!best || r.n > best.n ? r : best), undefined);
}

/**
 * Why an acceptance cannot be recorded now, or null. The same checks, in the same order,
 * guard the `accept` command before it asks anything and `recordDecision` itself.
 */
export function reviewBlocker(change: Change, hashes: Hashes, runs: VerifyRun[]): { reason: string; hint: string } | null {
  const id = change.id;
  const verify = agentNext(`run ivk verify ${id} until it passes; the acceptance is asked after that`);
  const archive = agentNext(`nothing to accept: once ivk verify ${id} passes, run ivk archive ${id}`);
  const risk = effectiveRisk(change);
  if (!acceptanceAsked(change, risk)) return { reason: `${id}: no acceptance is asked at risk "${risk}"`, hint: archive };
  const intent = intentGate(change, hashes, risk);
  if (!intent.open) {
    return { reason: `${id}: the intent gate is closed (${intent.reason}): run "ivk approve ${id}" first`, hint: ownerNext(`ivk approve ${id}`) };
  }
  const again = `run "ivk verify ${id}" first`;
  const run = latestRun(runs);
  if (!run) return { reason: `${id}: no verify run: ${again}`, hint: verify };
  if (!run.ok) return { reason: `${id}: the last verify run failed: ${again}`, hint: verify };
  if (run.intent !== hashes.intent || run.spec !== hashes.spec) {
    return { reason: `${id}: the last verify run was made against other files: ${again}`, hint: verify };
  }
  const previous = latest(change.decisions);
  if (previous && answerOf(previous.decision) === 'fix') {
    const newer = previous.run !== undefined ? run.n > previous.run : run.at > previous.at;
    if (!newer) return { reason: `${id}: the last acceptance answered fix and no verify run is newer: ${again}`, hint: verify };
  }
  if (!reviewNeeded(change, risk)) return { reason: `${id}: no acceptance is asked: every row is checked`, hint: archive };
  return null;
}

/**
 * Whether a closed `accept` gate only waits for the owner (archive-after-merge): its reason is
 * `no acceptance`, `stale` (or `stale: …`) or `answered fix`, and the owner could record an
 * acceptance now (`reviewBlocker` names nothing; after a `fix` answer that needs a passing run
 * newer than it). Every other reason is a refusal. `ivk archive --queue` and the archive job
 * both ask this.
 */
export function waitsForAcceptance(change: Change, hashes: Hashes, runs: VerifyRun[], reason: string): boolean {
  const waiting = reason === 'no acceptance' || reason === 'stale' || reason.startsWith('stale: ') || reason === 'answered fix';
  return waiting && reviewBlocker(change, hashes, runs) === null;
}

/** What a person was shown when asked to accept. */
export interface ReviewShown {
  intent: string;
  spec: string;
  /** The number of the verify run shown. */
  run: number;
  /** The text of `fidelity.md` as shown; omit to not compare it. */
  fidelity?: string | null;
  /** What the acceptance is made on, as shown; omit to not compare it. */
  bound?: Binding;
}

/** What a person is shown when asked to accept now. `run` is 0 without a verify run. */
export function shownNow(change: Change): Required<ReviewShown> {
  const { intent, spec } = changeHashes(change);
  return {
    intent,
    spec,
    run: latestRun(readRuns(change.dir))?.n ?? 0,
    fidelity: readIfExists(join(change.dir, 'fidelity.md')),
    bound: acceptanceBinding(change, reviewRows(change)),
  };
}

/** Whether what a person was shown is still what is there. */
export function stillShown(change: Change, shown: ReviewShown): boolean {
  const now = shownNow(change);
  return (
    shown.intent === now.intent &&
    shown.spec === now.spec &&
    shown.run === now.run &&
    (shown.fidelity === undefined || shown.fidelity === now.fidelity) &&
    (shown.bound === undefined || JSON.stringify(shown.bound) === JSON.stringify(now.bound))
  );
}

/** Why an acceptance is refused when what was shown changed before it was recorded. */
export function changedWhileReviewed(id: string): string {
  return `No acceptance recorded: the change or its verify runs changed while you were asked; run "ivk accept ${id}" again`;
}

/**
 * Record a person's acceptance of a `flow: 2` change, bound to the current merged
 * intent and spec and to the latest verify run, and keep `fidelity.md` and
 * `verify.yaml` under `reviews/<NN>/`. The record holds the accepted state (the checked
 * state of the files now) and whether it is the state of that run; `reviews/<NN>/files.txt`
 * holds its list of paths and hashes. Internal: the only command that reaches this
 * is `accept`, after its interactive-terminal check. New records carry the current answers.
 */
export function recordDecision(
  change: Change,
  input: { by: string; decision: Answer; reason?: string },
  now: Date,
  /** What the person was shown; the decision is refused if it no longer holds. */
  shown?: ReviewShown,
): Decision2 {
  const by = input.by.trim();
  const reason = input.reason?.trim() ?? '';
  if (by === '') throw new Refusal('No acceptance recorded: the name is empty', ownerNext(`ivk accept ${change.id}, giving a name`));
  if (!(ANSWERS as readonly string[]).includes(input.decision)) {
    throw new Refusal(
      `No acceptance recorded: the answer must be one of ${ANSWERS.join(', ')}`,
      ownerNext(`ivk accept ${change.id}, answering ${ANSWERS.join(', ')}`),
    );
  }
  if (input.decision !== 'accept' && reason === '') {
    throw new Refusal(
      `No acceptance recorded: "${input.decision}" needs a reason`,
      ownerNext(`ivk accept ${change.id}, with a reason for "${input.decision}"`),
    );
  }

  const hashes = changeHashes(change);
  const runs = readRuns(change.dir);
  // What was shown is compared first: a change since then is reported as such.
  if (shown && !stillShown(change, shown)) {
    throw new Refusal(changedWhileReviewed(change.id), ownerNext(`ivk accept ${change.id}`));
  }
  const blocker = reviewBlocker(change, hashes, runs);
  if (blocker) throw new Refusal(`No acceptance recorded: ${blocker.reason}`, blocker.hint);
  const run = latestRun(runs)!;
  if (input.decision === 'accept' && reviewRows(change).some((row) => row.status === 'unchecked')) {
    throw new Refusal(
      `No acceptance recorded: ${ACCEPT_NEEDS_CHECKED}`,
      ownerNext(`ivk accept ${change.id}, answering accept-with-gaps with a reason for the unchecked rows`),
    );
  }

  const accepted = acceptedStateNow(change);
  const decision: Decision2 = {
    seq: nextSeq(change),
    n: change.decisions.length + 1,
    by,
    at: now.toISOString(),
    decision: input.decision,
    ...(reason ? { reason } : {}),
    intent: hashes.intent,
    spec: hashes.spec,
    run: run.n,
    // The accepted state: what the files are as the acceptance is recorded.
    ...(accepted === null ? {} : { state: accepted.state }),
    files: runFiles(accepted?.state ?? null, run),
    // What was read, so that only a change to it asks the person again.
    bound: shownNow(change).bound,
  };
  change.decisions.push(decision);
  saveChange(change);

  const snapshot = join(change.dir, 'reviews', String(decision.n).padStart(2, '0'));
  mkdirSync(snapshot, { recursive: true });
  for (const name of ['fidelity.md', 'verify.yaml']) {
    const source = join(change.dir, name);
    if (existsSync(source)) cpSync(source, join(snapshot, name));
  }
  if (accepted !== null) writeAcceptedFiles(change, decision.n, accepted.files);
  return decision;
}
