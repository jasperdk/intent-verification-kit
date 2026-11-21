import { baseDigest, computeDigests, readDigestInputs } from './digest.js';
import { type Approval, type Change, nextSeq, saveChange, type Step, STEPS } from './load.js';

/** A request the workflow does not allow right now: exit 1. */
export class Refusal extends Error {}

export type GateReason = 'no approval' | 'stale' | 'superseded by reopen';
export type GateStatus = { ok: true; approval: Approval } | { ok: false; reason: GateReason };

export function latestReview(change: Change) {
  return change.reviews.reduce<Change['reviews'][number] | undefined>(
    (latest, review) => (!latest || review.seq > latest.seq ? review : latest),
    undefined,
  );
}

export function isAcceptance(decision: string | undefined): boolean {
  return decision === 'accept' || decision === 'accept-deviation';
}

/**
 * Whether a step's gate is open: the latest approval of the step matches what
 * is on disk now and was recorded after the latest decision to reopen intent.
 */
export function gateStatus(change: Change, digests: Record<Step, string>, step: Step): GateStatus {
  const approval = change.approvals
    .filter((a) => a.step === step)
    .reduce<Approval | undefined>((latest, a) => (!latest || a.seq > latest.seq ? a : latest), undefined);
  if (!approval) return { ok: false, reason: 'no approval' };

  const lastReopen = Math.max(
    0,
    ...change.reviews.filter((r) => r.decision === 'reopen').map((r) => r.seq),
  );
  if (approval.seq < lastReopen) return { ok: false, reason: 'superseded by reopen' };
  if (approval.digest !== digests[step]) return { ok: false, reason: 'stale' };
  return { ok: true, approval };
}

/** Why a step cannot be approved right now, or null if it can. */
export function approvalBlocker(change: Change, digests: Record<Step, string>, step: Step): string | null {
  const index = STEPS.indexOf(step);
  if (index > 0) {
    const previous = STEPS[index - 1];
    const status = gateStatus(change, digests, previous);
    if (!status.ok) {
      return `"${step}" cannot be approved yet: the ${previous} step is not approved (${status.reason})`;
    }
  }
  if (step === 'fidelity' && !isAcceptance(latestReview(change)?.decision)) {
    return '"fidelity" cannot be approved yet: the latest review must accept the work (run "fidelity --review")';
  }
  return null;
}

const PLAN: readonly Step[] = ['intent', 'design', 'tasks'];

/**
 * What `approve <change>` without a step would approve: every part of the plan
 * that is not current, or else the archive once the work is accepted.
 */
export function approvalTargets(change: Change, digests: Record<Step, string>): Step[] {
  const plan = PLAN.filter((step) => !gateStatus(change, digests, step).ok);
  if (plan.length > 0) return plan;
  if (gateStatus(change, digests, 'fidelity').ok && !gateStatus(change, digests, 'archive').ok) {
    return ['archive'];
  }
  return [];
}

/**
 * Record an approval. Internal: the only command that reaches this is
 * `approve`, after its interactive-terminal check.
 */
export function recordApproval(change: Change, step: Step, by: string, now: Date): Approval {
  const reviewer = by.trim();
  if (reviewer === '') throw new Refusal('No approval recorded: the reviewer name is empty');

  const inputs = readDigestInputs(change);
  const digests = computeDigests(inputs);
  const blocker = approvalBlocker(change, digests, step);
  if (blocker) throw new Refusal(blocker);

  const approval: Approval = {
    seq: nextSeq(change),
    step,
    by: reviewer,
    at: now.toISOString(),
    digest: digests[step],
    ...(step === 'archive' ? { base: baseDigest(inputs) } : {}),
  };
  change.approvals.push(approval);
  saveChange(change);
  return approval;
}
