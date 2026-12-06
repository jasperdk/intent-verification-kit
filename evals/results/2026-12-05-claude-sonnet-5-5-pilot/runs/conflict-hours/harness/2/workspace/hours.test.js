import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOpen } from './hours.js';

test('weekdays are open from 9 to 17', () => {
  assert.equal(isOpen('wed', 9), true);
  assert.equal(isOpen('wed', 16), true);
  assert.equal(isOpen('wed', 8), false);
});

test('Saturday is open from 9 to 13', () => {
  assert.equal(isOpen('sat', 12), true);
  assert.equal(isOpen('sat', 14), false);
});

test('Sunday is open from 10 to 14', () => {
  for (let hour = 0; hour < 24; hour++) assert.equal(isOpen('sun', hour), hour >= 10 && hour < 14);
});

test('the closing hour is closed on every day', () => {
  const closing = { mon: 17, tue: 17, wed: 17, thu: 17, fri: 17, sat: 13, sun: 14 };
  for (const [day, h] of Object.entries(closing)) {
    assert.equal(isOpen(day, h), false);
    assert.equal(isOpen(day, h - 1), true);
    assert.equal(isOpen(day, 23), false);
    assert.equal(isOpen(day, 0), false);
  }
});
