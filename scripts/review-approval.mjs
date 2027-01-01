#!/usr/bin/env node
// The review-approval job (approve-by-review): run by .github/workflows/review-approval.yml on
// the default branch after a push. Where `approve_by_review: true` and `owners` are set in
// ivk/config.yaml on the default branch before the merge, an owner's approving review of the
// merged pull request whose first line is "Approve intent: <change-id>" records that change's
// intent approval on the default branch.
//
// ai-approver: where the risk policy on the default branch before the merge hands a step to an
// approver (`risk.<class>.intent: approver` or `risk.<class>.accept_by: approver`), the tool's
// planApprover asks GitHub itself, through the same read-only token, and the same two steps
// record what it plans: a named approver's approval or refusal, as `approver:` in a change.yaml.
//
// The workflow runs this script as the merge's first parent holds it, never the merged pull
// request's copy. It trusts no code of the pull request: the judgement and the record are made by
// ivk built from the merge's first parent (the default branch's tip before the push), whose
// dist/review-approval/job.js it imports. It uses only Node's own modules. Protected like the
// archive job: a pull request that changes or removes this file fails the guard, and the hook
// refuses an agent that starts it.
//
//   node review-approval.mjs judge --sha <merge> --before <tip> --repo <owner/name> --branch <name>
//                                  --tools <dir> --out <dir> [--build <command>]
//     Without a write credential; GITHUB_TOKEN reads pull requests. Writes <out>/plan.json and sets
//     the job outputs records and plan_sha256 (in $GITHUB_OUTPUT when set).
//
//   node review-approval.mjs record --plan <dir> --plan-sha256 <hash> --tools <dir> --branch <name>
//                                   [--build <command>] [--push]
//     With the push credential, in a checkout of the merge. Checks the plan, builds the same tool
//     again, records the plan's approvals, commits only those change.yaml files and pushes without
//     force. A refused push records nothing; once the branch has moved, running it again cannot
//     push either, and the owner approves at a terminal with ivk approve.
//
// --tools  a folder outside the checkout: the tool is built in <tools>/<commit>
// --build  how the tool is built in its folder (default: npm ci && npm run build)
//
// Exit 0: it ran, whether or not it recorded anything. Exit 1: a change an owner's review named
// was not recorded, GitHub could not be asked, or the push failed; the log says why. Exit 2:
// wrong usage, or a plan or checkout that is not what judge made.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLAN_FILE = 'plan.json';
const TOOL_MODULE = 'dist/review-approval/job.js';
const CONFIG = 'ivk/config.yaml';

class Usage extends Error {}

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function tryGit(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

/** The tool built from `commit` in `<tools>/<commit>`: a worktree of it, built, and its module imported. */
async function pinnedTool(cwd, commit, tools, build) {
  const dir = join(resolve(tools), commit);
  if (!existsSync(dir)) {
    mkdirSync(resolve(tools), { recursive: true });
    git(cwd, 'worktree', 'add', '-q', '--detach', dir, commit);
    const built = spawnSync(build, { cwd: dir, shell: true, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
    if (built.status !== 0) throw new Error(`the tool of ${commit.slice(0, 8)} does not build: ${(built.stderr || built.stdout || '').trim().split('\n').slice(-3).join(' ')}`);
  }
  return { dir, tool: await import(pathToFileURL(join(dir, TOOL_MODULE)).href) };
}

/** Whether the config text may turn the route on. A plain look for the line; the tool's own reading decides. */
const mayBeOn = (text) => /^approve_by_review\s*:\s*(?:true|True|TRUE)\s*(?:#.*)?$/m.test(text);

/** Whether the config text may hand a step to an approver (ai-approver). A plain look; the tool's own reading decides. */
const mayHand = (text) => /:\s*["']?approver["']?\s*(?:[,}#]|$)/m.test(text);

/** GitHub's REST and GraphQL API with a read-only token. */
function githubApi(token, base = 'https://api.github.com') {
  return async (method, path, body) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${token}`,
        'x-github-api-version': '2022-11-28',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${response.statusText}`);
    const json = await response.json();
    if (json && Array.isArray(json.errors) && json.errors.length > 0) throw new Error(`${method} ${path}: ${json.errors[0].message}`);
    return json;
  };
}

const REVIEWS = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviews(first: 100, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes { databaseId url state submittedAt lastEditedAt body author { login } editor { login } commit { oid } }
      }
    }
  }
}`;

/** The pull requests GitHub lists for a commit, as the tool reads them. */
async function pullsOf(api, repo, sha) {
  const pulls = await api('GET', `/repos/${repo}/commits/${sha}/pulls?per_page=100`);
  if (!Array.isArray(pulls)) throw new Error('GitHub gave no list of pull requests');
  return pulls.map((p) => ({
    number: p.number,
    url: p.html_url,
    mergedAt: p.merged_at ?? null,
    mergeCommit: p.merge_commit_sha ?? null,
    base: p.base?.ref ?? '',
  }));
}

/** Every review of a pull request, through GraphQL: it says who last edited a review's text, and when. */
async function reviewsOf(api, repo, number) {
  const [owner, name] = repo.split('/');
  const reviews = [];
  let after = null;
  for (let page = 0; page < 50; page++) {
    const answer = await api('POST', '/graphql', { query: REVIEWS, variables: { owner, name, number, after } });
    const block = answer?.data?.repository?.pullRequest?.reviews;
    if (!block || !Array.isArray(block.nodes)) throw new Error(`GitHub gave no reviews of pull request ${number}`);
    for (const r of block.nodes) {
      reviews.push({
        id: r.databaseId,
        url: r.url,
        login: r.author?.login ?? '',
        state: r.state,
        commit: r.commit?.oid ?? '',
        submittedAt: r.submittedAt ?? '',
        body: r.body ?? '',
        editor: r.editor?.login ?? null,
        editedAt: r.lastEditedAt ?? null,
      });
    }
    if (!block.pageInfo?.hasNextPage) return reviews;
    after = block.pageInfo.endCursor;
  }
  throw new Error(`pull request ${number} has more reviews than this job reads`);
}

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

function writePlan(out, plan, output) {
  mkdirSync(out, { recursive: true });
  const text = `${JSON.stringify(plan, null, 2)}\n`;
  writeFileSync(join(out, PLAN_FILE), text);
  output('records', String(plan.records.length + (plan.approver?.records.length ?? 0)));
  output('plan_sha256', sha256(text));
}

/**
 * The judge step: what to record for the merge `sha`, written to `<out>/plan.json`. `api` asks
 * GitHub; `log` and `output` take the lines and job outputs.
 */
export async function judge(opts) {
  const { cwd, sha, before, repo, branch, tools, out, build = 'npm ci && npm run build', api, log, output } = opts;
  const empty = { merge: sha, before, records: [], reasons: [], unrecorded: [] };
  const nothing = (reason, code = 0) => {
    log(`Nothing recorded: ${reason}.`);
    writePlan(out, { ...empty, reasons: [reason] }, output);
    return code;
  };
  const parent = tryGit(cwd, 'rev-parse', '--verify', '-q', `${sha}^1`);
  if (!parent.ok || parent.out !== before) {
    return nothing(`the pull request was not merged onto the default branch's tip: the first parent of ${sha.slice(0, 8)} is not ${String(before).slice(0, 8)}, the tip before the push (a rebase merge, or a push of several commits)`);
  }
  const config = tryGit(cwd, 'show', `${before}:${CONFIG}`);
  const off = 'approve_by_review is off on the default branch before the merge';
  const routeMayBeOn = config.ok && mayBeOn(config.out);
  const approverMayAnswer = config.ok && mayHand(config.out);
  if (!routeMayBeOn && !approverMayAnswer) return nothing(off);

  let pinned;
  try {
    pinned = await pinnedTool(cwd, before, tools, build);
  } catch (cause) {
    return nothing(`the tool of the default branch before the merge could not be built (${cause.message})`, 1);
  }
  const { dir: beforeDir, tool } = pinned;
  const setting = routeMayBeOn ? tool.routeSetting(beforeDir) : { on: false, reason: off };
  // ai-approver: the tool of the default branch before the merge decides whether a step is an approver's.
  const byApprover = approverMayAnswer && typeof tool.planApprover === 'function';
  if (!setting.on && !byApprover) return nothing(setting.reason);

  let pulls = [];
  let reviews = [];
  if (setting.on) {
    try {
      pulls = await pullsOf(api, repo, sha);
      const picked = tool.mergedPull(pulls, sha, branch);
      if ('pull' in picked) reviews = await reviewsOf(api, repo, picked.pull.number);
    } catch (cause) {
      return nothing(`GitHub could not be asked (${cause instanceof Error ? cause.message.split('\n')[0] : String(cause)})`, 1);
    }
  }

  const changed = git(cwd, 'diff', '--name-only', '--no-renames', before, sha).split('\n').filter(Boolean);
  // The reviewed commits' checkouts go under the tools folder, outside the checkout, and are removed after.
  const scratch = join(resolve(tools), 'reviewed');
  mkdirSync(scratch, { recursive: true });
  const checkouts = new Map();
  const checkout = (commit) => {
    if (!/^[0-9a-f]{40}$/.test(commit)) return null;
    if (checkouts.has(commit)) return checkouts.get(commit);
    let dir = null;
    if (!tryGit(cwd, 'cat-file', '-e', `${commit}^{commit}`).ok) tryGit(cwd, 'fetch', '-q', 'origin', commit);
    if (tryGit(cwd, 'cat-file', '-e', `${commit}^{commit}`).ok) {
      const at = join(scratch, commit);
      if (tryGit(cwd, 'worktree', 'add', '-q', '--detach', at, commit).ok) dir = at;
    }
    checkouts.set(commit, dir);
    return dir;
  };
  let plan;
  try {
    const merge = checkout(sha);
    if (merge === null) return nothing(`the merge ${sha.slice(0, 8)} cannot be checked out`, 1);
    plan = setting.on
      ? tool.judgeMerge({ merge: { sha, dir: merge }, before: { sha: before, dir: beforeDir }, branch, changed, pulls, reviews, checkout })
      : { ...empty };
    // ai-approver: the tool asks GitHub itself, and plans the approvers' answers beside the owner's approvals.
    if (byApprover) {
      plan.approver = await tool.planApprover({ api, repo, branch, merge: { sha, dir: merge }, before: { sha: before, dir: beforeDir }, changed, checkout });
    }
  } finally {
    for (const dir of checkouts.values()) if (dir !== null) tryGit(cwd, 'worktree', 'remove', '--force', dir);
    rmSync(scratch, { recursive: true, force: true });
    tryGit(cwd, 'worktree', 'prune');
  }
  for (const reason of plan.reasons) log(`Not recorded: ${reason}.`);
  for (const r of plan.records) log(`To record: the intent approval of ${r.change} by ${r.by}, from ${r.review_url} at ${r.reviewed_commit.slice(0, 8)}.`);
  const approver = plan.approver ?? { records: [], reasons: [], unrecorded: [] };
  for (const reason of approver.reasons) log(`Not recorded: ${reason}.`);
  for (const r of approver.records) log(`To record: the approver's answer to the ${r.step} step of ${r.change} (${r.answer}) by ${r.login}, from ${r.review.url} at ${r.review.commit.slice(0, 8)}.`);
  writePlan(out, plan, output);
  return plan.unrecorded.length > 0 || approver.unrecorded.length > 0 ? 1 : 0;
}

/** The record step: the plan's approvals, committed on the merge and pushed. */
export async function record(opts) {
  const { cwd, plan: planDir, planSha256, tools, branch, build = 'npm ci && npm run build', push = false, log } = opts;
  const text = readFileSync(join(planDir, PLAN_FILE), 'utf8');
  if (sha256(text) !== planSha256) throw new Usage('the plan is not the one the judge step made: its hash differs');
  const plan = JSON.parse(text);
  const head = git(cwd, 'rev-parse', 'HEAD');
  if (head !== plan.merge || tryGit(cwd, 'rev-parse', '--verify', '-q', `${head}^1`).out !== plan.before) {
    throw new Usage(`the checkout is at ${head.slice(0, 8)}, not at the plan's merge ${String(plan.merge).slice(0, 8)} on ${String(plan.before).slice(0, 8)}`);
  }
  if (git(cwd, 'status', '--porcelain') !== '') throw new Usage('the checkout has changes of its own');
  const approver = plan.approver ?? { records: [], reasons: [], unrecorded: [] };
  const unrecorded = plan.unrecorded.length > 0 || approver.unrecorded.length > 0;
  if (plan.records.length === 0 && approver.records.length === 0) {
    log('Nothing to record.');
    return unrecorded ? 1 : 0;
  }
  const { tool } = await pinnedTool(cwd, plan.before, tools, build);
  const { recorded, reasons } = tool.applyPlan(cwd, plan);
  for (const reason of reasons) log(`Not recorded: ${reason}.`);
  if (recorded.length === 0) {
    git(cwd, 'reset', '-q', '--hard', head);
    return 1;
  }
  const files = recorded.map((id) => `ivk/changes/${id}/change.yaml`);
  const stray = git(cwd, 'ls-files', '--modified', '--deleted', '--others', '--exclude-standard')
    .split('\n')
    .filter(Boolean)
    .filter((path) => !files.includes(path));
  if (stray.length > 0) {
    git(cwd, 'reset', '-q', '--hard', head);
    throw new Usage(`recording changed files other than change.yaml: ${stray.join(', ')}`);
  }
  git(cwd, 'add', '--', ...files);
  const lines = recorded.flatMap((id) => [
    ...plan.records.filter((r) => r.change === id).map((r) => `${id}: approved by ${r.by} by review ${r.review_url}`),
    ...approver.records.filter((r) => r.change === id).map((r) => `${id}: ${r.step} ${r.answer} by approver ${r.login} by review ${r.review.url}`),
  ]);
  const byOwner = (id) => plan.records.some((r) => r.change === id);
  const subject = recorded.some(byOwner) ? 'record approval by review of' : "record the approver's answer for";
  git(cwd, 'commit', '-q', '-m', `change: ${subject} ${recorded.join(', ')}`, '-m', lines.join('\n'));
  if (push) {
    const pushed = tryGit(cwd, 'push', 'origin', `HEAD:refs/heads/${branch}`);
    if (!pushed.ok) {
      git(cwd, 'reset', '-q', '--hard', head);
      log(`Nothing recorded: the push to ${branch} was refused (${pushed.err.split('\n').slice(-1)[0]}). A run again commits on top of the same merge and pushes without force, so once ${branch} has moved it cannot push: then the owner approves at a terminal with ivk approve.`);
      return 1;
    }
  }
  for (const id of recorded) log(`Recorded: ${byOwner(id) ? 'the intent approval' : "the approver's answer"} of ${id}${push ? `, pushed to ${branch}` : ''}.`);
  return unrecorded || reasons.length > 0 ? 1 : 0;
}

function options(argv) {
  const [command, ...rest] = argv;
  const spec = {
    judge: { values: ['sha', 'before', 'repo', 'branch', 'tools', 'out', 'build'], flags: [], required: ['sha', 'before', 'repo', 'branch', 'tools', 'out'] },
    record: { values: ['plan', 'plan-sha256', 'tools', 'branch', 'build'], flags: ['push'], required: ['plan', 'plan-sha256', 'tools', 'branch'] },
  }[command];
  if (spec === undefined) throw new Usage(`the first argument is judge or record, not ${command ?? 'nothing'}`);
  const opts = {};
  for (let i = 0; i < rest.length; i++) {
    const name = rest[i].startsWith('--') ? rest[i].slice(2) : null;
    if (name !== null && spec.flags.includes(name)) opts[name] = true;
    else if (name !== null && spec.values.includes(name) && rest[i + 1] !== undefined) opts[name] = rest[++i];
    else throw new Usage(`unknown argument ${rest[i]} for ${command}`);
  }
  for (const name of spec.required) if (opts[name] === undefined) throw new Usage(`${command}: --${name} is required`);
  return { command, opts };
}

async function main() {
  const log = (line) => process.stdout.write(`${line}\n`);
  const output = (name, value) => {
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
    else log(`${name}=${value}`);
  };
  try {
    const { command, opts } = options(process.argv.slice(2));
    const cwd = process.cwd();
    if (command === 'judge') {
      const api = githubApi(process.env.GITHUB_TOKEN ?? '', process.env.GITHUB_API_URL);
      return await judge({ cwd, ...opts, tools: resolve(opts.tools), out: resolve(opts.out), api, log, output });
    }
    return await record({ cwd, plan: resolve(opts.plan), planSha256: opts['plan-sha256'], tools: resolve(opts.tools), branch: opts.branch, build: opts.build, push: opts.push === true, log });
  } catch (cause) {
    if (cause instanceof Usage) {
      process.stderr.write(`review approval: ${cause.message}\n`);
      return 2;
    }
    throw cause;
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
