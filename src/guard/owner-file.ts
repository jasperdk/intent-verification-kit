import { loginKey } from '../owners.js';
import { ownerFileReviewOf, readConfig } from '../project.js';
import { countedReviews, type ReviewFacts } from '../review-approval/reviews.js';
import { namesInEffect } from './owners.js';

/**
 * owner-file-review: an owner changes the archive job's script through the pull request itself.
 * The guard passes the script only when an owner's counted review approves the pull request at
 * its head commit, a worker login opened it and made every push, nothing else rides along, the
 * base branch did not change the script since the branch started, and the default branch
 * requires a branch to be up to date before it merges. All of it pure: the guard command asks
 * GitHub (`askOwnerFile` in `github.ts`) and hands the answer in.
 */

/** The one owner-only file the route lets through. `.github/workflows/archive.yml` is never on it. */
export const ROUTE_FILE = 'scripts/archive-job.mjs';

/** What GitHub says about a pull request on the route, as the guard needs it. */
export interface FileFacts {
  /** Who opened the pull request. */
  author: string;
  /** Every push to its branch GitHub records: who, when, and the commit it left. */
  pushes: Array<{ actor: string; at: string; after: string }>;
  /** The head commit GitHub names for the pull request. */
  head: string;
  /** Its reviews. */
  reviews: ReviewFacts[];
  /** The branch it goes into, and the repository's default branch. */
  base: string;
  defaultBranch: string;
  /** Whether an active rule on the base branch requires a branch to be up to date before it merges. */
  upToDate: boolean;
}

/** The facts, or why they cannot be had. */
export type FileAsked = FileFacts | { unknown: string };

/** The guard's judgement of a changed script: a pass with its notice, or why the finding stays. */
export type RouteJudgement = { passes: true; notice: string } | { passes: false; why: string; head: string };

/** The route as a project folder sets it: on with the owners, or why it is off. */
function settingIn(root: string): { on: boolean } | { unknown: string } {
  try {
    return { on: ownerFileReviewOf(readConfig(root)) };
  } catch (cause) {
    return { unknown: cause instanceof Error ? cause.message.split('\n')[0] : String(cause) };
  }
}

/** The route as the base branch sets it: on where the commit the branch started from and the tip both say so, and owners are named. */
export function routeOn(base: string, tip?: string): { on: true; owners: string[] } | { on: false; reason: string } {
  for (const side of tip === undefined ? [base] : [base, tip]) {
    const setting = settingIn(side);
    if ('unknown' in setting) return { on: false, reason: `owner_file_review does not read on the base branch (${setting.unknown})` };
    if (!setting.on) return { on: false, reason: 'owner_file_review is off on the base branch' };
  }
  const names = namesInEffect(base, tip);
  if (names.kind === 'unknown') return { on: false, reason: `the owners on the base branch do not read (${names.reason})` };
  if (names.kind === 'none' || names.names.length === 0) return { on: false, reason: 'the base branch names no owners' };
  return { on: true, owners: names.names };
}

export interface RouteInput {
  /** The commit the branch started from, the base branch's tip when it differs, and the pull request: project folders. */
  base: string;
  tip?: string;
  /** Whether the pull request removes the script. */
  removed: boolean;
  /** Whether the base branch's tip holds another script than the commit the branch started from. */
  tipChanged: boolean;
  /** Every path of the repository that differs from the commit the branch started from, the script's own as `route`. */
  changed: string[];
  route: string;
  /** The commit checked out as the pull request. */
  headCommit: string;
  /** The time of the run, in milliseconds: reviews submitted later are not counted. */
  now: number;
}

const short = (sha: string) => sha.slice(0, 8);
const timeOf = (at: string) => Date.parse(at);

/** Why the route cannot take the pull request before GitHub is asked, or null. */
function localReason(input: RouteInput): string | null {
  const setting = routeOn(input.base, input.tip);
  if (!setting.on) return setting.reason;
  if (input.removed) return 'the pull request removes it, and a removal is not on the route';
  const others = input.changed.filter((path) => path !== input.route);
  if (others.length > 0) {
    const shown = others.slice(0, 5).join(', ') + (others.length > 5 ? ` and ${others.length - 5} more` : '');
    return `the pull request also changes ${shown}, and nothing rides along with it: put the other changes in a pull request of their own`;
  }
  if (input.tipChanged) {
    return 'the base branch changed it since the branch started, so the merged file would not be the reviewed one: merge the base branch, then the owner reviews the new head';
  }
  return null;
}

/** Whether GitHub's answer shows an owner's file approval at the head of a worker's pull request. */
export function judgeAsked(owners: string[], asked: FileAsked, headCommit: string, now: number): RouteJudgement {
  const no = (why: string): RouteJudgement => ({ passes: false, why, head: headCommit });
  if ('unknown' in asked) return no(`the guard could not find out who opened, pushed to and reviewed the pull request (${asked.unknown})`);
  const isOwner = (login: string) => owners.some((name) => loginKey(name) === loginKey(login));
  const { author, pushes, head, reviews } = asked;
  if (author === '') return no('who opened the pull request does not read');
  if (pushes.some((p) => p.actor === '' || p.after === '' || Number.isNaN(timeOf(p.at)))) return no("a push's author, commit or time does not read");
  if (reviews.some((r) => r.login === '' || r.state === '' || r.commit === '' || Number.isNaN(timeOf(r.submittedAt)))) {
    return no("a review's author, state, commit or time does not read");
  }
  if (head !== headCommit) return no(`the commit judged is not the pull request's head on GitHub (${head || 'none named'}): the owner reviews the head, and the guard judges it`);
  if (!pushes.some((p) => p.after === head)) return no(`GitHub has no record of a push of ${short(head)}, so it does not show who pushed`);
  if (isOwner(author)) return no(`GitHub says an owner opened the pull request (${author}), and an owner's own pull request never takes the route`);
  const byOwner = pushes.filter((p) => isOwner(p.actor));
  if (byOwner.length > 0) {
    return no(`${byOwner.map((p) => `${p.actor} pushed ${short(p.after)}`).join('; ')}, and a pull request an owner pushed to never takes the route`);
  }
  if (asked.base !== asked.defaultBranch) return no(`the pull request goes into ${asked.base}, not the default branch ${asked.defaultBranch}`);
  if (!asked.upToDate) {
    return no(`GitHub reports no rule on ${asked.base} that requires a branch to be up to date before it merges, so the merged file could differ from the reviewed one`);
  }
  const counted = countedReviews(owners, reviews, now);
  if (!counted.ok) return no(counted.reason);
  const atHead = counted.latest.filter((r) => r.state === 'APPROVED' && r.commit === head);
  if (atHead.length === 0) return no(`no owner's counted review approves the head commit ${head}`);
  const clean = atHead.filter((r) => (r.editor === null && r.editedAt === null) || (r.editor !== null && loginKey(r.editor) === loginKey(r.login)));
  if (clean.length === 0) {
    const edited = atHead[0];
    return no(`the approval of ${edited.login} (${edited.url}) was edited by ${edited.editor ?? 'someone GitHub does not name'}, so it does not count: the owner gives a new review`);
  }
  const review = clean[0];
  return {
    passes: true,
    notice:
      `${ROUTE_FILE}: let through by the approving review of ${review.login}, a named owner (${review.url}), at the head commit ${head} ` +
      `(owner_file_review). GitHub says ${author} opened the pull request and made every push, nothing else changed, and ${asked.base} requires a branch to be up to date.`,
  };
}

/** The judgement of a changed script: the local reasons first, then GitHub, asked only when they hold. */
export function judgeOwnerFile(input: RouteInput, ask: () => FileAsked): RouteJudgement {
  const reason = localReason(input);
  if (reason !== null) return { passes: false, why: reason, head: input.headCommit };
  const setting = routeOn(input.base, input.tip) as { on: true; owners: string[] };
  let asked: FileAsked;
  try {
    asked = ask();
  } catch (cause) {
    asked = { unknown: cause instanceof Error ? cause.message.split('\n')[0] : String(cause) };
  }
  return judgeAsked(setting.owners, asked, input.headCommit, input.now);
}
