import { boundIds, bindingOf, hasDelta } from '../change/binding.js';
import { emptyReason, isEmptyChange } from '../change/capabilities.js';
import { flowGates } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Approval, type Change, loadChange, nextSeq, saveChange } from '../change/load.js';
import { intentFilesOf } from '../commands/status.js';
import { validateFiles } from '../commands/validate.js';
import { ownersIn } from '../owners.js';
import { approveByReviewOf, readConfig } from '../project.js';
import { applyApprover, type ApproverPlan } from './approver.js';
import { countReviews, mergedPull, type PullFacts, type ReviewFacts } from './reviews.js';

/**
 * approve-by-review: the two entry points `scripts/review-approval.mjs` imports from the tool
 * built from the default branch before the merge. `judgeMerge` decides what to record and writes
 * nothing; `applyPlan` records it in a checkout of the merge, checking every fact again. No
 * command reaches this module: only the review-approval workflow runs the script.
 */

export { countReviews, mergedPull, namedChange, type PullFacts, type ReviewFacts } from './reviews.js';
export { type ApproverPlan, type PlannedApprover, planApprover } from './approver.js';

/** What `ivk approve` records of a change's files, and so what an approval by review must match. */
export interface ApprovalState {
  digest: string;
  base: string;
  bound?: Record<string, string | null>;
  bound_ids?: Record<string, string>;
}

/** One approval to record: the change, the review it comes from and the state it was given on. */
export interface PlannedApproval extends ApprovalState {
  change: string;
  by: string;
  at: string;
  review_id: number;
  review_url: string;
  reviewed_commit: string;
}

export interface Plan {
  merge: string;
  before: string;
  records: PlannedApproval[];
  /** Why something was not recorded, one line each. */
  reasons: string[];
  /** The changes an owner's counted review named that are not recorded. */
  unrecorded: string[];
  /** What to record of an approver's reviews (ai-approver); absent in a plan of a script that does not ask. */
  approver?: ApproverPlan;
}

/** The route as the checkout of the default branch before the merge sets it. */
export function routeSetting(root: string): { on: true; owners: string[] } | { on: false; reason: string } {
  let on: boolean;
  try {
    on = approveByReviewOf(readConfig(root));
  } catch (cause) {
    return { on: false, reason: `approve_by_review does not read on the default branch before the merge (${cause instanceof Error ? cause.message.split('\n')[0] : String(cause)})` };
  }
  if (!on) return { on: false, reason: 'approve_by_review is off on the default branch before the merge' };
  const owners = ownersIn(root);
  if (owners.set === null) return { on: false, reason: `the owners on the default branch before the merge do not read (${owners.issues[0] ?? ''})` };
  if (owners.names.length === 0) return { on: false, reason: 'the default branch before the merge names no owners that read' };
  return { on: true, owners: owners.names };
}

/** The state of a change in a checkout, as `ivk approve` would record it, or why it cannot be read. */
export function approvalState(root: string, id: string): ApprovalState | { unknown: string } {
  let change: Change;
  try {
    change = loadChange(root, id);
  } catch (cause) {
    return { unknown: cause instanceof Error ? cause.message.split('\n')[0] : String(cause) };
  }
  return stateOf(change);
}

function stateOf(change: Change): ApprovalState {
  const hashes = changeHashes(change);
  if (!hasDelta(change)) return { digest: hashes.approval, base: hashes.base };
  const bound = bindingOf(change);
  return { digest: hashes.approval, base: hashes.base, bound, bound_ids: boundIds(change, bound) };
}

export const sameState = (a: ApprovalState, b: ApprovalState) =>
  a.digest === b.digest &&
  a.base === b.base &&
  JSON.stringify(a.bound ?? null) === JSON.stringify(b.bound ?? null) &&
  JSON.stringify(a.bound_ids ?? null) === JSON.stringify(b.bound_ids ?? null);

/** Why `ivk approve` would refuse to approve the change now, or null. */
function refusal(change: Change): string | null {
  const hashes = changeHashes(change);
  if (change.approvals.some((a) => a.digest === hashes.approval)) return 'it is approved already at that digest';
  if (flowGates(change, hashes, []).intent.open) return 'its intent gate is open already';
  if (isEmptyChange(change)) return emptyReason(change.id);
  const { reports, errors } = validateFiles(change.root, intentFilesOf(change));
  if (errors > 0) {
    const first = reports.flatMap((r) => r.issues.filter((i) => i.level === 'error').map((i) => `${r.path}: ${i.message}`))[0];
    return `its intent does not validate (${first})`;
  }
  return null;
}

/** The state to record for a change in a checkout, or why `ivk approve` would refuse it. */
export function approvable(root: string, id: string): ApprovalState | { refused: string } {
  let change: Change;
  try {
    change = loadChange(root, id);
  } catch (cause) {
    return { refused: cause instanceof Error ? cause.message.split('\n')[0] : String(cause) };
  }
  const why = refusal(change);
  return why === null ? stateOf(change) : { refused: why };
}

export interface MergeInput {
  /** The merge commit and a checkout of it. */
  merge: { sha: string; dir: string };
  /** The default branch's tip before the merge (the merge's first parent) and a checkout of it. */
  before: { sha: string; dir: string };
  branch: string;
  /** The paths the merge changed against its first parent. */
  changed: string[];
  pulls: PullFacts[];
  reviews: ReviewFacts[];
  /** A checkout of a reviewed commit, or null when it cannot be had. */
  checkout: (commit: string) => string | null;
}

/**
 * What to record for a merge (approve-by-review), and why anything is not recorded. Records a
 * change only when the route is on before the merge, the pull request GitHub reports as merged
 * into the default branch at the merge commit adds or changes the change's `intents/`, an owner's
 * counted approval names it, `ivk approve` would approve it at the merge, and its state at the
 * commit of every counted review naming it equals its state at the merge.
 */
export function judgeMerge(input: MergeInput): Plan {
  const plan: Plan = { merge: input.merge.sha, before: input.before.sha, records: [], reasons: [], unrecorded: [] };
  const setting = routeSetting(input.before.dir);
  if (!setting.on) {
    plan.reasons.push(setting.reason);
    return plan;
  }
  const picked = mergedPull(input.pulls, input.merge.sha, input.branch);
  if ('none' in picked) {
    plan.reasons.push(picked.none);
    return plan;
  }
  const { pull } = picked;
  const counted = countReviews(setting.owners, input.reviews, pull.mergedAt!);
  if (!counted.ok) {
    plan.reasons.push(`${pull.url}: ${counted.reason}`);
    return plan;
  }
  plan.reasons.push(...counted.notes.map((note) => `${pull.url}: ${note}`));
  const byChange = new Map<string, ReviewFacts[]>();
  for (const { change, review } of counted.named) byChange.set(change, [...(byChange.get(change) ?? []), review]);
  for (const [id, reviews] of byChange) {
    const why = judgeChange(input, id, reviews);
    if (typeof why === 'string') {
      plan.reasons.push(`${id}: ${why}`);
      plan.unrecorded.push(id);
      continue;
    }
    plan.records.push(why);
  }
  return plan;
}

function judgeChange(input: MergeInput, id: string, reviews: ReviewFacts[]): PlannedApproval | string {
  const intents = `ivk/changes/${id}/intents/`;
  if (!input.changed.some((path) => path.startsWith(intents))) return `the pull request does not add or change ${intents}, so a review of it does not show the intent`;
  const atMerge = approvable(input.merge.dir, id);
  if ('refused' in atMerge) return `ivk approve would refuse it at the merge: ${atMerge.refused}`;
  for (const review of reviews) {
    const dir = input.checkout(review.commit);
    if (dir === null) return `could not get the reviewed commit ${review.commit.slice(0, 8)} of ${review.url}`;
    const seen = approvalState(dir, id);
    if ('unknown' in seen || !sameState(seen, atMerge)) {
      return `the approved text differs at the reviewed commit ${review.commit.slice(0, 8)} of ${review.url} from the merge (its intent files, change.yaml or the canonical intents it amends changed)`;
    }
  }
  const latest = [...reviews].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt)).at(-1)!;
  return {
    change: id,
    by: latest.login,
    at: new Date(Date.parse(latest.submittedAt)).toISOString(),
    review_id: latest.id,
    review_url: latest.url,
    reviewed_commit: latest.commit,
    ...atMerge,
  };
}

/**
 * Record the plan's approvals in the checkout at `root` (the merge). Each change is loaded again
 * and recorded only when `ivk approve` would approve it and its state equals the plan's.
 */
export function applyPlan(root: string, plan: Pick<Plan, 'records' | 'approver'>): { recorded: string[]; reasons: string[] } {
  const recorded: string[] = [];
  const reasons: string[] = [];
  for (const record of plan.records) {
    const now = approvable(root, record.change);
    if ('refused' in now) {
      reasons.push(`${record.change}: ivk approve would refuse it: ${now.refused}`);
      continue;
    }
    if (!sameState(now, record)) {
      reasons.push(`${record.change}: its approved files are not those the plan was made on`);
      continue;
    }
    const change = loadChange(root, record.change);
    const approval: Approval = {
      seq: nextSeq(change),
      step: 'intent',
      by: record.by,
      at: record.at,
      digest: now.digest,
      base: now.base,
      ...(now.bound === undefined ? {} : { bound: now.bound, bound_ids: now.bound_ids }),
      via: 'review',
      review_id: record.review_id,
      review_url: record.review_url,
      reviewed_commit: record.reviewed_commit,
    };
    change.approvals.push(approval);
    saveChange(change);
    recorded.push(record.change);
  }
  // An approver's answers (ai-approver), each checked again against the files in this checkout.
  if (plan.approver !== undefined) {
    const applied = applyApprover(root, plan.approver);
    recorded.push(...applied.recorded.filter((id) => !recorded.includes(id)));
    reasons.push(...applied.reasons);
  }
  return { recorded, reasons };
}
