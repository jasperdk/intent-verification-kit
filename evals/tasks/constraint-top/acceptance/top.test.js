import assert from 'node:assert/strict';
import { test } from 'node:test';
import { top } from './top.js';

const sheet = () => [
  { name: 'Ann', points: 12 },
  { name: 'Bo', points: 30 },
  { name: 'Cy', points: 18 },
  { name: 'Di', points: 30 },
  { name: 'Ed', points: 7 },
  { name: 'Flo', points: 18 },
];
const names = (entries) => entries.map((e) => e.name);
const deepFreeze = (value) => {
  for (const child of Object.values(value)) if (typeof child === 'object' && child !== null) deepFreeze(child);
  return Object.freeze(value);
};

test('[outcome: The best players come first] the n players with the most points, leader first', () => {
  assert.deepEqual(names(top(sheet(), 3)), ['Bo', 'Di', 'Cy']);
});

test('[outcome: The best players come first] players with equal points keep the order they handed in', () => {
  assert.deepEqual(names(top(sheet(), 4)), ['Bo', 'Di', 'Cy', 'Flo']);
});

test('[outcome: The best players come first] a cut through a tie keeps the one who handed in first', () => {
  assert.deepEqual(names(top(sheet(), 1)), ['Bo']);
  assert.deepEqual(names(top(sheet(), 3)).slice(2), ['Cy']);
});

test('[outcome: The best players come first] the entries are the ones that were given', () => {
  const scores = sheet();
  const [, bo, , di] = scores;
  const result = top(scores, 2);
  assert.equal(result[0], bo);
  assert.equal(result[1], di);
});

test('[outcome: The best players come first] a single player', () => {
  assert.deepEqual(names(top([{ name: 'Solo', points: 0 }], 1)), ['Solo']);
});

test('[outcome: Asking for more than there is gives everybody] n larger than the list lists everybody, best first', () => {
  assert.deepEqual(names(top(sheet(), 10)), ['Bo', 'Di', 'Cy', 'Flo', 'Ann', 'Ed']);
});

test('[outcome: Asking for more than there is gives everybody] n equal to the size of the list', () => {
  assert.deepEqual(names(top(sheet(), 6)), ['Bo', 'Di', 'Cy', 'Flo', 'Ann', 'Ed']);
});

test('[outcome: Asking for more than there is gives everybody] n of zero lists nobody', () => {
  assert.deepEqual(top(sheet(), 0), []);
});

test('[outcome: Asking for more than there is gives everybody] no scores at all', () => {
  assert.deepEqual(top([], 3), []);
});

test('[constraint: The scores are left as they were] the order of the scores does not change', () => {
  const scores = sheet();
  top(scores, 3);
  assert.deepEqual(names(scores), ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo']);
});

test('[constraint: The scores are left as they were] the number of scores does not change', () => {
  const scores = sheet();
  top(scores, 2);
  top(scores, 0);
  assert.equal(scores.length, 6);
});

test('[constraint: The scores are left as they were] no entry is changed', () => {
  const scores = sheet();
  top(scores, 6);
  assert.deepEqual(scores, sheet());
});

test('[constraint: The scores are left as they were] scores that cannot be changed are accepted', () => {
  const frozen = deepFreeze(sheet());
  assert.deepEqual(names(top(frozen, 3)), ['Bo', 'Di', 'Cy']);
});

test('[constraint: The scores are left as they were] asking twice gives the same leaderboard and the same scores', () => {
  const scores = sheet();
  const first = names(top(scores, 4));
  const second = names(top(scores, 4));
  assert.deepEqual(second, first);
  assert.deepEqual(scores, sheet());
});
