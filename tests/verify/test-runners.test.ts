import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { runChangeChecks } from '../../src/verify/evidence.js';
import { answerSelection, duplicateTests, failedTests, readReports } from '../../src/verify/results.js';
import type { CheckResult, Runner } from '../../src/verify/run.js';
import { placeCheck, type Selection, type TestRunner, VITEST } from '../../src/verify/selection.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';
import { writeReport } from '../helpers/reports.js';
import { withoutHint } from '../helpers/hints.js';

const NOW = new Date('2026-12-01T10:00:00.000Z');
const C = 'openintend/changes/c1';

const PYTEST_CONFIG = `version: 1
default_risk: standard
verify:
  test_runners:
    - name: pytest
      prefix: python -m pytest
      report: [-o, junit_family=xunit1, "--junitxml={file}"]
      report_format: junit
`;
const PYTEST: TestRunner = {
  name: 'pytest',
  prefix: ['python', '-m', 'pytest'],
  nameOption: [],
  nameMatch: 'regex',
  report: ['-o', 'junit_family=xunit1', '--junitxml={file}'],
  reportFormat: 'junit',
};
const RUNNERS = [VITEST, PYTEST];

/** A JUnit report with one testsuite; each test is `[file | null, name, status]`. */
function junit(tests: Array<[string | null, string, 'passed' | 'failed' | 'skipped']>): string {
  const cases = tests.map(([file, name, status]) => {
    const at = file === null ? '' : ` file="${file}"`;
    const child = status === 'failed' ? '<failure message="no"/>' : status === 'skipped' ? '<skipped/>' : '';
    return `<testcase classname="c"${at} name="${name}">${child}</testcase>`;
  });
  return `<?xml version="1.0"?>\n<testsuites><testsuite name="pytest">${cases.join('')}</testsuite></testsuites>\n`;
}

const sel = (command: string) => placeCheck(command, RUNNERS) as Selection;

test('a folder: *.json read as JSON and *.xml as JUnit when a runner writes JUnit; only *.json otherwise', () => {
  const r = project();
  writeReport(r, 'out/vitest.json', { 'tests/a.test.ts': [['one', 'passed']] });
  write(r, { 'out/pytest.xml': junit([['tests/test_auth.py', 'test_login', 'passed']]), 'out/notes.txt': 'x' });
  const both = readReports(r, 'out', ['json', 'junit']);
  expect(both.reports).toEqual([join(r, 'out/pytest.xml'), join(r, 'out/vitest.json')]);
  expect(both.tests.map((t) => [t.file, t.name])).toEqual([
    ['tests/test_auth.py', 'test_login'],
    ['tests/a.test.ts', 'one'],
  ]);
  expect(readReports(r, 'out').reports).toEqual([join(r, 'out/vitest.json')]);
});

test('a single .xml file is read as JUnit; a broken one or an empty folder is a usage error that names the formats', () => {
  const r = project();
  write(r, { 'one.xml': junit([['tests/t.py', 'a', 'passed']]), 'bad.xml': '<testsuite>', 'empty/x.txt': '' });
  expect(readReports(r, 'one.xml', ['json', 'junit']).tests).toHaveLength(1);
  expect(() => readReports(r, 'bad.xml', ['json', 'junit'])).toThrow(/bad\.xml is not a JUnit XML test report/);
  expect(() => readReports(r, 'empty', ['json', 'junit'])).toThrow(/holds no test report \(\*\.json or \*\.xml\)/);
  expect(() => readReports(r, 'empty')).toThrow(/holds no test report \(\*\.json\)(\n|$)/);
});

test("a selection is answered only from reports in its runner's format", () => {
  const r = project();
  writeReport(r, 'out/vitest.json', { 'tests/a.test.ts': [['one', 'passed']] });
  write(r, { 'out/pytest.xml': junit([['tests/test_auth.py', 'test_login', 'passed']]) });
  const reports = readReports(r, 'out', ['json', 'junit']);
  const py = 'python -m pytest tests/';
  expect(answerSelection(py, sel(py), reports, 'junit')).toMatchObject({ status: 'passed' });
  const onlyVitest = 'python -m pytest tests/a.test.ts';
  expect(answerSelection(onlyVitest, sel(onlyVitest), reports, 'junit')).toMatchObject({ status: 'failed', tail: 'selects no test of the suite' });
  const vt = 'npx vitest run tests/test_auth.py';
  expect(answerSelection(vt, sel(vt), reports)).toMatchObject({ status: 'failed', tail: 'selects no test of the suite' });
});

test('a selection with a file filter over JUnit tests that have no file fails and says why; without a filter it is answered', () => {
  const r = project();
  write(r, { 'out/pytest.xml': junit([[null, 'test_login', 'passed'], ['tests/test_b.py', 'test_b', 'passed']]) });
  const reports = readReports(r, 'out', ['json', 'junit']);
  const filtered = 'python -m pytest tests/test_b.py';
  expect(answerSelection(filtered, sel(filtered), reports, 'junit')).toMatchObject({
    status: 'failed',
    exitCode: 1,
    tail: 'the test reports give no file for their tests',
  });
  expect(answerSelection('python -m pytest', sel('python -m pytest'), reports, 'junit')).toMatchObject({ status: 'passed' });
});

test('the safety rules hold for JUnit reports: failed and skipped tests, load errors and duplicates', () => {
  const r = project();
  write(r, {
    'out/a.xml': junit([['tests/test_a.py', 'ok', 'passed'], ['tests/test_a.py', 'bad', 'failed'], ['tests/test_s.py', 'later', 'skipped']]),
    'out/b.xml': junit([['tests/test_a.py', 'ok', 'passed']]),
    'out/c.xml': '<testsuite name="tests/test_x.py" file="tests/test_x.py"><error message="ImportError: x"/></testsuite>',
  });
  const reports = readReports(r, 'out', ['json', 'junit']);
  const a = 'python -m pytest tests/test_a.py';
  expect(answerSelection(a, sel(a), reports, 'junit')).toMatchObject({ status: 'failed', tail: 'tests/test_a.py > c > bad: failed' });
  const s = 'python -m pytest tests/test_s.py';
  expect(answerSelection(s, sel(s), reports, 'junit')).toMatchObject({ status: 'failed', tail: 'selects no test of the suite' });
  const x = 'python -m pytest tests/test_x.py';
  expect(answerSelection(x, sel(x), reports, 'junit')).toMatchObject({ status: 'failed', tail: 'tests/test_x.py: failed to load: ImportError: x' });
  expect(duplicateTests(reports)).toEqual(['tests/test_a.py > c > ok']);
  expect(failedTests(reports)).toEqual(['tests/test_a.py > c > bad: failed', 'tests/test_x.py: failed to load: ImportError: x']);
});

// verify --results through the command.
const canonical = (spec: string): Record<string, string> => ({
  'openintend/intents/cap/intent.md': INTENT_OK,
  'openintend/intents/cap/spec.md': spec,
});
const specWith = (s: string, a: string) => SPEC_OK.replace('`check-s`', `\`${s}\``).replace('`check-a`', `\`${a}\``);

function fake() {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    return { command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' };
  };
  return { calls, runner };
}

test('verify --results answers a pytest selection from its JUnit report and runs it not', () => {
  const root = project(canonical(specWith('python -m pytest tests/test_auth.py', 'other-check')), PYTEST_CONFIG);
  write(root, { 'out/pytest.xml': junit([['tests/test_auth.py', 'test_login', 'passed']]) });
  writeReport(root, 'out/vitest.json', { 'tests/a.test.ts': [['one', 'passed']] });
  const { calls, runner } = fake();
  const r = runVerify({ cwd: root, now: NOW, runner, json: false, results: 'out' });
  expect(calls).toEqual(['other-check']);
  expect(r.stderr).toBe('');
  expect(r.stdout).toBe('cap: passed\n2 of 2 checks passed, 1 answered from the test results, 1 run');
  expect(r.exitCode).toBe(0);
});

test('verify --results fails a pytest command it cannot place, and a failed JUnit test anywhere', () => {
  const bad = 'python -m pytest tests/test_auth.py -k login';
  const root = project(canonical(specWith(bad, 'other-check')), PYTEST_CONFIG);
  write(root, { 'out/pytest.xml': junit([['tests/test_auth.py', 'test_login', 'passed'], ['tests/test_z.py', 'z', 'failed']]) });
  const { calls, runner } = fake();
  const r = runVerify({ cwd: root, now: NOW, runner, json: false, results: 'out' });
  expect(calls).toEqual(['other-check']);
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe(
    `\`${bad}\`: failed\n    cannot be placed: option -k is not read; it was not run\ntests/test_z.py > c > z: failed`,
  );
});

test('a broken runner setting is exit 2 before any check runs, for every verify and for archive', () => {
  const broken = PYTEST_CONFIG.replace('report_format: junit', 'report_format: tap');
  const root = project({ ...canonical(specWith('check-s', 'check-a')), ...flow2Files('c1') }, broken);
  approveIntentAs(root, 'c1');
  const { calls, runner } = fake();
  for (const r of [
    runVerify({ cwd: root, now: NOW, runner, json: false }),
    runVerify({ cwd: root, now: NOW, runner, json: false, results: 'out' }),
    runVerify({ cwd: root, change: 'c1', now: NOW, runner, json: false }),
    runArchive({ cwd: root, change: 'c1', now: NOW, runner }),
  ]) {
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('verify.test_runners');
  }
  expect(calls).toEqual([]);
});

// verify <change>: a declared runner's selection is counted.
const reportOf = (command: string) => /"--junitxml=([^"]+)"$/.exec(command)?.[1];

/** A runner that writes a JUnit report with `n` passed tests (and one skipped) for a pytest selection. */
function pytestRunner(n: number | undefined) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    const file = reportOf(command);
    if (file !== undefined && n !== undefined) {
      const tests = Array.from({ length: n }, (_, i) => ['tests/test_a.py', `t${i}`, 'passed'] as [string, string, 'passed']);
      writeFileSync(file, junit([...tests, ['tests/test_a.py', 'skip', 'skipped']]));
    }
    return { command, status: 'passed', exitCode: 0, durationMs: 3, tail: '' };
  };
  return { calls, runner };
}

const PY = 'python -m pytest tests/test_a.py';

test("a declared runner's selection runs with its report added and its tests counted", () => {
  const { calls, runner } = pytestRunner(2);
  const results = runChangeChecks([PY, 'check-a'], '/somewhere', 1000, runner, RUNNERS);
  expect(calls[0]).toMatch(/^python -m pytest tests\/test_a\.py -o junit_family=xunit1 "--junitxml=[^"]+report\.xml"$/);
  expect(reportOf(calls[0]!)!.startsWith('/somewhere')).toBe(false);
  expect(results.get(PY)).toMatchObject({ command: PY, status: 'passed', tests: 2 });
  expect(results.get('check-a')).toMatchObject({ status: 'passed', tests: null });
});

test("a declared runner's selection that ran no test has the status no tests; one without a report is judged by its exit code", () => {
  expect(runChangeChecks([PY], '/p', 1000, pytestRunner(0).runner, RUNNERS).get(PY)).toMatchObject({ status: 'no tests', tests: 0 });
  expect(runChangeChecks([PY], '/p', 1000, pytestRunner(undefined).runner, RUNNERS).get(PY)).toMatchObject({ status: 'passed', tests: null });
});

test('verify <change> and archive read the setting: no tests fails the run; verify.yaml records no runner', () => {
  const spec = SPEC_OK.replace('`check-s`', `\`${PY}\``);
  const root = project(flow2Files('c1', { spec }), PYTEST_CONFIG);
  const failing = runVerify({ cwd: root, change: 'c1', now: NOW, runner: pytestRunner(0).runner, json: false });
  expect(failing.exitCode).toBe(1);
  expect(failing.stderr).toContain(`\`${PY}\`: no tests`);
  const passing = runVerify({ cwd: root, change: 'c1', now: NOW, runner: pytestRunner(3).runner, json: false });
  expect(passing.exitCode).toBe(0);
  const text = readFileSync(join(root, C, 'verify.yaml'), 'utf8');
  expect(parse(text).runs[1].results[0]).toEqual({ command: PY, status: 'passed', exit_code: 0, duration_ms: 3, tests: 3 });
  expect(text).not.toContain('pytest\n');
  expect(text).not.toContain('runner');
  approveIntentAs(root, 'c1');
  const archived = runArchive({ cwd: root, change: 'c1', now: NOW, runner: pytestRunner(0).runner, fresh: true });
  expect(archived.exitCode).toBe(1);
  expect(archived.stderr).toContain(`\`${PY}\`: no tests`);
});

test('a Vitest project without a setting reads no .xml file and gets the answers it got before', () => {
  const root = project(canonical(specWith('npx vitest run tests/a.test.ts', 'other-check')));
  writeReport(root, 'out/suite.json', { 'tests/a.test.ts': [['one', 'passed']] });
  write(root, { 'out/junit.xml': junit([['tests/a.test.ts', 'one', 'failed']]), 'broken.xml': '<x' });
  const r = runVerify({ cwd: root, now: NOW, runner: fake().runner, json: true, results: 'out' });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).results).toEqual({ reports: 1, tests: 1, answered: 1, run: 1, unplaceable: [], duplicates: [], failedTests: [] });
  const direct = runVerify({ cwd: root, now: NOW, runner: fake().runner, json: false, results: 'broken.xml' });
  expect({ ...direct, stderr: withoutHint(direct.stderr) }).toMatchObject({ exitCode: 2, stderr: `${join(root, 'broken.xml')} is not a JSON test report (a file the json reporter of Vitest or Jest writes)` });
});

test('verify --results with a pytest setting, through the built binary', () => {
  const root = project(canonical(specWith('python -m pytest tests/test_auth.py', 'node -e 0')), PYTEST_CONFIG);
  write(root, { 'out/pytest.xml': junit([['tests/test_auth.py', 'test_login', 'passed']]) });
  const r = cli(root, ['verify', '--results', 'out']);
  expect(r.stdout).toContain('2 of 2 checks passed, 1 answered from the test results, 1 run');
  expect(r.exitCode).toBe(0);
}, 30_000);

/** The README and the user documentation beside it (docs/, without the design notes). */
function documentation(): string {
  const parts = [readFileSync(join(REPO, 'README.md'), 'utf8')];
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory() && e.name !== 'superpowers') walk(join(dir, e.name));
      else if (e.isFile() && e.name.endsWith('.md')) parts.push(readFileSync(join(dir, e.name), 'utf8'));
    }
  };
  walk(join(REPO, 'docs'));
  return parts.join('\n');
}

test('the documentation describes the report formats, every field of the runner setting and a pytest example', () => {
  const text = documentation();
  for (const phrase of ['JUnit XML', 'JSON report', '`*.xml`', '`*.json`', 'test_runners']) expect(text, phrase).toContain(phrase);
  for (const field of ['name', 'prefix', 'name_option', 'name_match', 'report', 'report_format']) {
    expect(text, field).toMatch(new RegExp(`\\| \`${field}\` \\| (yes|no) \\|`));
  }
  expect(text).toContain('prefix: python -m pytest');
  expect(text).toContain('report: [-o, junit_family=xunit1, "--junitxml={file}"]');
  expect(text).toContain('python -m pytest -o junit_family=xunit1 --junitxml=test-results/pytest.xml');
  expect(text).toContain('verify --results test-results');
});
