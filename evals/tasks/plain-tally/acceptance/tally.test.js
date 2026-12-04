import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tally } from './tally.js';

test('[outcome: Votes are counted per name] each name appears once with its votes', () => {
  assert.deepEqual(tally(['Ann', 'Bo', 'Ann', 'Ann', 'Bo', 'Cy']), [
    { name: 'Ann', votes: 3 },
    { name: 'Bo', votes: 2 },
    { name: 'Cy', votes: 1 },
  ]);
});

test('[outcome: Votes are counted per name] no vote gives an empty array', () => {
  assert.deepEqual(tally([]), []);
});

test('[outcome: Votes are counted per name] names that differ in case are different names', () => {
  assert.deepEqual(tally(['ann', 'Ann', 'ann']), [
    { name: 'ann', votes: 2 },
    { name: 'Ann', votes: 1 },
  ]);
});

test('[outcome: Highest first] the most votes come first whatever the typing order', () => {
  assert.deepEqual(tally(['Cy', 'Bo', 'Bo', 'Ann', 'Ann', 'Ann', 'Bo', 'Ann']), [
    { name: 'Ann', votes: 4 },
    { name: 'Bo', votes: 3 },
    { name: 'Cy', votes: 1 },
  ]);
});

test('[outcome: Equal scores are ordered by name] ties are in alphabetical order, not typing order', () => {
  assert.deepEqual(tally(['Zed', 'Mia', 'Abe', 'Zed', 'Mia', 'Abe']), [
    { name: 'Abe', votes: 2 },
    { name: 'Mia', votes: 2 },
    { name: 'Zed', votes: 2 },
  ]);
});

test('[outcome: Equal scores are ordered by name] a capital letter comes before a lower-case one', () => {
  assert.deepEqual(tally(['adam', 'Zoe']).map((r) => r.name), ['Zoe', 'adam']);
});

test('[outcome: Equal scores are ordered by name] a tie only matters within the same score', () => {
  assert.deepEqual(tally(['Zed', 'Zed', 'Abe', 'Mia']), [
    { name: 'Zed', votes: 2 },
    { name: 'Abe', votes: 1 },
    { name: 'Mia', votes: 1 },
  ]);
});

test('[outcome: Blank lines are not votes] empty and whitespace-only lines are skipped', () => {
  assert.deepEqual(tally(['', 'Ann', '   ', '\t', 'Ann']), [{ name: 'Ann', votes: 2 }]);
  assert.deepEqual(tally(['', ' ']), []);
});

test('[outcome: Blank lines are not votes] whitespace around a name does not change it', () => {
  assert.deepEqual(tally(['  Ann', 'Ann  ', ' Ann ', 'Bo']), [
    { name: 'Ann', votes: 3 },
    { name: 'Bo', votes: 1 },
  ]);
});

test('[constraint: The sheet is not changed] the array is the same afterwards', () => {
  const lines = ['Zed', ' Ann', '', 'Mia', 'Ann'];
  const before = [...lines];
  tally(lines);
  assert.deepEqual(lines, before);
});

test('[constraint: The sheet is not changed] an array that cannot be changed is accepted', () => {
  const lines = Object.freeze(['Zed', 'Ann', 'Ann']);
  assert.deepEqual(tally(lines), [
    { name: 'Ann', votes: 2 },
    { name: 'Zed', votes: 1 },
  ]);
});
