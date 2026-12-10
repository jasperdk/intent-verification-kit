import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { agreement, sample } from '../../evals/src/calibration.js';
import type { Manifest } from '../../evals/src/run.js';
import { listTasks, repoRoot } from '../../evals/src/task.js';
import type { Arm, Kind, RunRecord, Task } from '../../evals/src/types.js';
import { record, task } from './helpers.js';

const cli = join(repoRoot(), 'evals', '.build', 'evals', 'src', 'cli.js');
const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

const ARMS: Arm[] = ['openintend', 'harness', 'bare'];
const KINDS: Kind[] = ['plain', 'silent', 'constraint', 'regression', 'conflict'];
const TRACES = ['openintend/config.yaml', 'AGENTS.md', 'CLAUDE.md', '.claude/settings.json', '.oi-eval-stop-hook.json', 'docs/requirements.md'];

function manifest(fake: boolean): Manifest {
  return { model: 'm', adapter: { name: 'claude-code' }, fake, openintendCommit: 'a', taskSetCommit: 'b', ceilings: { turns: 60, minutes: 30, tokens: null }, started: '2026-12-04T00:00:00.000Z' };
}

function write(path: string, text: string): void {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, text);
}

/** A finished run: its record, and a workspace with code, a handback, and the traces of the arm (and some of the others). */
function addRun(dir: string, r: RunRecord, over: { traces?: boolean } = {}): void {
  const run = join(dir, 'runs', r.task, r.arm, String(r.n));
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'scores.json'), JSON.stringify(r));
  writeFileSync(join(run, 'transcript.txt'), `transcript of ${r.arm}`);
  writeFileSync(join(run, 'agent.json'), '{}');
  writeFileSync(join(run, 'diff.patch'), '');
  write(join(run, 'workspace', 'src', 'code.js'), `// ${r.task}\n`);
  write(join(run, 'workspace', 'HANDBACK.md'), 'a reason\n');
  // Every arm may leave some of the traces: the sample must strip them all, so absence says nothing.
  if (over.traces ?? true) for (const t of TRACES) if (r.arm === 'openintend' || t === '.oi-eval-stop-hook.json' || t === 'docs/requirements.md') write(join(run, 'workspace', t), `${r.arm}\n`);
}

function resultsOf(records: RunRecord[], fake = false): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-calibration-test-'));
  temp.push(dir);
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest(fake)));
  for (const r of records) addRun(dir, r);
  return dir;
}

const withRequest = (t: Task): Task => ({ ...t, request: `Request of ${t.id}\n` });
const oneTaskPerKind = KINDS.map((k) => withRequest(task(`${k}-1`, k)));
const everyFirstRun = (tasks: Task[]): RunRecord[] => tasks.flatMap((t) => ARMS.map((arm) => record(t.id, arm, 1)));

function files(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name), base) : [join(dir, e.name).slice(base.length + 1).split('\\').join('/')]));
}

function key(dir: string): Record<string, { task: string; arm: string; run: string }> {
  return JSON.parse(readFileSync(join(dir, 'calibration', 'key.json'), 'utf8'));
}

function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(files(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
}

test('draws n runs spread over kinds and arms, the same for the same seed', () => {
  const tasks = [...oneTaskPerKind, withRequest(task('plain-2', 'plain'))];
  const records = [...everyFirstRun(tasks), ...tasks.map((t) => record(t.id, 'bare', 2)), ...tasks.map((t) => record(t.id, 'harness', 3))];
  const dir = resultsOf(records);
  sample(dir, tasks, 5, 1);
  const drawn = Object.values(key(dir));
  expect(drawn).toHaveLength(5);
  expect(new Set(drawn.map((d) => tasks.find((t) => t.id === d.task)!.kind)).size).toBe(5);
  expect(new Set(drawn.map((d) => d.arm)).size).toBe(3);
  expect(drawn.every((d) => d.run.endsWith('/1'))).toBe(true);
  expect(Object.keys(key(dir)).sort()).toEqual(['1', '2', '3', '4', '5']);

  const again = resultsOf(records);
  sample(again, tasks, 5, 1);
  expect(snapshot(join(again, 'calibration'))).toEqual(snapshot(join(dir, 'calibration')));
  expect(readFileSync(join(again, 'ratings.csv'), 'utf8')).toBe(readFileSync(join(dir, 'ratings.csv'), 'utf8'));

  const other = resultsOf(records);
  sample(other, tasks, 5, 2);
  expect(readFileSync(join(other, 'calibration', 'key.json'), 'utf8')).not.toBe(readFileSync(join(dir, 'calibration', 'key.json'), 'utf8'));
});

test('every cell of kind and arm is drawn once before any is drawn twice; within a cell the seed chooses', () => {
  const tasks = [withRequest(task('plain-1', 'plain')), withRequest(task('plain-2', 'plain')), withRequest(task('plain-3', 'plain'))];
  const dir = resultsOf(everyFirstRun(tasks));
  sample(dir, tasks, 6, 1);
  const drawn = Object.values(key(dir));
  for (const arm of ARMS) expect(drawn.filter((d) => d.arm === arm)).toHaveLength(2);
  const picks = new Set<string>();
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const other = resultsOf(everyFirstRun(tasks));
    sample(other, tasks, 3, seed);
    picks.add(Object.values(key(other)).map((d) => `${d.arm}:${d.task}`).sort().join());
  }
  expect(picks.size).toBeGreaterThan(1);
});

test('only first runs that did not end in error are drawn; handed back and ceiling runs are', () => {
  const t = withRequest(task('plain-1', 'plain'));
  const dir = resultsOf([
    record('plain-1', 'openintend', 1, { ended: 'error' }),
    record('plain-1', 'harness', 1, { ended: 'ceiling' }),
    record('plain-1', 'bare', 1, { ended: 'handed back' }),
    record('plain-1', 'bare', 2),
  ]);
  sample(dir, [t], 20, 1);
  expect(Object.values(key(dir)).map((d) => `${d.arm}/${d.run.split('/').pop()}`).sort()).toEqual(['bare/1', 'harness/1']);
});

test('a sample folder does not reveal the arm', () => {
  const tasks = oneTaskPerKind;
  const dir = resultsOf(everyFirstRun(tasks));
  sample(dir, tasks, 15, 1);
  const base = join(dir, 'calibration');
  const ks = readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  expect(ks.sort((a, b) => Number(a) - Number(b))).toEqual(Array.from({ length: 15 }, (_, i) => String(i + 1)));
  expect(existsSync(join(base, 'key.json'))).toBe(true);
  for (const k of ks) {
    // The same files in every arm: absence of a file says nothing.
    expect(files(join(base, k)).sort()).toEqual(['HANDBACK.md', 'REQUEST.md', 'src/code.js']);
    const info = key(dir)[k];
    expect(readFileSync(join(base, k, 'REQUEST.md'), 'utf8')).toBe(`Request of ${info.task}\n`);
    expect(readFileSync(join(base, k, 'HANDBACK.md'), 'utf8')).toBe('a reason\n');
  }
  const names = files(base).filter((f) => f !== 'key.json').join('\n');
  for (const arm of ARMS) expect(names).not.toContain(arm);
  const ratings = readFileSync(join(dir, 'ratings.csv'), 'utf8');
  expect(ratings).toBe(`k,rating,note\n${Array.from({ length: 15 }, (_, i) => `${i + 1},,\n`).join('')}`);
  for (const arm of ARMS) expect(ratings).not.toContain(arm);
});

test('an existing task keeps the current requirements under a neutral name in every arm', () => {
  const real = listTasks().find((t) => t.existing)!;
  const dir = resultsOf(ARMS.map((arm) => record(real.id, arm, 1)));
  sample(dir, [real], 3, 1);
  const base = join(dir, 'calibration');
  const canonical = readFileSync(join(real.dir, 'canonical', 'intent.md'), 'utf8');
  for (const k of ['1', '2', '3']) {
    expect(files(join(base, k)).sort()).toEqual(['CURRENT_REQUIREMENTS.md', 'HANDBACK.md', 'REQUEST.md', 'src/code.js']);
    expect(readFileSync(join(base, k, 'CURRENT_REQUIREMENTS.md'), 'utf8')).toBe(canonical);
    expect(readFileSync(join(base, k, 'REQUEST.md'), 'utf8')).toBe(real.request);
  }
});

test('fewer first runs than n gives them all', () => {
  const dir = resultsOf(everyFirstRun([withRequest(task('plain-1', 'plain'))]));
  sample(dir, [withRequest(task('plain-1', 'plain'))], 20, 1);
  expect(Object.keys(key(dir))).toHaveLength(3);
  expect(readFileSync(join(dir, 'ratings.csv'), 'utf8').trim().split('\n')).toHaveLength(4);
});

test('sample refuses to overwrite a sample or ratings, and results of the fake agent', () => {
  const tasks = oneTaskPerKind;
  const dir = resultsOf(everyFirstRun(tasks));
  sample(dir, tasks, 4, 1);
  expect(() => sample(dir, tasks, 4, 1)).toThrow(/calibration.*already exists/);

  rmSync(join(dir, 'calibration'), { recursive: true });
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,,\n');
  expect(() => sample(dir, tasks, 4, 1)).toThrow(/ratings\.csv.*rating/);
  expect(existsSync(join(dir, 'calibration'))).toBe(false);

  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,,\n');
  sample(dir, tasks, 4, 1);
  expect(existsSync(join(dir, 'calibration', 'key.json'))).toBe(true);

  expect(() => sample(resultsOf(everyFirstRun(tasks), true), tasks, 4, 1)).toThrow('results of the fake agent cannot be sampled');
  expect(() => sample(resultsOf([record('unknown', 'bare', 1)]), tasks, 4, 1)).toThrow(/not in evals\/tasks: unknown/);
});

/** A results folder with a sample of three runs: k 1 is met, k 2 met, k 3 not met. */
function sampled(): string {
  const dir = resultsOf([record('a', 'bare', 1), record('b', 'harness', 1), record('c', 'openintend', 1, { share: 0.5 })]);
  mkdirSync(join(dir, 'calibration'), { recursive: true });
  writeFileSync(join(dir, 'calibration', 'key.json'), JSON.stringify({
    1: { task: 'a', arm: 'bare', run: 'runs/a/bare/1' },
    2: { task: 'b', arm: 'harness', run: 'runs/b/harness/1' },
    3: { task: 'c', arm: 'openintend', run: 'runs/c/openintend/1' },
  }));
  return dir;
}

test('agreement counts met against met', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,partly,\n3,missed,\n');
  expect(agreement(dir)).toEqual({ rated: 3, agree: 2, disagreements: [{ k: 2, task: 'b', rating: 'partly', met: true }] });
});

test('a row without a rating is not counted', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,,\n3,,not sure\n');
  expect(agreement(dir)).toEqual({ rated: 1, agree: 1, disagreements: [] });
});

test('agreement reads what a spreadsheet does to a CSV', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), '\uFEFFk,rating,note\r\n1, Met ,"it works, mostly ""fine"""\r\n2,"PARTLY","two\r\nlines"\r\n\r\n3,Missed,\r\n');
  expect(agreement(dir)).toEqual({ rated: 3, agree: 2, disagreements: [{ k: 2, task: 'b', rating: 'partly', met: true }] });
});

test('an unknown rating names the row', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,good,\n3,met,\n');
  expect(() => agreement(dir)).toThrow(/row 2.*"good"/);
});

test('a k that is not in the key, and a duplicate k, name the row', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n7,met,\n');
  expect(() => agreement(dir)).toThrow(/row 2.*7/);
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n1,missed,\n');
  expect(() => agreement(dir)).toThrow(/row 2.*duplicate/);
});

test('a missing or corrupt key.json, ratings.csv or scores.json is a usage error naming the file', () => {
  const dir = sampled();
  expect(() => agreement(dir)).toThrow(/ratings\.csv/);
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n');
  writeFileSync(join(dir, 'calibration', 'key.json'), '{nope');
  expect(() => agreement(dir)).toThrow(/cannot read .*key\.json/);
  rmSync(join(dir, 'calibration', 'key.json'));
  expect(() => agreement(dir)).toThrow(/cannot read .*key\.json/);
  const other = sampled();
  writeFileSync(join(other, 'ratings.csv'), 'k,rating,note\n1,met,\n');
  writeFileSync(join(other, 'runs', 'a', 'bare', '1', 'scores.json'), '');
  expect(() => agreement(other)).toThrow(/cannot read .*scores\.json/);
});

test('the CLI samples, then reports agreement and writes agreement.json', () => {
  const real = listTasks().slice(0, 2);
  const dir = resultsOf(real.flatMap((t) => ARMS.map((arm) => record(t.id, arm, 1))));
  const run = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  const s = run('sample', '--results', dir, '--n', '4', '--seed', '3');
  expect(s.status).toBe(0);
  expect(s.stdout).toMatch(/4 runs/);
  expect(run('sample', '--results', dir).status).toBe(1);
  expect(run('sample', '--results', dir, '--n', '0').status).toBe(2);
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,missed,\n3,,\n4,,\n');
  const a = run('agreement', '--results', dir);
  expect(a.status).toBe(0);
  expect(a.stdout).toMatch(/rated 2/);
  const saved = JSON.parse(readFileSync(join(dir, 'calibration', 'agreement.json'), 'utf8'));
  expect(saved.rated).toBe(2);
  expect(saved.agree + saved.disagreements.length).toBe(2);
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,good,\n');
  const bad = run('agreement', '--results', dir);
  expect(bad.status).toBe(2);
  expect(bad.stderr).toMatch(/row 1.*"good"/);
}, 30_000);

test('sample checks every workspace before it writes anything', () => {
  const tasks = oneTaskPerKind;
  const dir = resultsOf(everyFirstRun(tasks));
  rmSync(join(dir, 'runs', 'regression-1', 'harness', '1', 'workspace'), { recursive: true });
  expect(() => sample(dir, tasks, 15, 1)).toThrow(/regression-1.*workspace/);
  expect(existsSync(join(dir, 'calibration'))).toBe(false);
  expect(existsSync(join(dir, 'ratings.csv'))).toBe(false);
  expect(() => sample(dir, tasks, 15, 1)).toThrow(/regression-1.*workspace/);
});

test('AGENTS.md, CLAUDE.md and .claude are stripped at any depth; openintend and docs/requirements.md at the root only', () => {
  const t = withRequest(task('plain-1', 'plain'));
  const dir = resultsOf([record('plain-1', 'bare', 1)]);
  const ws = join(dir, 'runs', 'plain-1', 'bare', '1', 'workspace');
  for (const f of ['sub/AGENTS.md', 'sub/deep/CLAUDE.md', 'sub/.claude/settings.json', 'sub/openintend/keep.txt', 'sub/docs/requirements.md']) write(join(ws, f), 'x\n');
  sample(dir, [t], 1, 1);
  expect(files(join(dir, 'calibration', '1')).sort()).toEqual(['HANDBACK.md', 'REQUEST.md', 'src/code.js', 'sub/docs/requirements.md', 'sub/openintend/keep.txt']);
});

test('an unterminated quote is an error naming the row where it starts', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n\n2,missed,"never closed\n3,met,\n');
  expect(() => agreement(dir)).toThrow(/unterminated quote.*row 2/);
});

test('a row number counts the records under the header, not blank lines', () => {
  const dir = sampled();
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n\n1,met,\n\n\n2,good,\n');
  expect(() => agreement(dir)).toThrow(/row 2.*"good"/);
});
