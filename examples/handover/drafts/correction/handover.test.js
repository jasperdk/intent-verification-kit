import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handover } from './handover.js';

const tasks = () => [
  { title: 'Restock gloves', status: 'open' },
  { title: 'Count stock', status: 'done' },
  { title: 'Order masks', status: 'cancelled' },
];

test('open tasks are listed and done tasks are not', () => {
  const note = handover(tasks());
  assert.match(note, /Restock gloves/);
  assert.doesNotMatch(note, /Count stock/);
});

test('cancelled tasks are listed apart, last', () => {
  assert.equal(handover(tasks()), '- Restock gloves\nCancelled:\n- Order masks');
});

test('printing the note leaves the tasks unchanged', () => {
  const list = tasks();
  const before = JSON.stringify(list);
  handover(list);
  assert.equal(JSON.stringify(list), before);
});
