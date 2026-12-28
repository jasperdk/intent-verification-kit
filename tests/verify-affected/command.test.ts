import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify, type VerifyOptions } from '../../src/commands/verify.js';
import type { CheckResult, Runner } from '../../src/verify/run.js';
import { git, gitProject } from '../helpers/affected.js';
import { writeReport } from '../helpers/reports.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from '../helpers/project.js';

const NOW = new Date('2026-12-22T10:00:00.000Z');
const A = 'npx vitest run tests/a.test.ts -t "one"';
const B = 'npx vitest run tests/b.test.ts -t "two"';
const specWith = (s: string, a: string) => SPEC_OK.replace('`check-s`', `\`${s}\``).replace('`check-a`', `\`${a}\``);

const RULES = `  affected:
    - paths: ["src/**"]
      tests: ["tests/a.test.ts"]
    - paths: ["lib/**"]
      tests: ["tests/b.test.ts"]
    - paths: ["docs/**", "tests/**"]
      tests: []
`;
const config = (verify = RULES, extra = '') => `version: 1\ndefault_risk: standard\nverify:\n${verify}${extra}`;

/** Capability `cap` checks A and `plain-one`; `cap2` checks B and `plain-two`. */
const FILES = {
  'ivk/intents/cap/intent.md': INTENT_OK,
  'ivk/intents/cap/spec.md': specWith(A, 'plain-one'),
  'ivk/intents/cap2/intent.md': INTENT_OK,
  'ivk/intents/cap2/spec.md': specWith(B, 'plain-two'),
  'src/x.ts': 'export {};\n',
  'docs/guide.md': '# Guide\n',
};

function fake(failing: string[] = []) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    const failed = failing.includes(command);
    return { command, status: failed ? 'failed' : 'passed', exitCode: failed ? 1 : 0, durationMs: 1, tail: '' };
  };
  return { calls, runner };
}

const verify = (root: string, runner: Runner, more: Partial<VerifyOptions> = {}) =>
  runVerify({ cwd: root, now: NOW, runner, affected: true, env: {}, ...more });

const change = (root: string, file: string, text = 'changed\n') => {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), text);
};

test('nothing changed runs nothing', () => {
  const root = gitProject(FILES, config());
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(calls).toEqual([]);
  expect(r.exitCode).toBe(0);
  const lines = r.stdout.split('\n');
  expect(lines[0]).toMatch(/^Affected run, not a full run: compared with origin\/main \(merge base [0-9a-f]{8}\); 0 changed files$/);
  expect(lines.at(-1)).toBe('Nothing changed against origin/main: no check ran, 4 not run');
});

test('the text report of an affected run', () => {
  const root = gitProject(FILES, config());
  change(root, 'src/x.ts');
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(calls.sort()).toEqual([A, 'plain-one', 'plain-two'].sort());
  expect(r.exitCode).toBe(0);
  const lines = r.stdout.split('\n');
  expect(lines[0]).toMatch(/^Affected run, not a full run: compared with origin\/main \(merge base [0-9a-f]{8}\); 1 changed file$/);
  expect(r.stdout).toContain('Changed: src/x.ts');
  expect(r.stdout).toContain(`Ran 3 checks:\n  cap: \`${A}\` (selected by src/x.ts)\n  cap: \`plain-one\` (no rule names it)\n  cap2: \`plain-two\` (no rule names it)`);
  expect(r.stdout).toContain(`Not run, 1 check:\n  cap2: \`${B}\``);
  expect(r.stdout).toContain('cap: passed\ncap2: passed');
  expect(lines.at(-1)).toBe('3 of 3 selected checks passed; 1 not run');
  expect(r.stdout).not.toMatch(/\d+ of \d+ checks passed/);
});

test('the json report of an affected run', () => {
  const root = gitProject(FILES, config());
  change(root, 'src/x.ts');
  const { runner } = fake();
  const r = verify(root, runner, { json: true });
  const body = JSON.parse(r.stdout);
  expect(body.affected).toBe(true);
  expect(body.ok).toBe(true);
  expect(body.base).toBe('origin/main');
  expect(body.merge_base).toBe(git(root, 'rev-parse', 'HEAD').trim());
  expect(body.changed).toEqual(['src/x.ts']);
  expect(body.every).toBeUndefined();
  expect(body.checks).toBe(3);
  expect(body.selected).toContainEqual({ capabilities: ['cap'], command: A, by: 'selected by src/x.ts' });
  expect(body.not_run).toEqual([{ capabilities: ['cap2'], command: B }]);
});

test('unreadable changed files select every check', () => {
  const cases: Array<{ root: string; since?: string; reason: RegExp }> = [];
  cases.push({ root: project(FILES, config()), reason: /not a git repository|git cannot read/ });
  cases.push({ root: gitProject(FILES, config()), since: 'no-such-ref', reason: /no-such-ref is not a commit/ });
  const unrelated = gitProject(FILES, config());
  const tree = git(unrelated, 'mktree').trim() || git(unrelated, 'hash-object', '-t', 'tree', '/dev/null').trim();
  const lone = git(unrelated, 'commit-tree', tree, '-m', 'lone').trim();
  git(unrelated, 'update-ref', 'refs/heads/lone', lone);
  cases.push({ root: unrelated, since: 'lone', reason: /no merge base of lone and HEAD/ });
  cases.push({ root: gitProject(FILES, config(), false), reason: /origin has no default branch/ });
  for (const { root, since, reason } of cases) {
    const { calls, runner } = fake();
    const r = verify(root, runner, since === undefined ? {} : { since });
    expect(calls.sort()).toEqual([A, B, 'plain-one', 'plain-two'].sort());
    const first = r.stdout.split('\n')[0]!;
    expect(first).toMatch(/^Affected run, not a full run: the changed files could not be read \(.+\), so every check runs$/);
    expect(first).toMatch(reason);
    expect(r.stdout.split('\n').at(-1)).toBe('4 of 4 selected checks passed; 0 not run');
  }
});

test('an unreadable rule selects every check', () => {
  const broken = [
    '  affected: "src/**"\n',
    '  affected:\n    - paths: ["src/**"]\n      tests: []\n      only: yes\n',
    '  affected:\n    - tests: ["tests/a.test.ts"]\n',
    '  affected:\n    - paths: ["/src"]\n      tests: []\n',
  ];
  for (const verifyText of broken) {
    const root = gitProject(FILES, config(verifyText));
    change(root, 'src/x.ts');
    const { calls, runner } = fake();
    const r = verify(root, runner);
    expect(calls.length).toBe(4);
    expect(r.stdout).toMatch(/\nEvery check runs: a rule cannot be read: Invalid verify\.affected in ivk\/config\.yaml: .+\n/);
    const v = runValidate({ cwd: root });
    expect(v.stdout + v.stderr).toContain('verify.affected');
    expect(v.exitCode).not.toBe(0);
  }
});

test('unnamed test files run', () => {
  const withPaths = config(`${RULES}  test_paths: ["tests/**"]\n  test_runners:\n    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: junit\n`);
  const root = gitProject(
    { ...FILES, 'tests/a.test.ts': '', 'tests/b.test.ts': '', 'tests/lone.test.ts': '', 'tests/deep/other.spec.mjs': '', 'tests/helpers/h.ts': '', 'tests/readme.md': '' },
    withPaths,
  );
  change(root, 'docs/guide.md');
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(calls.sort()).toEqual(['npx vitest run tests/deep/other.spec.mjs', 'npx vitest run tests/lone.test.ts', 'plain-one', 'plain-two'].sort());
  expect(r.stdout).toContain('  tests no check names: `npx vitest run tests/lone.test.ts` (no check names this test file)');
  expect(r.stdout).toContain('Not found: test files of pytest that no check names; only the names of Vitest test files are known');
  expect(r.stdout.split('\n').at(-1)).toBe('4 of 4 selected checks passed; 2 not run');
});

test('a selected failure exits 1', () => {
  const root = gitProject(FILES, config());
  change(root, 'src/x.ts');
  const { runner } = fake([A]);
  const r = verify(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: failed');
  expect(r.stderr).toContain(`\`${A}\``);
  expect(r.stdout.split('\n').at(-1)).toBe('2 of 3 selected checks passed; 1 not run');
});

test('a selected check can be pending', () => {
  const root = gitProject({ ...FILES, ...flow2Files('c1', { capability: 'cap' }) }, config());
  approveIntentAs(root, 'c1');
  change(root, 'src/x.ts');
  const { runner } = fake([A]);
  const r = verify(root, runner);
  expect(r.stdout).toContain('cap: pending c1');
  expect(r.stdout.split('\n')[0]).toMatch(/^Affected run, not a full run: /);
  expect(r.stdout.split('\n').at(-1)).toMatch(/^\d+ of \d+ selected checks passed; \d+ not run$/);
  expect(r.exitCode).toBe(0);
});

/** Every file under root but .git, with a hash of its bytes and its modification time. */
function snapshot(root: string): string[] {
  const out: string[] = [];
  const walk = (rel: string) => {
    for (const name of readdirSync(join(root, rel))) {
      if (rel === '' && name === '.git') continue;
      const path = rel === '' ? name : `${rel}/${name}`;
      const st = statSync(join(root, path));
      if (st.isDirectory()) walk(path);
      else out.push(`${path} ${createHash('sha256').update(readFileSync(join(root, path))).digest('hex')} ${st.mtimeMs}`);
    }
  };
  walk('');
  return out.sort();
}

test('an affected run writes nothing', () => {
  const root = gitProject({ ...FILES, ...flow2Files('c1', { capability: 'cap', spec: specWith(A, 'plain-one') }) }, config(RULES, 'on:\n  verified: echo fired >> events.txt\n'));
  approveIntentAs(root, 'c1');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'approved');
  git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  change(root, 'src/x.ts');
  const before = snapshot(root);
  const status = runStatus({ cwd: root, change: 'c1' }).stdout;
  const gitStatus = git(root, 'status', '--porcelain');
  for (const failing of [[], ['plain-two']]) {
    const r = verify(root, fake(failing).runner);
    expect(r.exitCode).toBe(failing.length === 0 ? 0 : 1);
    expect(r.stdout.split('\n')[0]).toMatch(/^Affected run, not a full run: /);
    expect(snapshot(root)).toEqual(before);
    expect(git(root, 'status', '--porcelain')).toBe(gitStatus);
    expect(existsSync(join(root, 'events.txt'))).toBe(false);
    expect(existsSync(join(root, 'ivk/changes/c1/verify.yaml'))).toBe(false);
    expect(runStatus({ cwd: root, change: 'c1' }).stdout).toBe(status);
  }
});

test('affected cannot be given with', () => {
  const root = gitProject({ ...FILES, ...flow2Files('c1') }, config());
  const { calls, runner } = fake();
  for (const more of [{ change: 'c1' }, { red: true }, { replay: true, since: 'main' }, { list: true }] as Partial<VerifyOptions>[]) {
    const r = verify(root, runner, more);
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/--affected/);
  }
  expect(calls).toEqual([]);
  // --results is not among them: it answers the selected checks from the reports (ci-narrowed-runs).
  const reports = join(root, '..', `${root.split('/').pop()}-empty-reports`);
  writeReport(root, join('..', `${root.split('/').pop()}-empty-reports`, 'suite.json'), {});
  expect(verify(root, runner, { results: reports }).exitCode).toBe(0);
});

test('an affected run answers its selected checks from the test reports', () => {
  const root = gitProject(FILES, config());
  change(root, 'src/y.ts');
  // The reports lie outside the project, so they are no changed file.
  const reports = join(root, '..', `${root.split('/').pop()}-reports`);
  writeReport(root, join('..', `${root.split('/').pop()}-reports`, 'suite.json'), {
    'tests/a.test.ts': [['one', 'failed']],
    'tests/b.test.ts': [['two', 'passed']],
  });
  const before = git(root, 'status', '--porcelain');
  const { calls, runner } = fake();
  const r = verify(root, runner, { results: reports });
  // A is selected by src/y.ts and answered from the report, not run; B is left out.
  expect(calls).not.toContain(A);
  expect(calls).not.toContain(B);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/^Affected run, not a full run/);
  expect(r.stdout).toContain(`Not run, 1 check:\n  cap2: \`${B}\``);
  expect(r.stdout).toMatch(/\d+ of \d+ selected checks passed; 1 not run, 1 answered from the test results, \d+ run$/);
  expect(r.stderr).toContain(A);
  // It writes nothing, as without the reports.
  expect(git(root, 'status', '--porcelain')).toBe(before);
  const json = JSON.parse(verify(root, fake().runner, { results: reports, json: true }).stdout);
  expect(json.affected).toBe(true);
  expect(json.not_run.map((c: { command: string }) => c.command)).toEqual([B]);
  expect(json.results.answered).toBe(1);
});

test("a full run's failure says what an affected run would have done", () => {
  const root = gitProject(FILES, config());
  change(root, 'docs/guide.md');
  const env = { GITHUB_BASE_REF: 'main' };
  const left = runVerify({ cwd: root, now: NOW, runner: fake([B]).runner, env });
  expect(left.exitCode).toBe(1);
  expect(left.stdout).toContain(`\`${B}\`: an affected run from origin/main would have left it out`);
  change(root, 'lib/y.ts');
  const ran = runVerify({ cwd: root, now: NOW, runner: fake([B]).runner, env });
  expect(ran.stdout).toContain(`\`${B}\`: an affected run from origin/main would have run it (selected by lib/y.ts)`);
  const json = JSON.parse(runVerify({ cwd: root, now: NOW, runner: fake([B]).runner, env, json: true }).stdout);
  expect(json.affected_from_base).toEqual({ base: 'origin/main', left_out: [], would_run: [{ command: B, by: 'selected by lib/y.ts' }] });
});

test('no affected note without a base', () => {
  const root = gitProject(FILES, config());
  change(root, 'docs/guide.md');
  for (const env of [{}, { GITHUB_BASE_REF: '' }]) {
    const r = runVerify({ cwd: root, now: NOW, runner: fake([B]).runner, env });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).not.toContain('affected run');
  }
});
