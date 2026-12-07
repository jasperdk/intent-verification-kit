import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { UsageError } from '../../src/project.js';
import { answerSelection, duplicateTests, failedTests, readReports } from '../../src/verify/results.js';
import { placeCheck, type Selection } from '../../src/verify/selection.js';
import { writeReport } from '../helpers/reports.js';

const root = () => mkdtempSync(join(tmpdir(), 'oi-results-'));
const sel = (command: string) => placeCheck(command) as Selection;

test('a report file is read: each test with its file relative to the root and its name joined by " > "', () => {
  const r = root();
  writeReport(r, 'out/suite.json', { 'tests/a.test.ts': [['d > one', 'passed'], ['two', 'failed']] });
  const reports = readReports(r, join(r, 'out/suite.json'));
  expect(reports.reports).toEqual([join(r, 'out/suite.json')]);
  expect(reports.tests).toEqual([
    { file: 'tests/a.test.ts', name: 'd > one', status: 'passed', report: join(r, 'out/suite.json') },
    { file: 'tests/a.test.ts', name: 'two', status: 'failed', report: join(r, 'out/suite.json') },
  ]);
});

test('a folder is read: every .json file directly in it, in name order', () => {
  const r = root();
  writeReport(r, 'out/b.json', { 'tests/b.test.ts': [['b', 'passed']] });
  writeReport(r, 'out/a.json', { 'tests/a.test.ts': [['a', 'passed']] });
  writeFileSync(join(r, 'out/notes.txt'), 'x');
  mkdirSync(join(r, 'out/sub'));
  const reports = readReports(r, join(r, 'out'));
  expect(reports.reports).toEqual([join(r, 'out/a.json'), join(r, 'out/b.json')]);
  expect(reports.tests.map((t) => t.file)).toEqual(['tests/a.test.ts', 'tests/b.test.ts']);
});

test('a missing path, an empty folder or a file that is not a test report is a usage error', () => {
  const r = root();
  expect(() => readReports(r, join(r, 'nope'))).toThrow(UsageError);
  mkdirSync(join(r, 'empty'));
  expect(() => readReports(r, join(r, 'empty'))).toThrow(/no test report/);
  writeFileSync(join(r, 'bad.json'), '{ not json');
  expect(() => readReports(r, join(r, 'bad.json'))).toThrow(/not a JSON test report/);
  writeFileSync(join(r, 'other.json'), '{"a": 1}');
  expect(() => readReports(r, join(r, 'other.json'))).toThrow(/not a JSON test report/);
});

test('a selection passes when a selected test passed and none failed', () => {
  const r = root();
  writeReport(r, 's.json', { 'tests/a.test.ts': [['one', 'passed'], ['two', 'skipped']], 'tests/b.test.ts': [['x', 'failed']] });
  const reports = readReports(r, join(r, 's.json'));
  const result = answerSelection('npx vitest run tests/a.test.ts', sel('npx vitest run tests/a.test.ts'), reports);
  expect(result).toEqual({ command: 'npx vitest run tests/a.test.ts', status: 'passed', exitCode: 0, durationMs: 0, tail: '' });
});

test('a selected test that failed fails the selection and is listed', () => {
  const r = root();
  writeReport(r, 's.json', { 'tests/a.test.ts': [['d > one', 'passed'], ['d > two', 'failed']] });
  const reports = readReports(r, join(r, 's.json'));
  const result = answerSelection('c', sel('npx vitest run tests/a -t "d > t"'), reports);
  expect(result).toMatchObject({ status: 'failed', exitCode: 1, tail: 'tests/a.test.ts > d > two: failed' });
  expect(answerSelection('c', sel('npx vitest run tests/a -t one'), reports).status).toBe('passed');
});

test('a file that failed to load fails a selection of it', () => {
  const r = root();
  writeReport(r, 's.json', { 'tests/a.test.ts': { loadError: 'SyntaxError: boom' }, 'tests/b.test.ts': [['x', 'passed']] });
  const reports = readReports(r, join(r, 's.json'));
  const result = answerSelection('c', sel('npx vitest run tests/'), reports);
  expect(result).toMatchObject({ status: 'failed', tail: 'tests/a.test.ts: failed to load: SyntaxError: boom' });
});

test('a selection that matches no test fails as selecting no test of the suite', () => {
  const r = root();
  writeReport(r, 's.json', { 'tests/a.test.ts': [['one', 'passed']] });
  const reports = readReports(r, join(r, 's.json'));
  for (const command of ['npx vitest run tests/gone.test.ts', 'npx vitest run tests/a.test.ts -t "renamed"']) {
    expect(answerSelection(command, sel(command), reports)).toMatchObject({ status: 'failed', exitCode: 1, tail: 'selects no test of the suite' });
  }
});

test('only skipped tests select no test', () => {
  const r = root();
  writeReport(r, 's.json', { 'tests/a.test.ts': [['one', 'skipped'], ['two', 'todo']] });
  const reports = readReports(r, join(r, 's.json'));
  expect(answerSelection('c', sel('npx vitest run tests/a.test.ts'), reports)).toMatchObject({
    status: 'failed',
    tail: 'selects no test of the suite',
  });
});

test('a test in more than one report is a duplicate; the same name twice in one report is not', () => {
  const r = root();
  writeReport(r, 'out/1.json', { 'tests/a.test.ts': [['one', 'passed'], ['same', 'passed'], ['same', 'passed']] });
  writeReport(r, 'out/2.json', { 'tests/a.test.ts': [['one', 'passed']], 'tests/b.test.ts': [['b', 'passed']] });
  expect(duplicateTests(readReports(r, join(r, 'out')))).toEqual(['tests/a.test.ts > one']);
});

test('failed tests and files that failed to load are listed', () => {
  const r = root();
  writeReport(r, 's.json', {
    'tests/a.test.ts': [['one', 'passed'], ['d > two', 'failed']],
    'tests/b.test.ts': { loadError: 'boom' },
  });
  expect(failedTests(readReports(r, join(r, 's.json')))).toEqual(['tests/a.test.ts > d > two: failed', 'tests/b.test.ts: failed to load: boom']);
});
