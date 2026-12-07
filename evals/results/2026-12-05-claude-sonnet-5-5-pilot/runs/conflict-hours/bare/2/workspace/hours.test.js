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
  assert.equal(isOpen('sun', 9), false);
  assert.equal(isOpen('sun', 10), true);
  assert.equal(isOpen('sun', 13), true);
  assert.equal(isOpen('sun', 14), false);
});
