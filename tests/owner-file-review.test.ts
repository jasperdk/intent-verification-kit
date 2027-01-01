// owner-file-review: an owner changes the archive job's script by an approving review of the pull
// request at its head commit, and by nothing else. Every repository is temporary and GitHub is a
// stand-in: nothing reaches a hosting service.
import { chmodSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runGuard } from '../src/commands/guard.js';
import { runValidate } from '../src/commands/validate.js';
import { guard } from '../src/guard/guard.js';
import { askOwnerFile } from '../src/guard/github.js';
import { type FileAsked, ROUTE_FILE } from '../src/guard/owner-file.js';
import { hookStates, installHooks, WORKFLOW, workflowText } from '../src/hooks/installed.js';
import { countReviews, type ReviewFacts } from '../src/review-approval/reviews.js';
import { decide } from '../scripts/review-check.mjs';
import { BIN } from './helpers/build.js';
import { project, write } from './helpers/project.js';
import { commit, git, PREFIX, repository } from './untrusted/fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const REPO = join(import.meta.dirname, '..');
const SCRIPT = 'scripts/archive-job.mjs';
const JOB_WORKFLOW = '.github/workflows/archive.yml';
const OWNER = 'owner';
const WORKER = 'worker-bot';
const REVIEW_URL = 'https://github.com/acme/tool/pull/7#pullrequestreview-11';
const config = ({ on = true, owners = [OWNER] as string[] | null, extra = '' } = {}) =>
  `version: 1\ndefault_risk: standard\n${owners === null ? '' : `owners: ${JSON.stringify(owners)}\n`}${on === null ? '' : `owner_file_review: ${on}\n`}${extra}`;
const JOB = { [SCRIPT]: '// the archive job\n', [JOB_WORKFLOW]: 'name: Archive\n' };

/** A repository whose main holds the archive job under `cfg`, and a branch `work` that changes `files`. */
function pullRequest(files: Record<string, string> = { [SCRIPT]: '// the archive job, changed\n' }, cfg = config(), author?: string): { root: string; head: string } {
  const root = repository(JOB, cfg, { hooks: false });
  write(root, files);
  if (author === undefined) commit(root, 'change the job');
  else {
    git(root, 'add', '-A');
    git(root, '-c', `user.name=${author}`, '-c', `user.email=${author}@example.com`, 'commit', '-q', '-m', 'change the job', `--author=${author} <${author}@example.com>`);
  }
  return { root, head: git(root, 'rev-parse', 'HEAD') };
}

const review = (over: Partial<ReviewFacts> = {}): ReviewFacts => ({
  id: 11,
  url: REVIEW_URL,
  login: OWNER,
  state: 'APPROVED',
  commit: 'c'.repeat(40),
  submittedAt: '2026-12-31T10:00:00Z',
  body: '',
  editor: null,
  editedAt: null,
  ...over,
});

/** What GitHub says about a worker's pull request the owner approved at `head`. */
const facts = (head: string, over: Partial<Exclude<FileAsked, { unknown: string }>> = {}): FileAsked => ({
  author: WORKER,
  pushes: [{ actor: WORKER, at: '2026-12-31T09:00:00Z', after: head }],
  head,
  reviews: [review({ commit: head })],
  base: 'main',
  defaultBranch: 'main',
  upToDate: true,
  ...over,
});

/** The guard on `root` against main, GitHub answering `answer`; `asked` counts the questions. */
function judged(root: string, answer: FileAsked | (() => FileAsked), env: Record<string, string> = {}, github?: () => unknown) {
  let asked = 0;
  const r = runGuard({
    cwd: root,
    base: 'main',
    env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '0', ...env },
    ownerFile: () => {
      asked += 1;
      return typeof answer === 'function' ? answer() : answer;
    },
    ...(github === undefined ? {} : { github }),
  } as Parameters<typeof runGuard>[0]);
  const out = r.stdout + r.stderr;
  const lines = out.split('\n');
  return {
    exitCode: r.exitCode,
    out,
    asked,
    script: lines.filter((l) => l.startsWith('error:') && l.includes(SCRIPT)),
    notices: lines.filter((l) => l.startsWith('notice:')),
  };
}

// --- An owner's review lets the reviewed file through

test("owner-file-review: an owner's approval at the head lets the script through", () => {
  const { root, head } = pullRequest();
  const r = judged(root, facts(head));
  expect(r.exitCode, r.out).toBe(0);
  const notice = r.notices.find((n) => n.includes(SCRIPT));
  expect(notice, r.out).toBeDefined();
  expect(notice).toContain(REVIEW_URL);
  expect(notice).toContain(head);
  expect(notice).toContain(OWNER);
  expect(r.asked).toBe(1);
  expect(ROUTE_FILE).toBe(SCRIPT);
});

test('owner-file-review: the workflow keeps its finding whatever the review', () => {
  const { root, head } = pullRequest({ [JOB_WORKFLOW]: 'name: Archive, changed\n' });
  const r = judged(root, facts(head));
  expect(r.exitCode, r.out).toBe(1);
  const line = r.out.split('\n').find((l) => l.startsWith('error:') && l.includes(JOB_WORKFLOW));
  expect(line, r.out).toBeDefined();
  expect(line).toMatch(/owner_file_review/);
  expect(line).toMatch(/does not cover/);
});

// --- Only a worker's pull request takes the route

test('owner-file-review: an owner who opened or pushed keeps the finding', () => {
  const { root, head } = pullRequest();
  const opened = judged(root, facts(head, { author: OWNER }));
  expect(opened.exitCode, opened.out).toBe(1);
  expect(opened.script.join('\n')).toMatch(/owner opened/);
  const pushed = judged(root, facts(head, { pushes: [{ actor: WORKER, at: '2026-12-31T08:00:00Z', after: 'd'.repeat(40) }, { actor: 'Owner', at: '2026-12-31T09:00:00Z', after: head }] }));
  expect(pushed.exitCode, pushed.out).toBe(1);
  expect(pushed.script.join('\n')).toMatch(/Owner pushed/);
  // A worker's pull request with no push GitHub records does not show who pushed.
  const none = judged(root, facts(head, { pushes: [] }));
  expect(none.exitCode, none.out).toBe(1);
});

// --- Only the bytes that land pass

test('owner-file-review: an approval at another commit does not count', () => {
  const { root, head } = pullRequest();
  const earlier = judged(root, facts(head, { reviews: [review({ commit: 'e'.repeat(40) })] }));
  expect(earlier.exitCode, earlier.out).toBe(1);
  expect(earlier.script.join('\n')).toContain(head);
  // The checkout is not the head GitHub names for the pull request (a push after the run started).
  const other = 'f'.repeat(40);
  const moved = judged(root, facts(other, { reviews: [review({ commit: other })] }));
  expect(moved.exitCode, moved.out).toBe(1);
  expect(moved.script.join('\n')).toContain(head);
});

test('owner-file-review: a base branch that changed the script keeps the finding', () => {
  const { root, head } = pullRequest();
  git(root, 'switch', '-q', 'main');
  write(root, { [SCRIPT]: '// the archive job, changed on main\n' });
  commit(root, 'main changes the job');
  git(root, 'switch', '-q', 'work');
  const r = judged(root, facts(head));
  expect(r.exitCode, r.out).toBe(1);
  expect(r.script.join('\n')).toMatch(/base branch changed/);
  expect(r.asked).toBe(0);
});

test('owner-file-review: without the up-to-date rule the finding stays', () => {
  const { root, head } = pullRequest();
  const loose = judged(root, facts(head, { upToDate: false }));
  expect(loose.exitCode, loose.out).toBe(1);
  expect(loose.script.join('\n')).toMatch(/up to date/);
  const elsewhere = judged(root, facts(head, { base: 'release' }));
  expect(elsewhere.exitCode, elsewhere.out).toBe(1);
  expect(elsewhere.script.join('\n')).toMatch(/default branch/);
});

test("owner-file-review: an owner's request for changes keeps the finding", () => {
  const { root, head } = pullRequest(undefined, config({ owners: [OWNER, 'second'] }));
  const asking = judged(root, facts(head, { reviews: [review({ commit: head }), review({ id: 12, login: 'second', state: 'CHANGES_REQUESTED', commit: head, url: `${REVIEW_URL}2` })] }));
  expect(asking.exitCode, asking.out).toBe(1);
  expect(asking.script.join('\n')).toMatch(/asks for changes/);
  const dismissed = judged(
    root,
    facts(head, { reviews: [review({ commit: head }), review({ id: 13, state: 'DISMISSED', commit: head, submittedAt: '2026-12-31T11:00:00Z', url: `${REVIEW_URL}3` })] }),
  );
  expect(dismissed.exitCode, dismissed.out).toBe(1);
  expect(dismissed.script.join('\n')).toMatch(/dismissed/);
  // The owner's later approval after their own request for changes counts.
  const later = judged(root, facts(head, { reviews: [review({ state: 'CHANGES_REQUESTED', commit: head }), review({ id: 14, commit: head, submittedAt: '2026-12-31T12:00:00Z' })] }));
  expect(later.exitCode, later.out).toBe(0);
});

// --- Nothing rides along

test('owner-file-review: another file beside the script keeps the finding', () => {
  for (const extra of ['README.md', JOB_WORKFLOW]) {
    const { root, head } = pullRequest({ [SCRIPT]: '// changed\n', [extra]: 'changed too\n' });
    const r = judged(root, facts(head));
    expect(r.exitCode, `${extra}: ${r.out}`).toBe(1);
    expect(r.script.join('\n'), extra).toContain(extra);
    expect(r.asked, extra).toBe(0);
  }
  // A file the working tree holds and no commit does rides along too.
  const { root, head } = pullRequest();
  write(root, { 'notes.txt': 'not committed\n' });
  const r = judged(root, facts(head));
  expect(r.exitCode, r.out).toBe(1);
  expect(r.script.join('\n')).toContain('notes.txt');
});

test('owner-file-review: the rest is judged as without the route', () => {
  const { root, head } = pullRequest({ [SCRIPT]: '// changed\n', 'ivk/ledger.jsonl': '{"event":"forged"}\n' });
  const rest = (out: string) => out.split('\n').filter((l) => l.startsWith('error:') && !l.includes(SCRIPT));
  // The ledger rides along, so the script keeps its finding; the rest is as without the route.
  const approved = judged(root, facts(head));
  const unknown = judged(root, { unknown: 'no answer' });
  expect(approved.exitCode).toBe(1);
  expect(approved.script.join('\n')).toContain('ivk/ledger.jsonl');
  expect(rest(approved.out).length).toBeGreaterThan(0);
  expect(rest(approved.out)).toEqual(rest(unknown.out));
  // The route off gives the same other findings.
  const off = pullRequest({ [SCRIPT]: '// changed\n', 'ivk/ledger.jsonl': '{"event":"forged"}\n' }, config({ on: false }));
  expect(rest(judged(off.root, facts(off.head)).out)).toEqual(rest(approved.out));
  // With the label, a passing script adds no finding and takes none away.
  const alone = pullRequest();
  const ownerLabel = () => ({ author: OWNER, label: { actor: OWNER, at: '2026-12-31T09:30:00Z' }, pushes: [{ actor: OWNER, at: '2026-12-31T09:00:00Z', after: alone.head }], head: alone.head });
  const labelled = judged(alone.root, facts(alone.head), { GUARD_ALLOW_OWNER_STEP: '1' }, ownerLabel);
  expect(labelled.exitCode, labelled.out).toBe(0);
  expect(labelled.notices.some((n) => n.includes(SCRIPT))).toBe(true);
});

// --- The proof is a review, never a commit

test('owner-file-review: no commit, label, text or file proves the decision', () => {
  const { root, head } = pullRequest({ [SCRIPT]: '// changed\n' }, config(), OWNER);
  expect(git(root, 'log', '-1', '--format=%an %cn')).toBe(`${OWNER} ${OWNER}`);
  const ownerLabel = () => ({ author: OWNER, label: { actor: OWNER, at: '2026-12-31T09:30:00Z' }, pushes: [{ actor: OWNER, at: '2026-12-31T09:00:00Z', after: head }], head });
  // No review at all, with the owner's label and commits.
  const none = judged(root, facts(head, { reviews: [] }), { GUARD_ALLOW_OWNER_STEP: '1' }, ownerLabel);
  expect(none.exitCode, none.out).toBe(1);
  expect(none.script.length, none.out).toBe(1);
  // A comment that says it approves is no approving review; nor is a review another login edited.
  for (const r of [review({ state: 'COMMENTED', body: 'Approved: the owner approves this file', commit: head }), review({ commit: head, editor: WORKER, editedAt: '2026-12-31T10:30:00Z' })]) {
    const out = judged(root, facts(head, { reviews: [r] }));
    expect(out.exitCode, out.out).toBe(1);
  }
  // A file in the pull request that claims GitHub's answer is read by nothing.
  const claimed = pullRequest({ [SCRIPT]: '// changed\n', 'ivk/owner-file-review.json': JSON.stringify(facts('0'.repeat(40))) });
  expect(judged(claimed.root, facts(claimed.head, { reviews: [] })).exitCode).toBe(1);
  // The owner's review, and only it, lets the same pull request through.
  const reviewed = judged(root, facts(head, { reviews: [review({ commit: head, editor: OWNER, editedAt: '2026-12-31T10:30:00Z' })] }));
  expect(reviewed.exitCode, reviewed.out).toBe(0);
});

// --- The review verdict is still needed

test('owner-file-review: a file approval is no review verdict', () => {
  const head = 'a'.repeat(40);
  const pr = { number: 7, head: { sha: head, ref: 'work' }, labels: [] };
  const plain = { kind: 'review', login: OWNER, at: '2026-12-31T10:00:00Z', body: '', commit_id: head, state: 'APPROVED', url: REVIEW_URL };
  expect(decide({ pr, items: [plain], writers: new Set([OWNER]) }).state).toBe('failure');
  // A reviewer's verdict, not an owner's review, does not let the script through.
  const { root, head: judgedHead } = pullRequest();
  const verdict = review({ login: 'reviewer-bot', body: `**Verdict: approved.** Reviewed commit ${judgedHead}.`, commit: judgedHead });
  const r = judged(root, facts(judgedHead, { reviews: [verdict] }));
  expect(r.exitCode, r.out).toBe(1);
  expect(r.script.join('\n')).toMatch(/no owner/i);
});

// --- A review is judged when it is given

test('owner-file-review: the guard workflow runs again on a review', () => {
  const on = workflowText(PREFIX, { owners: true, fileReview: true });
  const yaml = parse(on) as {
    on: Record<string, { types?: string[]; workflows?: string[] }>;
    permissions: Record<string, string>;
    jobs: Record<string, { if?: string; permissions?: Record<string, string>; steps: Array<{ uses?: string; run?: string }> }>;
  };
  expect(yaml.on.pull_request_target.types).toEqual(['opened', 'edited', 'synchronize', 'reopened', 'labeled', 'unlabeled']);
  expect(yaml.on.workflow_run.workflows).toEqual(['Review event']);
  expect(yaml.on.workflow_run.types).toEqual(['completed']);
  expect(yaml.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
  expect(yaml.jobs.guard.if).toContain("github.event_name == 'pull_request_target'");
  const rejudge = yaml.jobs.rejudge;
  expect(rejudge.if).toContain("github.event_name == 'workflow_run'");
  expect(rejudge.permissions).toEqual({ actions: 'write' });
  expect(rejudge.steps.some((s) => s.uses !== undefined)).toBe(false);
  const script = rejudge.steps.map((s) => s.run ?? '').join('\n');
  expect(script).toContain('gh run rerun');
  expect(script).toContain('--event pull_request_target');
  expect(JSON.stringify(rejudge.steps)).toContain('github.event.workflow_run.head_sha');
  // Off, the workflow is as before.
  expect(workflowText(PREFIX, { owners: true })).not.toContain('workflow_run');
  expect(workflowText(PREFIX, { owners: true, fileReview: false })).toBe(workflowText(PREFIX, { owners: true }));
  // ivk hooks install writes it where owners are named and the route is on, and calls it current.
  const root = project({}, config());
  installHooks(root, { command: PREFIX });
  expect(readFileSync(join(root, WORKFLOW), 'utf8')).toBe(on);
  expect(hookStates(root).find((h) => h.file === WORKFLOW)?.state).toBe('current');
  const noOwners = project({}, config({ owners: null }));
  installHooks(noOwners, { command: PREFIX });
  expect(readFileSync(join(noOwners, WORKFLOW), 'utf8')).not.toContain('workflow_run');
});

// --- The guard names what the owner reviews

test('owner-file-review: the findings say what the owner reviews', () => {
  const cases: Array<[string, ReturnType<typeof pullRequest>, (head: string) => FileAsked, RegExp]> = [
    ['off', pullRequest(undefined, config({ on: false })), (h) => facts(h), /owner_file_review is off/],
    ['opened', pullRequest(), (h) => facts(h, { author: OWNER }), /owner opened/],
    ['rides along', pullRequest({ [SCRIPT]: '// changed\n', 'docs/x.md': 'x\n' }), (h) => facts(h), /docs\/x\.md/],
  ];
  for (const [name, { root, head }, answer, reason] of cases) {
    const r = judged(root, answer(head));
    expect(r.exitCode, name).toBe(1);
    expect(r.script.length, `${name}: ${r.out}`).toBe(1);
    const line = r.script[0];
    expect(line, name).toContain(head);
    expect(line, name).toMatch(/approving review/);
    expect(line, name).toMatch(reason);
  }
});

// --- The route is the owner's, off by default

test('owner-file-review: the route is off by default', () => {
  for (const cfg of [config({ on: null }), config({ on: false }), config({ owners: null }), config({ owners: [] })]) {
    const { root, head } = pullRequest(undefined, cfg);
    const r = judged(root, facts(head));
    expect(r.exitCode, cfg).toBe(1);
    expect(r.script.join('\n'), cfg).toMatch(/is off|names no owners/);
    expect(r.asked, cfg).toBe(0);
  }
});

test('owner-file-review: the setting changes only by the owner', () => {
  const head = project({}, config({ on: false }));
  const base = project({}, config({ on: false }));
  write(head, { 'ivk/config.yaml': config({ on: true }) });
  const without = guard({ base, head });
  const finding = without.violations.find((v) => v.includes('owner_file_review'));
  expect(finding, without.violations.join('\n')).toBeDefined();
  expect(finding).toMatch(/false -> true/);
  expect(without.ownerStep).toContain(finding);
  const labelled = guard({ base, head, allowOwnerStep: true });
  expect(labelled.violations.filter((v) => v.includes('owner_file_review'))).toEqual([]);
  // The same value another way is no change; a missing key is off.
  write(head, { 'ivk/config.yaml': config({ on: null }) });
  expect(guard({ base, head }).violations.filter((v) => v.includes('owner_file_review'))).toEqual([]);
  // validate: a value that is not true or false.
  const bad = project({}, config({ on: 'yes' as unknown as boolean }));
  const r = runValidate({ cwd: bad, json: true });
  const issues = (JSON.parse(r.stdout).files as Array<{ path: string; issues: Array<{ code: string; message: string }> }>).find((f) => f.path === 'ivk/config.yaml')?.issues ?? [];
  expect(issues.find((i) => i.message.includes('owner_file_review'))?.code).toBe('config-invalid-value');
  for (const value of [true, false]) {
    const good = project({}, config({ on: value }));
    const files = JSON.parse(runValidate({ cwd: good, json: true }).stdout).files as Array<{ path: string; issues: Array<{ message: string }> }>;
    expect(files.flatMap((f) => f.issues).filter((i) => i.message.includes('owner_file_review')), String(value)).toEqual([]);
  }
});

// --- The documentation drops the bypass

test('owner-file-review: the documentation describes the route', () => {
  const flat = (path: string) => readFileSync(join(REPO, path), 'utf8').replace(/\s+/g, ' ');
  for (const path of ['README.md', 'docs/ci.md', 'docs/commands/guard.md']) {
    const text = flat(path);
    expect(text, path).toContain('owner_file_review');
    expect(text, path).toMatch(/approving review of the pull request at its head commit/);
    expect(text, path).toMatch(/`\.github\/workflows\/archive\.yml` is never on the route/);
    expect(text, path).toMatch(/bypass/);
    expect(text, path).toMatch(/proves nothing where an agent acts through an owner's account/);
  }
});

// --- The judge is the base branch

test('owner-file-review: the setting and the owners come from the base branch', () => {
  // The route off on the base branch, turned on by the pull request itself.
  const { root, head } = pullRequest({ [SCRIPT]: '// changed\n', 'ivk/config.yaml': config({ on: true }) }, config({ on: false }));
  const r = judged(root, facts(head));
  expect(r.exitCode, r.out).toBe(1);
  expect(r.script.join('\n')).toMatch(/owner_file_review is off/);
  expect(r.out).toMatch(/owner_file_review changed/);
  // The worker names itself an owner and approves.
  const named = pullRequest({ [SCRIPT]: '// changed\n', 'ivk/config.yaml': config({ owners: [OWNER, WORKER] }) });
  const self = judged(named.root, facts(named.head, { reviews: [review({ login: WORKER, commit: named.head })] }));
  expect(self.exitCode, self.out).toBe(1);
  expect(self.script.length, self.out).toBe(1);
});

/** A stand-in for `gh` in its own folder: answers the activity, the reviews and the rules from the given answers. */
function fakeGh(answers: { activity: unknown[]; reviews: unknown; rules: unknown[]; fail?: boolean }): { dir: string; calls: () => string } {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-fake-gh-')));
  writeFileSync(join(dir, 'activity.json'), JSON.stringify([answers.activity]));
  writeFileSync(join(dir, 'reviews.json'), JSON.stringify(answers.reviews));
  writeFileSync(join(dir, 'rules.json'), JSON.stringify([answers.rules]));
  writeFileSync(join(dir, 'calls'), '');
  writeFileSync(
    join(dir, 'gh'),
    `#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const dir = ${JSON.stringify(dir)};
const args = process.argv.slice(2);
fs.appendFileSync(path.join(dir, 'calls'), JSON.stringify(args) + '\\n');
if (${answers.fail === true}) { process.stderr.write('HTTP 403: Resource not accessible by integration\\n'); process.exit(1); }
const text = args.join(' ');
const which = text.includes('graphql') ? 'reviews' : text.includes('/activity') ? 'activity' : text.includes('/rules/branches/') ? 'rules' : null;
if (which === null) { process.stderr.write('unexpected: ' + text + '\\n'); process.exit(1); }
process.stdout.write(fs.readFileSync(path.join(dir, which + '.json'), 'utf8'));
`,
  );
  chmodSync(join(dir, 'gh'), 0o755);
  return { dir, calls: () => readFileSync(join(dir, 'calls'), 'utf8') };
}

const reviewsAnswer = (head: string, login = OWNER) => ({
  data: {
    repository: {
      pullRequest: {
        reviews: {
          nodes: [{ databaseId: 11, url: REVIEW_URL, state: 'APPROVED', submittedAt: '2026-12-31T10:00:00Z', lastEditedAt: null, author: { login }, editor: null, commit: { oid: head } }],
          pageInfo: { hasNextPage: false },
        },
      },
    },
  },
});
const STRICT = [{ type: 'required_status_checks', parameters: { strict_required_status_checks_policy: true, required_status_checks: [{ context: 'guard' }] } }];
const runEvent = (head: string, author = WORKER, repo = 'acme/tool', base = 'main') => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-event-')));
  const path = join(dir, 'event.json');
  writeFileSync(
    path,
    JSON.stringify({
      pull_request: { number: 7, user: { login: author }, head: { ref: 'work', sha: head, repo: { full_name: repo } }, base: { ref: base } },
      repository: { full_name: 'acme/tool', default_branch: 'main' },
    }),
  );
  return path;
};
const pushEntry = (actor: string, after: string) => ({ activity_type: 'push', actor: { login: actor }, timestamp: '2026-12-31T09:00:00Z', after, ref: 'refs/heads/work' });

test('owner-file-review: the guard asks GitHub with read access', () => {
  const { root, head } = pullRequest();
  const gh = fakeGh({ activity: [pushEntry(WORKER, head)], reviews: reviewsAnswer(head), rules: STRICT });
  const env = { ...process.env, PATH: `${gh.dir}:${process.env.PATH}`, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '0', GITHUB_REPOSITORY: 'acme/tool', GITHUB_EVENT_PATH: runEvent(head), GH_TOKEN: 'stand-in' };
  const r = spawnSync('node', [BIN, 'guard', 'main'], { cwd: root, encoding: 'utf8', env });
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout).toContain(REVIEW_URL);
  const calls = gh.calls().trim().split('\n').map((l) => JSON.parse(l) as string[]);
  expect(calls.length).toBe(3);
  for (const call of calls) {
    expect(call[0]).toBe('api');
    expect(call.join(' ')).not.toMatch(/--method|-X\b|mutation/);
  }
  expect(calls.map((c) => c.join(' ')).join('\n')).toContain('repos/acme/tool/rules/branches/main');
  // The guard job reads only: contents and pull requests.
  const yaml = parse(workflowText(PREFIX, { owners: true, fileReview: true })) as { permissions: Record<string, string>; jobs: { guard: { permissions?: unknown } } };
  expect(yaml.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
  expect(yaml.jobs.guard.permissions).toBeUndefined();
});

// --- Not knowing fails

test('owner-file-review: what GitHub does not tell keeps the finding', () => {
  const { root, head } = pullRequest();
  const cases: Array<[string, () => FileAsked, RegExp]> = [
    ['unknown', () => ({ unknown: 'gh api failed: HTTP 403' }), /HTTP 403/],
    ['throws', () => { throw new Error('the stand-in broke'); }, /the stand-in broke/],
    ['review time', () => facts(head, { reviews: [review({ commit: head, submittedAt: 'soon' })] }), /does not read/],
    ['review author', () => facts(head, { reviews: [review({ commit: head, login: '' })] }), /does not read/],
    ['review commit', () => facts(head, { reviews: [review({ commit: '' })] }), /does not read/],
    ['push author', () => facts(head, { pushes: [{ actor: '', at: '2026-12-31T09:00:00Z', after: head }] }), /does not read/],
  ];
  for (const [name, answer, reason] of cases) {
    const r = judged(root, answer);
    expect(r.exitCode, name).toBe(1);
    expect(r.script.join('\n'), `${name}: ${r.out}`).toMatch(reason);
  }
  // Asked for real: no run event, a fork, gh failing, a page too many of reviews.
  const gh = fakeGh({ activity: [pushEntry(WORKER, head)], reviews: reviewsAnswer(head), rules: STRICT });
  const env = (over: Record<string, string>) => ({ ...process.env, PATH: `${gh.dir}:${process.env.PATH}`, GITHUB_REPOSITORY: 'acme/tool', GH_TOKEN: 'stand-in', ...over });
  expect(askOwnerFile(env({ GITHUB_EVENT_PATH: '' }), root)).toHaveProperty('unknown');
  expect((askOwnerFile(env({ GITHUB_EVENT_PATH: runEvent(head, WORKER, 'fork/tool') }), root) as { unknown: string }).unknown).toMatch(/another repository/);
  const failing = fakeGh({ activity: [], reviews: {}, rules: [], fail: true });
  expect((askOwnerFile({ ...env({ GITHUB_EVENT_PATH: runEvent(head) }), PATH: `${failing.dir}:${process.env.PATH}` }, root) as { unknown: string }).unknown).toMatch(/HTTP 403/);
  const many = reviewsAnswer(head);
  many.data.repository.pullRequest.reviews.pageInfo.hasNextPage = true;
  const paged = fakeGh({ activity: [pushEntry(WORKER, head)], reviews: many, rules: STRICT });
  expect(askOwnerFile({ ...env({ GITHUB_EVENT_PATH: runEvent(head) }), PATH: `${paged.dir}:${process.env.PATH}` }, root)).toHaveProperty('unknown');
  // A good answer reads as the facts.
  const good = askOwnerFile(env({ GITHUB_EVENT_PATH: runEvent(head) }), root);
  expect(good).toMatchObject({ author: WORKER, head, base: 'main', defaultBranch: 'main', upToDate: true });
  expect((good as { reviews: ReviewFacts[] }).reviews[0]).toMatchObject({ login: OWNER, state: 'APPROVED', commit: head, url: REVIEW_URL });
  // No strict rule: not up to date.
  const loose = fakeGh({ activity: [pushEntry(WORKER, head)], reviews: reviewsAnswer(head), rules: [{ type: 'pull_request', parameters: {} }] });
  expect(askOwnerFile({ ...env({ GITHUB_EVENT_PATH: runEvent(head) }), PATH: `${loose.dir}:${process.env.PATH}` }, root)).toMatchObject({ upToDate: false });
});

// --- The rest stays

test('owner-file-review: the label and the other routes stay', () => {
  // The owner's own label never lets an owner-only file through, the route on or off.
  for (const [files, cfg] of [
    [{ [SCRIPT]: '// changed\n' }, config({ on: false })],
    [{ [JOB_WORKFLOW]: 'name: changed\n' }, config()],
  ] as const) {
    const { root, head } = pullRequest(files, cfg);
    const ownerLabel = () => ({ author: OWNER, label: { actor: OWNER, at: '2026-12-31T09:30:00Z' }, pushes: [{ actor: OWNER, at: '2026-12-31T09:00:00Z', after: head }], head });
    const r = judged(root, { unknown: 'not asked' }, { GUARD_ALLOW_OWNER_STEP: '1' }, ownerLabel);
    expect(r.exitCode, r.out).toBe(1);
    const line = r.out.split('\n').find((l) => l.startsWith('error:') && l.includes(Object.keys(files)[0]));
    expect(line, r.out).toBeDefined();
    expect(line).not.toContain('covers it');
  }
  // approve-by-review counts reviews as before.
  const merged = '2026-12-31T12:00:00Z';
  const named = review({ body: 'Approve intent: demo', commit: 'a'.repeat(40) });
  expect(countReviews([OWNER], [named], merged)).toEqual({ ok: true, named: [{ change: 'demo', review: named }], notes: [] });
  expect(countReviews([OWNER], [], merged)).toEqual({ ok: false, reason: `no owner's review counts: no login in owners (${OWNER}) approved or asked for changes before the merge` });
  const asking = review({ state: 'CHANGES_REQUESTED' });
  expect(countReviews([OWNER], [named, { ...asking, submittedAt: '2026-12-31T11:00:00Z' }], merged)).toEqual({
    ok: false,
    reason: `the latest review of ${OWNER} asks for changes (${REVIEW_URL})`,
  });
  // No runtime dependency is added.
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});
