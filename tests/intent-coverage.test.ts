import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runValidate as validate } from '../src/commands/validate.js';
import { guard } from '../src/guard/guard.js';
import { checkWrite } from '../src/hooks/rules.js';
import { BIN, REPO } from './helpers/build.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, write } from './helpers/project.js';
import { withCurrentReadme } from './helpers/readme.js';
import { makeVerified, passingRunner } from './helpers/workflow.js';

// These tests start processes (git, the CLI): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 60_000 });

const ID = 'demo';
const DIR = `ivk/changes/${ID}`;
const CONFIG = 'ivk/config.yaml';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const UNCOVERED = 'no change with an open intent gate covers this pull request';
const WEAKER = 'the coverage rule is weaker';

const config = (extra = '') => `version: 1\ndefault_risk: standard\n${extra}`;
const ON = 'require_intent: true\n';
const exempt = (...patterns: string[]) => `intent_exempt:\n${patterns.map((p) => `  - "${p}"\n`).join('')}`;
const SOURCES = { 'src/a.js': 'a\n', 'src/b.js': 'b\n', 'docs/a.md': 'd\n' };

/** A project with some source files and the given config lines. */
const covered = (extra = ON, files: Record<string, string> = {}) => project({ ...SOURCES, ...files }, config(extra));

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-coverage-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

const run = (base: string, head: string) => guard({ base, head }).violations;

function append(root: string, path: string, text: string): void {
  const file = join(root, path);
  writeFileSync(file, `${readFileSync(file, 'utf8')}${text}`);
}

/** The pull request's product code: one edited source file. */
const touchSource = (head: string) => append(head, 'src/a.js', 'edited\n');

const configIssues = (root: string) => {
  withCurrentReadme(root);
  const r = validate({ cwd: root, json: true });
  const files = JSON.parse(r.stdout).files as { path: string; issues: { level: string; code: string; message: string }[] }[];
  return { exitCode: r.exitCode, issues: files.find((f) => f.path === CONFIG)?.issues ?? [] };
};

test('intent-coverage: reading the keys', async () => {
  const { intentRuleOf } = await import('../src/intent-rule.js');
  expect(intentRuleOf({ require_intent: true, intent_exempt: ['docs/**', 'README.md'] })).toEqual({
    on: true,
    exempt: ['docs/**', 'README.md'],
    issues: [],
  });
  expect(intentRuleOf({ require_intent: false })).toEqual({ on: false, exempt: [], issues: [] });
  expect(intentRuleOf({})).toEqual({ on: false, exempt: [], issues: [] });
});

test.each([
  ['require_intent "yes"', 'require_intent: "yes"\n'],
  ['require_intent a list', 'require_intent:\n  - true\n'],
  ['intent_exempt a string', `${ON}intent_exempt: "docs/**"\n`],
  ['intent_exempt holding a number', `${ON}intent_exempt:\n  - 3\n`],
  ['intent_exempt holding /abs', `${ON}${exempt('/abs')}`],
  ['intent_exempt holding a/../b', `${ON}${exempt('a/../b')}`],
])('intent-coverage: broken values (%s) are require-intent-invalid', (_name, extra) => {
  const { exitCode, issues } = configIssues(covered(extra));
  expect(exitCode).toBe(1);
  expect(issues.map((i) => i.code)).toContain('require-intent-invalid');
  expect(issues.find((i) => i.code === 'require-intent-invalid')?.level).toBe('error');
});

test('intent-coverage: an exempt pattern that matches nothing is a warning naming it', () => {
  const { exitCode, issues } = configIssues(covered(`${ON}${exempt('docs/**', 'notes/**')}`));
  expect(exitCode).toBe(0);
  expect(issues).toHaveLength(1);
  expect(issues[0]).toMatchObject({ level: 'warning', code: 'intent-exempt-no-match' });
  expect(issues[0].message).toContain('notes/**');
});

test('intent-coverage: product code with no change has one finding per file', () => {
  const head = covered();
  const base = baseOf(head);
  touchSource(head);
  rmSync(join(head, 'src/b.js'));
  write(head, { 'src/c.js': 'c\n' });
  const violations = run(base, head);
  expect(violations).toHaveLength(3);
  for (const path of ['src/a.js', 'src/b.js', 'src/c.js']) {
    const line = violations.find((v) => v.startsWith(`${path}: `));
    expect(line, path).toBeDefined();
    expect(line).toContain('outside ivk/ and not exempt');
    expect(line).toContain(UNCOVERED);
    expect(line).toContain('require_intent');
  }
});

test.each([
  ['low', INTENT_OK],
  ['standard', INTENT_OK],
  ['high', HIGH_INTENT],
])('intent-coverage: covering changes at every risk (%s, open)', (risk, intent) => {
  const head = covered(ON, flow2Files(ID, { risk, intent }));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  touchSource(head);
  // Without working on the change the pull request is not covered.
  expect(run(base, head).join('\n')).toContain(`src/a.js: outside ivk/ and not exempt`);
  append(head, `${DIR}/specs/cap/spec.md`, '\n');
  expect(run(base, head)).toEqual([]);
});

test('intent-coverage: covering changes at every risk (one the pull request archives)', () => {
  const head = covered(ON, flow2Files(ID, { risk: 'low' }));
  makeVerified(head, ID);
  const base = baseOf(head);
  touchSource(head);
  expect(run(base, head).join('\n')).toContain(UNCOVERED);
  const archived = runArchive({ cwd: head, change: ID, runner: passingRunner });
  expect(archived.exitCode, archived.stderr).toBe(0);
  expect(run(base, head)).toEqual([]);
});

test.each([
  ['a change whose intent gate is closed', () => covered(ON, flow2Files(ID)), true],
  ['a change without flow: 2', () => {
    const head = covered(ON, flow2Files(ID));
    approveIntentAs(head, ID);
    const yaml = join(head, `${DIR}/change.yaml`);
    writeFileSync(yaml, readFileSync(yaml, 'utf8').replace('flow: 2\n', ''));
    return head;
  }, true],
  ['an open approved change the pull request does not touch', () => {
    const head = covered(ON, flow2Files(ID));
    approveIntentAs(head, ID);
    return head;
  }, false],
  ['a change archived on the base', () => {
    const head = covered(ON, flow2Files(ID));
    makeVerified(head, ID);
    const archived = runArchive({ cwd: head, change: ID, runner: passingRunner });
    if (archived.exitCode !== 0) throw new Error(archived.stderr);
    return head;
  }, false],
])('intent-coverage: changes that do not cover (%s)', (_name, setup, touchChange) => {
  const head = setup();
  const base = baseOf(head);
  touchSource(head);
  if (touchChange) write(head, { [`${DIR}/progress.md`]: '- 1. done\n' });
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain(`src/a.js: outside ivk/ and not exempt`);
});

test('intent-coverage: exempt and ivk paths are not covered paths', () => {
  const head = covered(`${ON}${exempt('docs/**')}`);
  const base = baseOf(head);
  append(head, 'docs/a.md', 'edited\n');
  write(head, { [CONFIG]: config(`${ON}${exempt('docs/**')}project: demo\n`) });
  expect(run(base, head)).toEqual([]);
  // A file outside both is.
  touchSource(head);
  expect(run(base, head)).toEqual([expect.stringContaining('src/a.js: outside ivk/ and not exempt')]);
});

test('intent-coverage: through the built binary, a new source file is reported and untracked output is not', () => {
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });
  const guardBin = (cwd: string, env: Record<string, string> = {}) => {
    const r = spawnSync('node', [BIN, 'guard', 'main'], {
      cwd,
      env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '', ...env },
      encoding: 'utf8',
    });
    return { exitCode: r.status, stdout: r.stdout };
  };
  const root = project({ 'README.md': 'r\n' }, config(ON));
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'base');
  git(root, 'switch', '--quiet', '-c', 'work');
  write(root, { 'src/hello.js': 'hello\n' });
  git(root, 'add', 'src/hello.js');
  git(root, 'commit', '--quiet', '-m', 'hello');
  // Build output git does not track is no part of the pull request.
  write(root, { 'dist/out.js': 'built\n' });
  const r = guardBin(root);
  expect(r.exitCode, r.stdout).toBe(1);
  expect(r.stdout).toContain('error: src/hello.js: outside ivk/ and not exempt');
  expect(r.stdout).not.toContain('dist/out.js');
  const owner = guardBin(root, { GUARD_ALLOW_OWNER_STEP: '1' });
  expect(owner.exitCode, owner.stdout).toBe(0);
  expect(owner.stdout).toContain('notice: src/hello.js: outside ivk/ and not exempt');
});

test.each([
  ['setting false', `${exempt('docs/**')}require_intent: false\n`, 'require_intent'],
  ['removing the key', exempt('docs/**'), 'require_intent'],
  ['setting "yes"', `${exempt('docs/**')}require_intent: "yes"\n`, 'require_intent'],
  ['adding src/**', `${ON}${exempt('docs/**', 'src/**')}`, '"src/**"'],
  ['widening docs/** to **', `${ON}${exempt('**')}`, '"**"'],
])('intent-coverage: switching off and widening (rule on: %s) is a finding', (_name, headExtra, named) => {
  const head = covered(`${ON}${exempt('docs/**')}`);
  const base = baseOf(head);
  write(head, { [CONFIG]: config(headExtra) });
  const line = run(base, head).find((v) => v.includes(WEAKER));
  expect(line).toBeDefined();
  expect(line).toContain(`${CONFIG}: `);
  expect(line).toContain(named);
  expect(line).toContain('owner-step');
});

test.each([
  ['adding an exemption', exempt('src/**')],
  ['adding an exemption while switching the rule on', `${ON}${exempt('src/**')}`],
])('intent-coverage: switching off and widening (rule off: %s) is a finding', (_name, headExtra) => {
  const head = covered('');
  const base = baseOf(head);
  write(head, { [CONFIG]: config(headExtra) });
  const line = run(base, head).find((v) => v.includes(WEAKER));
  expect(line).toBeDefined();
  expect(line).toContain('"src/**"');
  expect(line).toContain('owner-step');
});

test.each([
  ['exempting src/** for itself', `${ON}${exempt('src/**')}`, ON],
  ['switching the rule on', ON, ''],
])('intent-coverage: a pull request cannot free itself (%s)', (_name, headExtra, baseExtra) => {
  const head = covered(baseExtra);
  const base = baseOf(head);
  write(head, { [CONFIG]: config(headExtra), 'src/hello.js': 'hello\n' });
  expect(run(base, head).join('\n')).toContain('src/hello.js: outside ivk/ and not exempt');
});

test('intent-coverage: strengthening is no weakening finding', () => {
  const start = `${exempt('docs/**', 'tmp/**')}`;
  for (const headExtra of [`${ON}${start}`, exempt('docs/a/**', 'tmp/**'), exempt('docs/**')]) {
    const head = covered(start);
    const base = baseOf(head);
    write(head, { [CONFIG]: config(headExtra) });
    expect(run(base, head), headExtra).toEqual([]);
  }
  // Widening from the same start is one.
  const head = covered(start);
  const base = baseOf(head);
  write(head, { [CONFIG]: config(exempt('**')) });
  expect(run(base, head).join('\n')).toContain(WEAKER);
});

test('intent-coverage: only the owner label turns coverage findings into notices', () => {
  const head = covered();
  const base = baseOf(head);
  write(head, { [CONFIG]: config('require_intent: false\nrequire_intent_waive: true\n'), 'src/hello.js': 'hello\n' });
  process.env.IVK_ALLOW_COVERAGE = '1';
  process.env.GUARD_ALLOW_COVERAGE = '1';
  try {
    const plain = guard({ base, head });
    const text = plain.violations.join('\n');
    expect(text).toContain('src/hello.js: outside ivk/ and not exempt');
    expect(text).toContain(WEAKER);
    expect(plain.notices).toEqual([]);
    const owner = guard({ base, head, allowOwnerStep: true });
    expect(owner.violations).toEqual([]);
    expect(owner.notices).toEqual(plain.violations);
  } finally {
    delete process.env.IVK_ALLOW_COVERAGE;
    delete process.env.GUARD_ALLOW_COVERAGE;
  }
});

test('intent-coverage: the hook refuses a weaker rule and lets a stronger one through', () => {
  const on = covered(`${ON}${exempt('docs/**')}`);
  const edit = (root: string, extra: string) => checkWrite(root, join(root, CONFIG), config(extra));
  const off = edit(on, `require_intent: false\n${exempt('docs/**')}`);
  expect(off).toMatch(/^Refused/);
  expect(off).toContain('require_intent');
  expect(edit(on, `${ON}${exempt('docs/**', 'src/**')}`)).toMatch(/^Refused.*intent_exempt/s);
  const without = covered('');
  expect(edit(without, exempt('src/**'))).toMatch(/^Refused.*intent_exempt/s);
  expect(edit(without, ON)).toBeNull();
});

test('intent-coverage: documented in the README and the workflow page', () => {
  const readme = readFileSync(join(REPO, 'README.md'), 'utf8');
  for (const key of ['require_intent', 'intent_exempt']) expect(readme).toContain(key);
  const page = readFileSync(join(REPO, 'docs/workflow.md'), 'utf8');
  const start = page.indexOf('## Coverage: no work without an intent');
  expect(start).toBeGreaterThan(-1);
  const section = page.slice(start, page.indexOf('\n## ', start + 1) === -1 ? undefined : page.indexOf('\n## ', start + 1));
  for (const text of [
    'require_intent',
    'intent_exempt',
    'outside ivk/ and not exempt',
    WEAKER,
    'require-intent-invalid',
    'intent-exempt-no-match',
    'owner-step',
    'archives',
    'open intent gate',
  ]) {
    expect(section, text).toContain(text);
  }
});

test.each([
  ['require_intent: false', 'require_intent: false\n'],
  ['no key', ''],
])('intent-coverage: rule off and keys untouched, nothing new (%s)', (_name, extra) => {
  // The guard: product code with no change passes.
  const head = covered(extra);
  const base = baseOf(head);
  write(head, { 'src/hello.js': 'hello\n' });
  expect(run(base, head)).toEqual([]);
  // The hook: an edit of config.yaml that leaves both keys as they are passes.
  expect(checkWrite(head, join(head, CONFIG), config(`${extra}project: demo\n`))).toBeNull();
  // validate: what it reports without the key.
  const plain = covered('');
  const withKey = covered(extra);
  withCurrentReadme(plain);
  withCurrentReadme(withKey);
  expect(validate({ cwd: withKey })).toEqual(validate({ cwd: plain }));
});
