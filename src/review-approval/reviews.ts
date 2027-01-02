import { loginKey } from '../owners.js';

/**
 * approve-by-review: which reviews of a merged pull request count, and which change each names.
 * Pure: the review-approval script asks GitHub and hands the answers in.
 */

/** A pull request as GitHub lists it for a commit. */
export interface PullFacts {
  number: number;
  url: string;
  /** When GitHub merged it, or null when it was closed without a merge or is open. */
  mergedAt: string | null;
  /** The commit GitHub reports its merge left on the base branch. */
  mergeCommit: string | null;
  /** The branch it was merged into. */
  base: string;
}

/** A review of a pull request, as GitHub gives it. */
export interface ReviewFacts {
  id: number;
  url: string;
  login: string;
  state: string;
  /** The commit the review was given at. */
  commit: string;
  submittedAt: string;
  body: string;
  /** Who last edited the review's text, and when; null when it was never edited. */
  editor: string | null;
  editedAt: string | null;
}

/** The first line of a review whose text names a change: `Approve intent: <change-id>`. */
const NAMED = /^approve intent:\s*(_{0,2})([a-z0-9][a-z0-9._-]*?)\1\s*\.?$/i;
/** Emphasis written with underscores around the whole line, a full stop after it kept. */
const EMPHASIS = /^(_{1,2})(.+)\1(\.?)$/;

/**
 * The change a review names on its first non-empty line, or null. Markdown emphasis and code
 * marks are left out: `*` and backticks anywhere (no id holds one), `_` only as a pair around
 * the line or around the id, since an id may hold underscores and is read as written.
 */
export function namedChange(body: string): string | null {
  const line = body.split(/\r?\n/).find((l) => l.trim() !== '');
  if (line === undefined) return null;
  const text = line.replace(/[*`]/g, '').trim();
  const inner = EMPHASIS.exec(text);
  return NAMED.exec(inner ? (inner[2] + inner[3]).trim() : text)?.[2] ?? null;
}

/** A time GitHub wrote, in milliseconds; NaN when it does not read. */
const time = (at: string | null) => (at === null ? Number.NaN : Date.parse(at));

/** What the reviews of a pull request give: the counted approvals and the change each names, or why nothing counts. */
export type Counted =
  | { ok: true; named: Array<{ change: string; review: ReviewFacts }>; notes: string[] }
  | { ok: false; reason: string };

/**
 * The reviews that count, as approve-by-review counts them: of each login in `owners`, the latest
 * review submitted no later than `until` that approves or asks for changes. Comment, dismissed and
 * pending reviews and reviews of other logins are left out. When any owner's counted review asks
 * for changes, or a later review of that owner was dismissed, nothing counts. `when` ends the
 * reason when no review counts (" before the merge"). Shared with the guard (owner-file-review).
 */
export function countedReviews(
  owners: string[],
  reviews: ReviewFacts[],
  until: number,
  when = '',
): { ok: true; latest: ReviewFacts[] } | { ok: false; reason: string } {
  if (reviews.some((r) => Number.isNaN(time(r.submittedAt)))) return { ok: false, reason: 'the time of a review does not read' };
  const isOwner = (login: string) => owners.some((o) => loginKey(o) === loginKey(login));
  const latest = new Map<string, ReviewFacts>();
  for (const review of reviews) {
    if (!isOwner(review.login) || !['APPROVED', 'CHANGES_REQUESTED'].includes(review.state)) continue;
    if (time(review.submittedAt) > until) continue;
    const key = loginKey(review.login);
    const before = latest.get(key);
    if (before === undefined || time(review.submittedAt) >= time(before.submittedAt)) latest.set(key, review);
  }
  if (latest.size === 0) {
    return { ok: false, reason: `no owner's review counts: no login in owners (${owners.join(', ')}) approved or asked for changes${when}` };
  }
  // A review of the owner after the counted one that was dismissed is someone's act on the owner's
  // later decision (a change request taken back by another login, say): doubt, so nothing counts.
  for (const counted of latest.values()) {
    const dismissed = reviews.find(
      (r) => r.state === 'DISMISSED' && loginKey(r.login) === loginKey(counted.login) && time(r.submittedAt) > time(counted.submittedAt) && time(r.submittedAt) <= until,
    );
    if (dismissed !== undefined) {
      return { ok: false, reason: `a later review of ${counted.login} (${dismissed.url}) was dismissed after their counted review (${counted.url}), so nothing counts: the owner gives a new review` };
    }
  }
  const asking = [...latest.values()].filter((r) => r.state === 'CHANGES_REQUESTED');
  if (asking.length > 0) {
    return { ok: false, reason: `the latest review of ${asking.map((r) => r.login).join(', ')} asks for changes (${asking.map((r) => r.url).join(', ')})` };
  }
  return { ok: true, latest: [...latest.values()] };
}

/**
 * The reviews that count (approve-by-review), at or before the merge (`countedReviews`), and the
 * change each counted approval names. A counted approval whose text was edited at all, by any
 * login and at any time, names nothing.
 */
export function countReviews(owners: string[], reviews: ReviewFacts[], mergedAt: string): Counted {
  const merged = time(mergedAt);
  if (Number.isNaN(merged)) return { ok: false, reason: `the time of the merge does not read (${mergedAt})` };
  const counted = countedReviews(owners, reviews, merged, ' before the merge');
  if (!counted.ok) return counted;
  const named: Array<{ change: string; review: ReviewFacts }> = [];
  const notes: string[] = [];
  for (const review of counted.latest) {
    const change = namedChange(review.body);
    if (change === null) {
      notes.push(`the approval of ${review.login} (${review.url}) names no change: its first line is not "Approve intent: <change-id>"`);
      continue;
    }
    if (review.editedAt !== null || review.editor !== null) {
      // An edit by anyone, the owner's account included, names nothing: through that account an
      // approval that named no change could be edited to name one.
      const editor = review.editor ?? '';
      const edited = time(review.editedAt ?? '');
      const when = !Number.isNaN(edited) && edited > merged ? ' after the merge' : '';
      notes.push(`the approval of ${review.login} (${review.url}) was edited${when} (last by ${editor || 'someone GitHub does not name'}), so it names nothing: give a new approving review instead`);
      continue;
    }
    named.push({ change, review });
  }
  return { ok: true, named, notes };
}

/** The pull request GitHub reports as merged into `branch` at `sha`, none, or why it cannot be told. */
export function mergedPull(pulls: PullFacts[], sha: string, branch: string): { pull: PullFacts } | { none: string } {
  const merged = pulls.filter((p) => p.mergedAt !== null && p.mergeCommit === sha && p.base === branch);
  if (merged.length === 0) return { none: `no pull request was merged into ${branch} at ${sha.slice(0, 8)}` };
  if (merged.length > 1) return { none: `GitHub reports ${merged.length} pull requests merged at ${sha.slice(0, 8)}, which cannot be told apart` };
  return { pull: merged[0] };
}
