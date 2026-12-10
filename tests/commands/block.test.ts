import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runLoop } from '../../src/commands/loop.js';
import { runStatus } from '../../src/commands/status.js';
import { readEvents } from '../../src/loop/record.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, project, snapshot } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { withoutHint } from '../helpers/hints.js';

const DIR = 'openintend/changes/x';
const LIFT_OR_APPROVE = 'read the block, then openintend approve x or openintend block x --lift';

/** Instants in order: `T(1)` is before `T(2)`. */
const T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);

const approved = () => {
  const root = project(flow2Files('x'));
  approveIntentAs(root, 'x', 'test:reviewer', T(0));
  return root;
};
const block = (root: string, minute: number, reason?: string, item?: string) =>
  runBlock({ cwd: root, change: 'x', reason, item, now: T(minute) });
const lift = (root: string, minute: number) => runBlock({ cwd: root, change: 'x', lift: true, now: T(minute) });
const loop = (root: string, minute: number) => runLoop({ cwd: root, change: 'x', now: T(minute) });
const events = (root: string) => readEvents(join(root, DIR));

/** Run something that must record nothing. */
function writesNothing<R>(root: string, run: () => R): R {
  const before = snapshot(root);
  const result = run();
  expect(snapshot(root)).toEqual(before);
  return result;
}

test('a block is recorded and stops the loop', () => {
  const root = approved();
  const r = block(root, 1, '  A and B conflict ', 'Read only');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe(`x: blocked. Next (owner): ${LIFT_OR_APPROVE}`);
  expect(r.stderr).toBe('');
  expect(events(root)).toEqual([{ n: 1, at: T(1).toISOString(), type: 'block', reason: 'A and B conflict', item: 'Read only' }]);

  const asked = loop(root, 2);
  expect(asked.exitCode).toBe(0);
  expect(asked.stdout).toBe(`x: stop (blocked). Next (owner): ${LIFT_OR_APPROVE}`);
  expect(events(root).at(-1)).toMatchObject({ type: 'stop', reason: 'blocked' });
  // status names the same step, with the reason as the note.
  expect(JSON.parse(runStatus({ cwd: root, change: 'x', json: true }).stdout).next).toEqual({
    command: LIFT_OR_APPROVE,
    who: 'owner',
    note: 'A and B conflict',
    stop: 'blocked',
  });
});

test('a block without an item records none', () => {
  const root = approved();
  expect(block(root, 1, 'the intent is silent on retries').exitCode).toBe(0);
  expect(events(root)).toEqual([{ n: 1, at: T(1).toISOString(), type: 'block', reason: 'the intent is silent on retries' }]);
});

test('a lift ends it', () => {
  const root = approved();
  block(root, 1, 'stuck');
  const r = lift(root, 2);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('x: block lifted');
  expect(events(root).at(-1)).toEqual({ n: 2, at: T(2).toISOString(), type: 'lift' });
  const asked = loop(root, 3);
  expect(asked.exitCode).toBe(1);
  expect(asked.stderr).toContain('Next (implementer): openintend verify x');
});

test('lifting nothing is refused', () => {
  const root = approved();
  const r = writesNothing(root, () => lift(root, 1));
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('x: no block stands, nothing to lift');
  expect(existsSync(join(root, DIR, 'loop.yaml'))).toBe(false);

  // A block that was lifted cannot be lifted again.
  block(root, 2, 'stuck');
  lift(root, 3);
  expect(writesNothing(root, () => lift(root, 4)).exitCode).toBe(1);
});

test('a second block while one stands is refused', () => {
  const root = approved();
  block(root, 1, 'first');
  const r = writesNothing(root, () => block(root, 2, 'second'));
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('x: a block already stands (first); the owner answers it, or openintend block x --lift');
  expect(events(root)).toHaveLength(1);
});

test('wrong usage is exit 2 and records nothing', () => {
  const root = project({ ...flow2Files('x'), ...flow2Files('gone'), ...changeFiles('old') });
  approveIntentAs(root, 'x', 'test:reviewer', T(0));
  approveIntentAs(root, 'gone', 'test:reviewer', T(0));
  expect(runArchive({ cwd: root, change: 'gone', runner: passingRunner }).exitCode).toBe(0);

  const wrong: Array<[string, Parameters<typeof runBlock>[0], RegExp]> = [
    ['neither a reason nor a lift', { cwd: root, change: 'x' }, /--reason/],
    ['an empty reason', { cwd: root, change: 'x', reason: '' }, /--reason/],
    ['a whitespace reason', { cwd: root, change: 'x', reason: ' \t ' }, /--reason/],
    ['a reason and a lift', { cwd: root, change: 'x', reason: 'stuck', lift: true }, /--lift/],
    ['an item and a lift', { cwd: root, change: 'x', item: 'O', lift: true }, /--lift/],
    ['an empty item', { cwd: root, change: 'x', reason: 'stuck', item: ' ' }, /--item/],
    ['an unknown change', { cwd: root, change: 'nope', reason: 'stuck' }, /nope/],
    ['a change without flow 2', { cwd: root, change: 'old', reason: 'stuck' }, /"old" is not an intent-driven change/],
    ['an archived change', { cwd: root, change: 'gone', reason: 'stuck' }, /"gone" is archived/],
    ['a lift of an archived change', { cwd: root, change: 'gone', lift: true }, /"gone" is archived/],
  ];
  for (const [name, opts, message] of wrong) {
    const r = writesNothing(root, () => runBlock({ ...opts, now: T(1) }));
    expect(r.exitCode, name).toBe(2);
    expect(r.stderr, name).toMatch(message);
    expect(r.stdout, name).toBe('');
  }
});

test('an approval ends a block, and a block after it stands', () => {
  const root = approved();
  block(root, 1, 'first');
  expect(loop(root, 2).stdout).toContain('stop (blocked)');
  approveIntentAs(root, 'x', 'test:reviewer', T(3));
  const asked = loop(root, 4);
  expect(asked.exitCode).toBe(1);
  expect(asked.stderr).not.toContain('blocked');
  // Nothing stands, so there is nothing to lift and a new block is taken.
  expect(lift(root, 5).exitCode).toBe(1);
  expect(block(root, 6, 'second').exitCode).toBe(0);
  const again = runStatus({ cwd: root, change: 'x', json: true });
  expect(JSON.parse(again.stdout).next).toMatchObject({ stop: 'blocked', note: 'second' });
  expect(loop(root, 7).stdout).toContain('stop (blocked)');
});

test('a block before the approval is recorded; the approval that opens the gate answers it', () => {
  const root = project(flow2Files('x'));
  expect(block(root, 1, 'the draft intent contradicts itself').exitCode).toBe(0);
  // The closed gate comes first: the step is the plain approval.
  expect(loop(root, 2).stdout).toBe('x: stop (owner). Next (owner): openintend approve x');
  approveIntentAs(root, 'x', 'test:reviewer', T(3));
  expect(loop(root, 4).exitCode).toBe(1);
});

test('through the built binary, without a terminal', () => {
  const root = approved();
  const r = cli(root, ['block', 'x', '--reason', 'A and B conflict', '--item', 'Read only']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout.trim()).toBe(`x: blocked. Next (owner): ${LIFT_OR_APPROVE}`);
  expect(cli(root, ['loop', 'x']).stdout).toContain('stop (blocked)');
  expect(cli(root, ['block', 'x']).exitCode).toBe(2);
  expect(cli(root, ['block', 'x', '--lift']).exitCode).toBe(0);
  expect(cli(root, ['loop', 'x']).exitCode).toBe(1);
  expect(events(root).map((e) => e.type)).toEqual(['block', 'stop', 'lift', 'round']);
}, 30_000);
