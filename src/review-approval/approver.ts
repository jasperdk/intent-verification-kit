import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { approverKey, countedApprovers, isNamed } from '../approvers.js';
import { writeAtomic } from '../atomic.js';
import { type ApproverRecord, approverRecords, refusalReason } from '../change/approver.js';
import { effectiveRisk } from '../change/capabilities.js';
import { acceptanceDigest, flowGates } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { answerOf, type Change, loadChange } from '../change/load.js';
import { gatePolicy, governingClass, personNeeded } from '../change/policy.js';
import { inZone, zonesOf } from '../guard/zones.js';
import { ownersOf } from '../owners.js';
import { PROJECT_FOLDER, readConfig } from '../project.js';
import { acceptByRule, handsToApprover, intentGateRule, readPolicy } from '../risk-policy.js';
import { readRuns } from '../verify/record.js';
import { approvable, approvalState, sameState } from './job.js';
import { namedChange } from './reviews.js';

/**
 * ai-approver: what the review-approval job records of an approver's reviews. `planApprover`
 * asks GitHub through the function the script hands it (the judge job's read-only token), judges
 * and writes nothing; `applyApprover` records the plan in a checkout of the merge, working each
 * digest out again. No command reaches this module: only the review-approval workflow's script.
 */

/** GitHub asked as the script asks it: a REST path, or `/graphql` with a query. Throws when the request fails. */
export type Api = (method: string, path: string, body?: unknown) => Promise<unknown>;

export interface ApproverInput {
  api: Api;
  /** `owner/name`. */
  repo: string;
  /** The default branch. */
  branch: string;
  /** The merge commit and a checkout of it. */
  merge: { sha: string; dir: string };
  /** The default branch's tip before the merge and a checkout of it: the settings are read there. */
  before: { sha: string; dir: string };
  /** The paths the merge changed against its first parent. */
  changed: string[];
  /** A checkout of a reviewed commit, or null when it cannot be had. */
  checkout: (commit: string) => string | null;
}

/** One answer to record: the change and the entry of its `approver:`. */
export interface PlannedApprover extends ApproverRecord {
  change: string;
}

export interface ApproverPlan {
  records: PlannedApprover[];
  /** Why something was not recorded, one line each. */
  reasons: string[];
  /** The changes an approver's yes named that are not recorded. */
  unrecorded: string[];
}

/** The account the repository's workflows act as: never an approver. */
const WORKFLOW_ACCOUNT = 'github-actions';
const PAGE_LIMIT = 200;

interface Account {
  login: string;
  id: number | null;
  /** `Bot` for an app's account, as GitHub names it. */
  kind: string | null;
}

interface Review {
  id: number;
  url: string;
  state: string;
  commit: string;
  submittedAt: string;
  body: string;
  edited: boolean;
  author: Account;
}

interface Pull {
  number: number;
  url: string;
  state: string;
  merged: boolean;
  mergedAt: string | null;
  closedAt: string | null;
  base: string;
  mergeCommit: string | null;
  author: Account;
  files: string[];
  /** The list of files, or of reviews, has more than GitHub gave. */
  cut: boolean;
  reviews: Review[];
}

const PULLS = `query($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(first: 50, after: $after, orderBy: { field: CREATED_AT, direction: DESC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number url state merged mergedAt closedAt baseRefName
        mergeCommit { oid }
        author { login __typename ... on Bot { databaseId } ... on User { databaseId } }
        files(first: 100) { pageInfo { hasNextPage } nodes { path } }
        reviews(first: 100) {
          pageInfo { hasNextPage }
          nodes {
            databaseId url state submittedAt lastEditedAt body
            author { login __typename ... on Bot { databaseId } ... on User { databaseId } }
            editor { login }
            commit { oid }
          }
        }
      }
    }
  }
}`;

type Json = Record<string, unknown>;
const map = (value: unknown): Json => (value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const id = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null);
const first = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause)).split('\n')[0];
const time = (at: string | null): number => (at === null ? Number.NaN : Date.parse(at));

const accountOf = (value: unknown): Account => {
  const a = map(value);
  return { login: text(a.login), id: id(a.databaseId), kind: text(a.__typename) || null };
};

/** Every pull request of the repository as GitHub gives them, or why they cannot all be had. */
async function pullsOf(api: Api, repo: string): Promise<Pull[] | { unknown: string }> {
  const [owner, name] = repo.split('/');
  const pulls: Pull[] = [];
  let after: string | null = null;
  for (let page = 0; ; page += 1) {
    if (page >= PAGE_LIMIT) return { unknown: `could not find out every pull request of the repository: GitHub cut short the list after ${PAGE_LIMIT} pages` };
    let answer: Json;
    try {
      answer = map(await api('POST', '/graphql', { query: PULLS, variables: { owner, name, after } }));
    } catch (cause) {
      return { unknown: `could not find out the pull requests of the repository: GitHub could not be asked (${first(cause)})` };
    }
    if (list(answer.errors).length > 0) return { unknown: `could not find out the pull requests of the repository: ${text(map(list(answer.errors)[0]).message) || 'GitHub answered with an error'}` };
    const connection = map(map(map(answer.data).repository).pullRequests);
    const nodes = list(connection.nodes);
    if (connection.nodes === undefined) return { unknown: 'could not find out the pull requests of the repository: GitHub gave no list' };
    for (const node of nodes) {
      const n = map(node);
      const files = map(n.files);
      const reviews = map(n.reviews);
      pulls.push({
        number: Number(n.number),
        url: text(n.url),
        state: text(n.state),
        merged: n.merged === true,
        mergedAt: text(n.mergedAt) || null,
        closedAt: text(n.closedAt) || null,
        base: text(n.baseRefName),
        mergeCommit: text(map(n.mergeCommit).oid) || null,
        author: accountOf(n.author),
        files: list(files.nodes).map((f) => text(map(f).path)),
        cut: map(files.pageInfo).hasNextPage === true || map(reviews.pageInfo).hasNextPage === true,
        reviews: list(reviews.nodes).map((r) => {
          const review = map(r);
          return {
            id: Number(review.databaseId),
            url: text(review.url),
            state: text(review.state),
            commit: text(map(review.commit).oid),
            submittedAt: text(review.submittedAt),
            body: text(review.body),
            edited: review.lastEditedAt !== null && review.lastEditedAt !== undefined ? true : review.editor !== null && review.editor !== undefined,
            author: accountOf(review.author),
          };
        }),
      });
    }
    const info = map(connection.pageInfo);
    if (info.hasNextPage !== true) return pulls;
    const more = text(info.endCursor);
    // A page that says there is more and gives nothing to go on with: the list is cut short.
    if (more === '' || nodes.length === 0) return { unknown: 'could not find out every pull request of the repository: GitHub cut short the list' };
    after = more;
  }
}

/** A REST list read to its end, 100 at a time; a list longer than `limit` is not known. */
async function restList(api: Api, path: string, limit: number): Promise<unknown[] | { unknown: string }> {
  const all: unknown[] = [];
  for (let page = 1; ; page += 1) {
    let answer: unknown;
    try {
      answer = await api('GET', `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    } catch (cause) {
      return { unknown: `GitHub could not be asked (${first(cause)})` };
    }
    if (!Array.isArray(answer)) return { unknown: 'GitHub gave no list' };
    all.push(...answer);
    if (answer.length < 100) return all;
    if (all.length >= limit) return { unknown: 'GitHub cut short the list' };
  }
}

/** A refusal's first line: `Refuse intent: <id>` or `Refuse acceptance: <id>`. */
const REFUSES = /^refuse (intent|acceptance):\s*([a-z0-9][a-z0-9._-]*?)\s*\.?$/i;
/** An acceptance's first line: `Accept change: <id>`. */
const ACCEPTS = /^accept change:\s*([a-z0-9][a-z0-9._-]*?)\s*\.?$/i;
const firstLine = (body: string): string => (body.split(/\r?\n/).find((l) => l.trim() !== '') ?? '').replace(/[*`]/g, '').replace(/^_+|_+$/g, '').trim();

type Step = 'intent' | 'accept';

/** What a review names on its first line: a yes or a refusal of a step of a change, or nothing. */
export function namedStep(body: string): { step: Step; change: string; refuses: boolean } | null {
  const line = firstLine(body);
  const refused = REFUSES.exec(line);
  if (refused) return { step: refused[1].toLowerCase() === 'intent' ? 'intent' : 'accept', change: refused[2], refuses: true };
  const accepted = ACCEPTS.exec(line);
  if (accepted) return { step: 'accept', change: accepted[1], refuses: false };
  const approved = namedChange(body);
  return approved === null ? null : { step: 'intent', change: approved, refuses: false };
}

/** A refusal's reason: the review's text, without the line that names the step. */
function reasonOf(body: string): string {
  const lines = body.split(/\r?\n/);
  const at = lines.findIndex((l) => l.trim() !== '');
  const rest = at >= 0 && REFUSES.test(firstLine(lines[at])) ? lines.slice(at + 1) : lines;
  return rest.join('\n').trim() || 'no reason given';
}

const touches = (pull: Pull, change: string) => pull.cut || pull.files.some((path) => path.startsWith(`${PROJECT_FOLDER}/changes/${change}/`));

/** Load a change of the merge with its policy read where the settings are: the default branch before the merge. */
function changeAt(dir: string, change: string, before: string): Change | string {
  try {
    return { ...loadChange(dir, change), policyFrom: [before], checkoutConfigFrom: dir };
  } catch (cause) {
    return first(cause);
  }
}

/** The latest review of a login at or before `until` that approves or asks for changes, and whether a later one was dismissed. */
function counted(reviews: Review[], login: string, until: number): { review: Review; dismissedAfter: Review | undefined } | null {
  const mine = reviews.filter((r) => approverKey(r.author.login) === approverKey(login) && !Number.isNaN(time(r.submittedAt)) && time(r.submittedAt) <= until);
  const latest = mine
    .filter((r) => r.state === 'APPROVED' || r.state === 'CHANGES_REQUESTED')
    .reduce<Review | undefined>((best, r) => (best === undefined || time(r.submittedAt) >= time(best.submittedAt) ? r : best), undefined);
  if (latest === undefined) return null;
  return { review: latest, dismissedAfter: mine.find((r) => r.state === 'DISMISSED' && time(r.submittedAt) > time(latest.submittedAt)) };
}

/** What to record of the approvers' reviews for a merge, and why anything is not recorded. */
export async function planApprover(input: ApproverInput): Promise<ApproverPlan> {
  const plan: ApproverPlan = { records: [], reasons: [], unrecorded: [] };
  let config: Record<string, unknown>;
  try {
    config = readConfig(input.before.dir);
  } catch {
    return plan;
  }
  const policy = readPolicy(config.risk).policy;
  // Off unless the default branch hands a step to the approver: nothing is asked and nothing is said.
  if (!handsToApprover(policy)) return plan;
  const owners = ownersOf(config).names;
  const approvers = countedApprovers(config);
  if (owners.length === 0 || approvers.length === 0) {
    plan.reasons.push('the default branch before the merge does not name both owners and approvers, so no step is the approver\'s');
    return plan;
  }

  const pulls = await pullsOf(input.api, input.repo);
  if ('unknown' in pulls) {
    plan.reasons.push(`${pulls.unknown}: nothing is recorded`);
    return plan;
  }
  const isApprover = (login: string) => isNamed(approvers, login);
  const isOwner = (login: string) => owners.some((o) => approverKey(o) === approverKey(login));

  // Who an approver is, asked once per login: its account, its kind, and what it did in the repository.
  const standing = new Map<string, Promise<{ id: number } | { no: string }>>();
  const standingOf = (login: string, judged: Pull | null) => {
    const key = approverKey(login);
    if (!standing.has(key)) standing.set(key, approverStanding(input, pulls, login, judged));
    return standing.get(key)!;
  };

  const merged = pulls.filter((p) => p.merged && p.mergeCommit === input.merge.sha && p.base === input.branch);
  if (merged.length > 1) plan.reasons.push(`GitHub reports ${merged.length} pull requests merged at ${input.merge.sha.slice(0, 8)}, which cannot be told apart`);
  const judged = merged.length === 1 ? merged[0] : null;

  const add = (record: PlannedApprover) => {
    const at = plan.records.findIndex((r) => r.change === record.change && r.step === record.step);
    // A refusal stands against a yes for the same step.
    if (at >= 0 && plan.records[at].answer === 'refused') return;
    if (at >= 0) plan.records.splice(at, 1);
    plan.records.push(record);
  };
  const recordOf = (change: string, step: Step, answer: 'approved' | 'refused', review: Review, digest: string, reason: string | null): PlannedApprover => ({
    change,
    step,
    answer,
    login: review.author.login,
    account_id: review.author.id ?? 0,
    digest,
    review: { id: review.id, url: review.url, commit: review.commit },
    at: new Date(time(review.submittedAt)).toISOString(),
    reason,
  });

  /** A refusal GitHub shows of a step of a change, on any pull request: an approver's or an owner's, also a dismissed one. */
  const refusalOf = (change: string, step: Step): string | null => {
    for (const pull of pulls) {
      const here = touches(pull, change);
      for (const review of pull.reviews) {
        if (!isApprover(review.author.login) && !isOwner(review.author.login)) continue;
        if (review.state !== 'CHANGES_REQUESTED' && review.state !== 'DISMISSED') continue;
        const named = namedStep(review.body);
        // On a pull request that does not touch the change, only a review that names this step of it refuses it.
        if (!here && !(named !== null && named.refuses && named.change === change && named.step === step)) continue;
        // A review that names another change or another step refuses that one; one that names nothing may refuse this.
        if (named !== null && named.refuses && (named.change !== change || named.step !== step)) continue;
        if (review.state === 'DISMISSED') {
          return `a review of ${review.author.login} on ${pull.url} was dismissed, and GitHub no longer says what it answered: it may be a refusal of the ${stepName(step)} of ${change}, so the step is a person's`;
        }
        return `${review.author.login} asks for changes on ${pull.url}: GitHub shows that refusal of the ${stepName(step)} of ${change}, so the step is a person's`;
      }
    }
    return null;
  };

  // The refusals: the approver's latest counted review of the merged pull request, and of each one closed without a merge.
  const refusing = [...(judged === null ? [] : [judged]), ...pulls.filter((p) => !p.merged && p.state === 'CLOSED')];
  for (const pull of refusing) {
    const until = time(pull.merged ? pull.mergedAt : pull.closedAt);
    if (Number.isNaN(until)) continue;
    for (const login of new Set(pull.reviews.map((r) => r.author.login).filter(isApprover))) {
      const latest = counted(pull.reviews, login, until);
      if (latest === null || latest.review.state !== 'CHANGES_REQUESTED') continue;
      const named = namedStep(latest.review.body);
      const targets: Array<{ change: string; step: Step }> =
        named !== null && named.refuses
          ? [{ change: named.change, step: named.step }]
          : [...new Set(pull.files.map((path) => /^ivk\/changes\/([^/]+)\/intents\//.exec(path)?.[1]).filter((c): c is string => c !== undefined && c !== 'archive'))].map((change) => ({
              change,
              step: 'intent' as const,
            }));
      for (const target of targets) {
        const change = changeAt(input.merge.dir, target.change, input.before.dir);
        // A change the default branch does not hold has nowhere to record it; a later yes is blocked by GitHub's review itself.
        if (typeof change === 'string') continue;
        if (!handed(change, target.step)) continue;
        const held = approverRecords(change).find((r) => r.step === target.step);
        if (held !== undefined && held.answer === 'refused') continue;
        if (latest.review.author.id === null) continue;
        add(recordOf(target.change, target.step, 'refused', latest.review, changeHashes(change).approval, reasonOf(latest.review.body)));
      }
    }
  }

  // The approvals: of the merged pull request only.
  if (judged !== null && judged.mergedAt !== null) {
    const until = time(judged.mergedAt);
    for (const login of new Set(judged.reviews.map((r) => r.author.login).filter(isApprover))) {
      const latest = counted(judged.reviews, login, until);
      if (latest === null || latest.review.state !== 'APPROVED') continue;
      const named = namedStep(latest.review.body);
      if (named === null || named.refuses) {
        plan.reasons.push(`the approval of ${login} (${latest.review.url}) names no change: its first line is not "Approve intent: <change-id>" or "Accept change: <change-id>"`);
        continue;
      }
      const fail = (why: string) => {
        plan.reasons.push(`${named.change}: ${why}`);
        if (!plan.unrecorded.includes(named.change)) plan.unrecorded.push(named.change);
      };
      if (latest.dismissedAfter !== undefined) {
        fail(`a later review of ${login} (${latest.dismissedAfter.url}) was dismissed after its counted review, so nothing counts`);
        continue;
      }
      if (latest.review.edited) {
        fail(`the approval of ${login} (${latest.review.url}) was edited, so it names nothing: the approver gives a new review`);
        continue;
      }
      if (judged.cut) {
        fail(`could not find out every file or review of ${judged.url}: GitHub cut short the list`);
        continue;
      }
      const why = await judgeYes(input, policy, config, judged, latest.review, named.step, named.change, refusalOf, () => standingOf(login, judged));
      if (typeof why === 'string') fail(why);
      else add(recordOf(named.change, named.step, 'approved', latest.review, why.digest, null));
    }
  }
  return plan;
}

const stepName = (step: Step) => (step === 'intent' ? 'intent' : 'acceptance');

/** Whether the default branch before the merge hands a step of a change to the approver. */
function handed(change: Change, step: Step): boolean {
  const source = gatePolicy(change);
  if (step === 'accept') return acceptByRule(source.policy, effectiveRisk(change)) === 'approver';
  return intentGateRule(source.policy, governingClass(change, effectiveRisk(change), source)) === 'approver';
}

/** The digest a yes is recorded with, or why it is not recorded. */
async function judgeYes(
  input: ApproverInput,
  policy: ReturnType<typeof readPolicy>['policy'],
  config: Record<string, unknown>,
  pull: Pull,
  review: Review,
  step: Step,
  id: string,
  refusalOf: (change: string, step: Step) => string | null,
  standing: () => Promise<{ id: number } | { no: string }>,
): Promise<{ digest: string } | string> {
  const change = changeAt(input.merge.dir, id, input.before.dir);
  if (typeof change === 'string') return `it cannot be read at the merge (${change})`;
  const source = gatePolicy(change);
  const risk = effectiveRisk(change);
  if (step === 'intent') {
    const governing = governingClass(change, risk, source);
    if (intentGateRule(policy, governing) !== 'approver') return `risk.${governing}.intent does not hand the intent approval to the approver: it is ${intentGateRule(policy, governing)}'s`;
  } else if (acceptByRule(policy, risk) !== 'approver') {
    return `risk.${risk}.accept_by does not hand the acceptance to the approver: a person accepts`;
  }
  const person = personNeeded(change, source);
  if (person !== null) return `the step stays a person's: ${person}`;
  if (change.decisions.some((d) => answerOf(d.decision) === 'revise-intent')) return "the step stays a person's: a person answered revise-intent on this change";
  if (step === 'accept') {
    const last = change.decisions.reduce<(typeof change.decisions)[number] | undefined>((best, d) => (best === undefined || d.seq > best.seq ? d : best), undefined);
    if (last !== undefined && answerOf(last.decision) === 'fix') return "the step stays a person's: a person answered fix, and only a person says the result is right now";
  }
  // A zone path in the pull request raises the change to high: the raise is the zone's, so the step is a person's.
  if (change.risk !== 'high') {
    const zones = zonesOf(config.force_high).patterns;
    const raised = input.changed.find((path) => inZone(zones, path) !== undefined);
    if (raised !== undefined) return `the pull request changes ${raised}, in the zone "${inZone(zones, raised)}", which raises the change to high: the step stays a person's`;
  }
  // A refusal on record is a person's for good, wherever it was given: no later yes of an approver answers it.
  const held = approverRecords(change).find((r) => r.step === step && r.answer === 'refused');
  if (held !== undefined) return `the ${stepName(step)} of ${id} is on record as ${refusalReason(held)}: the step is a person's, and no later yes of an approver is recorded`;
  const refusal = refusalOf(id, step);
  if (refusal !== null) return refusal;
  const who = await standing();
  if ('no' in who) return who.no;
  if (review.author.id === null) return `could not find out the account of the review ${review.url}`;
  if (review.author.id !== who.id) return `the review ${review.url} is from account id ${review.author.id}, and ${review.author.login} is account id ${who.id} now: another account`;
  // An earlier record of the login from another account: the login changed hands.
  for (const other of openChangesOf(input.merge.dir)) {
    const held = approverRecords(other).find((r) => approverKey(r.login) === approverKey(review.author.login) && r.account_id !== who.id);
    if (held !== undefined) {
      return `${review.author.login} is account id ${who.id} now, and the record of ${other.id} holds account id ${held.account_id} for that login: another account`;
    }
  }

  if (step === 'intent') {
    const intents = `${PROJECT_FOLDER}/changes/${id}/intents/`;
    if (!input.changed.some((path) => path.startsWith(intents))) return `the pull request does not add or change ${intents}, so a review of it does not show the intent: an intent already on the default branch stays a person's`;
    const atMerge = approvable(input.merge.dir, id);
    if ('refused' in atMerge) return `ivk approve would refuse it at the merge: ${atMerge.refused}`;
    const dir = input.checkout(review.commit);
    if (dir === null) return `could not get the reviewed commit ${review.commit.slice(0, 8)} of ${review.url}`;
    const seen = approvalState(dir, id);
    if ('unknown' in seen || !sameState(seen, atMerge)) {
      return `the approver's review was given on other text: the approved files differ at the reviewed commit ${review.commit.slice(0, 8)} of ${review.url} from the merge`;
    }
    return { digest: atMerge.digest };
  }

  const verify = `${PROJECT_FOLDER}/changes/${id}/verify.yaml`;
  if (!input.changed.includes(verify)) return `the pull request does not hold the change's verify run (${verify}), so it is not its closing pull request`;
  const hashes = changeHashes(change);
  const gates = flowGates(change, hashes, readRuns(change.dir), risk);
  if (!gates.intent.open) return `its intent gate is closed at the merge (${gates.intent.reason})`;
  if (gates.accept.open) return 'no acceptance is asked of it at the merge';
  const digest = acceptanceDigest(change, hashes);
  if (digest === null) return 'it has no passing verify run on the files as they are at the merge';
  const dir = input.checkout(review.commit);
  if (dir === null) return `could not get the reviewed commit ${review.commit.slice(0, 8)} of ${review.url}`;
  const reviewed = changeAt(dir, id, input.before.dir);
  const run = (c: Change) => {
    const runs = readRuns(c.dir);
    const last = runs.reduce<(typeof runs)[number] | undefined>((best, r) => (best === undefined || r.n > best.n ? r : best), undefined);
    return last === undefined ? null : `${last.n} ${last.at}`;
  };
  if (typeof reviewed === 'string' || acceptanceDigest(reviewed) !== digest || run(reviewed) !== run(change)) {
    return `the verify run or the result changed between the reviewed commit ${review.commit.slice(0, 8)} of ${review.url} and the merge`;
  }
  return { digest };
}

function openChangesOf(root: string): Change[] {
  let names: string[];
  try {
    names = readdirSyncSafe(join(root, PROJECT_FOLDER, 'changes'));
  } catch {
    return [];
  }
  return names.flatMap((name) => {
    try {
      return name === 'archive' ? [] : [loadChange(root, name)];
    } catch {
      return [];
    }
  });
}

const readdirSyncSafe = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

/**
 * Whether a named approver may answer: GitHub reports its account as an app's, it is not the
 * account the workflows act as, and it did nothing else in the repository. Not knowing is no.
 */
async function approverStanding(input: ApproverInput, pulls: Pull[], login: string, judged: Pull | null): Promise<{ id: number } | { no: string }> {
  if (approverKey(login) === WORKFLOW_ACCOUNT) return { no: `${login} is the account the repository's workflows act as, which is never an approver` };
  let user: Json;
  try {
    user = map(await input.api('GET', `/users/${encodeURIComponent(login)}`));
  } catch (cause) {
    return { no: `could not find out the account of ${login}: GitHub could not be asked (${first(cause)})` };
  }
  const account = id(user.id);
  if (account === null) return { no: `could not find out the account of ${login}: GitHub gave no account id` };
  const kind = text(user.type);
  if (kind === '') return { no: `could not find out the kind of account ${login} is: GitHub does not say` };
  if (kind !== 'Bot') return { no: `${login} is no app: GitHub reports the account as ${kind}, and an approver is an app's account` };
  const mine = (a: Account) => (a.id !== null ? a.id === account : approverKey(a.login) === approverKey(login));
  const opened = pulls.find((p) => mine(p.author));
  if (opened !== undefined) return { no: `${login} opened ${opened.url}, and an approver does nothing else in the repository` };
  const pushes = await restList(input.api, `/repos/${input.repo}/activity?actor=${encodeURIComponent(login)}`, 100);
  if ('unknown' in pushes) return { no: `could not find out whether ${login} pushed to the repository: ${pushes.unknown}` };
  if (pushes.length > 0) return { no: `${login} pushed to the repository (${text(map(pushes[0]).ref) || 'a branch'}), and an approver does nothing else in it` };
  let commits: unknown;
  try {
    commits = await input.api('GET', `/repos/${input.repo}/commits?author=${encodeURIComponent(login)}&per_page=1`);
  } catch (cause) {
    return { no: `could not find out whether ${login} authored a commit in the repository: GitHub could not be asked (${first(cause)})` };
  }
  if (!Array.isArray(commits)) return { no: `could not find out whether ${login} authored a commit in the repository: GitHub gave no list` };
  if (commits.length > 0) return { no: `${login} authored a commit in the repository (${text(map(commits[0]).html_url) || 'on the default branch'}), and an approver does nothing else in it` };
  // The commits of the pull request it reviewed: GitHub names the account of each author.
  if (judged !== null) {
    const authored = await restList(input.api, `/repos/${input.repo}/pulls/${judged.number}/commits`, 250);
    if ('unknown' in authored) return { no: `could not find out who authored the commits of ${judged.url}: ${authored.unknown}` };
    const own = authored.find((commit) => {
      const author = map(map(commit).author);
      return id(author.id) === account || (text(author.login) !== '' && approverKey(text(author.login)) === approverKey(login));
    });
    if (own !== undefined) return { no: `${login} authored a commit of ${judged.url}, and an approver does nothing else in the repository` };
  }
  return { id: account };
}

/**
 * Record the plan's answers in the checkout at `root` (the merge). Each change is loaded again; a
 * yes is recorded only when its digest is the one the files give now. The entry replaces the
 * step's entry under `approver:`; no other key of `change.yaml` is touched.
 */
export function applyApprover(root: string, plan: Pick<ApproverPlan, 'records'>): { recorded: string[]; reasons: string[] } {
  const recorded: string[] = [];
  const reasons: string[] = [];
  for (const { change: id, ...record } of plan.records) {
    let change: Change;
    try {
      change = loadChange(root, id);
    } catch (cause) {
      reasons.push(`${id}: it cannot be read (${first(cause)})`);
      continue;
    }
    if (record.answer === 'approved') {
      const now = record.step === 'intent' ? changeHashes(change).approval : acceptanceDigest(change);
      if (now !== record.digest) {
        reasons.push(`${id}: its files are not those the plan was made on`);
        continue;
      }
    }
    // A refusal on record stands: a yes is never written over it, whatever the plan says.
    const held = approverRecords(change).find((r) => r.step === record.step);
    if (record.answer === 'approved' && held !== undefined && held.answer === 'refused') {
      reasons.push(`${id}: its ${stepName(record.step)} is on record as ${refusalReason(held)}: the step is a person's`);
      continue;
    }
    const kept = approverRecords(change).filter((r) => r.step !== record.step);
    change.doc.set('approver', [...kept, record]);
    writeAtomic(join(change.dir, 'change.yaml'), change.doc.toString({ lineWidth: 0 }));
    if (!recorded.includes(id)) recorded.push(id);
  }
  return { recorded, reasons };
}
