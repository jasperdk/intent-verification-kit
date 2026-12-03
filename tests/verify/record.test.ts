import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { UsageError } from '../../src/project.js';
import { appendRun, readRuns } from '../../src/verify/record.js';
import { project, write } from '../helpers/project.js';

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
  expect(() => readRuns(join(root, 'openintend/changes/c1'))).toThrow('runs: must be a list of verify runs');
  expect(() => appendRun(join(root, 'openintend/changes/c1'), RUN)).toThrow(UsageError);
});
