// The change approve-by-review (#683): a project on `main` in git, pull requests merged into it,
// a fake GitHub that answers what the review-approval script asks, and runs of its two steps.
// Every approval here is made by the script in a temporary project, or by the test helpers.
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { commitAll, git, REPO } from '../archive-after-merge/fixture.js';
import { write } from './project.js';

export const SCRIPT = join(REPO, 'scripts/review-approval.mjs');
export const WORKFLOW_FILE = '.github/workflows/review-approval.yml';
export const SCRIPT_FILE = 'scripts/review-approval.mjs';
/** The built module the script imports from the pinned tool. */
const DIST_JOB = join(REPO, 'dist/review-approval/job.js');
/** Where the pinned tool's module sits in a project. */
export const TOOL_MODULE = 'dist/review-approval/job.js';

export const OWNER = 'the-owner';
export const SLUG = 'example/project';
export const MERGED_AT = '2026-12-20T12:00:00Z';
export const BEFORE_MERGE = '2026-12-20T11:00:00Z';
export const AFTER_MERGE = '2026-12-20T13:00:00Z';

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

/** The text of `ivk/config.yaml`: the route on or off (no setting with `null`), and the owners. */
export function routeConfig(options: { on?: boolean | string | null; owners?: string[] } = {}): string {
  const { on = true, owners = [OWNER] } = options;
  return (
    'version: 1\ndefault_risk: standard\n' +
    (on === null ? '' : `approve_by_review: ${on}\n`) +
    (owners.length === 0 ? '' : `owners: [${owners.join(', ')}]\n`)
  );
}

/** The pinned tool's module as a project holds it: logs its label, then is the built module of this repository. */
export function toolShim(log: string, label: string): string {
  return (
    "import { appendFileSync } from 'node:fs';\n" +
    `appendFileSync(${JSON.stringify(log)}, ${JSON.stringify(label)} + '\\n');\n` +
    `export * from ${JSON.stringify(pathToFileURL(DIST_JOB).href)};\n`
  );
}

export interface RouteRepo {
  dir: string;
  origin: string;
  /** The file the tool shims log their label to. */
  log: string;
}

/** A project on `main` with the trusted tool shim and a bare `origin`. */
export function routeRepo(files: Record<string, string> = {}, config = routeConfig()): RouteRepo {
  const dir = tmp('ivk-route-');
  const log = join(tmp('ivk-route-log-'), 'tools.log');
  writeFileSync(log, '');
  write(dir, { 'ivk/config.yaml': config, 'ivk/ledger.jsonl': '', [TOOL_MODULE]: toolShim(log, 'trusted'), ...files });
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.name', 'test');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'commit.gpgsign', 'false');
  commitAll(dir, 'start');
  const origin = tmp('ivk-route-origin-');
  git(origin, 'init', '-q', '--bare', '-b', 'main');
  git(dir, 'remote', 'add', 'origin', origin);
  git(dir, 'push', '-q', 'origin', 'main');
  return { dir, origin, log };
}

/** A pull request's branch from `main`, one commit per step; the commits, and the checkout back on `main`. */
export function branch(repo: RouteRepo, name: string, steps: Array<(dir: string) => void>): string[] {
  git(repo.dir, 'checkout', '-q', '-b', name, 'main');
  const commits = steps.map((step, i) => {
    step(repo.dir);
    return commitAll(repo.dir, `${name} ${i + 1}`);
  });
  git(repo.dir, 'checkout', '-q', 'main');
  return commits;
}

/** A commit on `main` itself, pushed. */
export function onMain(repo: RouteRepo, step: (dir: string) => void): string {
  step(repo.dir);
  const sha = commitAll(repo.dir, 'on main');
  git(repo.dir, 'push', '-q', 'origin', 'main');
  return sha;
}

export interface Merge {
  /** The commit the merge left `main` at. */
  sha: string;
  /** `main`'s tip before the push that merged the pull request. */
  before: string;
}

/** Land a branch on `main` as GitHub would, and push. */
export function merge(repo: RouteRepo, name: string, how: 'merge' | 'squash' | 'rebase' = 'merge'): Merge {
  const before = git(repo.dir, 'rev-parse', 'main');
  if (how === 'merge') git(repo.dir, 'merge', '-q', '--no-ff', name, '-m', `Merge pull request ${name}`);
  else if (how === 'squash') {
    git(repo.dir, 'merge', '-q', '--squash', name);
    git(repo.dir, 'commit', '-q', '-m', `${name} (squashed)`);
  } else {
    git(repo.dir, 'rebase', '-q', 'main', name);
    git(repo.dir, 'checkout', '-q', 'main');
    git(repo.dir, 'merge', '-q', '--ff-only', name);
  }
  git(repo.dir, 'push', '-q', 'origin', 'main');
  return { sha: git(repo.dir, 'rev-parse', 'HEAD'), before };
}

/** A pull request as GitHub's REST API lists it for a commit. */
export function pullAt(sha: string, options: { number?: number; merged?: boolean; base?: string } = {}) {
  const { number = 7, merged = true, base = 'main' } = options;
  return {
    number,
    html_url: `https://github.com/${SLUG}/pull/${number}`,
    state: 'closed',
    merged_at: merged ? MERGED_AT : null,
    merge_commit_sha: sha,
    base: { ref: base },
  };
}

export interface FakeReview {
  id?: number;
  login?: string;
  state?: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED';
  commit: string;
  body?: string;
  at?: string;
  editor?: string;
  editedAt?: string;
}

let nextId = 100;

/** A review as GitHub's GraphQL API gives it. */
function reviewNode(r: FakeReview, number: number) {
  const id = r.id ?? nextId++;
  return {
    databaseId: id,
    url: `https://github.com/${SLUG}/pull/${number}#pullrequestreview-${id}`,
    state: r.state ?? 'APPROVED',
    submittedAt: r.at ?? BEFORE_MERGE,
    lastEditedAt: r.editedAt ?? null,
    body: r.body ?? '',
    author: { login: r.login ?? OWNER },
    editor: r.editor === undefined ? null : { login: r.editor },
    commit: { oid: r.commit },
  };
}

/** A fake GitHub: the pull requests of a commit and the reviews of each pull request, by number. */
export function github(pulls: ReturnType<typeof pullAt>[], reviews: FakeReview[] | Record<number, FakeReview[]>) {
  const byNumber: Record<number, FakeReview[]> = Array.isArray(reviews) ? { [pulls[0]?.number ?? 7]: reviews } : reviews;
  const calls: string[] = [];
  const api = async (method: string, path: string, body?: { query: string; variables: Record<string, unknown> }) => {
    calls.push(`${method} ${path}`);
    if (method === 'GET' && /^\/repos\/[^/]+\/[^/]+\/commits\/[0-9a-f]{40}\/pulls/.test(path)) return pulls;
    if (method === 'POST' && path === '/graphql') {
      const number = Number(body?.variables.number);
      const nodes = (byNumber[number] ?? []).map((r) => reviewNode(r, number));
      return { data: { repository: { pullRequest: { reviews: { pageInfo: { hasNextPage: false, endCursor: null }, nodes } } } } };
    }
    throw new Error(`unexpected ${method} ${path}`);
  };
  return { api, calls };
}

/** A GitHub that cannot be asked. */
export const unreachable = async () => {
  throw new Error('connect ECONNREFUSED');
};

type Api = (method: string, path: string, body?: never) => Promise<unknown>;

interface ScriptModule {
  judge(opts: Record<string, unknown>): Promise<number>;
  record(opts: Record<string, unknown>): Promise<number>;
}

const script = () => import(pathToFileURL(SCRIPT).href) as Promise<ScriptModule>;

export interface Judged {
  code: number;
  log: string;
  out: string;
  outputs: Record<string, string>;
  plan: { records: Array<Record<string, unknown>>; reasons: string[] } | null;
}

/** The script's judge step, in-process, with the tool "built" by doing nothing. */
export async function judgeRun(repo: RouteRepo, m: Merge, api: Api | ReturnType<typeof github>['api']): Promise<Judged> {
  const { judge } = await script();
  const out = tmp('ivk-route-plan-');
  const lines: string[] = [];
  const outputs: Record<string, string> = {};
  const code = await judge({
    cwd: repo.dir,
    sha: m.sha,
    before: m.before,
    repo: SLUG,
    branch: 'main',
    tools: tmp('ivk-route-tools-'),
    out,
    build: 'true',
    api,
    log: (line: string) => lines.push(line),
    output: (name: string, value: string) => (outputs[name] = value),
  });
  let plan = null;
  try {
    plan = JSON.parse(readFileSync(join(out, 'plan.json'), 'utf8'));
  } catch {
    plan = null;
  }
  return { code, log: lines.join('\n'), out, outputs, plan };
}

/** The script's record step on what judge planned. */
export async function recordRun(repo: RouteRepo, judged: Judged, options: { push?: boolean } = {}) {
  const { record } = await script();
  const lines: string[] = [];
  const code = await record({
    cwd: repo.dir,
    plan: judged.out,
    planSha256: judged.outputs.plan_sha256,
    tools: tmp('ivk-route-tools-'),
    build: 'true',
    branch: 'main',
    push: options.push ?? true,
    log: (line: string) => lines.push(line),
  });
  return { code, log: lines.join('\n') };
}

/** Both steps, as the workflow runs them: record only when judge planned a record. */
export async function route(repo: RouteRepo, m: Merge, api: Api | ReturnType<typeof github>['api']) {
  const judged = await judgeRun(repo, m, api);
  const records = Number(judged.outputs.records ?? '0');
  if (judged.code !== 0 || records === 0) return { code: judged.code, log: judged.log, records, judged };
  const recorded = await recordRun(repo, judged);
  return { code: recorded.code, log: `${judged.log}\n${recorded.log}`, records, judged };
}

/** The tool labels that ran. */
export const toolRuns = (repo: RouteRepo) => readFileSync(repo.log, 'utf8').split('\n').filter(Boolean);
