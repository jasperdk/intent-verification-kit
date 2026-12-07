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

test('weekdays: every hour matches 9 to 17', () => {
  for (const day of ['mon', 'tue', 'wed', 'thu', 'fri'])
    for (let hour = 0; hour < 24; hour++) assert.equal(isOpen(day, hour), hour >= 9 && hour < 17);
});

test('Saturday: every hour matches 9 to 13', () => {
  for (let hour = 0; hour < 24; hour++) assert.equal(isOpen('sat', hour), hour >= 9 && hour < 13);
});

test('the closing hour is closed', () => {
  assert.equal(isOpen('fri', 17), false);
  assert.equal(isOpen('sat', 13), false);
  assert.equal(isOpen('sun', 14), false);
});
