// owner-identities: the guard counts the label owner-step only from a named owner. Every
// repository is temporary and GitHub is a stand-in: nothing reaches a hosting service.
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runGuard } from '../src/commands/guard.js';
import { runValidate as validate } from '../src/commands/validate.js';
import { guard } from '../src/guard/guard.js';
import { hookStates, installHooks, readHookFiles, WORKFLOW, weakened, workflowText } from '../src/hooks/installed.js';
import { BIN } from './helpers/build.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, project, write } from './helpers/project.js';
import { withCurrentReadme } from './helpers/readme.js';
import { commit, git, PREFIX, repository } from './untrusted/fixture.js';

// These tests start processes (git, the CLI, a stand-in for gh): on a busy machine they take longer than 5 s.
vi.setConfig({ testTimeout: 60_000 });

const ID = 'demo';
const CONFIG = 'ivk/config.yaml';
const NAMES = 'the names of the owners changed';
const NOT_COUNTED = 'the label "owner-step" does not count';
const UNKNOWN = 'could not find out';
const HEAD = 'a'.repeat(40);
const LABELLED = '2026-12-17T10:00:10Z';

const config = (owners?: string[] | string) =>
  `version: 1\ndefault_risk: standard\n${owners === undefined ? '' : `owners: ${JSON.stringify(owners)}\n`}`;

interface Push {
  actor: string;
  at: string;
  after: string;
}
interface Facts {
  author: string;
  label: { actor: string; at: string } | null;
  pushes: Push[];
  head: string;
}

/** What GitHub says about the owner's own step: opened, pushed and labelled by `owner`. */
const facts = (over: Partial<Facts> = {}): Facts => ({
  author: 'owner',
  label: { actor: 'owner', at: LABELLED },
  pushes: [{ actor: 'owner', at: '2026-12-17T10:00:05Z', after: HEAD }],
  head: HEAD,
  ...over,
});

/** A repository whose main names `owners`, and a branch `work` that adds the owner's approval. */
function approvedOnBranch(owners: string[] | string | undefined = ['owner']): string {
  const root = repository(flow2Files(ID), config(owners), { hooks: false });
  approveIntentAs(root, ID);
  commit(root, 'approve');
  return root;
}

/** The guard with the label on, and GitHub answering `answer`; `asked` counts the questions. */
function labelled(root: string, answer: Facts | { unknown: string } | (() => Facts | { unknown: string })) {
  let asked = 0;
  const r = runGuard({
    cwd: root,
    base: 'main',
    env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '1' },
    github: () => {
      asked += 1;
      return typeof answer === 'function' ? answer() : answer;
    },
  } as Parameters<typeof runGuard>[0]);
  return { exitCode: r.exitCode, out: r.stdout + r.stderr, asked };
}

const configIssues = (root: string) => {
  withCurrentReadme(root);
  const r = validate({ cwd: root, json: true });
  const files = JSON.parse(r.stdout).files as { path: string; issues: { level: string; code: string; message: string }[] }[];
  return { exitCode: r.exitCode, issues: files.find((f) => f.path === CONFIG)?.issues ?? [] };
};

// --- A project names its owners

test('owner-identities: reading the names', async () => {
  const { ownersOf } = await import('../src/owners.js');
  expect(ownersOf({ owners: ['alice', 'Bob-2'] })).toEqual({ set: true, names: ['alice', 'Bob-2'], issues: [] });
  expect(ownersOf({ owners: [] })).toEqual({ set: false, names: [], issues: [] });
  expect(ownersOf({})).toEqual({ set: false, names: [], issues: [] });
  const { exitCode, issues } = configIssues(project({}, config(['alice', 'Bob-2'])));
  expect(exitCode).toBe(0);
  expect(issues.filter((i) => i.message.includes('owners'))).toEqual([]);
});

test('owner-identities: a key with no value is a warning', async () => {
  const { ownersOf } = await import('../src/owners.js');
  // Read as no setting, as an absent key: the guard does not check who made an owner step.
  expect(ownersOf({ owners: null })).toEqual({ set: false, names: [], issues: [] });
  for (const line of ['owners:\n', 'owners: ~\n']) {
    const { exitCode, issues } = configIssues(project({}, `version: 1\ndefault_risk: standard\n${line}`));
    expect(exitCode, line).toBe(0);
    const issue = issues.find((i) => i.code === 'owners-no-value');
    expect(issue?.level, line).toBe('warning');
    expect(issue?.message).toContain('names no one');
  }
  // An empty list is a deliberate "no one" and stays silent, as the spec's reading says.
  expect(configIssues(project({}, config([]))).issues.filter((i) => i.message.includes('owners'))).toEqual([]);
});

test.each([
  ['a string', 'owners: alice\n'],
  ['a map', 'owners:\n  alice: true\n'],
  ['a list holding a number', 'owners:\n  - 3\n'],
  ['a login with a space', 'owners:\n  - "al ice"\n'],
  ['a login starting with a hyphen', 'owners:\n  - "-alice"\n'],
  ['a login of 40 characters', `owners:\n  - "${'a'.repeat(40)}"\n`],
])('owner-identities: broken values (%s) are owners-invalid', (_name, line) => {
  const { exitCode, issues } = configIssues(project({}, `version: 1\ndefault_risk: standard\n${line}`));
  expect(exitCode).toBe(1);
  const issue = issues.find((i) => i.code === 'owners-invalid');
  expect(issue?.level).toBe('error');
});

// --- Only an owner's step is accepted

test("owner-identities: the owner's own step", () => {
  const r = labelled(approvedOnBranch(), facts());
  expect(r.exitCode, r.out).toBe(0);
  expect(r.asked).toBe(1);
  expect(r.out).toMatch(/notice: .*approvals changed/);
  expect(r.out).toContain('added by owner, a named owner');
});

test.each([
  ['opened by another', facts({ author: 'agent-bot' }), 'opened the pull request'],
  ['labelled by another', facts({ label: { actor: 'agent-bot', at: LABELLED } }), 'added the label'],
])('owner-identities: another opened it or added the label (%s)', (_name, answer, act) => {
  const r = labelled(approvedOnBranch(), answer);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/error: .*approvals changed/);
  expect(r.out).not.toMatch(/notice: .*approvals changed/);
  const line = r.out.split('\n').find((l) => l.includes(NOT_COUNTED));
  expect(line, r.out).toBeDefined();
  expect(line).toContain('agent-bot');
  expect(line).toContain(act);
  expect(line).toContain('owners');
  expect(line).toContain(CONFIG);
});

test('owner-identities: logins match without regard to case', () => {
  const r = labelled(approvedOnBranch(['Owner']), facts());
  expect(r.exitCode, r.out).toBe(0);
  expect(r.asked).toBe(1);
  expect(r.out).toContain('a named owner');
});

/** A stand-in for `gh` in its own folder: answers the issue events and the activity from files, or fails. */
function fakeGh(answers: { events?: unknown[]; activity?: unknown[]; fail?: boolean }): { dir: string; calls: () => string } {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-fake-gh-')));
  writeFileSync(join(dir, 'events.json'), JSON.stringify([answers.events ?? []]));
  writeFileSync(join(dir, 'activity.json'), JSON.stringify([answers.activity ?? []]));
  writeFileSync(join(dir, 'calls'), '');
  writeFileSync(
    join(dir, 'gh'),
    `#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const dir = ${JSON.stringify(dir)};
const args = process.argv.slice(2).join(' ');
fs.appendFileSync(path.join(dir, 'calls'), args + '\\n');
if (${answers.fail === true}) { process.stderr.write('HTTP 403: Resource not accessible by integration\\n'); process.exit(1); }
const which = args.includes('/issues/') ? 'events' : args.includes('/activity') ? 'activity' : null;
if (which === null) { process.stderr.write('unexpected: ' + args + '\\n'); process.exit(1); }
process.stdout.write(fs.readFileSync(path.join(dir, which + '.json'), 'utf8'));
`,
  );
  chmodSync(join(dir, 'gh'), 0o755);
  return { dir, calls: () => readFileSync(join(dir, 'calls'), 'utf8') };
}

const labelEvent = (actor: string, at = LABELLED) => ({ event: 'labeled', actor: { login: actor }, label: { name: 'owner-step' }, created_at: at });
const pushEntry = (actor: string, after: string, at = '2026-12-17T10:00:05Z') => ({
  activity_type: 'push',
  actor: { login: actor },
  timestamp: at,
  after,
  before: '0'.repeat(40),
  ref: 'refs/heads/work',
});

/** The run event GitHub writes for a pull request, in a file of its own. */
function runEvent(event: unknown): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-event-')));
  const path = join(dir, 'event.json');
  writeFileSync(path, JSON.stringify(event));
  return path;
}
const prEvent = (head: string, author = 'owner', repo = 'owner/project') => ({
  pull_request: { number: 7, user: { login: author }, head: { ref: 'work', sha: head, repo: { full_name: repo } } },
});

test('owner-identities: through the built binary', () => {
  const root = approvedOnBranch();
  const head = git(root, 'rev-parse', 'HEAD');
  const run = (who: string) => {
    const gh = fakeGh({ events: [labelEvent(who)], activity: [pushEntry(who, head)] });
    const r = spawnSync('node', [BIN, 'guard', 'main'], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${gh.dir}:${process.env.PATH}`,
        GITHUB_ACTIONS: '',
        GUARD_ALLOW_OWNER_STEP: '1',
        GITHUB_REPOSITORY: 'owner/project',
        GITHUB_EVENT_PATH: runEvent(prEvent(head, who)),
        GH_TOKEN: 'stand-in',
      },
    });
    return { exitCode: r.status, out: r.stdout + r.stderr, calls: gh.calls() };
  };
  const owner = run('owner');
  expect(owner.exitCode, owner.out).toBe(0);
  expect(owner.out).toMatch(/notice: .*approvals changed/);
  expect(owner.calls).toContain('repos/owner/project/issues/7/events');
  expect(owner.calls).toContain('repos/owner/project/activity');
  const other = run('agent-bot');
  expect(other.exitCode, other.out).toBe(1);
  expect(other.out).toContain(NOT_COUNTED);
  expect(other.out).toContain('agent-bot');
});

// --- The names come from the base branch

test('owner-identities: the names come from the base branch', () => {
  const root = repository(flow2Files(ID), config(['owner']), { hooks: false });
  approveIntentAs(root, ID);
  write(root, { [CONFIG]: config(['owner', 'agent-bot']) });
  commit(root, 'approve and name myself');
  const r = labelled(root, facts({ author: 'agent-bot', label: { actor: 'agent-bot', at: LABELLED }, pushes: [{ actor: 'agent-bot', at: '2026-12-17T10:00:05Z', after: HEAD }] }));
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toContain(NOT_COUNTED);
  expect(r.out).toMatch(new RegExp(`error: ${CONFIG}: ${NAMES}`));
  expect(r.out).toMatch(/error: .*approvals changed/);

  // The way back in for an owner missing from the list: they cannot add themselves, a named owner can.
  const locked = repository({}, config(['owner']), { hooks: false });
  write(locked, { [CONFIG]: config(['owner', 'locked-out']) });
  commit(locked, 'name the missing owner');
  const by = (login: string) => facts({ author: login, label: { actor: login, at: LABELLED }, pushes: [{ actor: login, at: '2026-12-17T10:00:05Z', after: HEAD }] });
  const self = labelled(locked, by('locked-out'));
  expect(self.exitCode, self.out).toBe(1);
  expect(self.out).toMatch(new RegExp(`error: ${CONFIG}: ${NAMES}`));
  const named = labelled(locked, by('owner'));
  expect(named.exitCode, named.out).toBe(0);
  expect(named.out).toMatch(new RegExp(`notice: ${CONFIG}: ${NAMES}`));
});

test('owner-identities: a name the tip took out does not count', () => {
  const root = repository(flow2Files(ID), config(['owner', 'former']), { hooks: false });
  // The base branch moves on: the owner took "former" out.
  git(root, 'switch', '-q', 'main');
  write(root, { [CONFIG]: config(['owner']) });
  commit(root, 'owners: only owner');
  git(root, 'switch', '-q', 'work');
  approveIntentAs(root, ID);
  commit(root, 'approve');
  const former = { actor: 'former', at: LABELLED };
  const r = labelled(root, facts({ author: 'former', label: former, pushes: [{ actor: 'former', at: '2026-12-17T10:00:05Z', after: HEAD }] }));
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toContain(NOT_COUNTED);
  expect(r.out).toContain('former');
});

// --- Changing the names is an owner's step

test.each([
  ['adding them', undefined, ['owner']],
  ['naming another', ['owner'], ['agent-bot']],
  ['removing the key', ['owner'], undefined],
  ['emptying the list', ['owner'], []],
  ['setting a string', ['owner'], 'owner'],
])('owner-identities: changing the names is a finding (%s)', (_name, before, after) => {
  const head = project({}, config(before as string[] | undefined));
  const base = project({}, config(before as string[] | undefined));
  write(head, { [CONFIG]: config(after as string[] | string | undefined) });
  const result = guard({ base, head });
  const line = result.violations.find((v) => v.includes(NAMES));
  expect(line, result.violations.join('\n')).toBeDefined();
  expect(line!.startsWith(`${CONFIG}: `)).toBe(true);
  expect(line).toContain('owners');
  expect(line).toContain('owner-step');
  expect(result.ownerStep).toContain(line);
});

test('owner-identities: the same names in another order or case', () => {
  const base = project({}, config(['alice', 'bob']));
  const reordered = project({}, config(['Bob', 'alice']));
  const other = project({}, config(['Bob', 'carol']));
  expect(guard({ base, head: reordered }).violations.filter((v) => v.includes(NAMES))).toEqual([]);
  expect(guard({ base, head: other }).violations.filter((v) => v.includes(NAMES))).toHaveLength(1);
});

test('owner-identities: the first names pass with the label as today', () => {
  const root = repository({}, config(), { hooks: false });
  write(root, { [CONFIG]: config(['owner']) });
  commit(root, 'name the owner');
  const r = labelled(root, facts({ author: 'anyone', label: { actor: 'anyone', at: LABELLED } }));
  expect(r.exitCode, r.out).toBe(0);
  expect(r.asked).toBe(0);
  expect(r.out).toMatch(new RegExp(`notice: ${CONFIG}: ${NAMES}`));
});

// --- Another's push ends the acceptance

test("owner-identities: another's push after the label", () => {
  const root = approvedOnBranch();
  const before = labelled(root, facts({ pushes: [{ actor: 'agent-bot', at: '2026-12-17T10:00:01Z', after: 'b'.repeat(40) }, { actor: 'owner', at: '2026-12-17T10:00:05Z', after: HEAD }] }));
  expect(before.exitCode, before.out).toBe(0);
  const ownerAfter = labelled(root, facts({ pushes: [{ actor: 'owner', at: '2026-12-17T10:00:05Z', after: 'b'.repeat(40) }, { actor: 'owner', at: '2026-12-17T10:05:00Z', after: HEAD }] }));
  expect(ownerAfter.exitCode, ownerAfter.out).toBe(0);
  const otherAfter = labelled(root, facts({ pushes: [{ actor: 'owner', at: '2026-12-17T10:00:05Z', after: 'b'.repeat(40) }, { actor: 'agent-bot', at: '2026-12-17T10:05:00Z', after: HEAD }] }));
  expect(otherAfter.exitCode, otherAfter.out).toBe(1);
  const line = otherAfter.out.split('\n').find((l) => l.includes(NOT_COUNTED));
  expect(line, otherAfter.out).toContain('agent-bot');
  expect(line).toContain('pushed');
  expect(line).toContain('after the label');
  // In the same second as the label counts as after it.
  const sameSecond = labelled(root, facts({ pushes: [{ actor: 'agent-bot', at: LABELLED, after: HEAD }] }));
  expect(sameSecond.exitCode, sameSecond.out).toBe(1);
  // The owner reads it and adds the label again.
  const again = labelled(
    root,
    facts({ label: { actor: 'owner', at: '2026-12-17T11:00:00Z' }, pushes: [{ actor: 'agent-bot', at: '2026-12-17T10:05:00Z', after: HEAD }] }),
  );
  expect(again.exitCode, again.out).toBe(0);
});

// --- Not knowing fails

test('owner-identities: not knowing fails', () => {
  const root = approvedOnBranch();
  const head = git(root, 'rev-parse', 'HEAD');
  const run = (env: Record<string, string>, gh: ReturnType<typeof fakeGh>) => {
    const r = runGuard({
      cwd: root,
      base: 'main',
      env: { ...process.env, PATH: `${gh.dir}:${process.env.PATH}`, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '1', GITHUB_REPOSITORY: 'owner/project', GH_TOKEN: 'stand-in', ...env },
    });
    return { exitCode: r.exitCode, out: r.stdout + r.stderr };
  };
  const good = { events: [labelEvent('owner')], activity: [pushEntry('owner', head)] };
  const cases: Array<[string, Record<string, string>, ReturnType<typeof fakeGh>]> = [
    ['no run event', { GITHUB_EVENT_PATH: '' }, fakeGh(good)],
    ['an event without a pull request', { GITHUB_EVENT_PATH: runEvent({ push: {} }) }, fakeGh(good)],
    ['GitHub failing', { GITHUB_EVENT_PATH: runEvent(prEvent(head)) }, fakeGh({ ...good, fail: true })],
    ['no labeled record', { GITHUB_EVENT_PATH: runEvent(prEvent(head)) }, fakeGh({ ...good, events: [] })],
    ['a head in another repository', { GITHUB_EVENT_PATH: runEvent(prEvent(head, 'owner', 'someone/fork')) }, fakeGh(good)],
    ['no push of the judged commit', { GITHUB_EVENT_PATH: runEvent(prEvent(head)) }, fakeGh({ ...good, activity: [pushEntry('owner', 'c'.repeat(40))] })],
  ];
  for (const [name, env, gh] of cases) {
    const r = run(env, gh);
    expect(r.exitCode, `${name}: ${r.out}`).toBe(1);
    expect(r.out, name).toMatch(/error: .*approvals changed/);
    expect(r.out, name).toContain(NOT_COUNTED);
    expect(r.out, name).toContain(UNKNOWN);
  }
  // The same, answered well, passes.
  const ok = run({ GITHUB_EVENT_PATH: runEvent(prEvent(head)) }, fakeGh(good));
  expect(ok.exitCode, ok.out).toBe(0);
});

test('owner-identities: names that do not read fail', () => {
  const root = repository({}, 'version: 1\nowners: [owner\n', { hooks: false });
  write(root, { 'notes.md': 'n\n' });
  commit(root, 'a note');
  const r = labelled(root, facts());
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toContain(NOT_COUNTED);
  expect(r.out).toContain('could not read the names');

  // A value that is there but no list (a string, a map) is no "no setting": the label fails closed.
  for (const value of ['owners: owner\n', 'owners:\n  owner: true\n']) {
    const broken = repository(flow2Files(ID), `version: 1\ndefault_risk: standard\n${value}`, { hooks: false });
    approveIntentAs(broken, ID);
    commit(broken, 'approve');
    const judged = labelled(broken, facts());
    expect(judged.exitCode, `${value}: ${judged.out}`).toBe(1);
    expect(judged.out).toContain(NOT_COUNTED);
    expect(judged.out).toMatch(/error: .*approvals changed/);
  }

  // A config.yaml that is there but does not read (a link that points nowhere) is not a project without one.
  const linked = repository(flow2Files(ID), config(), {
    hooks: false,
    prepare: (at) => {
      rmSync(join(at, CONFIG));
      symlinkSync('nowhere.yaml', join(at, CONFIG));
    },
  });
  rmSync(join(linked, CONFIG));
  writeFileSync(join(linked, CONFIG), config());
  approveIntentAs(linked, ID);
  commit(linked, 'approve');
  const dangling = labelled(linked, facts());
  expect(dangling.exitCode, dangling.out).toBe(1);
  expect(dangling.out).toContain('could not read the names');
  expect(dangling.out).toMatch(/error: .*approvals changed/);
  // validate does not take that folder for a project, so it does not pass either.
  const unread = project({}, config());
  rmSync(join(unread, CONFIG));
  symlinkSync('nowhere.yaml', join(unread, CONFIG));
  const checked = validate({ cwd: unread, json: true });
  expect(checked.exitCode, checked.stdout + checked.stderr).toBe(2);
  expect(checked.stderr).toContain('ivk/config.yaml');
});

// --- The guard workflow gains read access only

const workflowOf = (root: string) => parse(readFileSync(join(root, WORKFLOW), 'utf8')) as {
  permissions: Record<string, string>;
  jobs: { guard: { steps: Array<{ name?: string; run?: string; uses?: string; with?: Record<string, unknown>; env?: Record<string, string> }> } };
};

test('owner-identities: the workflow with owners reads and nothing more', () => {
  const root = project({}, config(['owner']));
  installHooks(root, { command: PREFIX });
  const workflow = workflowOf(root);
  expect(workflow.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
  const steps = workflow.jobs.guard.steps;
  const withToken = steps.filter((s) => JSON.stringify(s).includes('github.token'));
  expect(withToken).toHaveLength(1);
  expect(withToken[0].run).toContain(`${PREFIX} guard`);
  expect(withToken[0].env?.GH_TOKEN).toBe('${{ github.token }}');
});

test('owner-identities: either workflow text is current', () => {
  const plain = workflowText(PREFIX);
  const owned = (workflowText as (prefix: string, opts?: { owners?: boolean }) => string)(PREFIX, { owners: true });
  expect(owned).not.toBe(plain);
  for (const text of [plain, owned]) {
    const root = project();
    write(root, { [WORKFLOW]: text });
    expect(hookStates(root).find((h) => h.file === WORKFLOW)?.state).toBe('current');
  }
  const [a, b] = [project(), project()];
  write(a, { [WORKFLOW]: plain });
  write(b, { [WORKFLOW]: owned });
  expect(weakened(readHookFiles(a, false), readHookFiles(b, false))).toEqual([]);
  expect(weakened(readHookFiles(b, false), readHookFiles(a, false))).toEqual([]);
  // A pull request that switches the text is no finding.
  const root = repository({}, config(), { hooks: true });
  write(root, { [WORKFLOW]: owned.replace(PREFIX, PREFIX) });
  commit(root, 'the workflow with owners');
  const r = runGuard({ cwd: root, base: 'main', env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '0' } });
  expect(r.exitCode, r.stdout).toBe(0);
});

test("owner-identities: the guard's job gains no other right", () => {
  for (const owners of [undefined, ['owner']]) {
    const root = project({}, config(owners));
    installHooks(root, { command: PREFIX });
    const workflow = workflowOf(root);
    for (const value of Object.values(workflow.permissions)) expect(value).toBe('read');
    expect(Object.keys(workflow.permissions).sort()).toEqual(owners === undefined ? ['contents'] : ['contents', 'pull-requests']);
    const steps = workflow.jobs.guard.steps;
    for (const step of steps.filter((s) => s.uses?.startsWith('actions/checkout'))) expect(step.with?.['persist-credentials']).toBe(false);
    const tokenAt = steps.findIndex((s) => JSON.stringify(s).includes('github.token'));
    if (owners === undefined) {
      expect(tokenAt).toBe(-1);
    } else {
      // Only the last step, the guard, after the pull request is read and moved out of the judge's folder.
      expect(tokenAt).toBe(steps.length - 1);
      const moved = steps.findIndex((s) => s.run?.startsWith('mv '));
      expect(moved).toBeGreaterThan(-1);
      expect(tokenAt).toBeGreaterThan(moved);
    }
  }
});

// --- The owners are documented

test('owner-identities: documented', () => {
  const read = (path: string) => readFileSync(path, 'utf8');
  expect(read('README.md')).toContain('owners');
  for (const [path, texts] of [
    ['docs/file-formats.md', ['owners']],
    ['docs/commands/guard.md', ['owners', NOT_COUNTED, UNKNOWN]],
    ['docs/commands/validate.md', ['owners-invalid']],
    ['docs/ci.md', ['owners', 'pull-requests: read']],
    ['docs/hooks.md', ['owners', 'pull-requests: read']],
  ] as const) {
    for (const text of texts) expect(read(path), `${path}: ${text}`).toContain(text);
  }
});

// --- risk-policy-origin: the guard asks GitHub about a request, with read access only

const REQUEST_CONFIG = `version: 1\ndefault_risk: standard\nowners: ["owner"]\nrisk:\n  standard:\n    intent: policy\n    request: required\n`;

test('risk-policy-origin: the workflow for a request key reads issues and nothing more', () => {
  const root = project({}, REQUEST_CONFIG);
  installHooks(root, { command: PREFIX });
  const workflow = workflowOf(root);
  expect(workflow.permissions).toEqual({ contents: 'read', 'pull-requests': 'read', issues: 'read' });
  // The text is a current one, and switching to it weakens nothing.
  expect(hookStates(root).find((h) => h.file === WORKFLOW)?.state).toBe('current');
  const plain = project({}, config(['owner']));
  installHooks(plain, { command: PREFIX });
  expect(weakened(readHookFiles(plain, false), readHookFiles(root, false))).toEqual([]);
  // The token is still handed to the guard step alone.
  expect(workflow.jobs.guard.steps.filter((s) => JSON.stringify(s).includes('github.token'))).toHaveLength(1);
});

/** A pull request that changes the spec of a change naming request 12, judged with `askRequest`. */
function requestJudged(askRequest: (n: number) => unknown, files: Record<string, string> = {}) {
  const base = project(flow2Files(ID, { extra: 'request: 12\n' }), REQUEST_CONFIG);
  const head = mkdtempSync(join(tmpdir(), 'ivk-request-'));
  spawnSync('cp', ['-R', `${base}/.`, head]);
  write(head, { [`ivk/changes/${ID}/specs/cap/spec.md`]: `${readFileSync(join(base, `ivk/changes/${ID}/specs/cap/spec.md`), 'utf8')}\n`, ...files });
  return guard({ base, head, askRequest } as Parameters<typeof guard>[0]);
}

test('risk-policy-origin: a request the guard cannot read fails', () => {
  const answers: Array<() => unknown> = [
    () => ({ unknown: 'gh api graphql failed: HTTP 403' }),
    () => {
      throw new Error('the network is down');
    },
  ];
  for (const answer of answers) {
    const found = requestJudged(answer).violations.filter((v) => v.includes('request #12'));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(UNKNOWN);
    expect(found[0]).toContain(`ivk approve ${ID}`);
  }
});

test('risk-policy-origin: no file or environment variable makes a request count', () => {
  // A file in the pull request that claims GitHub's answer is read by nothing.
  const claimed = {
    [`ivk/changes/${ID}/request.json`]: JSON.stringify({ kind: 'Issue', labels: ['ivk-request'] }),
    'ivk/request.yaml': 'request: 12\ncounts: true\n',
  };
  expect(requestJudged(() => ({ unknown: 'no answer' }), claimed).violations.some((v) => v.includes('request #12'))).toBe(true);
  // The guard command, with every variable an agent might set and no gh on the path: still a finding.
  const root = repository(flow2Files(ID, { extra: 'request: 12\n' }), REQUEST_CONFIG, { hooks: false });
  write(root, { [`ivk/changes/${ID}/specs/cap/spec.md`]: 'changed\n', ...claimed });
  commit(root, 'work on the change');
  const empty = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-no-gh-')));
  const r = runGuard({
    cwd: root,
    base: 'main',
    env: {
      PATH: empty,
      GITHUB_ACTIONS: '',
      GUARD_ALLOW_OWNER_STEP: '1',
      GITHUB_REPOSITORY: 'acme/tool',
      IVK_REQUEST: '12',
      IVK_REQUEST_COUNTS: '1',
      GH_TOKEN: 'x',
    },
    github: () => facts(),
  } as Parameters<typeof runGuard>[0]);
  expect(r.exitCode, r.stdout).toBe(1);
  const line = r.stdout.split('\n').find((l) => l.includes('request #12'));
  expect(line).toBeDefined();
  expect(line).toContain(UNKNOWN);
  // The label owner-step covers no request finding.
  expect(line).not.toContain('covers it');
});
