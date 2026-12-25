// ci-cost: the summary of a run names the ten test files that took longest.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

/** Loaded in each test, so that a missing module fails the test that needs it. */
const lib = () => import('../helpers/longest-files.js');

const files = (n: number) => Array.from({ length: n }, (_, i) => ({ file: `tests/f${i + 1}.test.ts`, ms: (i + 1) * 1000 }));

test('ci-cost: the summary lists the ten test files that took longest', async () => {
  const { longest, summaryOf } = await lib();
  // Exactly ten: all of them. Eleven: the shortest is left out.
  expect(longest(files(10)).map((f) => f.file)).toEqual(files(10).reverse().map((f) => f.file));
  const eleven = longest(files(11));
  expect(eleven).toHaveLength(10);
  expect(eleven[0]).toEqual({ file: 'tests/f11.test.ts', ms: 11000 });
  expect(eleven.map((f) => f.file)).not.toContain('tests/f1.test.ts');
  // Longest first, with their seconds; files that took the same time are named in the order of their names.
  const text = summaryOf([...files(12), { file: 'tests/a.test.ts', ms: 12000 }]);
  expect(text).toContain('### The ten test files that took longest');
  expect(text).toContain('13 test files');
  const rows = text.split('\n').filter((l) => l.startsWith('| `tests/'));
  expect(rows).toHaveLength(10);
  expect(rows[0]).toBe('| `tests/a.test.ts` | 12.0 |');
  expect(rows[1]).toBe('| `tests/f12.test.ts` | 12.0 |');
  expect(rows[9]).toBe('| `tests/f4.test.ts` | 4.0 |');
  // Seconds to one decimal, also under a second.
  expect(summaryOf([{ file: 'tests/q.test.ts', ms: 49 }])).toContain('| `tests/q.test.ts` | 0.0 |');
});

test('ci-cost: a run of fewer than ten files lists them all', async () => {
  const { summaryOf } = await lib();
  const text = summaryOf(files(3));
  expect(text.split('\n').filter((l) => l.startsWith('| `tests/'))).toEqual(['| `tests/f3.test.ts` | 3.0 |', '| `tests/f2.test.ts` | 2.0 |', '| `tests/f1.test.ts` | 1.0 |']);
  expect(text).toContain('3 test files');
  // No file ran: nothing to name.
  expect(summaryOf([])).toBe('');
});

test('ci-cost: the summary is written only where the run names a summary file', async () => {
  const { writeSummary } = await lib();
  const folder = mkdtempSync(join(tmpdir(), 'ivk-summary-'));
  const file = join(folder, 'summary.md');
  writeFileSync(file, 'earlier\n');
  // Appended, never replacing what the run already wrote.
  expect(writeSummary({ GITHUB_STEP_SUMMARY: file }, files(2))).toBe(true);
  expect(readFileSync(file, 'utf8')).toMatch(/^earlier\n\n### The ten test files that took longest/);
  // No file named, or an empty name: nothing is written anywhere.
  expect(writeSummary({}, files(2))).toBe(false);
  expect(writeSummary({ GITHUB_STEP_SUMMARY: '' }, files(2))).toBe(false);
  // The cores and the workers of the run are named, for whoever weighs the one against the other.
  const { machine } = await lib();
  expect(machine({ VITEST_MAX_WORKERS: '2' }, 4)).toBe('The machine has 4 cores and the run had at most 2 workers.');
  expect(machine({}, 2)).toBe("The machine has 2 cores and the run had Vitest's default number of workers.");
  expect(readFileSync(file, 'utf8')).toMatch(/The machine has \d+ cores and the run had /);
  // A summary file that cannot be written does not fail the run.
  expect(writeSummary({ GITHUB_STEP_SUMMARY: join(folder, 'no-such-folder', 'summary.md') }, files(2))).toBe(false);
});

test('ci-cost: a run of the suite writes the summary', () => {
  const folder = mkdtempSync(join(tmpdir(), 'ivk-summary-run-'));
  const file = join(folder, 'summary.md');
  const env = { ...process.env, GITHUB_STEP_SUMMARY: file };
  delete env.IVK_TEST_RESULTS;
  const r = spawnSync('npx', ['vitest', 'run', 'tests/intent-budget.test.ts', 'tests/naming.test.ts'], { cwd: REPO, env, encoding: 'utf8', shell: process.platform === 'win32' });
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(existsSync(file)).toBe(true);
  const text = readFileSync(file, 'utf8');
  expect(text).toContain('### The ten test files that took longest');
  expect(text).toMatch(/^\| `tests\/intent-budget\.test\.ts` \| \d+\.\d \|$/m);
  expect(text).toMatch(/^\| `tests\/naming\.test\.ts` \| \d+\.\d \|$/m);
  // The cores and the workers are in the run's output too.
  expect(r.stdout).toMatch(/The machine has \d+ cores and the run had /);
});
