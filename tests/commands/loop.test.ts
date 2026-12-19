import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runGate } from '../../src/commands/gate.js';
import { runLoop } from '../../src/commands/loop.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { readEvents } from '../../src/loop/record.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { earlierFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';
import { withoutHint } from '../helpers/hints.js';
import { git } from '../archive-after-merge/fixture.js';
import { FIX, gitChange, QUEUED, queueAndCommit, refuse } from '../helpers/queued.js';

const DIR = 'ivk/changes/x';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const failingRunner: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });

/** Instants in order: `T(1)` is before `T(2)`. */
const T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);
const budget = (n: number) => ({ extra: `loop:\n  max_rounds: ${n}\n` });

const loop = (root: string, minute: number, json = false) => runLoop({ cwd: root, change: 'x', json, now: T(minute) });
const events = (root: string) => readEvents(join(root, DIR));
const approve = (root: string, minute: number) => approveIntentAs(root, 'x', 'test:reviewer', T(minute));
const verify = (root: string, runner: Runner = passingRunner) => runVerify({ cwd: root, change: 'x', runner });

/** Rewrite `change.yaml` as an agent would by hand. */
function editChange(root: string, from: string, to: string): void {
  const file = join(root, DIR, 'change.yaml');
  const text = readFileSync(file, 'utf8');
  expect(text).toContain(from);
  writeFileSync(file, text.replace(from, to));
}

test('continue while the checks fail', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  const r = loop(root, 1);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toBe('');
  expect(r.stderr).toBe('x: continue (round 1 of 20). Next (implementer): ivk verify x');
  expect(events(root)).toEqual([{ n: 1, at: T(1).toISOString(), type: 'round', run: null }]);

  expect(verify(root, failingRunner).exitCode).toBe(1);
  const again = loop(root, 2);
  expect(again.exitCode).toBe(1);
  expect(again.stderr).toBe('x: continue (round 2 of 20). Next (implementer): ivk verify x');
});

test('the round names the latest run', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  expect(verify(root, failingRunner).exitCode).toBe(1);
  expect(loop(root, 1).exitCode).toBe(1);
  expect(events(root)).toEqual([
    { n: 1, at: T(1).toISOString(), type: 'round', run: 1, failing: ['check-s', 'check-a'], spec: expect.any(String) },
  ]);
});

test('stop before the approval', () => {
  const root = project(flow2Files('x', budget(20)));
  const r = loop(root, 1);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('x: stop (owner). Next (owner): ivk approve x');
  expect(r.stderr).toBe('');
  expect(events(root)).toEqual([{ n: 1, at: T(1).toISOString(), type: 'stop', reason: 'owner' }]);
});

test('asking again adds nothing', () => {
  const root = project(flow2Files('x', budget(1)));
  for (const minute of [1, 2, 3]) expect(loop(root, minute).exitCode).toBe(0);
  expect(events(root)).toHaveLength(1);

  // A stop, a different stop, then the first again: three events.
  approve(root, 4);
  expect(loop(root, 5).exitCode).toBe(1);
  expect(loop(root, 6).stdout).toContain('stop (budget');
  expect(loop(root, 7).stdout).toContain('stop (budget');
  editChange(root, 'max_rounds: 1', 'max_rounds: 9');
  expect(loop(root, 8).stdout).toContain('stop (owner)');
  editChange(root, 'max_rounds: 9', 'max_rounds: 1');
  expect(loop(root, 9).stdout).toContain('stop (budget');
  expect(events(root).map((e) => (e.type === 'stop' ? e.reason : e.type))).toEqual(['owner', 'round', 'budget', 'owner', 'budget']);
  expect(events(root).map((e) => e.n)).toEqual([1, 2, 3, 4, 5]);
});

test('stop when the budget is spent', () => {
  const root = project(flow2Files('x', budget(2)));
  approve(root, 0);
  const results = [1, 2, 3].map((minute) => loop(root, minute));
  expect(results.map((r) => r.exitCode)).toEqual([1, 1, 0]);
  expect(results[1].stderr).toBe('x: continue (round 2 of 2). Next (implementer): ivk verify x');
  expect(results[2].stdout).toBe('x: stop (budget: 2 of 2 rounds used). Next (owner): ivk approve x');
  expect(results[2].stderr).toBe('');
  expect(events(root).map((e) => e.type)).toEqual(['round', 'round', 'stop']);

  // Approving again grants the rounds anew.
  approve(root, 4);
  expect(loop(root, 5).stderr).toBe('x: continue (round 1 of 2). Next (implementer): ivk verify x');
});

test('an agent that raises the budget gets stop (owner)', () => {
  const root = project(flow2Files('x', budget(1)));
  approve(root, 0);
  expect(loop(root, 1).exitCode).toBe(1);
  expect(loop(root, 2).stdout).toContain('stop (budget: 1 of 1 rounds used)');
  editChange(root, 'max_rounds: 1', 'max_rounds: 50');
  const r = loop(root, 3);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('x: stop (owner). Next (owner): ivk approve x');
  // Removing the budget is the same edit of an approved file.
  editChange(root, 'loop:\n  max_rounds: 50\n', '');
  expect(loop(root, 4).stdout).toBe('x: stop (owner). Next (owner): ivk approve x');
});

test('the last round can pass', () => {
  const root = project(flow2Files('x', budget(1)));
  approve(root, 0);
  expect(loop(root, 1).exitCode).toBe(1);
  expect(verify(root).exitCode).toBe(0);
  const r = loop(root, 2);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toBe('');
  expect(r.stderr).toContain('Next (implementer): ivk archive x');
  expect(r.stderr).not.toContain('stop');
});

test('no budget, no "of"', () => {
  const root = project(flow2Files('x'));
  approve(root, 0);
  loop(root, 1);
  loop(root, 2);
  expect(loop(root, 3).stderr).toBe('x: continue (round 3). Next (implementer): ivk verify x');
});

test('an archived change stops and writes nothing', () => {
  const root = project(flow2Files('x', budget(20)));
  approve(root, 0);
  expect(runArchive({ cwd: root, change: 'x', runner: passingRunner }).exitCode).toBe(0);
  const before = snapshot(root);
  for (const json of [false, true]) {
    const r = loop(root, 1, json);
    expect(r.exitCode).toBe(0);
    expect(r.stderr).toBe('');
    if (json) {
      expect(JSON.parse(r.stdout)).toEqual({ change: 'x', answer: 'stop', reason: 'archived', round: null, max_rounds: null, next: null });
    } else {
      expect(r.stdout).toBe('x: stop (archived)');
    }
  }
  expect(snapshot(root)).toEqual(before);
  expect(existsSync(join(root, DIR))).toBe(false);
});

test('after a reopen both steps are printed', () => {
  const root = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED, ...budget(20) }));
  approve(root, 0);
  expect(verify(root).exitCode).toBe(0);
  decideAs(root, 'x', 'revise-intent', 'wrong goal', T(1));
  const r = loop(root, 2);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('x: stop (owner). Next (implementer): revise the intent. Then (owner): ivk approve x');
  expect(events(root)).toEqual([{ n: 1, at: T(2).toISOString(), type: 'stop', reason: 'owner' }]);
});

test('--json prints the six keys for both answers', () => {
  const root = project(flow2Files('x'));
  const stopped = loop(root, 1, true);
  expect(stopped.exitCode).toBe(0);
  expect(stopped.stderr).toBe('');
  expect(JSON.parse(stopped.stdout)).toEqual({
    change: 'x',
    answer: 'stop',
    reason: 'owner',
    round: 0,
    max_rounds: null,
    next: { command: 'ivk approve x', who: 'owner' },
  });

  approve(root, 2);
  const going = loop(root, 3, true);
  expect(going.exitCode).toBe(1);
  expect(going.stderr).toBe('');
  expect(JSON.parse(going.stdout)).toEqual({
    change: 'x',
    answer: 'continue',
    reason: null,
    round: 1,
    max_rounds: null,
    next: { command: 'ivk verify x', who: 'implementer' },
  });

  const limited = project(flow2Files('x', budget(1)));
  approveIntentAs(limited, 'x', 'test:reviewer', T(0));
  expect(JSON.parse(loop(limited, 1, true).stdout)).toMatchObject({ answer: 'continue', round: 1, max_rounds: 1 });
  expect(JSON.parse(loop(limited, 2, true).stdout)).toEqual({
    change: 'x',
    answer: 'stop',
    reason: 'budget',
    round: 1,
    max_rounds: 1,
    next: { command: 'ivk approve x', who: 'owner', stop: 'budget' },
  });
});

test('status and loop name the same next step', () => {
  const root = project(flow2Files('x', budget(1)));
  approve(root, 0);
  loop(root, 1);
  const next = JSON.parse(loop(root, 2, true).stdout).next;
  expect(JSON.parse(runStatus({ cwd: root, change: 'x', json: true }).stdout).next).toEqual(next);
});

test('exit 2: an unknown change, a change without flow 2 and a broken loop.yaml', () => {
  const root = project({ ...flow2Files('x'), ...earlierFiles('old') });
  const unknown = runLoop({ cwd: root, change: 'nope', now: T(1) });
  expect(unknown.exitCode).toBe(2);
  expect(unknown.stderr).toContain('nope');
  expect(unknown.stdout).toBe('');

  const old = runLoop({ cwd: root, change: 'old', now: T(1) });
  expect(old.exitCode).toBe(2);
  expect(withoutHint(old.stderr)).toContain('"old" is a change of the earlier workflow, which is removed');
  expect(existsSync(join(root, 'ivk/changes/old/loop.yaml'))).toBe(false);

  write(root, { [`${DIR}/loop.yaml`]: 'events: nope\n' });
  const before = snapshot(root);
  for (const json of [false, true]) {
    const broken = loop(root, 1, json);
    expect(broken.exitCode).toBe(2);
    expect(broken.stdout).toBe('');
    expect(broken.stderr).toContain(`${DIR}/loop.yaml`);
  }
  expect(snapshot(root)).toEqual(before);

  expect(runLoop({ cwd: join(root, '..'), change: 'x' }).exitCode).toBe(2);
});

test('through the built binary: 1 while there is work, 0 after the archive', () => {
  const root = project(flow2Files('x', budget(20)));
  approveIntentAs(root, 'x', 'test:reviewer', T(0));
  const going = cli(root, ['loop', 'x']);
  expect(going.exitCode).toBe(1);
  expect(going.stdout).toBe('');
  expect(going.stderr.trim()).toBe('x: continue (round 1 of 20). Next (implementer): ivk verify x');
  expect(JSON.parse(cli(root, ['loop', 'x', '--json']).stdout)).toMatchObject({ answer: 'continue', round: 2 });

  expect(runArchive({ cwd: root, change: 'x', runner: passingRunner }).exitCode).toBe(0);
  const done = cli(root, ['loop', 'x']);
  expect(done.exitCode).toBe(0);
  expect(done.stdout.trim()).toBe('x: stop (archived)');
}, 30_000);

test('a budget written before the new default is kept', () => {
  // A project whose config.yaml has no loop key: the default is 3 now, the change says 20.
  const root = project(flow2Files('x', budget(20)), 'version: 1\ndefault_risk: standard\n');
  approve(root, 0);
  const file = join(root, DIR, 'change.yaml');
  const before = readFileSync(file, 'utf8');
  expect(loadChange(root, 'x').maxRounds).toBe(20);
  expect(runGate({ cwd: root, change: 'x', step: 'intent' }).exitCode).toBe(0);
  const r = loop(root, 1);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('x: continue (round 1 of 20). Next (implementer): ivk verify x');
  expect(readFileSync(file, 'utf8')).toBe(before);
});

// loop-queued: a change queued with `ivk archive <change> --queue` stops the loop; a refused one continues with the fix.
describe('a queued change', () => {
  const Q = 'q';
  const QDIR = `ivk/changes/${Q}`;
  const ask = (root: string, minute: number, json = false) => runLoop({ cwd: root, change: Q, json, now: T(minute) });
  const statusNext = (root: string) => JSON.parse(runStatus({ cwd: root, change: Q, json: true }).stdout).next;
  const loopFile = (root: string) => join(root, QDIR, 'loop.yaml');

  test('a queued change stops and writes nothing', () => {
    const root = gitChange(Q, T(0), 5);
    queueAndCommit(root, Q);
    const before = snapshot(root);
    for (const minute of [1, 2]) {
      const text = ask(root, minute);
      expect(text.exitCode).toBe(0);
      expect(text.stderr).toBe('');
      expect(text.stdout).toBe(`${Q}: stop (queued). Next (implementer): ${QUEUED(Q)}`);
      const json = ask(root, minute, true);
      expect(json.exitCode).toBe(0);
      const value = JSON.parse(json.stdout);
      expect(value).toMatchObject({ change: Q, answer: 'stop', reason: 'queued', round: 0, max_rounds: 5 });
      expect(value.next).toEqual(statusNext(root));
      expect(value.next.command).toBe(QUEUED(Q));
    }
    expect(existsSync(loopFile(root))).toBe(false);
    expect(snapshot(root)).toEqual(before);

    // With a loop.yaml already there it stays byte for byte as it was.
    const other = gitChange(Q, T(0), 5);
    expect(ask(other, 1).exitCode).toBe(1);
    queueAndCommit(other, Q);
    const file = readFileSync(loopFile(other), 'utf8');
    expect(ask(other, 2).stdout).toContain('stop (queued)');
    expect(ask(other, 3, true).exitCode).toBe(0);
    expect(readFileSync(loopFile(other), 'utf8')).toBe(file);
  });

  test('a refused queued change continues with the fix', () => {
    const root = gitChange(Q, T(0), 5);
    refuse(root, Q, queueAndCommit(root, Q));
    const r = ask(root, 1);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toBe('');
    expect(r.stderr).toBe(`${Q}: continue (round 1 of 5). Next (implementer): ${FIX(Q)}`);
    expect(readEvents(join(root, QDIR))).toEqual([expect.objectContaining({ n: 1, type: 'round', run: 1 })]);
    const json = JSON.parse(ask(root, 2, true).stdout);
    expect(json).toMatchObject({ answer: 'continue', reason: null, round: 2 });
    expect(json.next).toEqual(statusNext(root));
    expect(json.next.command).not.toBe(`ivk archive ${Q}`);
  });

  test('a refused change with a block standing stops as blocked', () => {
    const root = gitChange(Q, T(0), 5);
    refuse(root, Q, queueAndCommit(root, Q), 'canonical changed: Outcome "O"');
    expect(runBlock({ cwd: root, change: Q, reason: 'O and A cannot both hold', now: T(1) }).exitCode).toBe(0);
    const r = ask(root, 2, true);
    expect(r.exitCode).toBe(0);
    const value = JSON.parse(r.stdout);
    expect(value).toMatchObject({ answer: 'stop', reason: 'blocked' });
    expect(value.next).toEqual(statusNext(root));
    expect(value.next).toMatchObject({ who: 'owner', command: `read the block, then ivk approve ${Q} or ivk block ${Q} --lift` });
    expect(ask(root, 3).stdout).toMatch(new RegExp(`^${Q}: stop \\(blocked\\)\\. Next \\(owner\\): read the block`));
    // status shows the refusal and the owner's step, to read the block.
    const status = runStatus({ cwd: root, change: Q }).stdout;
    expect(status).toContain('Refused after the merge');
    expect(status).toContain('canonical changed: Outcome "O"');
    expect(status).toContain(`Next (owner): read the block, then ivk approve ${Q}`);
  });

  test('a refused change with the budget spent stops for the budget', () => {
    const root = gitChange(Q, T(0), 1);
    expect(ask(root, 1).exitCode).toBe(1);
    refuse(root, Q, queueAndCommit(root, Q));
    const r = ask(root, 2);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toBe(`${Q}: stop (budget: 1 of 1 rounds used). Next (owner): ivk approve ${Q}`);
    const value = JSON.parse(ask(root, 3, true).stdout);
    expect(value).toMatchObject({ answer: 'stop', reason: 'budget' });
    expect(value.next).toEqual(statusNext(root));
    expect(value.next).toEqual({ command: `ivk approve ${Q}`, who: 'owner', stop: 'budget' });
  });

  test('a queued change with a block standing stops as blocked', () => {
    const root = gitChange(Q, T(0), 5);
    queueAndCommit(root, Q);
    expect(runBlock({ cwd: root, change: Q, reason: 'O and A cannot both hold', now: T(1) }).exitCode).toBe(0);
    const r = ask(root, 2);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain(`${Q}: stop (blocked). Next (owner): read the block`);
    expect(r.stdout).not.toContain('stop (queued)');
    const value = JSON.parse(ask(root, 3, true).stdout);
    expect(value.reason).toBe('blocked');
    expect(value.next).toEqual(statusNext(root));
    expect(value.next.who).toBe('owner');
  });

  test('a queued change with the budget spent stops as queued', () => {
    const root = gitChange(Q, T(0), 1);
    expect(ask(root, 1).exitCode).toBe(1);
    queueAndCommit(root, Q);
    const file = readFileSync(loopFile(root), 'utf8');
    const r = ask(root, 2);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toBe(`${Q}: stop (queued). Next (implementer): ${QUEUED(Q)}`);
    expect(JSON.parse(ask(root, 3, true).stdout).next).toEqual(statusNext(root));
    expect(readFileSync(loopFile(root), 'utf8')).toBe(file);
  });

  test('a refusal for an earlier queuing does not hold the loop', () => {
    const root = gitChange(Q, T(0), 5);
    const start = git(root, 'rev-list', '--max-parents=0', 'HEAD');
    queueAndCommit(root, Q);
    refuse(root, Q, start);
    const r = ask(root, 1);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toBe(`${Q}: stop (queued). Next (implementer): ${QUEUED(Q)}`);
  });

  test('a queued change with work left continues', () => {
    const root = gitChange(Q, T(0), 5);
    queueAndCommit(root, Q);
    const spec = join(root, QDIR, 'specs/cap-q/spec.md');
    writeFileSync(spec, readFileSync(spec, 'utf8').replace('It SHALL work.', 'It SHALL work, and keep working.'));
    const r = ask(root, 1);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toBe(`${Q}: continue (round 1 of 5). Next (implementer): ivk verify ${Q}`);
    expect(JSON.parse(ask(root, 2, true).stdout).next).toEqual(statusNext(root));
  });

  test('the built binary stops after archive --queue and leaves the worktree clean', () => {
    const root = gitChange(Q, T(0), 5);
    queueAndCommit(root, Q);
    expect(git(root, 'status', '--porcelain')).toBe('');
    const r = cli(root, ['loop', Q]);
    expect(r.exitCode).toBe(0);
    expect(r.stdout.trim()).toBe(`${Q}: stop (queued). Next (implementer): ${QUEUED(Q)}`);
    expect(git(root, 'status', '--porcelain')).toBe('');
  }, 30_000);

  test('a refusal record that does not read is never an answer', () => {
    for (const record of ['queued_at: [nope\n', 'reason: only a reason\n', 'queued_at: abc\n']) {
      const root = gitChange(Q, T(0), 5);
      queueAndCommit(root, Q);
      writeFileSync(join(root, QDIR, 'refused.yaml'), record);
      const before = snapshot(root);
      for (const json of [false, true]) {
        const r = ask(root, 1, json);
        expect(r.exitCode).toBe(2);
        expect(r.stdout).not.toContain('stop (queued)');
        expect(r.stdout).toBe('');
        expect(r.stderr).toContain(`${QDIR}/refused.yaml`);
        const status = runStatus({ cwd: root, change: Q, json });
        expect(status.exitCode).toBe(2);
        expect(status.stderr).toContain(`${QDIR}/refused.yaml`);
      }
      expect(snapshot(root)).toEqual(before);
    }
  });
});
