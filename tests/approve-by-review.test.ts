// The change approve-by-review (#683): an owner approves an intent by an approving pull request
// review that names the change; after the merge the review-approval job records the approval.
// Everything runs in temporary projects: approvals are made by the script there, or by the helpers.
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import Ajv2020Module from 'ajv/dist/2020.js';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { loadChange } from '../src/change/load.js';
import { runApprove } from '../src/commands/approve.js';
import { runValidate } from '../src/commands/validate.js';
import { flowGates } from '../src/change/gates.js';
import { changeHashes } from '../src/change/hashes.js';
import { NEEDS_TERMINAL } from '../src/prompt.js';
import { CANONICAL_CAP, changeFiles, deltaFiles, git, ivk, REPO } from './archive-after-merge/fixture.js';
import { approveIntentAs, cli, fakeTerminal } from './helpers/cli.js';
import { flow2Files, project, write } from './helpers/project.js';
import {
  AFTER_MERGE,
  branch,
  github,
  judgeRun,
  merge,
  onMain,
  OWNER,
  pullAt,
  recordRun,
  route,
  routeConfig,
  routeRepo,
  SCRIPT_FILE,
  TOOL_MODULE,
  toolRuns,
  toolShim,
  unreachable,
  WORKFLOW_FILE,
} from './helpers/review-approval.js';

vi.setConfig({ testTimeout: 60_000 });

// ajv is CommonJS: its default export arrives as `default` or as the module itself.
const Ajv2020 = ((Ajv2020Module as unknown as { default?: unknown }).default ?? Ajv2020Module) as typeof Ajv2020Module;

const ID = 'c1';
const NAMES = `Approve intent: ${ID}`;
const intentFile = (id: string) => `ivk/changes/${id}/intents/cap-${id}/intent.md`;

const gateOpen = (dir: string, id = ID) => {
  const change = loadChange(dir, id);
  return flowGates(change, changeHashes(change), []).intent.open;
};
const approvalsOf = (dir: string, id = ID) => loadChange(dir, id).approvals;

/** A project whose pull request adds change `c1`; the review is at the branch's head. */
function addedChange(config = routeConfig()) {
  const repo = routeRepo({}, config);
  const [head] = branch(repo, 'pr', [(d) => write(d, changeFiles(ID))]);
  const m = merge(repo, 'pr');
  return { repo, head, m };
}

test("approve-by-review: an owner's review that names the change opens the gate after the merge", async () => {
  const { repo, head, m } = addedChange();
  expect(gateOpen(repo.dir)).toBe(false);
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
  expect(r.code, r.log).toBe(0);
  expect(r.records).toBe(1);
  expect(ivk(repo.dir, 'gate', ID, 'intent').exitCode).toBe(0);
  // The approval is pushed to the default branch, one commit on the merge.
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(git(repo.dir, 'rev-parse', 'HEAD'));
  expect(git(repo.dir, 'rev-parse', 'HEAD^')).toBe(m.sha);
});

test('approve-by-review: an approving review that names no change records nothing', async () => {
  const { repo, head, m } = addedChange();
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: 'Looks good to me' }]).api);
  expect(r.records).toBe(0);
  expect(r.log).toMatch(/names no change/);
  expect(approvalsOf(repo.dir)).toEqual([]);
  expect(git(repo.dir, 'rev-parse', 'HEAD')).toBe(m.sha);
});

test('approve-by-review: only the change the review names is approved', async () => {
  const repo = routeRepo();
  const [head] = branch(repo, 'pr', [(d) => write(d, { ...changeFiles('c1'), ...changeFiles('c2') })]);
  const m = merge(repo, 'pr');
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: 'Approve intent: c1' }]).api);
  expect(r.code, r.log).toBe(0);
  expect(gateOpen(repo.dir, 'c1')).toBe(true);
  expect(approvalsOf(repo.dir, 'c2')).toEqual([]);

  // An id may hold an underscore: emphasis around the line is left out, the id is read as written.
  // Loaded here, not at the top: the file must load on code that has no such module yet.
  const { namedChange } = (await import(pathToFileURL(join(REPO, 'src/review-approval/reviews.ts')).href)) as { namedChange: (body: string) => string | null };
  expect(namedChange('Approve intent: fix_login')).toBe('fix_login');
  expect(namedChange('**Approve intent: fix_login**')).toBe('fix_login');
  expect(namedChange('_Approve intent: fix_login_')).toBe('fix_login');
  expect(namedChange('__Approve intent: `fix_login`__.')).toBe('fix_login');
  expect(namedChange('Approve intent: _c1_')).toBe('c1');
  expect(namedChange('Approve intent: a_b_c.')).toBe('a_b_c');
  const under = routeRepo();
  const [at] = branch(under, 'pr', [(d) => write(d, { ...changeFiles('fix_login', { cap: 'cap-a' }), ...changeFiles('fixlogin', { cap: 'cap-b' }) })]);
  const merged = merge(under, 'pr');
  const named = await route(under, merged, github([pullAt(merged.sha)], [{ commit: at, body: '**Approve intent: fix_login**' }]).api);
  expect(named.code, named.log).toBe(0);
  expect(gateOpen(under.dir, 'fix_login')).toBe(true);
  expect(approvalsOf(under.dir, 'fixlogin')).toEqual([]);
});

test("approve-by-review: a pull request that does not show the change's intents records nothing", async () => {
  const repo = routeRepo(changeFiles(ID));
  const specFile = `ivk/changes/${ID}/specs/cap-${ID}/spec.md`;
  for (const [name, path] of [
    ['spec', specFile],
    ['yaml', `ivk/changes/${ID}/change.yaml`],
    ['context', `ivk/changes/${ID}/contexts/notes.md`],
  ] as const) {
    const [head] = branch(repo, name, [(d) => write(d, { [path]: `${readOr(d, path)}\n` })]);
    const m = merge(repo, name);
    const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
    expect(r.records, `${name}: ${r.log}`).toBe(0);
    expect(r.log).toMatch(/does not add or change .*intents\//);
  }
  expect(approvalsOf(repo.dir)).toEqual([]);
});

const readOr = (dir: string, path: string) => {
  try {
    return readFileSync(join(dir, path), 'utf8');
  } catch {
    return '# notes';
  }
};

test('approve-by-review: the record holds what a terminal approval records', async () => {
  const repo = routeRepo(CANONICAL_CAP);
  const [head] = branch(repo, 'pr', [(d) => write(d, deltaFiles('d1', 'Something new is true.'))]);
  const m = merge(repo, 'pr');
  // What `ivk approve` would record for the same files, in a copy of the merge.
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-route-copy-')));
  cpSync(repo.dir, copy, { recursive: true });
  approveIntentAs(copy, 'd1');
  const [terminal] = approvalsOf(copy, 'd1');

  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: 'Approve intent: d1' }]).api);
  expect(r.code, r.log).toBe(0);
  const [recorded] = approvalsOf(repo.dir, 'd1');
  expect(terminal.bound).toBeDefined();
  for (const key of ['seq', 'step', 'digest', 'base', 'bound', 'bound_ids'] as const) expect(recorded[key], key).toEqual(terminal[key]);
  expect(Object.keys(terminal).every((key) => key in recorded)).toBe(true);
});

test('approve-by-review: a push that changes the intent after the review records nothing', async () => {
  const repo = routeRepo();
  const [reviewed] = branch(repo, 'pr', [
    (d) => write(d, changeFiles(ID)),
    (d) => write(d, { [intentFile(ID)]: `${readFileSync(join(d, intentFile(ID)), 'utf8')}\nOne more line.\n` }),
  ]);
  const m = merge(repo, 'pr');
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: reviewed, body: NAMES }]).api);
  expect(r.records).toBe(0);
  expect(r.log).toMatch(/differs at the reviewed commit/);
  expect(approvalsOf(repo.dir)).toEqual([]);
});

test('approve-by-review: every counted review must have seen the merged text', async () => {
  const repo = routeRepo({}, routeConfig({ owners: [OWNER, 'second-owner'] }));
  const [first, second] = branch(repo, 'pr', [
    (d) => write(d, changeFiles(ID)),
    (d) => write(d, { [intentFile(ID)]: `${readFileSync(join(d, intentFile(ID)), 'utf8')}\nOne more line.\n` }),
  ]);
  const m = merge(repo, 'pr');
  const reviews = [
    { commit: first, body: NAMES, login: OWNER },
    { commit: second, body: NAMES, login: 'second-owner' },
  ];
  const r = await route(repo, m, github([pullAt(m.sha)], reviews).api);
  expect(r.records).toBe(0);
  expect(r.log).toMatch(/differs at the reviewed commit/);
  // The same two reviews at the merged text record one approval.
  const both = await judgeRun(repo, m, github([pullAt(m.sha)], reviews.map((x) => ({ ...x, commit: second }))).api);
  expect(both.plan?.records).toHaveLength(1);
});

test('approve-by-review: a canonical change between the review and the merge records nothing', async () => {
  const repo = routeRepo(CANONICAL_CAP);
  const [head] = branch(repo, 'pr', [(d) => write(d, deltaFiles('d1', 'Something new is true.'))]);
  onMain(repo, (d) => write(d, { 'ivk/intents/cap/intent.md': readFileSync(join(d, 'ivk/intents/cap/intent.md'), 'utf8').replace('Something is true.', 'Something else is true.') }));
  const m = merge(repo, 'pr');
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: 'Approve intent: d1' }]).api);
  expect(r.records).toBe(0);
  expect(r.log).toMatch(/differs at the reviewed commit/);
  expect(approvalsOf(repo.dir, 'd1')).toEqual([]);
});

test('approve-by-review: only the pull request merged into the default branch is judged', async () => {
  const { repo, head, m } = addedChange();
  const pulls = [pullAt(m.sha, { number: 1, merged: false }), pullAt(m.sha, { number: 2, base: 'release' })];
  const reviews = { 1: [{ commit: head, body: NAMES }], 2: [{ commit: head, body: NAMES }] };
  const r = await route(repo, m, github(pulls, reviews).api);
  expect(r.records).toBe(0);
  expect(r.log).toMatch(/no pull request was merged into main at/);
  expect(approvalsOf(repo.dir)).toEqual([]);
});

test('approve-by-review: reviews that do not count record nothing', async () => {
  const two = routeConfig({ owners: [OWNER, 'second-owner'] });
  const { repo, head, m } = addedChange(two);
  const cases: Array<[string, Parameters<typeof github>[1], RegExp]> = [
    ['not an owner', [{ commit: head, body: NAMES, login: 'someone-else' }], /no owner's review counts/],
    [
      'approved, then changes asked',
      [
        { commit: head, body: NAMES, at: '2026-12-20T10:00:00Z' },
        { commit: head, body: 'Not yet', state: 'CHANGES_REQUESTED', at: '2026-12-20T11:00:00Z' },
      ],
      /asks for changes/,
    ],
    ['dismissed', [{ commit: head, body: NAMES, state: 'DISMISSED' }], /no owner's review counts/],
    ['after the merge', [{ commit: head, body: NAMES, at: AFTER_MERGE }], /no owner's review counts/],
    [
      'another owner asks for changes',
      [
        { commit: head, body: NAMES },
        { commit: head, body: 'Not yet', state: 'CHANGES_REQUESTED', login: 'second-owner' },
      ],
      /second-owner.*asks for changes/,
    ],
  ];
  for (const [name, reviews, reason] of cases) {
    const judged = await judgeRun(repo, m, github([pullAt(m.sha)], reviews).api);
    expect(judged.plan?.records, name).toEqual([]);
    expect(judged.log, name).toMatch(reason);
  }
});

test('approve-by-review: a dismissed later review records nothing', async () => {
  const { repo, head, m } = addedChange();
  // A dismissal is someone else's act on the owner's later decision: doubt, so nothing counts.
  for (const later of ['Not yet', NAMES]) {
    const reviews = [
      { commit: head, body: NAMES, at: '2026-12-20T10:00:00Z' },
      { commit: head, body: later, state: 'DISMISSED' as const, at: '2026-12-20T11:00:00Z' },
    ];
    const judged = await judgeRun(repo, m, github([pullAt(m.sha)], reviews).api);
    expect(judged.plan?.records, later).toEqual([]);
    expect(judged.log, later).toMatch(/later review of the-owner .*was dismissed/);
  }
  // A dismissed review before the counted approval leaves it standing.
  const earlier = [
    { commit: head, body: 'Not yet', state: 'DISMISSED' as const, at: '2026-12-20T09:00:00Z' },
    { commit: head, body: NAMES, at: '2026-12-20T10:00:00Z' },
  ];
  expect((await judgeRun(repo, m, github([pullAt(m.sha)], earlier).api)).plan?.records).toHaveLength(1);
});

test('approve-by-review: a later comment review does not undo an approval', async () => {
  const { repo, head, m } = addedChange();
  const reviews = [
    { commit: head, body: NAMES, at: '2026-12-20T10:00:00Z' },
    { commit: head, body: '**Verdict: approved.** A remark', state: 'COMMENTED' as const, at: '2026-12-20T11:00:00Z' },
  ];
  const r = await route(repo, m, github([pullAt(m.sha)], reviews).api);
  expect(r.code, r.log).toBe(0);
  expect(gateOpen(repo.dir)).toBe(true);
});

test('approve-by-review: an edited review text records nothing', async () => {
  const { repo, head, m } = addedChange();
  for (const [name, review] of [
    ['edited by another', { commit: head, body: NAMES, editor: 'someone-else', editedAt: '2026-12-20T11:30:00Z' }],
    ['edited after the merge', { commit: head, body: NAMES, editor: OWNER, editedAt: AFTER_MERGE }],
    // Through the owner's account an approval that named nothing could be edited to name a change,
    // so an edit by the owner before the merge names nothing either.
    ['edited by the owner', { commit: head, body: NAMES, editor: OWNER, editedAt: '2026-12-20T11:30:00Z' }],
  ] as const) {
    const judged = await judgeRun(repo, m, github([pullAt(m.sha)], [review]).api);
    expect(judged.plan?.records, name).toEqual([]);
    expect(judged.log, name).toMatch(/edited/);
  }
});

test('approve-by-review: the record names the review it came from', async () => {
  const { repo, head, m } = addedChange();
  const r = await route(repo, m, github([pullAt(m.sha)], [{ id: 11, commit: head, body: NAMES }]).api);
  expect(r.code, r.log).toBe(0);
  const url = 'https://github.com/example/project/pull/7#pullrequestreview-11';
  const entry = (parse(readFileSync(join(repo.dir, `ivk/changes/${ID}/change.yaml`), 'utf8')) as { approvals: Array<Record<string, unknown>> }).approvals[0];
  expect(entry).toMatchObject({ step: 'intent', by: OWNER, via: 'review', review_id: 11, review_url: url, reviewed_commit: head });
  const status = ivk(repo.dir, 'status', ID);
  expect(status.stdout).toContain(`approved by ${OWNER} by review ${url}`);
  const validate = ivk(repo.dir, 'validate');
  expect(validate.exitCode, validate.stdout + validate.stderr).toBe(0);
  // The published schema of change.yaml allows what the job wrote, and nothing beside the documented keys.
  const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
  const schema = ajv.compile(JSON.parse(readFileSync(join(REPO, 'schemas', 'change.schema.json'), 'utf8')) as Record<string, unknown>);
  const written = parse(readFileSync(join(repo.dir, `ivk/changes/${ID}/change.yaml`), 'utf8')) as { approvals: Array<Record<string, unknown>> };
  expect(schema(written), ajv.errorsText(schema.errors)).toBe(true);
  for (const wrong of [{ via: 'terminal' }, { review_id: '11' }, { review_url: 11 }, { reviewed_commit: 11 }]) {
    expect(schema({ ...written, approvals: [{ ...written.approvals[0], ...wrong }] }), JSON.stringify(wrong)).toBe(false);
  }
});

test('approve-by-review: without the setting nothing is recorded', async () => {
  for (const [name, config, reason] of [
    ['no setting', routeConfig({ on: null }), /approve_by_review is off/],
    ['no owners', routeConfig({ owners: [] }), /names no owners/],
  ] as const) {
    const { repo, head, m } = addedChange(config);
    const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
    expect(r.records, name).toBe(0);
    expect(r.log, name).toMatch(reason);
    expect(approvalsOf(repo.dir), name).toEqual([]);
  }
});

test('approve-by-review: a pull request cannot name its own reviewer or turn the route on', async () => {
  // The pull request adds its reviewer to owners.
  const named = routeRepo();
  const [own] = branch(named, 'pr', [(d) => write(d, { ...changeFiles(ID), 'ivk/config.yaml': routeConfig({ owners: [OWNER, 'helper'] }) })]);
  const m1 = merge(named, 'pr');
  const r1 = await route(named, m1, github([pullAt(m1.sha)], [{ commit: own, body: NAMES, login: 'helper' }]).api);
  expect(r1.records).toBe(0);
  expect(approvalsOf(named.dir)).toEqual([]);
  // The pull request turns the route on.
  const off = routeRepo({}, routeConfig({ on: false }));
  const [on] = branch(off, 'pr', [(d) => write(d, { ...changeFiles(ID), 'ivk/config.yaml': routeConfig({ on: true }) })]);
  const m2 = merge(off, 'pr');
  const r2 = await route(off, m2, github([pullAt(m2.sha)], [{ commit: on, body: NAMES }]).api);
  expect(r2.records).toBe(0);
  expect(r2.log).toMatch(/approve_by_review is off/);
  expect(approvalsOf(off.dir)).toEqual([]);
});

test('approve-by-review: a rebase merge records nothing', async () => {
  const repo = routeRepo();
  branch(repo, 'pr', [(d) => write(d, changeFiles(ID)), (d) => write(d, { 'notes.md': 'n\n' })]);
  const m = merge(repo, 'pr', 'rebase');
  const head = git(repo.dir, 'rev-parse', 'HEAD');
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
  expect(r.records).toBe(0);
  expect(r.log).toMatch(/not merged onto the default branch's tip/);
  expect(approvalsOf(repo.dir)).toEqual([]);
});

test('approve-by-review: a broken setting is an error with its line', () => {
  const root = project({}, 'version: 1\nproject: x\napprove_by_review: yes\n');
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(1);
  const files = JSON.parse(r.stdout).files as Array<{ path: string; issues: Array<{ level: string; code: string; line: number; message: string }> }>;
  const issues = files.find((f) => f.path === 'ivk/config.yaml')?.issues ?? [];
  expect(issues).toHaveLength(1);
  expect(issues[0]).toMatchObject({ level: 'error', code: 'config-invalid-value', line: 3 });
  expect(issues[0].message).toContain('approve_by_review');
  for (const value of ['true', 'false']) {
    expect(runValidate({ cwd: project({}, `version: 1\napprove_by_review: ${value}\n`) }).exitCode, value).toBe(0);
  }
});

test('approve-by-review: the documentation says what a review proves', () => {
  const flat = (path: string) => readFileSync(join(REPO, path), 'utf8').replace(/\s+/g, ' ');
  for (const path of ['README.md', 'docs/file-formats.md']) {
    const text = flat(path);
    expect(text, path).toContain('approve_by_review');
    expect(text, path).toMatch(/proves that a login named in `owners` gave it at that commit/);
    expect(text, path).toMatch(/also covers the change's `change.yaml` and `contexts\/`/);
    expect(text, path).toMatch(/proves no more than the label `owner-step`/);
    expect(text, path).toMatch(/only the tool-call hook stands in the way/);
    expect(text, path).toMatch(/own GitHub identity/);
  }
  expect(flat('docs/ci.md')).toContain(WORKFLOW_FILE);
});

test('approve-by-review: the tool comes from the default branch before the merge', async () => {
  const repo = routeRepo();
  const [head] = branch(repo, 'pr', [(d) => write(d, { ...changeFiles(ID), [TOOL_MODULE]: toolShim(repo.log, 'untrusted') })]);
  const m = merge(repo, 'pr');
  const r = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
  expect(r.code, r.log).toBe(0);
  expect(gateOpen(repo.dir)).toBe(true);
  const runs = toolRuns(repo);
  expect(runs.length).toBeGreaterThan(0);
  expect(runs.every((label) => label === 'trusted'), runs.join(', ')).toBe(true);
  // The workflow runs the script as the first parent holds it.
  const workflow = readFileSync(join(REPO, WORKFLOW_FILE), 'utf8');
  expect(workflow).toContain(`git show "$BEFORE:${SCRIPT_FILE}"`);
  expect(workflow).not.toMatch(/run: node scripts\/review-approval\.mjs/);
});

const workflowDoc = (path: string) => parse(readFileSync(join(REPO, path), 'utf8')) as {
  on: unknown;
  permissions: Record<string, string>;
  concurrency?: { group: string; 'cancel-in-progress': boolean };
  jobs: Record<string, { concurrency?: { group: string; 'cancel-in-progress': boolean }; if?: string; permissions?: Record<string, string>; steps: Array<{ uses?: string; with?: Record<string, unknown>; run?: string }> }>;
};

test('approve-by-review: only the push holds a write credential', () => {
  const doc = workflowDoc(WORKFLOW_FILE);
  expect(doc.permissions).toEqual({ contents: 'read' });
  const text = readFileSync(join(REPO, WORKFLOW_FILE), 'utf8');
  for (const [name, job] of Object.entries(doc.jobs)) {
    for (const value of Object.values(job.permissions ?? {})) expect(value, name).not.toBe('write');
    const credential = JSON.stringify(job).includes('secrets.');
    expect(credential, name).toBe(name === 'record');
    for (const step of job.steps.filter((s) => s.uses?.startsWith('actions/checkout'))) {
      if (name !== 'record') expect(step.with?.['persist-credentials'], name).toBe(false);
    }
  }
  expect(Object.keys(doc.jobs)).toEqual(['judge', 'record']);
  expect(doc.jobs.judge.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
  // The record job runs no install, build or test of the checkout.
  const recordRuns = doc.jobs.record.steps.map((s) => s.run ?? '').join('\n');
  expect(recordRuns).not.toMatch(/npm (ci|test|run)/);
  expect(text).toContain('secrets.ARCHIVE_DEPLOY_KEY');
});

test('approve-by-review: the workflow runs one at a time with the archive job', () => {
  const ours = workflowDoc(WORKFLOW_FILE);
  const archive = workflowDoc('.github/workflows/archive.yml');
  // Only the job that pushes is in the archive job's group: a run with nothing to record never
  // enters it, so it cannot displace a waiting archive run.
  expect(archive.concurrency?.group).toBe('archive');
  expect(ours.concurrency).toBeUndefined();
  for (const [name, job] of Object.entries(ours.jobs)) {
    if (name === 'record') {
      expect(job.concurrency).toEqual({ group: archive.concurrency?.group, 'cancel-in-progress': false });
      expect(job.if, 'record runs only with something to record').toMatch(/records != '0'/);
    } else expect(job.concurrency, name).toBeUndefined();
  }
  expect(ours.on).toEqual({ push: { branches: ['main'] } });
});

test('approve-by-review: a failed push records nothing', async () => {
  const { repo, head, m } = addedChange();
  const judged = await judgeRun(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
  expect(judged.plan?.records).toHaveLength(1);
  // The default branch moves before the push.
  const other = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-route-other-')));
  git(other, 'clone', '-q', repo.origin, '.');
  write(other, { 'other.md': 'x\n' });
  git(other, 'add', '-A');
  git(other, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'other');
  git(other, 'push', '-q', 'origin', 'main');
  const moved = git(other, 'rev-parse', 'HEAD');

  const r = await recordRun(repo, judged);
  expect(r.code).toBe(1);
  expect(r.log).toMatch(/push .*refused|could not push/);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(moved);
  expect(git(repo.dir, 'rev-parse', 'HEAD')).toBe(m.sha);
  expect(approvalsOf(repo.dir)).toEqual([]);
});

test('approve-by-review: doubt records nothing', async () => {
  // GitHub cannot be asked.
  const a = addedChange();
  const unasked = await route(a.repo, a.m, unreachable);
  expect(unasked.records).toBe(0);
  expect(unasked.code).toBe(1);
  expect(unasked.log).toMatch(/GitHub could not be asked/);
  // The reviewed commit cannot be had.
  const gone = await route(a.repo, a.m, github([pullAt(a.m.sha)], [{ commit: 'f'.repeat(40), body: NAMES }]).api);
  expect(gone.records).toBe(0);
  expect(gone.log).toMatch(/could not get the reviewed commit/);
  // `ivk approve` would refuse: the change is approved already at that digest.
  const repo = routeRepo();
  const [head] = branch(repo, 'pr', [
    (d) => {
      write(d, changeFiles(ID));
      approveIntentAs(d, ID);
    },
  ]);
  const m = merge(repo, 'pr');
  const again = await route(repo, m, github([pullAt(m.sha)], [{ commit: head, body: NAMES }]).api);
  expect(again.records).toBe(0);
  expect(again.log).toMatch(/ivk approve would refuse/);
  expect(approvalsOf(repo.dir)).toHaveLength(1);
  // A change that changes nothing.
  const empty = routeRepo();
  const emptyFiles = { [`ivk/changes/e1/change.yaml`]: 'id: e1\nflow: 2\nrisk: standard\nimplementer: agent:test\n', 'ivk/changes/e1/intents/.keep': '' };
  const [eh] = branch(empty, 'pr', [(d) => write(d, emptyFiles)]);
  const em = merge(empty, 'pr');
  const none = await route(empty, em, github([pullAt(em.sha)], [{ commit: eh, body: 'Approve intent: e1' }]).api);
  expect(none.records).toBe(0);
  expect(none.log).toMatch(/ivk approve would refuse|does not add or change/);
});

test('approve-by-review: a terminal approval works with the route on', async () => {
  const root = project(flow2Files(ID), routeConfig());
  const r = await runApprove({ cwd: root, change: ID, terminal: fakeTerminal(['', '1']), defaultName: () => 'test:reviewer' });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(gateOpen(root)).toBe(true);
  expect(approvalsOf(root)[0]).not.toHaveProperty('via');
});

test('approve-by-review: owner steps still refuse without a terminal with the route on', () => {
  const root = project(flow2Files(ID), routeConfig());
  for (const step of ['approve', 'accept', 'verdict']) {
    const r = cli(root, [step, ID]);
    expect(r.exitCode, step).toBe(2);
    expect(r.stderr, step).toContain(NEEDS_TERMINAL);
  }
  expect(approvalsOf(root)).toEqual([]);
});

test('approve-by-review: no command records an approval by review', () => {
  const help = cli(project(), ['--help']).stdout;
  expect(help).not.toMatch(/review-approval|by review/i);
  const sources = [join(REPO, 'src/cli.ts'), ...readdirSync(join(REPO, 'src/commands')).map((name) => join(REPO, 'src/commands', name))];
  for (const file of sources) expect(readFileSync(file, 'utf8'), file).not.toMatch(/review-approval/);
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { bin?: Record<string, string>; scripts?: Record<string, string> };
  expect(JSON.stringify(pkg.bin ?? {})).not.toContain('review-approval');
  expect(JSON.stringify(pkg.scripts ?? {})).not.toContain('review-approval');
});
