import { expect, test } from 'vitest';
import { configIssues } from '../../src/config.js';
import { CONFIG_KEYS, testRunners, UsageError } from '../../src/project.js';
import { withReport } from '../../src/verify/evidence.js';
import { placeCheck, type Selection, selects, type TestRunner, VITEST } from '../../src/verify/selection.js';
import { project } from '../helpers/project.js';

const PYTEST_YAML = `version: 1
verify:
  timeout_seconds: 60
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

const MOCHA: TestRunner = {
  name: 'mocha',
  prefix: ['npx', 'mocha'],
  nameOption: ['-g', '--grep'],
  nameMatch: 'substring',
  report: ['--reporter', 'mocha-junit-reporter', '--reporter-options', 'mochaFile={file}'],
  reportFormat: 'junit',
};

const runners = [VITEST, PYTEST, MOCHA];
const configWith = (entries: string) => `version: 1\nverify:\n  test_runners:\n${entries}`;
const runnersOf = (config: string) => testRunners(project({}, config));

test('a project without a setting has only the built-in Vitest runner', () => {
  expect(runnersOf('version: 1\n')).toEqual([VITEST]);
  expect(runnersOf('version: 1\nverify: 30\n')).toEqual([VITEST]);
  expect(runnersOf('version: 1\nverify:\n  timeout_seconds: 30\n')).toEqual([VITEST]);
  expect(VITEST).toEqual({
    name: 'vitest',
    prefix: ['npx', 'vitest', 'run'],
    nameOption: ['-t', '--testNamePattern'],
    nameMatch: 'regex',
    report: ['--reporter=default', '--reporter=json', '--outputFile.json={file}'],
    reportFormat: 'json',
  });
});

test('declared runners are read after the built-in one, with their defaults', () => {
  expect(runnersOf(PYTEST_YAML)).toEqual([VITEST, PYTEST]);
  const mocha = configWith(
    '    - name: mocha\n      prefix: npx mocha\n      name_option: [-g, --grep]\n      name_match: substring\n' +
      '      report: [--reporter, mocha-junit-reporter, --reporter-options, "mochaFile={file}"]\n      report_format: junit\n',
  );
  expect(runnersOf(mocha)).toEqual([VITEST, MOCHA]);
});

test.each([
  ['test_runners: pytest', 'version: 1\nverify:\n  test_runners: pytest\n', 'must be a list'],
  ['an entry that is not a map', configWith('    - pytest\n'), 'entry 1 must be a map'],
  ['a missing name', configWith('    - prefix: python -m pytest\n      report: ["{file}"]\n      report_format: junit\n'), 'name'],
  ['a missing prefix', configWith('    - name: pytest\n      report: ["{file}"]\n      report_format: junit\n'), 'prefix'],
  ['a missing report', configWith('    - name: pytest\n      prefix: python -m pytest\n      report_format: junit\n'), 'report'],
  ['a missing report_format', configWith('    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n'), 'report_format'],
  ['an unknown report_format', configWith('    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: tap\n'), 'report_format'],
  ['an unknown name_match', configWith('    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: junit\n      name_match: glob\n'), 'name_match'],
  ['a report without {file}', configWith('    - name: pytest\n      prefix: python -m pytest\n      report: [--junitxml=out.xml]\n      report_format: junit\n'), '{file}'],
  ['a prefix sh would expand', configWith('    - name: pytest\n      prefix: python -m pytest $ARGS\n      report: ["--junitxml={file}"]\n      report_format: junit\n'), 'prefix'],
  ['the built-in prefix', configWith('    - name: vt\n      prefix: npx  vitest run\n      report: ["--x={file}"]\n      report_format: json\n'), 'built-in'],
  ['the built-in name', configWith('    - name: vitest\n      prefix: npx vitest\n      report: ["--x={file}"]\n      report_format: json\n'), 'vitest'],
  ['a name that is not a word', configWith('    - name: py test\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: junit\n'), 'name'],
  ['a name option that is not an option', configWith('    - name: pytest\n      prefix: python -m pytest\n      name_option: [k]\n      report: ["--junitxml={file}"]\n      report_format: junit\n'), 'name_option'],
  ['an unknown key', configWith('    - name: pytest\n      prefix: python -m pytest\n      name_options: [-k]\n      report: ["--junitxml={file}"]\n      report_format: junit\n'), 'name_options'],
  [
    'two entries with the same name',
    configWith(
      '    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: junit\n' +
        '    - name: pytest\n      prefix: pytest\n      report: ["--junitxml={file}"]\n      report_format: junit\n',
    ),
    'same name',
  ],
  [
    'two entries with the same prefix',
    configWith(
      '    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: junit\n' +
        '    - name: other\n      prefix: "python  -m pytest"\n      report: ["--junitxml={file}"]\n      report_format: junit\n',
    ),
    'same prefix',
  ],
])('a runner setting with %s is a broken project file', (_, config, why) => {
  let error: unknown;
  try {
    runnersOf(config);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(UsageError);
  expect((error as Error).message).toContain('verify.test_runners');
  expect((error as Error).message).toContain(why);
});

test.each([
  ['python -m pytest', [], undefined],
  ['python -m pytest tests/test_auth.py', ['tests/test_auth.py'], undefined],
  ["python -m pytest 'tests/a b.py' tests/c", ['tests/a b.py', 'tests/c'], undefined],
])('%s is a selection of a declared runner', (command, filters, pattern) => {
  expect(placeCheck(command, runners)).toEqual({ kind: 'selection', filters, pattern });
});

test('a declared name option is read, and matched as its setting says', () => {
  const placed = placeCheck('npx mocha test/cart.spec.js -g "adds_item"', runners) as Selection;
  expect(placed).toEqual({ kind: 'selection', filters: ['test/cart.spec.js'], pattern: 'adds_item', match: 'substring' });
});

test.each([
  ['python -m pytest tests/a.py -k login', 'option -k is not read'],
  ['python -m pytest tests/a.py --tb=short', 'option --tb=short is not read'],
  ['python -m pytest tests/test_auth.py::test_login', '::'],
  ['python -m pytest tests/a.py:12', 'line'],
  ['pytest tests/a.py', 'a pytest command that does not start with "python -m pytest"'],
  ['cd api && python -m pytest', '&'],
  ['python -m pytest tests/$X', '$'],
  ['npx mocha test -g "a and b"', 'pattern'],
  ['npx mocha test -g "a b"', 'pattern'],
  ['npx mocha test -g not', 'pattern'],
  ['npx mocha test -g "f(x)"', 'pattern'],
  ['npx mocha test -g=x', 'option -g=x is not read'],
  ['npx mocha -g a --grep b', 'more than one'],
  ['npx mocha test -g', 'without a pattern'],
])('%s is unplaceable', (command, why) => {
  const placed = placeCheck(command, runners);
  expect(placed.kind).toBe('unplaceable');
  expect(placed.kind === 'unplaceable' && placed.reason).toContain(why);
});

test('a long name option may be written with =', () => {
  expect(placeCheck('npx mocha --grep=adds', runners)).toEqual({ kind: 'selection', filters: [], pattern: 'adds', match: 'substring' });
});

test('a command that mentions no runner and starts with no prefix is an other check', () => {
  expect(placeCheck('python scripts/lint.py', runners)).toEqual({ kind: 'other' });
  expect(placeCheck('python -m pytest tests', [VITEST])).toEqual({ kind: 'other' });
});

test('the built-in runner is unchanged by declared ones', () => {
  for (const command of ['npx vitest run tests/a -t "x|y"', 'npx vitest run -t=abc', 'npx vitest tests/a', 'npx vitest run tests/a --bail']) {
    expect(placeCheck(command, runners)).toEqual(placeCheck(command));
  }
});

test('a substring pattern matches the name, case-insensitively, and nothing else', () => {
  const s: Selection = { kind: 'selection', filters: [], pattern: 'Adds.', match: 'substring' };
  expect(selects(s, 'test/a.js', 'cart adds. item')).toBe(true);
  expect(selects(s, 'test/a.js', 'cart addsX item')).toBe(false);
  expect(selects(s, 'test/adds.js', 'other')).toBe(false);
});

test('a test without a file is selected only by a selection without file filters', () => {
  expect(selects({ kind: 'selection', filters: [], pattern: 'x' }, undefined, 'x')).toBe(true);
  expect(selects({ kind: 'selection', filters: ['tests'], pattern: undefined }, undefined, 'x')).toBe(false);
});

test("a declared runner's report words are added, {file} replaced and quoted", () => {
  expect(withReport('python -m pytest tests', '/tmp/x/report.xml', PYTEST)).toBe(
    'python -m pytest tests -o junit_family=xunit1 "--junitxml=/tmp/x/report.xml"',
  );
  expect(withReport('npx mocha', '/tmp/x/r.xml', { ...MOCHA, report: ['--opt', 'a b', "it's", 'mochaFile={file}'] })).toBe(
    `npx mocha --opt 'a b' 'it'\\''s' "mochaFile=/tmp/x/r.xml"`,
  );
  expect(withReport('npx vitest run', '/tmp/x/report.json', VITEST)).toBe(withReport('npx vitest run', '/tmp/x/report.json'));
});

test('validate reports a broken runner setting with the message the commands give, on its line', () => {
  const text = configWith('    - name: pytest\n      prefix: python -m pytest\n      report: ["--junitxml={file}"]\n      report_format: tap\n');
  let message = '';
  try {
    runnersOf(text);
  } catch (e) {
    message = (e as { reason: string }).reason;
  }
  const errors = configIssues(text, CONFIG_KEYS).filter((i) => i.code === 'config-invalid-value');
  expect(errors).toEqual([{ level: 'error', code: 'config-invalid-value', message, line: 3 }]);
  expect(configIssues(PYTEST_YAML, CONFIG_KEYS)).toEqual([]);
});
