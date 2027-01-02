// The change ai-approver (#675): a project that hands a step to an approver, approver records
// written as the recording step writes them, and a fake GitHub that answers what the recording
// step asks about an approver. Everything is written in temporary projects.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDocument } from 'yaml';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { git } from '../archive-after-merge/fixture.js';
import { BEFORE_MERGE, MERGED_AT, OWNER, type RouteRepo, routeRepo, SLUG } from './review-approval.js';

export const APPROVER = 'the-approver[bot]';
export const APPROVER_ID = 9001;
export const OWNER_ID = 1001;
export const BUILDER = 'the-builder[bot]';
export const BUILDER_ID = 7001;

export interface ApproverConfig {
  owners?: string[];
  approvers?: string[];
  /** `risk.<class>.<field>: <value>` lines, as a map of class to fields. */
  risk?: Record<string, Record<string, string>>;
  defaultRisk?: string;
  extra?: string;
}

/** The text of `ivk/config.yaml`: owners, approvers and a risk policy (by default `standard` intents go to the approver). */
export function approverConfig(options: ApproverConfig = {}): string {
  const { owners = [OWNER], approvers = [APPROVER], risk = { standard: { intent: 'approver' } }, defaultRisk = 'standard', extra = '' } = options;
  const list = (key: string, names: string[]) => (names.length === 0 ? '' : `${key}:\n${names.map((n) => `  - ${JSON.stringify(n)}\n`).join('')}`);
  const classes = Object.entries(risk)
    .map(([name, fields]) => `  ${name}:\n${Object.entries(fields).map(([k, v]) => `    ${k}: ${v}\n`).join('')}`)
    .join('');
  return `version: 1\ndefault_risk: ${defaultRisk}\n${list('owners', owners)}${list('approvers', approvers)}${classes === '' ? '' : `risk:\n${classes}`}${extra}`;
}

/** A project on `main` with an `origin` whose default branch is known, and the approver's settings. */
export function approverRepo(files: Record<string, string> = {}, config: string | ApproverConfig = {}): RouteRepo {
  const repo = routeRepo(files, typeof config === 'string' ? config : approverConfig(config));
  git(repo.dir, 'remote', 'set-head', 'origin', 'main');
  return repo;
}

export interface ApproverRecord {
  step: 'intent' | 'accept';
  answer: 'approved' | 'refused';
  login: string;
  account_id: number;
  digest: string;
  review: { id: number; url: string; commit: string };
  at: string;
  reason: string | null;
}

/** An approver record for a change as it stands in `dir`: a yes for its intent unless overridden. */
export function recordOf(dir: string, id: string, overrides: Partial<ApproverRecord> = {}): ApproverRecord {
  const change = loadChange(dir, id);
  return {
    step: 'intent',
    answer: 'approved',
    login: APPROVER,
    account_id: APPROVER_ID,
    digest: changeHashes(change).approval,
    at: BEFORE_MERGE,
    reason: null,
    ...overrides,
    // The reviewed commit is the checkout's, unless the test names one (a folder without git has none).
    review: overrides.review ?? { id: 501, url: `https://github.com/${SLUG}/pull/7#pullrequestreview-501`, commit: git(dir, 'rev-parse', 'HEAD') },
  };
}

/** Write `approver:` into a change's `change.yaml` as text, as the recording step leaves it (a test's fixture, never this repository's). */
export function writeRecords(dir: string, id: string, records: unknown): void {
  const file = join(dir, 'ivk/changes', id, 'change.yaml');
  const doc = parseDocument(readFileSync(file, 'utf8'));
  doc.set('approver', records);
  writeFileSync(file, doc.toString({ lineWidth: 0 }));
}

/** The `approver:` value of a change's `change.yaml`. */
export function recordsIn(dir: string, id: string): ApproverRecord[] {
  const value = (parseDocument(readFileSync(join(dir, 'ivk/changes', id, 'change.yaml'), 'utf8')).toJS() as Record<string, unknown> | null)?.approver;
  return Array.isArray(value) ? (value as ApproverRecord[]) : [];
}

export { BEFORE_MERGE, MERGED_AT, OWNER, SLUG };

// ---------------------------------------------------------------------------------------------
// A fake GitHub for the recording step, and the step itself run through the built tool.

import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { commitAll, REPO } from '../archive-after-merge/fixture.js';
import type { Merge } from './review-approval.js';

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

export interface FakeAccount {
  id: number;
  /** What GitHub reports the account as; `null` when it does not say. */
  type: 'Bot' | 'User' | null;
}

export interface ApproverReview {
  id?: number;
  login?: string;
  state?: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED';
  commit: string;
  body?: string;
  at?: string;
  editedAt?: string;
  /** The account id the review's author has, when it is not the one the login has. */
  authorId?: number;
}

export interface FakePull {
  number: number;
  /** The commit its merge left on `main`; absent for a pull request that is not merged. */
  merge?: string;
  /** `OPEN`, `CLOSED` (without a merge) or `MERGED`; by default `MERGED` with `merge`, else `OPEN`. */
  state?: 'OPEN' | 'CLOSED' | 'MERGED';
  author?: string;
  /** The paths the pull request changes. */
  files?: string[];
  reviews?: ApproverReview[];
  /** The logins GitHub gives as authors of the pull request's commits. */
  commitAuthors?: string[];
  closedAt?: string;
}

export interface FakeGitHub {
  pulls: FakePull[];
  accounts?: Record<string, FakeAccount>;
  /** Logins that pushed to a branch of the repository. */
  pushed?: string[];
  /** Logins GitHub gives as author of a commit on the default branch. */
  authored?: string[];
  /** Requests that fail: a test of the call's method and path (and, for GraphQL, its query). */
  fails?: (method: string, path: string, query: string) => boolean;
  /** The list of pull requests never ends: GitHub cuts it short. */
  cutShort?: boolean;
}

export const ACCOUNTS: Record<string, FakeAccount> = {
  [APPROVER]: { id: APPROVER_ID, type: 'Bot' },
  [OWNER]: { id: OWNER_ID, type: 'User' },
  [BUILDER]: { id: BUILDER_ID, type: 'Bot' },
};

let nextReview = 900;
const key = (login: string) => login.toLowerCase().replace(/\[bot\]$/, '');

/** A fake GitHub that answers what the recording step asks about a merge and about an approver. */
export function approverGithub(world: FakeGitHub) {
  const accounts = { ...ACCOUNTS, ...(world.accounts ?? {}) };
  const account = (login: string) => Object.entries(accounts).find(([name]) => key(name) === key(login));
  const calls: string[] = [];
  const pullUrl = (number: number) => `https://github.com/${SLUG}/pull/${number}`;
  const author = (login: string, id?: number) => {
    const found = account(login);
    return { login, __typename: found?.[1].type ?? 'User', databaseId: id ?? found?.[1].id ?? null };
  };
  const node = (pull: FakePull) => {
    const state = pull.state ?? (pull.merge === undefined ? 'OPEN' : 'MERGED');
    return {
      number: pull.number,
      url: pullUrl(pull.number),
      state,
      merged: state === 'MERGED',
      mergedAt: state === 'MERGED' ? MERGED_AT : null,
      closedAt: state === 'OPEN' ? null : (pull.closedAt ?? MERGED_AT),
      baseRefName: 'main',
      mergeCommit: pull.merge === undefined ? null : { oid: pull.merge },
      author: author(pull.author ?? BUILDER),
      files: { pageInfo: { hasNextPage: false }, nodes: (pull.files ?? []).map((path) => ({ path })) },
      commits: { pageInfo: { hasNextPage: false }, nodes: (pull.commitAuthors ?? [BUILDER]).map((login) => ({ commit: { author: { user: author(login) } } })) },
      reviews: {
        pageInfo: { hasNextPage: false },
        nodes: (pull.reviews ?? []).map((r) => {
          const id = r.id ?? nextReview++;
          return {
            databaseId: id,
            url: `${pullUrl(pull.number)}#pullrequestreview-${id}`,
            state: r.state ?? 'APPROVED',
            submittedAt: r.at ?? BEFORE_MERGE,
            lastEditedAt: r.editedAt ?? null,
            body: r.body ?? '',
            author: author(r.login ?? APPROVER, r.authorId),
            editor: null,
            commit: { oid: r.commit },
          };
        }),
      },
    };
  };
  const api = async (method: string, path: string, body?: { query?: string; variables?: Record<string, unknown> }) => {
    const query = body?.query ?? '';
    calls.push(`${method} ${path}`);
    if (world.fails?.(method, path, query)) throw new Error(`GitHub answered 502 for ${method} ${path}`);
    const commit = /^\/repos\/[^/]+\/[^/]+\/commits\/([0-9a-f]{40})\/pulls/.exec(path);
    if (method === 'GET' && commit) {
      return world.pulls
        .filter((p) => p.merge === commit[1])
        .map((p) => ({ number: p.number, html_url: pullUrl(p.number), state: 'closed', merged_at: MERGED_AT, merge_commit_sha: p.merge, base: { ref: 'main' } }));
    }
    const user = /^\/users\/([^/?]+)$/.exec(path);
    if (method === 'GET' && user) {
      const found = account(decodeURIComponent(user[1]));
      if (found === undefined) throw new Error(`GitHub answered 404 for ${path}`);
      return { login: found[0], id: found[1].id, ...(found[1].type === null ? {} : { type: found[1].type }) };
    }
    const actor = /^\/repos\/[^/]+\/[^/]+\/activity\?.*actor=([^&]+)/.exec(path);
    if (method === 'GET' && actor) {
      const login = decodeURIComponent(actor[1]);
      return (world.pushed ?? []).filter((name) => key(name) === key(login)).map((name) => ({ activity_type: 'push', ref: 'refs/heads/work', actor: { login: name, id: account(name)?.[1].id } }));
    }
    const ofPull = /^\/repos\/[^/]+\/[^/]+\/pulls\/(\d+)\/commits(\?|$)/.exec(path);
    if (method === 'GET' && ofPull) {
      // The commits of a pull request, each with the account GitHub gives as its author (an app's too).
      const pull = world.pulls.find((p) => p.number === Number(ofPull[1]));
      if (pull === undefined) throw new Error(`GitHub answered 404 for ${path}`);
      return (pull.commitAuthors ?? [BUILDER]).map((name, n) => ({ sha: String(n).repeat(40).slice(0, 40), author: { login: name, id: account(name)?.[1].id ?? 7000 + n } }));
    }
    const authored = /^\/repos\/[^/]+\/[^/]+\/commits\?.*author=([^&]+)/.exec(path);
    if (method === 'GET' && authored) {
      const login = decodeURIComponent(authored[1]);
      return (world.authored ?? []).filter((name) => key(name) === key(login)).map((name) => ({ sha: 'f'.repeat(40), html_url: `https://github.com/${SLUG}/commit/${'f'.repeat(40)}`, author: { login: name, id: account(name)?.[1].id } }));
    }
    if (method === 'POST' && path === '/graphql') {
      // The pull requests of the repository, each with its files, commits and reviews.
      const after = body?.variables?.after;
      const nodes = after === null || after === undefined ? world.pulls.map(node) : [];
      const pageInfo = world.cutShort ? { hasNextPage: true, endCursor: 'more' } : { hasNextPage: false, endCursor: null };
      return { data: { repository: { pullRequests: { pageInfo, nodes } } } };
    }
    throw new Error(`unexpected ${method} ${path}`);
  };
  return { api, calls };
}

/** A checkout of a commit of the project, in a folder of its own. */
export function checkoutOf(repo: RouteRepo, commit: string): string {
  const dir = join(tmp('ivk-approver-at-'), 'tree');
  git(repo.dir, 'worktree', 'add', '-q', '--detach', dir, commit);
  return dir;
}

interface ApproverPlan {
  records: Array<Record<string, unknown>>;
  reasons: string[];
  unrecorded: string[];
}

interface Tool {
  planApprover(input: Record<string, unknown>): Promise<ApproverPlan>;
  applyPlan(root: string, plan: Record<string, unknown>): { recorded: string[]; reasons: string[] };
}

/** The built tool's recording module, loaded when a test runs: the file loads on code that has no such function yet. */
export const tool = () => import(pathToFileURL(join(REPO, 'dist/review-approval/job.js')).href) as Promise<Tool>;

export interface Recorded {
  plan: ApproverPlan;
  /** What the run said: why something was not recorded, one line each. */
  log: string;
  /** The changes a record was written for. */
  recorded: string[];
}

/**
 * The recording step for a merge, as the review-approval job runs it: the tool plans from what
 * GitHub says, records in the checkout of the merge, and the commit is pushed to `main`.
 */
export async function recordApprover(repo: RouteRepo, m: Merge, gh: ReturnType<typeof approverGithub>): Promise<Recorded> {
  const { planApprover, applyPlan } = await tool();
  if (typeof planApprover !== 'function') throw new Error('the built tool has no planApprover: the recording step does not know an approver yet');
  const changed = git(repo.dir, 'diff', '--name-only', m.before, m.sha).split('\n').filter(Boolean);
  const trees = new Map<string, string | null>();
  const checkout = (commit: string) => {
    if (!trees.has(commit)) {
      try {
        trees.set(commit, checkoutOf(repo, commit));
      } catch {
        trees.set(commit, null);
      }
    }
    return trees.get(commit) ?? null;
  };
  const plan = await planApprover({
    api: gh.api,
    repo: SLUG,
    branch: 'main',
    merge: { sha: m.sha, dir: checkout(m.sha) },
    before: { sha: m.before, dir: checkout(m.before) },
    changed,
    checkout,
  });
  const applied = plan.records.length === 0 ? { recorded: [], reasons: [] } : applyPlan(repo.dir, { records: [], approver: plan });
  if (applied.recorded.length > 0) {
    commitAll(repo.dir, 'change: record the approver');
    git(repo.dir, 'push', '-q', 'origin', 'main');
  }
  return { plan, log: [...plan.reasons, ...applied.reasons].join('\n'), recorded: applied.recorded };
}
