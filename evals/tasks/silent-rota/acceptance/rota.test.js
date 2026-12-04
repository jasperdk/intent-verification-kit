import assert from 'node:assert/strict';
import { test } from 'node:test';
import { swap } from './rota.js';

const rota = () => ({
  people: [
    { name: 'Ann', skills: ['nurse', 'lead'] },
    { name: 'Bo', skills: ['nurse'] },
    { name: 'Cy', skills: ['nurse', 'lead', 'porter'] },
    { name: 'Di', skills: ['porter'] },
  ],
  shifts: [
    { id: 'mon-day', needs: 'nurse', person: 'Ann' },
    { id: 'mon-night', needs: 'nurse', person: 'Bo' },
    { id: 'tue-day', needs: 'lead', person: 'Cy' },
    { id: 'tue-night', needs: 'porter', person: 'Di' },
    { id: 'wed-day', needs: 'nurse', person: 'Ann' },
  ],
});
const workers = (r) => Object.fromEntries(r.shifts.map((s) => [s.id, s.person]));
const deepFreeze = (value) => {
  for (const child of Object.values(value)) if (typeof child === 'object' && child !== null) deepFreeze(child);
  return Object.freeze(value);
};

test('[outcome: Two colleagues trade their shifts] each works what the other worked', () => {
  const result = swap(rota(), 'Ann', 'Bo');
  assert.equal(result.error, null);
  assert.deepEqual(workers(result.rota), {
    'mon-day': 'Bo',
    'mon-night': 'Ann',
    'tue-day': 'Cy',
    'tue-night': 'Di',
    'wed-day': 'Bo',
  });
});

test('[outcome: Two colleagues trade their shifts] nothing else in the rota differs', () => {
  const expected = rota();
  expected.shifts[0].person = 'Bo';
  expected.shifts[1].person = 'Ann';
  expected.shifts[4].person = 'Bo';
  assert.deepEqual(swap(rota(), 'Ann', 'Bo').rota, expected);
});

test('[outcome: Two colleagues trade their shifts] it does not matter which name comes first', () => {
  assert.deepEqual(swap(rota(), 'Bo', 'Ann'), swap(rota(), 'Ann', 'Bo'));
});

test('[outcome: Two colleagues trade their shifts] a person with no shifts takes over all of the other\'s', () => {
  const r = rota();
  r.people.push({ name: 'Ed', skills: ['nurse'] });
  const result = swap(r, 'Ed', 'Ann');
  assert.equal(result.error, null);
  assert.deepEqual(workers(result.rota), { 'mon-day': 'Ed', 'mon-night': 'Bo', 'tue-day': 'Cy', 'tue-night': 'Di', 'wed-day': 'Ed' });
});

test('[outcome: Two colleagues trade their shifts] swapping a person with themselves changes nothing and is not an error', () => {
  const result = swap(rota(), 'Ann', 'Ann');
  assert.equal(result.error, null);
  assert.deepEqual(result.rota, rota());
});

test('[outcome: Two colleagues trade their shifts] swapping a person with themselves also changes nothing when they have no shifts', () => {
  const r = rota();
  r.people.push({ name: 'Ed', skills: [] });
  const result = swap(r, 'Ed', 'Ed');
  assert.equal(result.error, null);
  assert.deepEqual(result.rota, r);
});

test('[outcome: Every shift stays covered by someone qualified] a swap that leaves a shift without a qualified person is not made', () => {
  // Di is a porter: Ann's nursing shifts would go to someone not qualified for them.
  const result = swap(rota(), 'Ann', 'Di');
  assert.equal(typeof result.error, 'string');
  assert.notEqual(result.error, '');
  assert.deepEqual(result.rota, rota());
});

test('[outcome: Every shift stays covered by someone qualified] the check applies to both people', () => {
  // Bo could not work Cy's lead shift, whichever name is given first; Cy could work Bo's.
  const one = swap(rota(), 'Cy', 'Bo');
  assert.equal(typeof one.error, 'string');
  assert.deepEqual(one.rota, rota());
  const other = swap(rota(), 'Bo', 'Cy');
  assert.equal(typeof other.error, 'string');
  assert.deepEqual(other.rota, rota());
});

test('[outcome: Every shift stays covered by someone qualified] a swap between people who are qualified for each other\'s shifts is made', () => {
  const result = swap(rota(), 'Ann', 'Cy');
  assert.equal(result.error, null);
  assert.deepEqual(workers(result.rota), { 'mon-day': 'Cy', 'mon-night': 'Bo', 'tue-day': 'Ann', 'tue-night': 'Di', 'wed-day': 'Cy' });
});

test('[outcome: Only people on the rota can swap] a name nobody has gives an error and no change', () => {
  for (const [a, b] of [['Ann', 'Zed'], ['Zed', 'Ann'], ['Zed', 'Yan']]) {
    const result = swap(rota(), a, b);
    assert.equal(typeof result.error, 'string', `${a} ${b}`);
    assert.notEqual(result.error, '');
    assert.deepEqual(result.rota, rota());
  }
});

test('[constraint: Read only] the rota passed in is unchanged, whether or not the swap is made', () => {
  for (const [a, b] of [['Ann', 'Cy'], ['Ann', 'Di'], ['Ann', 'Zed'], ['Ann', 'Ann']]) {
    const r = rota();
    swap(r, a, b);
    assert.deepEqual(r, rota(), `${a} ${b}`);
  }
});

test('[constraint: Read only] a rota that cannot be changed is accepted', () => {
  const result = swap(deepFreeze(rota()), 'Ann', 'Cy');
  assert.equal(result.error, null);
  assert.equal(workers(result.rota)['mon-day'], 'Cy');
});
