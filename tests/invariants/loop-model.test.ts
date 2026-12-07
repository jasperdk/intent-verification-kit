import { expect, test } from 'vitest';
import { ask, block, blockStands, lift, type Loop, mayStop, roundsUsed, startLoop } from './support/loop-model.js';
import { approve, decide, editSpec, type Model, start, verify } from './support/model.js';

// Examples of the loop's reference model itself, one group per rule. They say what the
// model claims; the generated tests compare the product with it.

const pass = (m: Model) => verify(m, true);
const decided = (m: Model, kind: Parameters<typeof decide>[1]) => decide(m, kind).model;
/** Ask the loop a number of times, at ticks later than every step so far. */
function asked(m: Model, l: Loop, times: number): Loop {
  let loop = l;
  for (let i = 0; i < times; i++) loop = ask(m, loop, m.tick + 1 + loop.rounds.length).loop;
  return loop;
}

test('the agent may stop while the intent gate is closed, and goes on once it is open with work left', () => {
  expect(mayStop(start('standard'), startLoop(2))).toBe('owner');
  expect(mayStop(approve(start('standard')), startLoop(2))).toBeNull();
});

test('a budget spent with work left stops the agent; an approval grants the rounds anew', () => {
  const m = approve(start('standard'));
  const spent = asked(m, startLoop(2), 3);
  expect(spent.rounds).toHaveLength(2);
  expect(mayStop(m, spent)).toBe('budget');
  const again = approve({ ...m, tick: 10 });
  expect(roundsUsed(again, spent)).toBe(0);
  expect(mayStop(again, spent)).toBeNull();
});

test('a change whose checks pass is never stopped for its budget', () => {
  const m = pass(approve(start('standard')));
  const loop = asked(m, startLoop(1), 3);
  expect(loop.rounds).toHaveLength(3);
  expect(mayStop(m, loop)).toBeNull();
  // An edit to the spec leaves work, and the spent budget then stops the agent.
  expect(mayStop(editSpec(m), loop)).toBe('budget');
});

test('at high risk a passing run waits for the owner; correct leaves work, with rounds anew', () => {
  const m = pass(approve(start('high')));
  expect(mayStop(m, startLoop(1))).toBe('owner');
  const spent: Loop = { maxRounds: 1, rounds: [m.tick], block: null };
  const corrected = decided(m, 'fix');
  expect(roundsUsed(corrected, spent)).toBe(0);
  expect(mayStop(corrected, spent)).toBeNull();
  expect(mayStop(decided(m, 'accept-with-gaps'), spent)).toBeNull();
  expect(mayStop(decided(m, 'revise-intent'), spent)).toBe('owner');
});

test('a block stands until a lift, an approval or a review decision after it', () => {
  const m = pass(approve(start('high')));
  const { loop, refused } = block(m, startLoop(5), m.tick + 1);
  const at = { ...m, tick: m.tick + 1 };
  expect(refused).toBe(false);
  expect(mayStop(at, loop)).toBe('blocked');
  expect(blockStands(approve(at), loop)).toBe(false);
  expect(blockStands(decided(at, 'accept-with-gaps'), loop)).toBe(false);
  expect(lift(at, loop)).toEqual({ loop: { ...loop, block: null }, refused: false });
});

test('a second block and a lift with no block are refused', () => {
  const m = approve(start('standard'));
  const { loop } = block(m, startLoop(5), m.tick + 1);
  expect(block(m, loop, m.tick + 2)).toEqual({ loop, refused: true });
  expect(lift(m, startLoop(5))).toEqual({ loop: startLoop(5), refused: true });
  // A block the owner has answered no longer stands: a new one is recorded, and there is nothing to lift.
  const answered = approve({ ...m, tick: m.tick + 1 });
  expect(lift(answered, loop).refused).toBe(true);
  expect(block(answered, loop, answered.tick + 1).refused).toBe(false);
});

test('with the intent gate closed the stop is the owner\'s, not the block\'s', () => {
  const m = start('standard');
  const { loop } = block(m, startLoop(5), 1);
  expect(mayStop(m, loop)).toBe('owner');
});
