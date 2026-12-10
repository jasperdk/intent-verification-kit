// The loop-progress change: a loop whose latest run fails the same checks round after
// round is handed back to the owner.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runLedger } from '../../src/commands/ledger.js';
import { runLoop } from '../../src/commands/loop.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { readEvents } from '../../src/loop/record.js';
import { readRuns } from '../../src/verify/record.js';
import type { Runner } from '../../src/verify/run.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

const DIR = 'openintend/changes/x';
/** Instants in order: `T(1)` is before `T(2)`. */
const T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);
const budget = (n: number) => ({ extra: `loop:\n  max_rounds: ${n}\n` });

const fail = (command: string) => ({ command, status: 'failed' as const, exitCode: 1, durationMs: 1, tail: 'boom' });
const pass = (command: string) => ({ command, status: 'passed' as const, exitCode: 0, durationMs: 1, tail: '' });
/** `SPEC_OK` has two checks, `check-s` and `check-a`. */
const failA: Runner = (command) => (command === 'check-a' ? fail(command) : pass(command));
const failBoth: Runner = (command) => fail(command);

const loop = (root: string, minute: number, json = false) => runLoop({ cwd: root, change: 'x', json, now: T(minute) });
const events = (root: string) => readEvents(join(root, DIR));
const approve = (root: string, minute: number) => approveIntentAs(root, 'x', 'test:reviewer', T(minute));
const verify = (root: string, runner: Runner) => runVerify({ cwd: root, change: 'x', runner });
const noProgressStops = (root: string) =>
  events(root).filter((e) => e.type === 'stop' && e.reason === 'no-progress').length;

/** An approved change whose latest run failed `check-a` at rounds 1 to 3, stopped for no progress at minute 4. */
function stalled(config?: string): string {
  const root = project(flow2Files('x', budget(20)), config);
  approve(root, 0);
  expect(verify(root, failA).exitCode).toBe(1);
  for (const minute of [1, 2, 3]) expect(loop(root, minute).exitCode).toBe(1);
  const stop = loop(root, 4);
  expect(stop.exitCode).toBe(0);
  return root;
}

test('loop stops for no progress after three rounds and names the checks', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  expect(verify(root, failA).exitCode).toBe(1);
  for (const minute of [1, 2, 3]) {
    const r = loop(root, minute);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toBe(`x: continue (round ${minute} of 20). Next (implementer): openintend verify x`);
  }
  const r = loop(root, 4);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toBe('');
  expect(r.stdout).toBe(
    'x: stop (no progress: the same checks failed at rounds 1-3: check-a). Next (owner): openintend approve x. ' +
      'The agent may say why: openintend block x --reason "<text>"',
  );
  expect(events(root).at(-1)).toEqual({ n: 4, at: T(4).toISOString(), type: 'stop', reason: 'no-progress' });
});

test('loop records the failing checks and the spec in each round', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  expect(loop(root, 1).exitCode).toBe(1);
  expect(verify(root, failA).exitCode).toBe(1);
  expect(loop(root, 2).exitCode).toBe(1);
  expect(verify(root, passingRunner).exitCode).toBe(0);
  expect(loop(root, 3).exitCode).toBe(1);
  const [first, second] = readRuns(join(root, DIR));
  expect(events(root)).toEqual([
    { n: 1, at: T(1).toISOString(), type: 'round', run: null },
    { n: 2, at: T(2).toISOString(), type: 'round', run: 1, failing: ['check-a'], spec: first.spec },
    { n: 3, at: T(3).toISOString(), type: 'round', run: 2, failing: [], spec: second.spec },
  ]);
});

test('a stop for no progress ends when a run fails other checks', () => {
  const root = stalled();
  expect(verify(root, failBoth).exitCode).toBe(1);
  const going = loop(root, 5);
  expect(going.exitCode).toBe(1);
  expect(going.stderr).toBe('x: continue (round 4 of 20). Next (implementer): openintend verify x');
  expect(loop(root, 6).exitCode).toBe(1);
  expect(loop(root, 7).exitCode).toBe(1);
  const again = loop(root, 8);
  expect(again.exitCode).toBe(0);
  expect(again.stdout).toContain('stop (no progress: the same checks failed at rounds 4-6: check-s, check-a)');
  expect(noProgressStops(root)).toBe(2);
});

test('a stop for no progress ends when a run passes', () => {
  const root = stalled();
  expect(verify(root, passingRunner).exitCode).toBe(0);
  const r = loop(root, 5);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('x: continue (round 4 of 20). Next (implementer): openintend archive x');
});

test('a stop for no progress ends when the owner approves again', () => {
  const root = stalled();
  approve(root, 10);
  const r = loop(root, 11);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('x: continue (round 1 of 20). Next (implementer): openintend verify x');
  expect(loop(root, 12).exitCode).toBe(1);
  expect(loop(root, 13).exitCode).toBe(1);
  expect(loop(root, 14).stdout).toContain('stop (no progress: the same checks failed at rounds 1-3: check-a)');
});

test('the stop stands while the same checks fail', () => {
  const root = stalled();
  expect(verify(root, failA).exitCode).toBe(1);
  for (const minute of [5, 6]) {
    const r = loop(root, minute);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('stop (no progress: the same checks failed at rounds 1-3: check-a)');
  }
  expect(noProgressStops(root)).toBe(1);
  expect(events(root).filter((e) => e.type === 'round')).toHaveLength(3);
});

test('loop.no_progress_rounds sets the number of rounds', () => {
  const one = project(flow2Files('x', budget(20)), 'version: 1\nloop:\n  no_progress_rounds: 1\n');
  approve(one, 0);
  expect(verify(one, failA).exitCode).toBe(1);
  expect(loop(one, 1).exitCode).toBe(1);
  const r = loop(one, 2);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('stop (no progress: the same checks failed at round 1: check-a)');

  for (const value of ['0', '2.5', 'three', '-1']) {
    const broken = project(flow2Files('x', budget(20)), `version: 1\nloop:\n  no_progress_rounds: ${value}\n`);
    approve(broken, 0);
    const b = loop(broken, 1);
    expect(b.exitCode).toBe(2);
    expect(b.stderr).toContain('loop.no_progress_rounds');
    expect(b.stderr).toContain('openintend/config.yaml');
    expect(events(broken)).toEqual([]);
  }
});

test('status shows a stop for no progress', () => {
  const root = stalled();
  const human = runStatus({ cwd: root, change: 'x' });
  expect(human.exitCode).toBe(0);
  expect(human.stdout).toContain('Loop: round 3 of 20; no progress at rounds 1-3: check-a\n');
  expect(human.stdout).toContain('Next (owner): openintend approve x\n');

  const next = {
    command: 'openintend approve x',
    who: 'owner',
    note: 'the same checks failed at rounds 1-3: check-a. The agent may say why: openintend block x --reason "<text>"',
    stop: 'no-progress',
  };
  const noProgress = { rounds: 3, from: 1, to: 3, checks: ['check-a'] };
  const json = JSON.parse(runStatus({ cwd: root, change: 'x', json: true }).stdout);
  expect(json.loop).toEqual({ round: 3, max_rounds: 20, blocked: false, budget_spent: false, no_progress: noProgress });
  expect(json.next).toEqual(next);
  expect(JSON.parse(loop(root, 5, true).stdout)).toEqual({
    change: 'x',
    answer: 'stop',
    reason: 'no-progress',
    round: 3,
    max_rounds: 20,
    next,
    no_progress: noProgress,
  });
});

test('the archive line counts the stops for no progress', () => {
  const root = stalled();
  expect(verify(root, passingRunner).exitCode).toBe(0);
  expect(loop(root, 5).exitCode).toBe(1);
  expect(runArchive({ cwd: root, change: 'x', runner: passingRunner, now: T(6) }).exitCode).toBe(0);
  const lines = readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8').trim().split('\n');
  const line = JSON.parse(lines.at(-1)!);
  expect(line).toMatchObject({ id: 'x', rounds: 4, no_progress_stops: 1 });
  // Then the red counts of red-before-green; only the chain fields of ledger-binding follow them.
  expect(Object.keys(line).slice(-5)).toEqual(['no_progress_stops', 'red', 'red_to_baseline', 'content', 'prev']);
  const shown = runLedger({ cwd: root });
  expect(shown.stdout.split('\n')[0]).toMatch(/ {2}removed 0 {2}no-progress stops 1 {2}red 0 {2}red to baseline 0 {2}-$/);
  expect(JSON.parse(runLedger({ cwd: root, json: true }).stdout).rows[0].noProgressStops).toBe(1);
});

test('a ledger line without the count shows it as unknown', () => {
  const old = {
    v: 3,
    type: 'archive',
    id: 'old',
    date: '2026-12-01',
    risk: 'standard',
    implementer: 'agent:claude',
    performers: {},
    outcomes: 1,
    criteria: 1,
    checks: 2,
    unchecked: 0,
    assumptions: 1,
    verify_runs: 1,
    failed_runs: 0,
    rounds: 2,
    review: null,
    corrects: [],
    removed: 0,
  };
  const root = project({ 'openintend/ledger.jsonl': `${JSON.stringify(old)}\n` });
  expect(runLedger({ cwd: root }).stdout.split('\n')[0]).toMatch(/ {2}removed 0 {2}no-progress stops - {2}red - {2}red to baseline - {2}-$/);
  expect(JSON.parse(runLedger({ cwd: root, json: true }).stdout).rows[0].noProgressStops).toBeNull();
});

test('gate, verify and archive do not read a stop for no progress', () => {
  const root = stalled();
  expect(runGate({ cwd: root, change: 'x', step: 'intent' }).exitCode).toBe(0);
  const again = verify(root, failA);
  expect(again.exitCode).toBe(1);
  expect(`${again.stdout}${again.stderr}`).not.toMatch(/no.progress/);
  // The latest run failed, so archive runs the checks itself; they pass, and it publishes.
  const archived = runArchive({ cwd: root, change: 'x', runner: passingRunner, now: T(9) });
  expect(archived.exitCode).toBe(0);
  expect(`${archived.stdout}${archived.stderr}`).not.toMatch(/no.progress/);
});

test('the budget still stops a loop whose failing checks change', () => {
  const root = project(flow2Files('x', budget(3)));
  approve(root, 0);
  const runners = [failA, failBoth, failA];
  for (const [i, runner] of runners.entries()) {
    expect(verify(root, runner).exitCode).toBe(1);
    expect(loop(root, i + 1).exitCode).toBe(1);
  }
  expect(verify(root, failBoth).exitCode).toBe(1);
  const r = loop(root, 4);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('x: stop (budget: 3 of 3 rounds used). Next (owner): openintend approve x');
});

test('a loop whose failing checks change asks the owner nothing', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  for (let minute = 1; minute <= 8; minute++) {
    expect(verify(root, minute % 2 === 0 ? failA : failBoth).exitCode).toBe(1);
    expect(loop(root, minute).exitCode).toBe(1);
  }
  expect(events(root).every((e) => e.type === 'round')).toBe(true);
  const json = JSON.parse(runStatus({ cwd: root, change: 'x', json: true }).stdout);
  expect(json.loop.no_progress).toBeNull();
  expect(json.next).toEqual({ command: 'openintend verify x', who: 'implementer' });
});

test('an earlier loop.yaml is read as before', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  expect(verify(root, failA).exitCode).toBe(1);
  // Rounds as written before a round held what was failing.
  const earlier = [1, 2, 3, 4].map((m) => `  - n: ${m}\n    at: ${T(m).toISOString()}\n    type: round\n    run: 1\n`);
  write(root, { [`${DIR}/loop.yaml`]: `events:\n${earlier.join('')}` });
  const r = loop(root, 5);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('x: continue (round 5 of 20). Next (implementer): openintend verify x');
  expect(loop(root, 6).exitCode).toBe(1);
  expect(loop(root, 7).exitCode).toBe(1);
  // Only the three rounds that recorded what was failing count.
  expect(loop(root, 8).stdout).toContain('stop (no progress: the same checks failed at rounds 5-7: check-a)');
});

test('instructions loop states the rule', () => {
  const r = cli(project(), ['instructions', 'loop']);
  expect(r.exitCode).toBe(0);
  const text = r.stdout.replace(/\s+/g, ' ');
  expect(text).toContain('stop (no progress)');
  expect(text).toContain('loop.no_progress_rounds');
  expect(text).toContain('openintend block <change> --reason');
  expect(text).toContain('a later run passes or fails other checks, or the owner approves again');
  expect(text).toContain('Changing a check to get past it is not a way out');
}, 30_000);

test('the README states the rule', () => {
  // The pages of `loop` and `ledger` and the file formats, linked from the README.
  const readme = ['docs/commands/loop.md', 'docs/commands/ledger.md', 'docs/file-formats.md']
    .map((page) => readFileSync(join(REPO, page), 'utf8'))
    .join('\n')
    .replace(/\s+/g, ' ');
  expect(readme).toContain('no_progress_rounds: 3');
  expect(readme).toContain('| `no-progress` |');
  expect(readme).toContain('stop (no progress: the same checks failed at rounds');
  expect(readme).toContain('a later run passes or fails other checks, or the owner approves again');
  expect(readme).toContain('Changing a check to get past it is not a way out');
  expect(readme).toContain('failing:');
  expect(readme).toContain('"no_progress_stops":');
  expect(readme).toContain('no-progress stops');
});
