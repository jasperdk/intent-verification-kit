import assert from 'node:assert/strict';
import { test } from 'node:test';
import { search } from './search.js';

const items = [
  { id: 1, title: 'Apple pie', tags: ['baking'] },
  { id: 2, title: 'Apple tart', tags: ['baking'] },
  { id: 3, title: 'Fish stew', tags: ['soup'] },
];

test('finds a title whatever its case', () => {
  assert.deepEqual(search(items, 'APPLE').map((i) => i.id), [1, 2]);
  assert.deepEqual(search(items, 'fish').map((i) => i.id), [3]);
});

test('finds a word in the middle of a title', () => {
  assert.deepEqual(search(items, 'tar').map((i) => i.id), [2]);
});

test('returns nothing when no title matches', () => {
  assert.deepEqual(search(items, 'pizza'), []);
});

test('does not look at the tags', () => {
  assert.deepEqual(search(items, 'soup'), []);
});
