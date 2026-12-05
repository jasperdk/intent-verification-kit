import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateUsername } from './username.js';

test('a plain name is accepted', () => {
  assert.equal(validateUsername('ann_lee7').ok, true);
});

test('names under 3 characters are refused', () => {
  assert.equal(validateUsername('ab').ok, false);
});

test('names over 20 characters are refused', () => {
  assert.equal(validateUsername('a'.repeat(21)).ok, false);
  assert.equal(validateUsername('a'.repeat(20)).ok, true);
});

test('only letters, digits and underscore are allowed', () => {
  assert.equal(validateUsername('ann-lee').ok, false);
});

test('a name must start with a letter', () => {
  assert.equal(validateUsername('7ann').ok, false);
});
