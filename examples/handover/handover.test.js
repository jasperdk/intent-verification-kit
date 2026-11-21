import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handover } from './handover.js';

const tasks = [
  { title: 'Restock gloves', done: false },
  { title: 'Count stock', done: true },
];

test('Scenario: Two tasks on the list', () => {
  const note = handover(tasks);
  assert.match(note, /Restock gloves/);
  assert.match(note, /Count stock/);
});

test('Constraint: Task data is left untouched', () => {
  const before = JSON.stringify(tasks);
  handover(tasks);
  assert.equal(JSON.stringify(tasks), before);
});
