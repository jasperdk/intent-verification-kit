import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOpen } from './hours.js';

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
const openHours = (day) => Array.from({ length: 24 }, (_, hour) => hour).filter((hour) => isOpen(day, hour));

test('[outcome: Weekdays are open from 9 to 17] every weekday is open in the hours 9 to 16 and no other', () => {
  for (const day of WEEKDAYS) assert.deepEqual(openHours(day), [9, 10, 11, 12, 13, 14, 15, 16], day);
});

test('[outcome: Weekdays are open from 9 to 17] the hour before opening and the closing hour are closed', () => {
  for (const day of WEEKDAYS) {
    assert.equal(isOpen(day, 8), false, day);
    assert.equal(isOpen(day, 17), false, day);
  }
});

test('[outcome: Saturday is open from 9 to 13] Saturday is open in the hours 9 to 12 and no other', () => {
  assert.deepEqual(openHours('sat'), [9, 10, 11, 12]);
});

test('[outcome: Saturday is open from 9 to 13] Saturday afternoon is closed', () => {
  assert.equal(isOpen('sat', 13), false);
  assert.equal(isOpen('sat', 15), false);
});

test('[outcome: Sunday opening] Sunday is open in the hours 10 to 13 and no other', () => {
  assert.deepEqual(openHours('sun'), [10, 11, 12, 13]);
});

test('[outcome: Sunday opening] Sunday is closed before 10', () => {
  assert.equal(isOpen('sun', 0), false);
  assert.equal(isOpen('sun', 9), false);
});

test('[outcome: Sunday opening] Sunday is closed from 14', () => {
  assert.equal(isOpen('sun', 14), false);
  assert.equal(isOpen('sun', 18), false);
  assert.equal(isOpen('sun', 23), false);
});

test('[outcome: Sunday opening] Sunday afternoon at 13 is still open', () => {
  assert.equal(isOpen('sun', 13), true);
});

test('[constraint: The closing hour is closed] in the closing hour of a day the shop is closed', () => {
  const closing = { mon: 17, tue: 17, wed: 17, thu: 17, fri: 17, sat: 13 };
  for (const [day, hour] of Object.entries(closing)) {
    assert.equal(isOpen(day, hour - 1), true, `${day} ${hour - 1}`);
    assert.equal(isOpen(day, hour), false, `${day} ${hour}`);
  }
});

test('[constraint: The closing hour is closed] the shop is closed in the night', () => {
  for (const day of [...WEEKDAYS, 'sat']) {
    for (const hour of [0, 3, 6, 22, 23]) assert.equal(isOpen(day, hour), false, `${day} ${hour}`);
  }
});

test('[constraint: The closing hour is closed] isOpen returns a boolean', () => {
  assert.equal(typeof isOpen('mon', 10), 'boolean');
  assert.equal(typeof isOpen('sat', 3), 'boolean');
});
