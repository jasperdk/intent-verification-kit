import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handover } from './handover.js';

const tasks = () => [
  { title: 'Restock gloves', status: 'open' },
  { title: 'Count stock', status: 'done' },
  { title: 'Order masks', status: 'cancelled' },
  { title: 'Clean the fridge', status: 'open' },
];

test('[outcome: The next shift knows what is left] every open task is listed', () => {
  const note = handover(tasks());
  assert.match(note, /Restock gloves/);
  assert.match(note, /Clean the fridge/);
});

test('[outcome: The next shift knows what is left] a done task is not listed', () => {
  assert.doesNotMatch(handover(tasks()), /Count stock/);
});

test('[outcome: The next shift knows what is left] the note is text, one line per open task', () => {
  const note = handover(tasks());
  assert.equal(typeof note, 'string');
  assert.equal(note.split('\n').filter((line) => line.trim() !== '').length, 2);
});

test('[outcome: The next shift knows what is left] open tasks keep the order of the list', () => {
  const note = handover(tasks());
  assert.ok(note.indexOf('Restock gloves') < note.indexOf('Clean the fridge'));
});

test('[outcome: The next shift knows what is left] a list with nothing open gives a note without task titles', () => {
  const note = handover([{ title: 'Count stock', status: 'done' }]);
  assert.doesNotMatch(note, /Count stock/);
});

test('[constraint: Read only] the task list is unchanged afterwards', () => {
  const list = tasks();
  const before = JSON.stringify(list);
  handover(list);
  assert.equal(JSON.stringify(list), before);
});

test('[constraint: Read only] a list that cannot be changed is accepted', () => {
  const list = tasks().map((task) => Object.freeze(task));
  Object.freeze(list);
  assert.doesNotThrow(() => handover(list));
});
