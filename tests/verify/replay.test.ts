import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Ajv2020Module from 'ajv/dist/2020.js';
import { expect, test, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify, type VerifyOptions } from '../../src/commands/verify.js';
import { readRedRuns, readRuns } from '../../src/verify/record.js';
import { BIN, REPO } from '../helpers/build.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { earlierFiles, flow2Files, project, snapshot, write } from '../helpers/project.js';

// Every test here makes git repositories and starts checks for real.
vi.setConfig({ testTimeout: 120_000 });

/* ------------------------------------------------------------------ the project */

const C = 'ivk/changes/c1';
const VERIFY = `${C}/verify.yaml`;
const BOUND = 'red: required\n';
const CONFIG = 'version: 1\nverify:\n  test_paths:\n    - "tests/**"\n';

/** The code at red, and as the change leaves it. */
const OLD_CODE = 'export const value = 1;\nexport const other = 1;\n';
const NEW_CODE = 'export const value = 2;\nexport const other = 1;\n';
const S_TEST = "import { value } from '../code.mjs';\nif (value !== 2) process.exit(1);\n";
const A_TEST = "import { other } from '../code.mjs';\nif (other !== 1) process.exit(1);\n";
/** `S_TEST` with its assertion taken out: it passes on any code. */
const WEAK_TEST = "import { value } from '../code.mjs';\nvoid value;\n";

const scenario = (name: string, ...lines: string[]) => `#### Scenario: ${name}\n- GIVEN a\n- WHEN b\n- THEN c\n${lines.map((l) => `- ${l}\n`).join('')}`;
const spec = (...scenarios: string[]) =>
  `# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n${scenarios.join('')}` +
  '## Constraint Checks\n### Constraint: A\n- BASELINE: the code does this already\n- CHECK: `node tests/a.mjs`\n';
const S = scenario('S', 'CHECK: `node tests/s.mjs`');
const SPEC = spec(S);

const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const commit = (root: string, message = 'work') => {
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '--allow-empty', '-m', message);
  return git(root, 'rev-parse', 'HEAD');
};

const FILES = { 'code.mjs': OLD_CODE, 'tests/s.mjs': S_TEST, 'tests/a.mjs': A_TEST };

/** A project with the change `c1`, bound to red before green, in a git repository with everything committed. */
function repository(options: { spec?: string; config?: string; files?: Record<string, string>; extra?: string } = {}): string {
  const root = project(
    { ...FILES, ...flow2Files('c1', { spec: options.spec ?? SPEC, extra: options.extra ?? BOUND }), ...options.files },
    options.config ?? CONFIG,
  );
  git(root, 'init', '-q', '-b', 'main');
  commit(root, 'start');
  return root;
}

const verify = (root: string, options: Partial<VerifyOptions> & { replay?: boolean; since?: string } = {}) =>
  runVerify({ cwd: root, change: 'c1', ...options } as VerifyOptions);
const red = (root: string) => verify(root, { red: true });
const replay = (root: string, options: object = {}) => verify(root, { replay: true, ...options });
const since = (root: string, options: object = {}) => runVerify({ cwd: root, replay: true, since: 'main', ...options } as VerifyOptions);
type Run = Record<string, unknown> & { items: Array<Record<string, unknown>> };
const runs = (root: string, file = VERIFY): Run[] => parse(readFileSync(join(root, file), 'utf8')).runs;
const replays = (root: string) => runs(root).filter((r) => r.kind === 'replay');
const fidelity = (root: string) => readFileSync(join(root, C, 'fidelity.md'), 'utf8');
/** The Red column of the row of `item`. */
const redOf = (root: string, item: string) =>
  fidelity(root)
    .split('\n')
    .find((l) => l.startsWith(`| cap | `) && l.split(' | ')[2] === item)!
    .split(' | ')
    .at(-1)!
    .replace(/ \|$/, '');

/** Red recorded on a clean commit, then the code written and committed. */
function built(options: Parameters<typeof repository>[0] = {}): string {
  const root = repository(options);
  const r = red(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  write(root, { 'code.mjs': NEW_CODE });
  commit(root, 'code');
  return root;
}

/** Edit the recorded red runs, as a hand would. */
function editRuns(root: string, edit: (run: Run) => void, file = VERIFY): void {
  const all = runs(root, file);
  all.filter((r) => r.kind === 'red').forEach(edit);
  const doc = parse(readFileSync(join(root, file), 'utf8'));
  writeFileSync(join(root, file), stringify({ ...doc, runs: all }));
}

/** The built CLI with a temporary folder of its own, so what it leaves there can be seen. */
function inTemp(root: string, args: string[], env: Record<string, string> = {}) {
  const temp = realpathSync(mkdtempSync(join(tmpdir(), 'replay-test-')));
  const r = spawnSync('node', [BIN, ...args], { cwd: root, input: '', encoding: 'utf8', env: { ...process.env, TMPDIR: temp, ...env } });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr, left: readdirSync(temp) };
}

const Ajv2020 = ((Ajv2020Module as unknown as { default?: unknown }).default ?? Ajv2020Module) as typeof Ajv2020Module;
function schemaErrors(name: string, value: unknown): string | null {
  const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
  const json = join(REPO, 'schemas/json');
  for (const f of readdirSync(json).filter((x) => x.startsWith('_'))) ajv.addSchema(JSON.parse(readFileSync(join(json, f), 'utf8')));
  const validate = ajv.compile(JSON.parse(readFileSync(join(REPO, 'schemas', `${name}.schema.json`), 'utf8')));
  return validate(value) ? null : ajv.errorsText(validate.errors, { separator: '\n' });
}

/* ------------------------------------------------------------------ the red run names its commit */

test('a red run names its commit and a clean tree', () => {
  const root = repository();
  expect(red(root).exitCode).toBe(0);
  expect(runs(root)[0]).toMatchObject({ kind: 'red', commit: git(root, 'rev-parse', 'HEAD'), clean: true });
});

test('a red run on a dirty tree says so', () => {
  const untracked = repository();
  write(untracked, { 'new.txt': 'x' });
  red(untracked);
  expect(runs(untracked)[0]).toMatchObject({ commit: git(untracked, 'rev-parse', 'HEAD'), clean: false });
  const changed = repository();
  write(changed, { 'code.mjs': `${OLD_CODE}\n` });
  red(changed);
  expect(runs(changed)[0]).toMatchObject({ clean: false });
});

test('the record of an earlier run does not make the tree dirty', () => {
  const root = repository();
  red(root);
  red(root); // verify.yaml is untracked
  commit(root);
  red(root);
  red(root); // verify.yaml is tracked and changed
  expect(runs(root).map((r) => r.clean)).toEqual([true, true, true, true]);
  write(root, { 'new.txt': 'x' });
  red(root);
  expect(runs(root).at(-1)).toMatchObject({ clean: false });
});

test('outside git a red run records neither', () => {
  const root = project({ ...FILES, ...flow2Files('c1', { spec: SPEC, extra: BOUND }) }, CONFIG);
  expect(red(root).exitCode).toBe(0);
  expect(runs(root)[0]).not.toHaveProperty('commit');
  expect(runs(root)[0]).not.toHaveProperty('clean');
});

/* ------------------------------------------------------------------ the replay */

test('replay passes when the new checks fail on the code at red', () => {
  const root = built();
  const r = replay(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1: run 2 is a replay; 2 of 2 items did on the code at red what their class says');
});

test('a check that passes on the code at red is named', () => {
  const root = built();
  write(root, { 'tests/s.mjs': WEAK_TEST });
  const r = replay(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S: new, but `node tests/s.mjs` passed on the code at red');
  expect(r.stderr).toContain('it no longer tests the change');
  expect(r.stderr).not.toContain('cap > A');
});

test('a baseline that fails on the code at red is named', () => {
  const root = built();
  write(root, { 'tests/a.mjs': S_TEST });
  const r = replay(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > A: baseline, but `node tests/a.mjs` failed on the code at red');
  expect(r.stderr).toContain('it is not a baseline');
});

test('an error on the code at red is not red', () => {
  const root = built();
  write(root, { 'tests/s.mjs': S_TEST.replace('exit(1)', 'exit(127)') });
  const r = replay(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S: new, but `node tests/s.mjs` is not red on the code at red');
  expect(r.stderr).toContain('exit 127');
});

test.skipIf(process.platform === 'win32')('a check ended by a signal on the code at red is named with the signal', () => {
  const root = built({ spec: spec(scenario('S', 'CHECK: `. ./tests/s.sh`')), files: { 'tests/s.sh': 'exit 1\n' } });
  write(root, { 'tests/s.sh': 'kill -TERM $$\n' });
  const r = replay(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('not found or not executable (it was ended by SIGTERM)');
  expect(r.stderr).not.toContain('did not start');
});

test('each item is replayed at its own red commit', () => {
  const two = spec(S, scenario('T', 'CHECK: `node tests/t.mjs`'));
  const root = repository();
  const first = git(root, 'rev-parse', 'HEAD');
  expect(red(root).exitCode).toBe(0);
  // S is built; T is added later and seen red on the code with S in it.
  write(root, { 'code.mjs': NEW_CODE, 'tests/t.mjs': "import * as code from '../code.mjs';\nif (code.value !== 2) process.exit(0);\nif (code.third !== 3) process.exit(1);\n", [`${C}/specs/cap/spec.md`]: two });
  const second = commit(root, 'S, and a test of T');
  red(root);
  write(root, { 'code.mjs': `${NEW_CODE}export const third = 3;\n` });
  commit(root, 'T');
  const r = replay(root);
  // On the first commit the check of T would pass, and on the second the check of S.
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(replays(root)[0].items.map((i) => [i.name, i.red_run, i.commit, i.replay])).toEqual([
    ['S', 1, first, 'passed'],
    ['T', 2, second, 'passed'],
    ['A', 2, second, 'passed'],
  ]);
});

test('a test file removed since red is not replayed', () => {
  const root = built({ files: { 'tests/old.mjs': '' } });
  rmSync(join(root, 'tests/old.mjs'));
  write(root, { 'tests/a.mjs': "import { existsSync } from 'node:fs';\nif (existsSync('tests/old.mjs')) process.exit(1);\n" });
  const r = replay(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('is a replay');
});

test('a replay without a red refuses and records nothing', () => {
  const root = repository();
  const r = replay(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('c1: no red to replay');
  expect(existsSync(join(root, VERIFY))).toBe(false);
});

test('replay wrong usage exits 2', () => {
  const root = built();
  const before = readFileSync(join(root, VERIFY), 'utf8');
  const wrong = [
    ['verify', 'c1', '--replay', '--red'],
    ['verify', 'c1', '--replay', '--list'],
    ['verify', 'c1', '--replay', '--results', 'x'],
    ['verify', '--replay', '--since', 'main', '--results', 'x'],
    ['verify', '--replay'],
    ['verify', 'c1', '--replay', '--since', 'main'],
    ['verify', '--since', 'main'],
  ];
  for (const args of wrong) {
    const r = cli(root, args);
    expect(r.exitCode, args.join(' ')).toBe(2);
    expect(r.stderr, args.join(' ')).toMatch(/--replay/);
    expect(r.stderr, args.join(' ')).not.toContain('unknown option');
  }
  expect(readFileSync(join(root, VERIFY), 'utf8')).toBe(before);
});

/* ------------------------------------------------------------------ what cannot be replayed */

test('a red that cannot be replayed is named with its reason', () => {
  const cases: Array<[string, (run: Run) => void]> = [
    ['was made on a tree that was not clean', (run) => (run.clean = false)],
    ['names no commit', (run) => (delete run.commit, delete run.clean)],
    ['is not in this repository', (run) => (run.commit = '0123456789012345678901234567890123456789')],
  ];
  for (const [reason, edit] of cases) {
    const root = built();
    editRuns(root, edit);
    const r = replay(root);
    expect(r.exitCode, reason).toBe(1);
    expect(r.stderr, reason).toContain('cap > S: cannot replay');
    expect(r.stderr, reason).toContain(reason);
    expect(replays(root)[0], reason).toMatchObject({ checks: 0, ok: false });
    expect(replays(root)[0].items[0], reason).toMatchObject({ name: 'S', replay: 'cannot replay', reason: expect.stringContaining(reason) });
  }
});

test('an item marked REPLAY none is not replayed', () => {
  const root = built({ spec: spec(scenario('S', 'CHECK: `node tests/s.mjs`', 'REPLAY: none (its test is beside its code)')) });
  write(root, { 'tests/s.mjs': WEAK_TEST });
  const r = replay(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 of 2 items');
  expect(r.stdout).toContain('cap > S: not replayed: its test is beside its code');
  const [run] = replays(root);
  expect(run.items[0]).toMatchObject({ name: 'S', replay: 'not replayed', reason: 'its test is beside its code' });
  expect((run.results as Array<{ command: string }>).map((x) => x.command)).toEqual(['node tests/a.mjs']);
});

test('a REPLAY line needs a reason and an item', () => {
  const issuesOf = (text: string) => {
    const root = project(flow2Files('c1', { spec: text }));
    const report = JSON.parse(runValidate({ cwd: root, path: `${C}/specs/cap/spec.md`, json: true }).stdout);
    const line = (n: number | undefined) => (n === undefined ? undefined : text.split('\n')[n - 1]);
    return report.files[0].issues.filter((i: { code: string }) => i.code.startsWith('replay')).map((i: { code: string; level: string; line?: number }) => [i.level, i.code, line(i.line)]);
  };
  const check = 'CHECK: `node tests/s.mjs`';
  expect(issuesOf(spec(scenario('S', check, 'REPLAY: none')))).toEqual([['error', 'replay-malformed', '- REPLAY: none']]);
  expect(issuesOf(spec(scenario('S', check, 'REPLAY: none ( )')))).toEqual([['error', 'replay-malformed', '- REPLAY: none ( )']]);
  expect(issuesOf(spec(scenario('S', check, 'REPLAY: later')))).toEqual([['error', 'replay-malformed', '- REPLAY: later']]);
  expect(issuesOf(SPEC.replace('It SHALL work.', 'It SHALL work.\n- REPLAY: none (why)'))).toEqual([['error', 'replay-misplaced', '- REPLAY: none (why)']]);
  expect(issuesOf(spec(scenario('S', check, 'REPLAY: none (one)', 'REPLAY: none (two)')))).toEqual([['error', 'replay-repeated', '- REPLAY: none (two)']]);
  expect(issuesOf(spec(scenario('S', check, 'REPLAY: none (why)')))).toEqual([]);
});

test('a REPLAY line does not make a red stale', () => {
  const marked = spec(scenario('S', 'CHECK: `node tests/s.mjs`', 'REPLAY: none (why)'));
  const root = built();
  write(root, { [`${C}/specs/cap/spec.md`]: marked });
  expect(verify(root).exitCode).toBe(0);
  // Against a canonical spec that differs in the line alone, the item is a regression.
  const canonical = project({
    ...FILES,
    'ivk/intents/cap/intent.md': readFileSync(join(root, C, 'intents/cap/intent.md'), 'utf8'),
    'ivk/intents/cap/spec.md': SPEC,
    ...flow2Files('c1', { spec: marked }),
  });
  verify(canonical);
  expect(fidelity(canonical)).toMatch(/\| scenario \| S \|.*\| regression \|/);
});

/* ------------------------------------------------------------------ the test side and the setup */

test('replay without a test side or git exits 2', () => {
  for (const config of ['version: 1\n', 'version: 1\nverify: 60\n', 'version: 1\nverify:\n  test_paths: []\n']) {
    const r = replay(built({ config }));
    expect(r.exitCode, config).toBe(2);
    expect(r.stderr, config).toContain('verify.test_paths');
    expect(r.stderr, config).toContain('ivk/config.yaml');
  }
  const root = project({ ...FILES, ...flow2Files('c1', { spec: SPEC, extra: BOUND }) }, CONFIG);
  const r = replay(root);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('git repository');
});

test('replay settings that cannot be used are errors', () => {
  const errors = (lines: string) => {
    const root = project({}, `version: 1\nverify:\n${lines}`);
    const r = JSON.parse(runValidate({ cwd: root, json: true }).stdout);
    return r.files.flatMap((f: { issues: Array<{ code: string; message: string }> }) => f.issues).filter((i: { code: string }) => i.code === 'config-invalid-value').map((i: { message: string }) => i.message);
  };
  for (const [key, lines] of [
    ['verify.test_paths', '  test_paths: tests\n'],
    ['verify.test_paths', '  test_paths: ["/tests/**"]\n'],
    ['verify.replay_setup', '  replay_setup: [a]\n'],
    ['verify.replay_setup', '  replay_setup: ""\n'],
    ['verify.replay_required', '  replay_required: sometimes\n'],
  ]) {
    expect(errors(lines), lines).toEqual([expect.stringContaining(key)]);
  }
  expect(errors('  test_paths: ["tests/**"]\n  replay_setup: make\n  replay_required: false\n')).toEqual([]);
});

test('the setup command runs in the temporary checkout', () => {
  // The baseline needs a file git ignores: it is not in the red commit, nor on the test side.
  const files = { '.gitignore': 'deps/\n', 'deps/one.txt': 'x', 'tests/a.mjs': "import { readFileSync } from 'node:fs';\nreadFileSync('deps/one.txt');\n" };
  const ok = built({ files, config: `${CONFIG}  replay_setup: 'ln -s "$IVK_CHECKOUT/deps" deps'\n` });
  const r = replay(ok);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('is a replay');
  const without = replay(built({ files }));
  expect(without.exitCode).toBe(1);
  expect(without.stderr).toContain('cap > A: baseline');
  const broken = built({ files, config: `${CONFIG}  replay_setup: 'echo no such luck; exit 3'\n` });
  const b = replay(broken);
  expect(b.exitCode).toBe(1);
  expect(b.stderr).toContain('cap > S: cannot replay');
  expect(b.stderr).toContain('replay_setup');
  expect(b.stderr).toContain('no such luck');
  expect(replays(broken)[0].items.map((i) => i.replay)).toEqual(['cannot replay', 'cannot replay']);
});

test.skipIf(process.platform === 'win32')('a setup command ended by a signal is named with the signal', () => {
  const r = replay(built({ config: `${CONFIG}  replay_setup: 'kill -TERM $$'\n` }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S: cannot replay: verify.replay_setup failed (it was ended by SIGTERM) in the checkout of');
});

test('the setup command gets the starting checkout in IVK_CHECKOUT', () => {
  const files = { '.gitignore': 'deps/\n', 'deps/one.txt': 'x', 'tests/a.mjs': "import { readFileSync } from 'node:fs';\nreadFileSync('deps/one.txt');\n" };
  const r = replay(built({ files, config: `${CONFIG}  replay_setup: 'ln -s "$IVK_CHECKOUT/deps" deps'\n` }));
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(process.env.IVK_CHECKOUT).toBeUndefined();
});

test('a project below the root of its repository is replayed', () => {
  const top = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-mono-')));
  const root = join(top, 'app');
  const inner = project({ ...FILES, 'tests/a.mjs': "import { shared } from '../../shared.mjs';\nif (shared !== 1) process.exit(1);\n", ...flow2Files('c1', { spec: SPEC, extra: BOUND }) }, CONFIG);
  write(top, { 'shared.mjs': 'export const shared = 1;\n' });
  for (const [path, content] of Object.entries(snapshot(inner))) write(root, { [path]: content });
  git(top, 'init', '-q', '-b', 'main');
  commit(top);
  expect(red(root).exitCode).toBe(0);
  write(root, { 'code.mjs': NEW_CODE });
  commit(top);
  const r = replay(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('is a replay');
});

/* ------------------------------------------------------------------ what a branch adds */

/** A base branch `main` without the change, and a branch `work` with its red run and its code. */
function branch(options: { spec?: string } = {}): string {
  const root = project({ 'code.mjs': OLD_CODE }, CONFIG);
  git(root, 'init', '-q', '-b', 'main');
  commit(root, 'base');
  git(root, 'checkout', '-q', '-b', 'work');
  write(root, { ...FILES, ...flow2Files('c1', { spec: options.spec ?? SPEC, extra: BOUND }) });
  approveIntentAs(root, 'c1');
  commit(root, 'the spec and its tests');
  expect(red(root).exitCode).toBe(0);
  write(root, { 'code.mjs': NEW_CODE });
  commit(root, 'the code');
  return root;
}

/** The archive folder of `c1`, after archiving it on the branch. */
function archived(root: string): string {
  const r = runArchive({ cwd: root, change: 'c1' });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  commit(root, 'archive');
  const dir = 'ivk/changes/archive';
  return `${dir}/${readdirSync(join(root, dir)).find((name) => name.endsWith('-c1'))!}`;
}

test('since: a new red run of an open change is replayed', () => {
  const root = branch();
  const before = snapshot(root);
  const r = since(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1: 2 of 2 items did on the code at red what their class says');
  expect(snapshot(root)).toEqual(before);
  write(root, { 'tests/s.mjs': WEAK_TEST });
  const weak = since(root);
  expect(weak.exitCode).toBe(1);
  expect(weak.stderr).toContain('c1: cap > S: new, but `node tests/s.mjs` passed on the code at red');
});

test('since: a change archived on the branch is replayed', () => {
  const root = branch();
  archived(root);
  const r = since(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1: 2 of 2 items did on the code at red what their class says');
  write(root, { 'tests/s.mjs': WEAK_TEST });
  const weak = since(root);
  expect(weak.exitCode).toBe(1);
  expect(weak.stderr).toContain('c1: cap > S: new, but `node tests/s.mjs` passed on the code at red');
});

test('since: a red run on the base branch is not replayed', () => {
  const root = branch();
  git(root, 'checkout', '-q', 'main');
  git(root, 'merge', '-q', '--ff-only', 'work');
  git(root, 'checkout', '-q', '-b', 'other');
  // Its test would no longer pass a replay, and the branch archives it: neither makes its red run new.
  write(root, { 'other.txt': 'x' });
  archived(root);
  write(root, { 'tests/s.mjs': WEAK_TEST });
  const r = since(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('Nothing to replay: no red run that main does not have.');
});

test('since: a new red run without a commit fails', () => {
  const root = branch();
  editRuns(root, (run) => (delete run.commit, delete run.clean));
  const r = since(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('c1: cap > S: cannot replay');
  expect(r.stderr).toContain('names no commit');
});

test('since: an archived change without its red fails', () => {
  const edits: Array<(file: string, root: string) => void> = [
    (file, root) => writeFileSync(join(root, file), stringify({ ...parse(readFileSync(join(root, file), 'utf8')), runs: runs(root, file).filter((r) => r.kind !== 'red') })),
    (file, root) => editRuns(root, (run) => run.items.forEach((i) => (i.hash = 'another')), file),
  ];
  for (const edit of edits) {
    const root = branch();
    const folder = archived(root);
    edit(`${folder}/verify.yaml`, root);
    const r = since(root);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain('c1: cap > S: never seen red');
  }
});

test('since: an unknown ref exits 2', () => {
  const r = since(branch(), { since: 'nowhere' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('"nowhere"');
});

test('since: an old red run on the base branch without a commit is let through', () => {
  const root = branch();
  editRuns(root, (run) => (delete run.commit, delete run.clean));
  commit(root, 'a red run from before runs named their commit');
  git(root, 'checkout', '-q', 'main');
  git(root, 'merge', '-q', '--ff-only', 'work');
  git(root, 'checkout', '-q', '-b', 'more');
  // The branch adds a second scenario with a red run of its own.
  write(root, {
    'tests/t.mjs': "import * as code from '../code.mjs';\nif (code.third !== 3) process.exit(1);\n",
    [`${C}/specs/cap/spec.md`]: spec(S, scenario('T', 'CHECK: `node tests/t.mjs`')),
  });
  commit(root, 'a test of T');
  red(root);
  write(root, { 'code.mjs': `${NEW_CODE}export const third = 3;\n` });
  commit(root, 'T');
  const r = since(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('c1: cap > S: not replayed: red run 1 is on main and names no commit');
  expect(r.stdout).toContain('c1: 2 of 3 items did');
});

test('since: an archive whose before.yaml was edited fails', () => {
  const root = branch();
  const folder = archived(root);
  const file = join(root, folder, 'before.yaml');
  const before = parse(readFileSync(file, 'utf8'));
  // As if the new scenario had been in the canonical spec all along: then it would be a regression and not replayed.
  before.capabilities[0].files['intent.md'] = readFileSync(join(root, 'ivk/intents/cap/intent.md'), 'utf8');
  before.capabilities[0].files['spec.md'] = SPEC;
  writeFileSync(file, stringify(before));
  const r = since(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('before.yaml does not hold the spec of cap that main has');
});

/* ------------------------------------------------------------------ the temporary checkout */

test('a link at the red commit does not lead the test side out of the checkout', () => {
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'replay-outside-')));
  write(outside, { 's.mjs': S_TEST.replace('../code.mjs', `${outside}/code.mjs`), 'a.mjs': '', 'code.mjs': OLD_CODE });
  const root = project({ 'code.mjs': OLD_CODE, ...flow2Files('c1', { spec: SPEC, extra: BOUND }) }, CONFIG);
  symlinkSync(outside, join(root, 'tests'));
  git(root, 'init', '-q', '-b', 'main');
  commit(root);
  expect(red(root).exitCode).toBe(0);
  rmSync(join(root, 'tests'));
  write(root, { 'code.mjs': NEW_CODE, 'tests/s.mjs': S_TEST, 'tests/a.mjs': A_TEST });
  const before = snapshot(outside);
  const r = replay(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cannot replay');
  expect(r.stderr).toContain('"tests" is not a folder at that commit');
  expect(snapshot(outside)).toEqual(before);
});

test('a file left out of archives of the repository is in the checkout', () => {
  const root = built({ files: { '.gitattributes': 'data.txt export-ignore\n', 'data.txt': 'x', 'tests/a.mjs': "import { readFileSync } from 'node:fs';\nreadFileSync('data.txt');\n" } });
  const r = replay(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
});

/* ------------------------------------------------------------------ the record */

test('a replay is recorded per item', () => {
  const root = built();
  const at = runs(root)[0].commit;
  expect(replay(root).exitCode).toBe(0);
  const run = runs(root)[1];
  expect(run).toMatchObject({ n: 2, kind: 'replay', by: 'verify', checks: 2, passed: 1, failed: 1, unchecked: 0, ok: true });
  const hash = expect.stringMatching(/^[0-9a-f]{64}$/);
  expect(run.items).toEqual([
    { capability: 'cap', kind: 'scenario', criterion: 'C', name: 'S', class: 'new', hash, red_run: 1, commit: at, replay: 'passed' },
    { capability: 'cap', kind: 'constraint', criterion: null, name: 'A', class: 'baseline', hash, red_run: 1, commit: at, replay: 'passed' },
  ]);
  expect(schemaErrors('verify', parse(readFileSync(join(root, VERIFY), 'utf8')))).toBeNull();
});

test('fidelity says whether a red was replayed', () => {
  const root = built({ spec: spec(S, scenario('T', 'CHECK: `node tests/s.mjs`', 'REPLAY: none (beside its code)')) });
  expect(verify(root).exitCode).toBe(0);
  expect(redOf(root, 'S')).toBe('run 1');
  expect(redOf(root, 'T')).toBe('run 1, not replayed: beside its code');
  expect(fidelity(root)).toMatch(/a red run alone was never replayed/);
  expect(replay(root).exitCode).toBe(0);
  verify(root);
  expect(redOf(root, 'S')).toBe('run 1, replayed');
  write(root, { 'tests/s.mjs': WEAK_TEST });
  expect(replay(root).exitCode).toBe(1);
  verify(root);
  expect(redOf(root, 'S')).toBe('run 1, replay failed');
  editRuns(root, (run) => (run.clean = false));
  expect(replay(root).exitCode).toBe(1);
  verify(root);
  expect(redOf(root, 'S')).toBe('run 1, cannot replay');
});

test('a malformed replay or commit is refused', () => {
  const root = built();
  expect(replay(root).exitCode).toBe(0);
  expect(readRuns(join(root, C))).toEqual([]);
  const good = readFileSync(join(root, VERIFY), 'utf8');
  const broken = (n: number, edit: (run: Run) => void, why: RegExp) => {
    const doc = parse(good) as { runs: Run[] };
    edit(doc.runs[n - 1]);
    writeFileSync(join(root, VERIFY), stringify(doc));
    const r = verify(root);
    expect(r.exitCode, String(why)).toBe(2);
    expect(r.stderr).toMatch(why);
    expect(r.stderr).toContain(`run ${n}`);
  };
  broken(2, (run) => (run.items[0].replay = 'maybe'), /replay/);
  broken(2, (run) => (run.items = []), /items/);
  broken(2, (run) => (run.ok = false), /ok is false/);
  broken(2, (run) => (run.items[0].replay = 'failed'), /reason/);
  broken(2, (run) => ((run.items[0].replay = 'failed'), (run.items[0].reason = 'x')), /ok is true/);
  broken(1, (run) => (run.commit = 'HEAD'), /commit/);
  broken(1, (run) => delete run.clean, /clean/);
  broken(1, (run) => delete run.commit, /commit/);
});

test('replay prints JSON', () => {
  const root = branch();
  const one = JSON.parse(replay(root, { json: true }).stdout);
  expect(one).toMatchObject({ change: 'c1', ok: true, run: { kind: 'replay' }, replay: { items: [{ name: 'S', replay: 'passed' }, { name: 'A', replay: 'passed' }] }, findings: [] });
  expect(schemaErrors('json/verify', one)).toBeNull();
  const all = JSON.parse(since(root, { json: true }).stdout);
  expect(all).toMatchObject({ since: 'main', ok: true, changes: [{ change: 'c1', ok: true, items: [{ name: 'S', replay: 'passed' }, { name: 'A' }], findings: [] }] });
  expect(schemaErrors('json/verify', all)).toBeNull();
});

/* ------------------------------------------------------------------ constraints */

/** Everything a replay must leave as it was: files, index, refs, stash and worktrees. */
function state(root: string) {
  const files = snapshot(root);
  delete files[VERIFY];
  for (const path of Object.keys(files)) if (path.startsWith('.git/')) delete files[path];
  return {
    files,
    index: readFileSync(join(root, '.git/index')).toString('base64'),
    refs: git(root, 'for-each-ref'),
    head: readFileSync(join(root, '.git/HEAD'), 'utf8'),
    stash: git(root, 'stash', 'list'),
    worktrees: git(root, 'worktree', 'list'),
  };
}

test('replay leaves the checkout alone', () => {
  const root = built({ config: `${CONFIG}  timeout_seconds: 2\n` });
  // Uncommitted and staged work, and a stash.
  write(root, { 'staged.txt': 'a' });
  git(root, 'stash', 'push', '-u', '-q', '-m', 'kept');
  write(root, { 'staged.txt': 'b', 'loose.txt': 'c' });
  git(root, 'add', 'staged.txt');
  const before = state(root);
  const passed = inTemp(root, ['verify', 'c1', '--replay']);
  expect(passed.stderr).toBe('');
  expect(passed.exitCode).toBe(0);
  expect(passed.left).toEqual([]);
  expect(state(root)).toEqual(before);
  for (const weak of [WEAK_TEST, 'setInterval(() => {}, 1000);\n']) {
    write(root, { 'tests/s.mjs': weak });
    const now = state(root);
    const r = inTemp(root, ['verify', 'c1', '--replay']);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain(weak === WEAK_TEST ? 'passed on the code at red' : 'timed out');
    expect(r.left).toEqual([]);
    expect(state(root)).toEqual(now);
  }
});

test('an interrupted replay removes its checkout', async () => {
  const alive = (pid: number) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGKILL'] as const) {
    const root = built();
    // The check says where it runs and then hangs.
    const marker = join(realpathSync(mkdtempSync(join(tmpdir(), 'replay-marker-'))), 'pid');
    write(root, { 'tests/s.mjs': "import { writeFileSync } from 'node:fs';\nwriteFileSync(process.env.MARKER, String(process.pid));\nsetInterval(() => {}, 1000);\n" });
    const temp = realpathSync(mkdtempSync(join(tmpdir(), 'replay-test-')));
    const before = runs(root).length;
    const child = spawn('node', [BIN, 'verify', 'c1', '--replay'], { cwd: root, stdio: 'ignore', env: { ...process.env, TMPDIR: temp, MARKER: marker } });
    const ended = new Promise((resolve) => child.on('exit', resolve));
    await vi.waitFor(() => expect(readFileSync(marker, 'utf8')).toMatch(/^\d+$/), { timeout: 20_000, interval: 50 });
    const pid = Number(readFileSync(marker, 'utf8'));
    expect(readdirSync(temp)).not.toEqual([]);
    child.kill(signal);
    await ended;
    await vi.waitFor(() => expect(readdirSync(temp), signal).toEqual([]), { timeout: 20_000, interval: 100 });
    await vi.waitFor(() => expect(alive(pid), signal).toBe(false), { timeout: 20_000, interval: 100 });
    expect(runs(root)).toHaveLength(before);
  }
});

test('a replay is never the passing run', () => {
  const root = built();
  approveIntentAs(root, 'c1');
  expect(replay(root).exitCode).toBe(0);
  expect(replays(root)).toHaveLength(1);
  expect(readRuns(join(root, C))).toEqual([]);
  expect(runGate({ cwd: root, change: 'c1', step: 'archive' }).stdout).toContain('no verify run');
  expect(verify(root).exitCode).toBe(0);
  expect(replay(root).exitCode).toBe(0);
  // The comparisons look past the replay to the run before it.
  expect(readRuns(join(root, C)).map((r) => r.n)).toEqual([3]);
  expect(verify(root).exitCode).toBe(0);
  expect(fidelity(root)).toContain('## Dropped checks\n\nNone.');
  const ledger = () => JSON.parse(readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').trim());
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(ledger()).toMatchObject({ verify_runs: 2, failed_runs: 0, run: 5 });
});

/** From red to archive, as a project without replay goes. */
function wholeWay(root: string): void {
  approveIntentAs(root, 'c1');
  expect(red(root).exitCode).toBe(0);
  expect(cli(root, ['gate', 'c1', 'archive']).exitCode).toBe(1);
  write(root, { 'code.mjs': NEW_CODE });
  expect(verify(root).exitCode).toBe(0);
  expect(cli(root, ['gate', 'c1', 'archive']).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
}

test('without git or a test side a change goes from red to archive', () => {
  wholeWay(project({ ...FILES, ...flow2Files('c1', { spec: SPEC, extra: BOUND }) }, CONFIG));
  wholeWay(repository({ config: 'version: 1\n' }));
  // A required replay asks for nothing where none can be made.
  wholeWay(repository({ config: 'version: 1\nverify:\n  replay_required: true\n' }));
  wholeWay(project({ ...FILES, ...flow2Files('c1', { spec: SPEC, extra: BOUND }) }, `${CONFIG}  replay_required: true\n`));
});

test('archive requires a replay only when the project says so', () => {
  wholeWay(repository());
  const root = built({ config: `${CONFIG}  replay_required: true\n` });
  approveIntentAs(root, 'c1');
  expect(verify(root).exitCode).toBe(0);
  const refusedNow = (reason: string) => {
    const gate = runGate({ cwd: root, change: 'c1', step: 'archive' });
    expect(gate.exitCode).toBe(1);
    expect(gate.stdout + gate.stderr).toContain(reason);
    const r = runArchive({ cwd: root, change: 'c1' });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain(reason);
    expect(r.stderr).toContain('ivk verify c1 --replay');
    expect(cli(root, ['status', 'c1']).stdout).toContain('ivk verify c1 --replay');
  };
  refusedNow('no replay');
  write(root, { 'tests/s.mjs': WEAK_TEST });
  expect(replay(root).exitCode).toBe(1);
  refusedNow('the last replay failed');
  write(root, { 'tests/s.mjs': S_TEST });
  expect(replay(root).exitCode).toBe(0);
  // A replay of another spec is not a replay of this one.
  const text = readFileSync(join(root, C, 'specs/cap/spec.md'), 'utf8');
  write(root, { [`${C}/specs/cap/spec.md`]: `${text}## Assumptions\n### Assumption: X\ny\n` });
  expect(verify(root).exitCode).toBe(0);
  refusedNow('replayed against other files');
  expect(replay(root).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

/** Why the archive gate of a project that requires a replay is closed, or `open`. */
function archiveGate(root: string): string {
  const gate = runGate({ cwd: root, change: 'c1', step: 'archive' });
  return gate.exitCode === 0 ? 'open' : gate.stdout + gate.stderr;
}
const REQUIRED = `${CONFIG}  replay_required: true\n`;

test('archive requires a replay only when the project says so: of every red, not only of those the last replay ran', () => {
  const T_TEST = "import * as code from '../code.mjs';\nif (code.third !== 3) process.exit(1);\n";
  const root = repository({
    config: REQUIRED,
    spec: spec(S, scenario('T', 'CHECK: `node tests/t.mjs`')),
    // T's test is wrong at first: it passes on any code, so T is not seen red.
    files: { 'tests/t.mjs': "import '../code.mjs';\n" },
  });
  approveIntentAs(root, 'c1');
  commit(root);
  expect(red(root).exitCode).toBe(1);
  expect(replay(root).exitCode).toBe(0);
  write(root, { 'tests/t.mjs': T_TEST });
  commit(root, 'the test of T');
  expect(red(root).exitCode).toBe(0);
  write(root, { 'code.mjs': `${NEW_CODE}export const third = 3;\n` });
  expect(verify(root).exitCode).toBe(0);
  expect(archiveGate(root)).not.toBe('open');
  expect(runArchive({ cwd: root, change: 'c1' }).stderr).toContain('ivk verify c1 --replay');
  expect(replay(root).exitCode).toBe(0);
  expect(archiveGate(root)).toBe('open');
  // The same tests, seen red once more: that red was not replayed.
  write(root, { 'code.mjs': OLD_CODE });
  expect(red(root).exitCode).toBe(0);
  write(root, { 'code.mjs': `${NEW_CODE}export const third = 3;\n` });
  expect(archiveGate(root)).toContain('no replay of the red of cap > S');
  expect(archiveGate(root)).toContain('cap > T');
});

test('archive requires a replay only when the project says so: of the tests as they are', () => {
  const root = repository({ config: REQUIRED });
  approveIntentAs(root, 'c1');
  commit(root);
  expect(red(root).exitCode).toBe(0);
  expect(replay(root).exitCode).toBe(0);
  // The code comes from the red commit, so writing it leaves the replay standing.
  write(root, { 'code.mjs': NEW_CODE });
  expect(verify(root).exitCode).toBe(0);
  expect(archiveGate(root)).toBe('open');
  // The test is weakened, its command unchanged.
  write(root, { 'tests/s.mjs': WEAK_TEST });
  expect(verify(root).exitCode).toBe(0);
  expect(archiveGate(root)).toContain('replayed against other files');
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(1);
  write(root, { 'tests/s.mjs': S_TEST });
  expect(archiveGate(root)).toBe('open');
  // A file added to the test side, and other settings, count as well.
  write(root, { 'tests/extra.mjs': '' });
  expect(archiveGate(root)).toContain('replayed against other files');
  rmSync(join(root, 'tests/extra.mjs'));
  write(root, { 'ivk/config.yaml': `${REQUIRED}  replay_setup: 'true'\n` });
  expect(archiveGate(root)).toContain('replayed against other files');
  write(root, { 'ivk/config.yaml': REQUIRED });
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

test('a change without flow 2 is unaffected', () => {
  // Such a change is refused, and a replay of every change passes it over.
  const root = built();
  write(root, earlierFiles('old'));
  const r = runVerify({ cwd: root, change: 'old', replay: true } as VerifyOptions);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('is a change of the earlier workflow, which is removed');
  expect(existsSync(join(root, 'ivk/changes/old/verify.yaml'))).toBe(false);
  // The base by its full hash: --since reads a name strictly, and HEAD is no branch (strict-base).
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const since = JSON.parse(runVerify({ cwd: root, replay: true, since: head, json: true } as VerifyOptions).stdout);
  expect(since.changes.map((c: { change: string }) => c.change)).not.toContain('old');
});

test('records without a commit are read as before', () => {
  const root = built();
  editRuns(root, (run) => (delete run.commit, delete run.clean));
  expect(readRedRuns(join(root, C))).toHaveLength(1);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
  expect(verify(root).exitCode).toBe(0);
  expect(redOf(root, 'S')).toBe('run 1');
});
