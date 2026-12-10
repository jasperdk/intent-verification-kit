import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';
import { parse, stringify } from 'yaml';
import { UsageError } from '../../src/project.js';
import { appendRun, readRuns } from '../../src/verify/record.js';
import { project, write } from '../helpers/project.js';

const REPO = resolve(import.meta.dirname, '../..');

const RUN = {
  at: '2026-12-01T10:00:00.000Z',
  by: 'verify' as const,
  intent: 'i',
  spec: 's',
  checks: 2,
  passed: 2,
  failed: 0,
  unchecked: 0,
  ok: true,
};

test('no verify.yaml means no runs', () => {
  expect(readRuns(join(project(), 'openintend/changes/c1'))).toEqual([]);
});

test('appendRun numbers runs and keeps the earlier ones', () => {
  const dir = join(project({ 'openintend/changes/c1/x': '' }), 'openintend/changes/c1');
  expect(appendRun(dir, RUN)).toEqual({ n: 1, ...RUN });
  expect(appendRun(dir, { ...RUN, ok: false, passed: 1, failed: 1 }).n).toBe(2);
  const runs = readRuns(dir);
  expect(runs.map((r) => [r.n, r.ok])).toEqual([[1, true], [2, false]]);
  expect(parse(readFileSync(join(dir, 'verify.yaml'), 'utf8')).runs).toHaveLength(2);
});

test('a broken verify.yaml is a UsageError naming the file', () => {
  const root = project({ 'openintend/changes/c1/verify.yaml': 'runs: [\n' });
  expect(() => readRuns(join(root, 'openintend/changes/c1'))).toThrow(UsageError);
  expect(() => readRuns(join(root, 'openintend/changes/c1'))).toThrow('openintend/changes/c1/verify.yaml');
  write(root, { 'openintend/changes/c1/verify.yaml': 'runs:\n  - n: one\n' });
  expect(() => readRuns(join(root, 'openintend/changes/c1'))).toThrow('a run needs n, a whole number above zero');
  write(root, { 'openintend/changes/c1/verify.yaml': 'runs: 3\n' });
  expect(() => readRuns(join(root, 'openintend/changes/c1'))).toThrow('runs: must be a list of verify runs');
  expect(() => appendRun(join(root, 'openintend/changes/c1'), RUN)).toThrow(UsageError);
});

const C1 = 'openintend/changes/c1';
const yamlOf = (runs: unknown[], extra = '') => stringify({ runs }) + extra;
const readWith = (runs: unknown[], extra = '') => {
  const root = project({ [`${C1}/verify.yaml`]: yamlOf(runs, extra) });
  return () => readRuns(join(root, C1));
};
const RESULT = { command: 'npx vitest run a.test.ts', status: 'passed', exit_code: 0, duration_ms: 12, tests: 3 };

test('strict reading: a run whose ok disagrees with its counts is refused, naming the run', () => {
  const read = readWith([{ n: 1, ...RUN }, { n: 2, ...RUN, passed: 1, failed: 1 }]);
  expect(read).toThrow(UsageError);
  expect(read).toThrow(/openintend\/changes\/c1\/verify\.yaml: run 2: ok is true but 1 of 2 checks failed/);
  expect(readWith([{ n: 1, ...RUN, ok: false }])).toThrow(/run 1: ok is false but every one of 2 checks passed/);
  expect(readWith([{ n: 1, ...RUN, checks: 0, passed: 0, ok: true }])).toThrow(/run 1: ok is true but no check ran/);
  expect(readWith([{ n: 1, ...RUN, passed: 3 }])).toThrow(/run 1: passed and failed must add up to checks/);
});

test('strict reading: a run with a missing or mistyped field is refused, naming the run and the field', () => {
  const { unchecked: _u, ...noUnchecked } = RUN;
  expect(readWith([{ n: 1, ...noUnchecked }])).toThrow(/run 1 needs unchecked, a whole number of zero or more/);
  expect(readWith([{ n: 1, ...RUN, by: 'me' }])).toThrow(/run 1 needs by: verify or archive/);
  expect(readWith([{ n: 1, ...RUN, at: '' }])).toThrow(/run 1 needs at, a time/);
  expect(readWith([{ n: 1, ...RUN, spec: 3 }])).toThrow(/run 1 needs spec, a hash/);
  expect(readWith([{ n: 1, ...RUN, checks: 2.5 }])).toThrow(/run 1 needs checks, a whole number of zero or more/);
  expect(readWith([{ n: 1, ...RUN, state: 7 }])).toThrow(/run 1: state must be a hash/);
  expect(readWith([{ ...RUN, n: 0 }])).toThrow(/a run needs n, a whole number above zero/);
  expect(readWith(['x'])).toThrow(/a run must be a map/);
});

test('strict reading: results must be whole and agree with the counts', () => {
  const run = { n: 1, ...RUN, results: [RESULT, { ...RESULT, command: 'b' }] };
  expect(readWith([run])()).toHaveLength(1);
  expect(readWith([{ ...run, results: [RESULT] }])).toThrow(/run 1: results holds 1 checks but checks is 2/);
  expect(readWith([{ ...run, results: [RESULT, { ...RESULT, status: 'failed' }] }])).toThrow(
    /run 1: results holds 1 check that did not pass but failed is 0/,
  );
  expect(readWith([{ ...run, results: [RESULT, { ...RESULT, status: 'odd' }] }])).toThrow(/run 1: result 2 needs status/);
  expect(readWith([{ ...run, results: [RESULT, { ...RESULT, tests: 'x' }] }])).toThrow(/run 1: result 2 needs tests, a whole number or null/);
  expect(readWith([{ ...run, results: [RESULT, { ...RESULT, exit_code: undefined }] }])).toThrow(/run 1: result 2 needs exit_code/);
  expect(readWith([{ ...run, results: 'x' }])).toThrow(/run 1: results must be a list/);
});

test('strict reading: published must name a recorded run', () => {
  expect(readWith([{ n: 1, ...RUN }], 'published: 1\n')()).toHaveLength(1);
  expect(readWith([{ n: 1, ...RUN }], 'published: 4\n')).toThrow(/published: 4 names no recorded run/);
});

test('strict reading accepts every verify.yaml OpenIntend wrote, before and after check results', () => {
  const files = execSync("git ls-files '*verify.yaml'", { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('verify.yaml'));
  expect(files.length).toBeGreaterThan(10);
  for (const file of files) {
    const root = project({ [`${C1}/verify.yaml`]: readFileSync(join(REPO, file), 'utf8') });
    expect(() => readRuns(join(root, C1)), file).not.toThrow();
  }
}, 30_000);
