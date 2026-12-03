import { Refusal } from './approvals.js';
import { effectiveRisk } from './capabilities.js';
import { changeHashes, type Hashes } from './hashes.js';
import { type Approval, type Change, nextSeq, saveChange } from './load.js';

/** The gated steps of a `flow: 2` change. */
export const FLOW2_STEPS = ['intent', 'review', 'archive'] as const;
export type Step2 = (typeof FLOW2_STEPS)[number];
export type Gate2 = { open: true; by?: string; at?: string; note?: string } | { open: false; reason: string };

export function isStep2(value: string): value is Step2 {
  return (FLOW2_STEPS as readonly string[]).includes(value);
}

/**
 * One recorded run of `verify` (or of `archive`, which runs the checks itself).
 * Declared here until `src/verify/record.ts` (Task 7) owns it.
 */
export interface VerifyRun {
  n: number;
  at: string;
  by: 'verify' | 'archive';
  intent: string;
  spec: string;
  checks: number;
  passed: number;
  failed: number;
  unchecked: number;
  ok: boolean;
}

const latest = <T extends { seq: number }>(items: T[]): T | undefined =>
  items.reduce<T | undefined>((best, item) => (!best || item.seq > best.seq ? item : best), undefined);

function intentGate(change: Change, hashes: Hashes): Gate2 {
  const approval = latest(change.approvals.filter((a) => a.step === 'intent'));
  if (!approval) return { open: false, reason: 'no approval' };
  const reopens = change.decisions.filter((d) => d.decision === 'reopen').map((d) => d.seq);
  // An approval must come strictly after every reopen; a tied seq does not.
  if (reopens.length > 0 && approval.seq <= Math.max(...reopens)) {
    return { open: false, reason: 'superseded by reopen' };
  }
  if (approval.digest !== hashes.approval) return { open: false, reason: 'stale' };
  if (approval.base !== hashes.base) return { open: false, reason: 'canonical changed' };
  return { open: true, by: approval.by, at: approval.at };
}

function reviewGate(change: Change, hashes: Hashes, intent: Gate2): Gate2 {
  if (effectiveRisk(change) !== 'high') return { open: true, note: 'not asked at this risk' };
  if (!intent.open) return { open: false, reason: 'intent closed' };
  const decision = latest(change.decisions);
  if (!decision) return { open: false, reason: 'no review' };
  if (decision.decision !== 'accept' && decision.decision !== 'accept-deviation') {
    return { open: false, reason: `decided ${decision.decision}` };
  }
  if (decision.intent !== hashes.intent || decision.spec !== hashes.spec) return { open: false, reason: 'stale' };
  return { open: true, by: decision.by, at: decision.at, note: `${decision.decision} by ${decision.by} at ${decision.at}` };
}

function archiveGate(hashes: Hashes, runs: VerifyRun[], before: Gate2[]): Gate2 {
  const closed = before.find((gate) => !gate.open);
  if (closed && !closed.open) return { open: false, reason: closed.reason };
  const run = runs.reduce<VerifyRun | undefined>((best, r) => (!best || r.n > best.n ? r : best), undefined);
  if (!run) return { open: false, reason: 'no verify run' };
  if (!run.ok) return { open: false, reason: 'last verify run failed' };
  if (run.intent !== hashes.intent || run.spec !== hashes.spec) {
    return { open: false, reason: 'verified against other files' };
  }
  return { open: true, at: run.at, note: `verify run ${run.n} passed at ${run.at}` };
}

/**
 * The gates of a `flow: 2` change. `archive` reports the last recorded run;
 * the archive command runs the checks again itself.
 */
export function flowGates(change: Change, hashes: Hashes, runs: VerifyRun[]): Record<Step2, Gate2> {
  const intent = intentGate(change, hashes);
  const review = reviewGate(change, hashes, intent);
  return { intent, review, archive: archiveGate(hashes, runs, [intent, review]) };
}

/** Why an approval is refused when what was shown changed before it was confirmed. */
export function changedWhileAsked(id: string): string {
  return `No approval recorded: the change was edited while you were asked; run "openintend approve ${id}" again`;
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
  if (reviewer === '') throw new Refusal('No approval recorded: the reviewer name is empty');
  if (change.flow !== 2) throw new Refusal(`"${change.id}" is not an intent-first change`);

  const hashes = changeHashes(change);
  if (expected && (expected.approval !== hashes.approval || expected.base !== hashes.base)) {
    throw new Refusal(changedWhileAsked(change.id));
  }
  const approval: Approval = {
    seq: nextSeq(change),
    step: 'intent',
    by: reviewer,
    at: now.toISOString(),
    digest: hashes.approval,
    base: hashes.base,
  };
  change.approvals.push(approval);
  saveChange(change);
  return approval;
}
