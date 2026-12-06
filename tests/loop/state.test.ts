import { describe, expect, test } from 'vitest';
import type { Approval, Change, Decision, Decision2 } from '../../src/change/load.js';
import type { LoopEvent } from '../../src/loop/record.js';
import { loopAnswer, loopState, NO_LOOP } from '../../src/loop/state.js';
import type { Next } from '../../src/status.js';

/** Instants in order: `T(1)` is before `T(2)`. */
const T = (n: number) => `2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`;

const approval = (at: string, seq = 1): Approval => ({ seq, step: 'intent', by: 'test:reviewer', at, digest: 'd' });
const decision = (kind: Decision, at: string, seq = 9): Decision2 => ({
  seq,
  n: 1,
  by: 'test:reviewer',
  at,
  decision: kind,
  intent: 'i',
  spec: 's',
});

/** Only what the loop state reads of a change. */
const change = (over: Partial<Pick<Change, 'approvals' | 'decisions' | 'maxRounds'>> = {}): Change =>
  ({ id: 'x', flow: 2, approvals: [], decisions: [], maxRounds: null, ...over }) as unknown as Change;

let n = 0;
const round = (at: string): LoopEvent => ({ n: ++n, at, type: 'round', run: null });
const block = (at: string, reason = 'stuck', item?: string): LoopEvent => ({
  n: ++n,
  at,
  type: 'block',
  reason,
  ...(item === undefined ? {} : { item }),
});
const lift = (at: string): LoopEvent => ({ n: ++n, at, type: 'lift' });
const stop = (at: string): LoopEvent => ({ n: ++n, at, type: 'stop', reason: 'owner' });

describe('rounds', () => {
  test('a change that was never asked is at round 0 with no block', () => {
    expect(loopState(change(), [])).toEqual({ round: 0, maxRounds: null, blocked: null, budgetSpent: false });
    expect(NO_LOOP).toEqual({ round: 0, maxRounds: null, blocked: null, budgetSpent: false });
  });

  test('rounds count since the latest approval', () => {
    const c = change({ approvals: [approval(T(1)), approval(T(3), 2)] });
    expect(loopState(c, [round(T(2)), round(T(4)), round(T(5))]).round).toBe(2);
  });

  test('every round counts before any approval', () => {
    expect(loopState(change(), [round(T(1)), round(T(2))]).round).toBe(2);
  });

  test('a review decision starts a new count', () => {
    const c = change({ approvals: [approval(T(1))], decisions: [decision('correct', T(4))] });
    expect(loopState(c, [round(T(2)), round(T(3)), round(T(5))]).round).toBe(1);
  });

  test('a round at the same instant as an approval counts as before it', () => {
    const c = change({ approvals: [approval(T(2))] });
    expect(loopState(c, [round(T(2)), round(T(3))]).round).toBe(1);
  });

  test('stops, blocks and lifts are not rounds', () => {
    expect(loopState(change(), [stop(T(1)), block(T(2)), lift(T(3)), round(T(4))]).round).toBe(1);
  });
});

describe('the budget', () => {
  test('no budget without the key', () => {
    const events = Array.from({ length: 50 }, (_, i) => round(T(i % 60)));
    const state = loopState(change(), events);
    expect(state.round).toBe(50);
    expect(state.maxRounds).toBeNull();
    expect(state.budgetSpent).toBe(false);
  });

  test('the budget is spent at the limit', () => {
    const c = change({ maxRounds: 2 });
    expect(loopState(c, [round(T(1))])).toMatchObject({ round: 1, maxRounds: 2, budgetSpent: false });
    expect(loopState(c, [round(T(1)), round(T(2))]).budgetSpent).toBe(true);
    expect(loopState(c, [round(T(1)), round(T(2)), round(T(3))]).budgetSpent).toBe(true);
  });

  test('an approval after the budget was spent gives the rounds again', () => {
    const c = change({ maxRounds: 2, approvals: [approval(T(1)), approval(T(4), 2)] });
    expect(loopState(c, [round(T(2)), round(T(3)), round(T(5))])).toMatchObject({ round: 1, budgetSpent: false });
  });
});

describe('a block', () => {
  test('a block stands until a lift', () => {
    expect(loopState(change(), [block(T(1), 'A and B conflict', 'Read only')]).blocked).toEqual({
      reason: 'A and B conflict',
      item: 'Read only',
    });
    expect(loopState(change(), [block(T(1)), lift(T(2))]).blocked).toBeNull();
  });

  test('a block without an item has no item', () => {
    expect(loopState(change(), [block(T(1), 'r')]).blocked).toEqual({ reason: 'r' });
  });

  test('a second block after a lift stands with its own reason', () => {
    expect(loopState(change(), [block(T(1), 'first'), lift(T(2)), block(T(3), 'second')]).blocked).toEqual({ reason: 'second' });
  });

  test('an approval after a block ends it', () => {
    expect(loopState(change({ approvals: [approval(T(3))] }), [block(T(2))]).blocked).toBeNull();
    expect(loopState(change({ approvals: [approval(T(1))] }), [block(T(2))]).blocked).toEqual({ reason: 'stuck' });
  });

  test('a second block after the approval that answered the first stands', () => {
    const c = change({ approvals: [approval(T(1)), approval(T(3), 2)] });
    expect(loopState(c, [block(T(2), 'first'), block(T(4), 'second')]).blocked).toEqual({ reason: 'second' });
  });

  test('a review decision after a block ends it, as any record of the owner does', () => {
    const c = change({ approvals: [approval(T(1))], decisions: [decision('accept', T(3))] });
    expect(loopState(c, [block(T(2))]).blocked).toBeNull();
  });

  test('a lift is by order in the file, not by time', () => {
    // Two events in the same instant: the later one in the file decides.
    expect(loopState(change(), [block(T(1)), lift(T(1))]).blocked).toBeNull();
    expect(loopState(change(), [lift(T(1)), block(T(1))]).blocked).toEqual({ reason: 'stuck' });
  });
});

describe('loopAnswer', () => {
  const rows: Array<[string, Next, ReturnType<typeof loopAnswer>]> = [
    ['an owner step', { command: 'openintend approve x', who: 'owner' }, { answer: 'stop', reason: 'owner' }],
    [
      'an implementer step followed by an owner step',
      { command: 'revise the intent', who: 'implementer', then: { command: 'openintend approve x', who: 'owner' } },
      { answer: 'stop', reason: 'owner' },
    ],
    ['a budget stop', { command: 'openintend approve x', who: 'owner', stop: 'budget' }, { answer: 'stop', reason: 'budget' }],
    [
      'a blocked stop',
      { command: 'read the block, then openintend approve x or openintend block x --lift', who: 'owner', stop: 'blocked' },
      { answer: 'stop', reason: 'blocked' },
    ],
    ['a plain implementer step', { command: 'openintend verify x', who: 'implementer' }, { answer: 'continue' }],
    ['the archive', { command: 'openintend archive x', who: 'implementer' }, { answer: 'continue' }],
  ];
  test.each(rows)('%s', (_name, next, expected) => {
    expect(loopAnswer(next)).toEqual(expected);
  });
});
