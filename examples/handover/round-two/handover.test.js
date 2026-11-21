import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handover } from './handover.js';

const tasks = [
  { title: 'Restock gloves', done: false },
  { title: 'Count stock', done: true },
];

test('Scenario: One task done, one outstanding', () => {
  const note = handover(tasks);
  assert.match(note, /Restock gloves/);
  assert.doesNotMatch(note, /Count stock/);
});

test('Constraint: Task data is left untouched', () => {
  const before = JSON.stringify(tasks);
  handover(tasks);
  assert.equal(JSON.stringify(tasks), before);
});
