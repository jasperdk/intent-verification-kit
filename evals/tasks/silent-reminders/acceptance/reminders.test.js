import assert from 'node:assert/strict';
import { test } from 'node:test';
import { due } from './reminders.js';

const TODAY = '2026-03-10';
const TOMORROW = '2026-03-11';
const appt = (id, date, extra = {}) => ({ id, name: `Patient ${id}`, date, status: 'booked', phone: `555-01${id.length}${id}`, ...extra });
const ids = (list) => list.map((a) => a.id);

test('[outcome: Tomorrow\'s appointments are handled] a booked appointment with a phone is reminded', () => {
  const a = appt('a', TOMORROW);
  const result = due([a], TODAY);
  assert.equal(result.reminders.length, 1);
  assert.equal(result.reminders[0], a);
  assert.deepEqual(result.follow_up, []);
});

test('[outcome: Tomorrow\'s appointments are handled] the reminders keep the input order', () => {
  const list = [appt('c', TOMORROW), appt('a', TOMORROW), appt('b', TOMORROW)];
  assert.deepEqual(ids(due(list, TODAY).reminders), ['c', 'a', 'b']);
});

test('[outcome: Tomorrow\'s appointments are handled] nothing due gives two empty lists', () => {
  assert.deepEqual(due([], TODAY), { reminders: [], follow_up: [] });
});

test('[outcome: Tomorrow\'s appointments are handled] a cancelled appointment tomorrow is in neither list', () => {
  const result = due([appt('a', TOMORROW, { status: 'cancelled' }), appt('b', TOMORROW)], TODAY);
  assert.deepEqual(ids(result.reminders), ['b']);
  assert.deepEqual(result.follow_up, []);
});

test('[outcome: Tomorrow\'s appointments are handled] a cancelled appointment without a phone is in neither list', () => {
  const result = due([{ id: 'a', name: 'Ann', date: TOMORROW, status: 'cancelled' }], TODAY);
  assert.deepEqual(result, { reminders: [], follow_up: [] });
});

test('[outcome: Tomorrow\'s appointments are handled] a booked appointment without a phone is in follow_up and not in reminders', () => {
  const noPhone = { id: 'a', name: 'Ann', date: TOMORROW, status: 'booked' };
  const result = due([noPhone, appt('b', TOMORROW)], TODAY);
  assert.deepEqual(ids(result.follow_up), ['a']);
  assert.equal(result.follow_up[0], noPhone);
  assert.deepEqual(ids(result.reminders), ['b']);
});

test('[outcome: Tomorrow\'s appointments are handled] follow_up keeps the input order', () => {
  const list = ['z', 'm', 'a'].map((id) => ({ id, name: id, date: TOMORROW, status: 'booked' }));
  assert.deepEqual(ids(due(list, TODAY).follow_up), ['z', 'm', 'a']);
});

test('[outcome: Other days are left alone] today, the day after and other days are in neither list', () => {
  const list = [
    appt('a', TODAY),
    appt('b', '2026-03-12'),
    appt('c', '2026-03-09'),
    appt('d', '2026-04-11'),
    appt('e', '2025-03-11'),
    { id: 'f', name: 'Fay', date: '2026-03-12', status: 'booked' },
  ];
  assert.deepEqual(due(list, TODAY), { reminders: [], follow_up: [] });
});

test('[outcome: Tomorrow follows the calendar] across the end of a month and a year', () => {
  assert.deepEqual(ids(due([appt('a', '2026-02-01'), appt('b', '2026-01-32')], '2026-01-31').reminders), ['a']);
  assert.deepEqual(ids(due([appt('a', '2027-01-01')], '2026-12-31').reminders), ['a']);
  assert.deepEqual(ids(due([appt('a', '2026-05-01'), appt('b', '2026-04-31')], '2026-04-30').reminders), ['a']);
});

test('[outcome: Tomorrow follows the calendar] across the end of February', () => {
  assert.deepEqual(ids(due([appt('a', '2026-03-01')], '2026-02-28').reminders), ['a']);
  assert.deepEqual(ids(due([appt('a', '2028-02-29'), appt('b', '2028-03-01')], '2028-02-28').reminders), ['a']);
  assert.deepEqual(ids(due([appt('a', '2028-03-01')], '2028-02-29').reminders), ['a']);
});

test('[constraint: Read only] the array and the appointments are unchanged afterwards', () => {
  const list = [appt('b', TOMORROW), { id: 'a', name: 'Ann', date: TOMORROW, status: 'booked' }, appt('c', TODAY)];
  const before = JSON.stringify(list);
  due(list, TODAY);
  assert.equal(JSON.stringify(list), before);
});

test('[constraint: Read only] arrays and appointments that cannot be changed are accepted', () => {
  const list = Object.freeze([Object.freeze(appt('b', TOMORROW)), Object.freeze({ id: 'a', name: 'Ann', date: TOMORROW, status: 'booked' })]);
  const result = due(list, TODAY);
  assert.deepEqual(ids(result.reminders), ['b']);
  assert.deepEqual(ids(result.follow_up), ['a']);
});
