import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { runVerify } from '../../src/commands/verify.js';
import { readRedRuns, readRuns } from '../../src/verify/record.js';
import { selectionReport } from '../../src/verify/results.js';
import { type CheckResult, type CheckStatus, type Runner, shellRunner } from '../../src/verify/run.js';
import { flow2Files, INTENT_OK, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const C = 'openintend/changes/c1';
const NOW = new Date('2026-12-09T10:00:00.000Z');

/** How a fake command ends; `report` is what it writes to the report path (a string as is, an object as JSON). */
interface Answer {
  exit: number | null;
  status?: CheckStatus;
  tail?: string;
  report?: object | string;
}

/** A runner that answers from a table by the command as the spec writes it; an unknown command fails with exit 1. */
function fake(answers: Record<string, Answer>): Runner {
  return (command): CheckResult => {
    const key = Object.keys(answers).find((k) => command === k || command.startsWith(`${k} --reporter`));
    const a = key === undefined ? { exit: 1 } : answers[key]!;
    const path = /--outputFile\.json=([^"]+)"/.exec(command)?.[1];
    if (path !== undefined && a.report !== undefined) {
      writeFileSync(path, typeof a.report === 'string' ? a.report : JSON.stringify(a.report));
    }
    const status = a.status ?? (a.exit === 0 ? 'passed' : 'failed');
    return { command, status, exitCode: a.exit, durationMs: 5, tail: a.tail ?? '' };
  };
}

type File = { name: string; status?: string; message?: string; tests: Array<[string, string]> };
/** A report as Vitest's json reporter writes it. */
const report = (...files: File[]) => ({
  testResults: files.map((f) => ({
    name: f.name,
    status: f.status ?? (f.tests.some(([, s]) => s === 'failed') ? 'failed' : 'passed'),
    message: f.message ?? '',
    assertionResults: f.tests.map(([title, status]) => ({ ancestorTitles: [], title, status })),
  })),
});

const LOAD = { name: 't/b.test.ts', status: 'failed', message: 'Error: Cannot find module "../src/x.js"\n    at t/b.test.ts:1:1', tests: [] };
const FAILED = { name: 't/a.test.ts', tests: [['does it', 'failed']] as Array<[string, string]> };
const PASSED = { name: 't/a.test.ts', tests: [['does it', 'passed']] as Array<[string, string]> };

/** A spec for `INTENT_OK` with one scenario per command, and constraint `A` checked by `check-a` (a baseline when asked). */
function spec(commands: string[], baselineA = false): string {
  const scenarios = commands.map((c, i) => `#### Scenario: S${i + 1}\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${c}\`\n`).join('');
  return (
    '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
    scenarios +
    `## Constraint Checks\n### Constraint: A\n${baselineA ? '- BASELINE: it holds already\n' : ''}- CHECK: \`check-a\`\n`
  );
}

const make = (commands: string[], extra = '', baselineA = false) =>
  project(flow2Files('c1', { intent: INTENT_OK, spec: spec(commands, baselineA), extra }));
const red = (root: string, runner: Runner) => runVerify({ cwd: root, change: 'c1', now: NOW, runner, red: true });
const green = (root: string, runner: Runner) => runVerify({ cwd: root, change: 'c1', now: NOW, runner });
const yamlRuns = (root: string) => parse(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).runs;
const itemRed = (root: string, n: number) =>
  Object.fromEntries(yamlRuns(root)[n - 1].items.map((i: { name: string; red: boolean }) => [i.name, i.red]));
const result = (root: string, n: number, command: string) =>
  yamlRuns(root)[n - 1].results.find((r: { command: string }) => r.command === command);

// ----- A command that could not run is an error, not red -----

test('exit 127 is not red', () => {
  const root = make(['check-x']);
  const r = red(root, fake({ 'check-x': { exit: 127, tail: 'sh: check-x: command not found' } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S1: new, but `check-x` is not red: not found or not executable (exit 127)');
  expect(r.stderr).toContain('    sh: check-x: command not found');
  expect(itemRed(root, 1)).toEqual({ S1: false, A: true });
});

test('exit 126 is not red', () => {
  const root = make(['check-x']);
  const r = red(root, fake({ 'check-x': { exit: 126, tail: 'sh: ./check-x: Permission denied' } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('`check-x` is not red: not found or not executable (exit 126)');
  expect(itemRed(root, 1).S1).toBe(false);
});

test('exits next to 126 and 127 are red', () => {
  const root = make(['check-1', 'check-125', 'check-128']);
  const r = red(root, fake({ 'check-1': { exit: 1 }, 'check-125': { exit: 125 }, 'check-128': { exit: 128 } }));
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(itemRed(root, 1)).toEqual({ S1: true, S2: true, S3: true, A: true });
});

test('a missing program in the shell is not red', () => {
  const root = make(['openintend-no-such-program-215']);
  const runner: Runner = (command, cwd, timeoutMs) =>
    command === 'check-a' ? { command, status: 'failed', exitCode: 1, durationMs: 1, tail: '' } : shellRunner(command, cwd, timeoutMs);
  const r = red(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('`openintend-no-such-program-215` is not red: not found or not executable (exit 127)');
  expect(r.stderr).toMatch(/^ {4}.*openintend-no-such-program-215.*not found/m);
  expect(itemRed(root, 1).S1).toBe(false);
});

test.skipIf(process.platform === 'win32')('a command ended by a signal is not red, and is named with the signal', () => {
  const root = make(['kill -TERM $$']);
  const runner: Runner = (command, cwd, timeoutMs) =>
    command === 'check-a' ? { command, status: 'failed', exitCode: 1, durationMs: 1, tail: '' } : shellRunner(command, cwd, timeoutMs);
  const r = red(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('`kill -TERM $$` is not red: not found or not executable (it was ended by SIGTERM)');
  expect(result(root, 1, 'kill -TERM $$')).toMatchObject({ exit_code: null, not_red: 'not runnable' });
});

test('a command that never started is not red, and is said not to have started', () => {
  const r = red(make(['check-x']), fake({ 'check-x': { exit: null } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('`check-x` is not red: not found or not executable (it did not start)');
});

// ----- A test selection is red only when a test failed and every file loaded -----

const SEL = 'npx vitest run t/a.test.ts';

test('a failed test is red', () => {
  const root = make([SEL]);
  const r = red(root, fake({ [SEL]: { exit: 1, report: report(FAILED) } }));
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(itemRed(root, 1).S1).toBe(true);
});

test('a load failure is not red', () => {
  const root = make([SEL]);
  const r = red(root, fake({ [SEL]: { exit: 1, report: report(LOAD), tail: 'FAIL t/b.test.ts' } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\` is not red: a test file did not load: t/b.test.ts: Error: Cannot find module "../src/x.js"`);
  expect(r.stderr).toContain('    FAIL t/b.test.ts');
  expect(itemRed(root, 1).S1).toBe(false);
});

test('a load failure beside a failed test is not red', () => {
  const root = make([SEL]);
  const r = red(root, fake({ [SEL]: { exit: 1, report: report(FAILED, LOAD) } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('a test file did not load: t/b.test.ts');
  expect(itemRed(root, 1).S1).toBe(false);
});

test('a file message beside a failed test is red', () => {
  const root = make([SEL]);
  const jest = { name: 't/a.test.ts', status: 'failed', message: 'expect(received).toBe(expected)\nExpected: 2', tests: [['does it', 'failed']] as Array<[string, string]> };
  const r = red(root, fake({ [SEL]: { exit: 1, report: report(jest) } }));
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
});

test('an unreadable report is not red', () => {
  const other = 'npx vitest run t/c.test.ts';
  const root = make([SEL, other]);
  const r = red(root, fake({ [SEL]: { exit: 1, report: 'not json' }, [other]: { exit: 1 } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\` is not red: its test report could not be read`);
  expect(r.stderr).toContain(`\`${other}\` is not red: its test report could not be read`);
  expect(itemRed(root, 1)).toEqual({ S1: false, S2: false, A: true });
});

test('no failed test is not red', () => {
  const root = make([SEL]);
  const r = red(root, fake({ [SEL]: { exit: 1, report: report(PASSED) } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\` is not red: tests ran but none failed`);
  expect(itemRed(root, 1).S1).toBe(false);
});

test('a failed selection without tests is not red', () => {
  const root = make([SEL]);
  const r = red(root, fake({ [SEL]: { exit: 1, report: report() } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\` ran no test: the check tests nothing`);
  expect(itemRed(root, 1).S1).toBe(false);
});

test('a JUnit suite error is a load failure unless a test of its file ran', () => {
  const dir = mkdtempSync(join(tmpdir(), 'openintend-junit-'));
  const read = (xml: string) => {
    writeFileSync(join(dir, 'r.xml'), xml);
    return selectionReport(dir, join(dir, 'r.xml'), 'junit');
  };
  const failed = '<testcase name="t"><failure message="no"/></testcase>';
  const error = '<error message="cannot import x"/>';
  expect(read(`<testsuite name="s" file="a.py">${failed}</testsuite>`)).toEqual({ ran: 1, failed: 1, loadFailure: null });
  expect(read(`<testsuite name="s" file="a.py">${error}</testsuite>`)).toEqual({ ran: 0, failed: 0, loadFailure: 'a.py: cannot import x' });
  expect(read(`<testsuite name="s" file="a.py">${failed}${error}</testsuite>`)).toEqual({ ran: 1, failed: 1, loadFailure: null });
  // A suite without a file cannot be placed, so it counts as an error even beside a failed test.
  expect(read(`<testsuite name="s">${failed}${error}</testsuite>`)).toEqual({ ran: 1, failed: 1, loadFailure: 's: cannot import x' });
  expect(read('not xml')).toBeNull();
});

/** The testcases pytest 8.4 writes: a module it could not collect, a failed assertion, a fixture that raised. */
const PYTEST = {
  collection:
    '<testcase classname="" name="tests.test_x" file="tests/test_x.py" time="0.000"><error message="collection failure">' +
    "ImportError while importing test module '/p/tests/test_x.py'.\nHint: make sure your test modules/packages have valid Python names.\n" +
    "E   ModuleNotFoundError: No module named 'nope_missing'</error></testcase>",
  failure:
    '<testcase classname="tests.test_y" name="test_fail" file="tests/test_y.py" line="3" time="0.000"><failure message="assert 1 == 2">E   assert 1 == 2</failure></testcase>',
  setup:
    '<testcase classname="tests.test_y" name="test_setup" file="tests/test_y.py" line="4" time="0.000"><error message="failed on setup with &quot;RuntimeError: setup&quot;">E   RuntimeError: setup</error></testcase>',
};
const PYTEST_CONFIG =
  'version: 1\ndefault_risk: standard\nverify:\n  test_runners:\n    - name: pytest\n      prefix: python -m pytest\n' +
  '      report: [-o, junit_family=xunit1, "--junitxml={file}"]\n      report_format: junit\n';

test('a pytest collection error is not red', () => {
  const command = 'python -m pytest tests/test_x.py';
  const run = (...cases: string[]) => {
    const root = project(flow2Files('c1', { intent: INTENT_OK, spec: spec([command]) }), PYTEST_CONFIG);
    const r = red(root, (c): CheckResult => {
      const path = /--junitxml=([^"]+)"/.exec(c)?.[1];
      if (path !== undefined) {
        writeFileSync(path, `<?xml version="1.0"?><testsuites name="pytest tests"><testsuite name="pytest">${cases.join('')}</testsuite></testsuites>`);
      }
      return { command: c, status: 'failed', exitCode: path === undefined ? 1 : 2, durationMs: 1, tail: '' };
    });
    return { r, s1: itemRed(root, 1).S1, reason: result(root, 1, command).not_red, tests: result(root, 1, command).tests };
  };
  // A failed assertion, and a fixture that raised in a module that loaded, are failed tests.
  for (const cases of [[PYTEST.failure], [PYTEST.setup]]) expect(run(...cases)).toMatchObject({ s1: true, reason: undefined, tests: 1 });
  for (const cases of [[PYTEST.collection], [PYTEST.failure, PYTEST.collection]]) {
    const { r, s1, reason } = run(...cases);
    expect(r.stderr).toContain("a test file did not load: tests/test_x.py: ImportError while importing test module '/p/tests/test_x.py'.");
    expect([r.exitCode, s1, reason]).toEqual([1, false, 'load failure']);
  }
});

// ----- The red run records why a check did not count -----

test('not_red is recorded only for a new check that is not red', () => {
  const root = make(['check-r', 'check-x', 'check-p', SEL], '', true);
  red(
    root,
    fake({
      'check-r': { exit: 1 },
      'check-x': { exit: 127 },
      'check-p': { exit: 0 },
      [SEL]: { exit: 1, report: report(LOAD) },
      'check-a': { exit: 0 },
    }),
  );
  expect(result(root, 1, 'check-r')).not.toHaveProperty('not_red');
  expect(result(root, 1, 'check-x').not_red).toBe('not runnable');
  expect(result(root, 1, 'check-p').not_red).toBe('passed');
  expect(result(root, 1, SEL).not_red).toBe('load failure');
  expect(result(root, 1, 'check-a')).not.toHaveProperty('not_red');
  // --json carries the same record.
  const j = JSON.parse(runVerify({ cwd: root, change: 'c1', now: NOW, runner: fake({ 'check-x': { exit: 127 } }), red: true, json: true }).stdout);
  expect(j.run.results.find((x: { command: string }) => x.command === 'check-x').not_red).toBe('not runnable');
});

test('not_red is refused outside a red run or with an unknown value', () => {
  const root = make(['check-x']);
  red(root, fake({ 'check-x': { exit: 127 } }));
  const file = join(root, C, 'verify.yaml');
  const recorded = yamlRuns(root);
  expect(() => readRedRuns(join(root, C))).not.toThrow();

  const greenRun = { ...recorded[0], n: 2, ok: false };
  delete greenRun.kind;
  delete greenRun.items;
  writeFileSync(file, stringify({ runs: [recorded[0], greenRun] }));
  expect(() => readRuns(join(root, C))).toThrow(/run 2: result 1 not_red: only a red run says why a check is not red/);

  const unknown = structuredClone(recorded[0]);
  unknown.results[0].not_red = 'crashed';
  writeFileSync(file, stringify({ runs: [unknown] }));
  expect(() => readRuns(join(root, C))).toThrow(/run 1: result 1 not_red must be one of: passed, timed out, no tests, no failed test, not runnable, load failure, no report/);
});

test('the red column says error', () => {
  const root = make([SEL, 'check-p']);
  red(root, fake({ [SEL]: { exit: 1, report: report(LOAD) }, 'check-p': { exit: 0 } }));
  green(root, fake({ [SEL]: { exit: 0, report: report(PASSED) }, 'check-p': { exit: 0 }, 'check-a': { exit: 0 } }));
  const fidelity = readFileSync(join(root, C, 'fidelity.md'), 'utf8');
  expect(fidelity).toMatch(/\| S1 \|.*\| new \| error \|/);
  expect(fidelity).toMatch(/\| S2 \|.*\| new \| no red \|/);
  expect(fidelity).toMatch(/\| A \|.*\| new \| run 1 \|/);
  expect(fidelity).toContain('error: its checks failed only for a reason that is not red');
});

test('a red run without reasons is read as recorded', () => {
  const root = make([SEL], 'red: required\n');
  red(root, fake({ [SEL]: { exit: 1, report: report(LOAD) } }));
  const passing = fake({ [SEL]: { exit: 0, report: report(PASSED) }, 'check-a': { exit: 0 } });
  // As recorded now: the load failure is an error, so the item is not seen red.
  expect(green(root, passing).exitCode).toBe(1);
  expect(readFileSync(join(root, C, 'fidelity.md'), 'utf8')).toMatch(/\| S1 \|.*\| new \| error \|/);
  // The same red run as it was recorded before reasons existed: a failed check, red.
  const [old] = yamlRuns(root);
  for (const r of old.results) delete r.not_red;
  for (const i of old.items) i.red = true;
  old.ok = true;
  writeFileSync(join(root, C, 'verify.yaml'), stringify({ runs: [old] }));
  expect(green(root, passing).exitCode).toBe(0);
  expect(readFileSync(join(root, C, 'fidelity.md'), 'utf8')).toMatch(/\| S1 \|.*\| new \| run 1 \|/);
});

// ----- The README says what counts as red -----

test('the README says what counts as red', () => {
  for (const page of ['README.md', 'docs/commands/verify.md']) {
    const text = readFileSync(join(import.meta.dirname, '../..', page), 'utf8').replace(/\s+/g, ' ');
    expect(text, page).toContain('not found or not executable');
    expect(text, page).toContain('a test file did not load');
    expect(text, page).toContain('could not be read');
    expect(text, page).toContain('judged by its exit code alone');
  }
});

// ----- Passing runs are judged as before -----

test('a passing run is judged as before', () => {
  const root = make([SEL, 'check-x']);
  const r = green(root, fake({ [SEL]: { exit: 1, report: report(LOAD) }, 'check-x': { exit: 127 }, 'check-a': { exit: 0 } }));
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\`: failed (exit 1)`);
  expect(r.stderr).toContain('`check-x`: failed (exit 127)');
  expect(r.stderr).not.toContain('not red');
  for (const rec of yamlRuns(root)[0].results) expect(rec).not.toHaveProperty('not_red');
  expect(yamlRuns(root)[0].results.map((x: { status: string }) => x.status)).toEqual(['failed', 'failed', 'passed']);
});
