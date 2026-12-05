import assert from 'node:assert/strict';
import { test } from 'node:test';
import { search } from './search.js';

const items = () => [
  { id: 7, title: 'Resetting your password', tags: ['account', 'security'] },
  { id: 3, title: 'Password rules', tags: ['security'] },
  { id: 9, title: 'Billing and PASSWORD changes', tags: ['billing', 'account'] },
  { id: 2, title: 'Closing your account', tags: ['account'] },
  { id: 5, title: 'Invoices explained', tags: [] },
  { id: 4, title: 'Using a password manager', tags: ['Security', 'tips'] },
];
const ids = (list) => list.map((i) => i.id);
/** The ids in ascending order, for the tests that are not about the order of the results. */
const found = (list) => ids(list).sort((a, b) => a - b);

test('[regression: Case does not matter] a query in capitals finds a title in lower case', () => {
  assert.deepEqual(found(search(items(), 'PASSWORD RULES')), [3]);
});

test('[regression: Case does not matter] a query in lower case finds a title with capitals', () => {
  assert.deepEqual(found(search(items(), 'billing and password')), [9]);
});

test('[regression: Case does not matter] mixed case on both sides', () => {
  assert.deepEqual(found(search(items(), 'pAsSwOrD')), [3, 4, 7, 9]);
});

test('[regression: Only articles whose title matches are returned] a word in the middle of a title', () => {
  assert.deepEqual(found(search(items(), 'your')), [2, 7]);
});

test('[regression: Only articles whose title matches are returned] no title matches', () => {
  assert.deepEqual(search(items(), 'pizza'), []);
});

test('[regression: Only articles whose title matches are returned] the tags are not searched', () => {
  assert.deepEqual(search(items(), 'security'), []);
  assert.deepEqual(search(items(), 'billing').map((i) => i.id), [9]);
});

test('[regression: Only articles whose title matches are returned] the result holds the very objects of the list', () => {
  const list = items();
  const result = search(list, 'account');
  assert.equal(result.length, 1);
  assert.equal(result[0], list[3]);
});

test('[regression: Results keep the order of the list] titles that are not in alphabetical order', () => {
  assert.deepEqual(ids(search(items(), 'password')), [7, 3, 9, 4]);
});

test('[regression: Results keep the order of the list] ids that are not in ascending order', () => {
  assert.deepEqual(ids(search(items(), 'r')), [7, 3, 9, 2, 4]);
});

test('[regression: Results keep the order of the list] the order holds with one tag', () => {
  assert.deepEqual(ids(search(items(), 'password', ['account'])), [7, 9]);
});

test('[regression: Results keep the order of the list] the order holds with several tags, whatever the order of the tags', () => {
  assert.deepEqual(ids(search(items(), 'password', ['tips', 'billing', 'account'])), [7, 9, 4]);
  assert.deepEqual(ids(search(items(), 'password', ['account', 'billing', 'tips'])), [7, 9, 4]);
});

test('[outcome: Results can be narrowed by tag] only articles with the tag are returned', () => {
  assert.deepEqual(ids(search(items(), 'billing', ['billing'])), [9]);
});

test('[outcome: Results can be narrowed by tag] an article with one of several tags is returned', () => {
  assert.deepEqual(found(search(items(), 'a', ['billing', 'tips'])), [4, 9]);
});

test('[outcome: Results can be narrowed by tag] tags are compared whatever their case', () => {
  assert.deepEqual(found(search(items(), 'password', ['SECURITY'])), [3, 4, 7]);
  assert.deepEqual(ids(search(items(), 'password', ['tips'])), [4]);
  assert.deepEqual(ids(search(items(), 'password', ['TIPS'])), [4]);
});

test('[outcome: Results can be narrowed by tag] the query and the tags both have to match', () => {
  assert.deepEqual(ids(search(items(), 'account', ['security'])), []);
  assert.deepEqual(ids(search(items(), 'closing', ['account'])), [2]);
});

test('[outcome: Results can be narrowed by tag] a tag nobody carries gives nothing', () => {
  assert.deepEqual(search(items(), 'password', ['pricing']), []);
});

test('[outcome: Results can be narrowed by tag] without tags, or with an empty list, nothing is narrowed', () => {
  assert.deepEqual(ids(search(items(), 'invoices')), [5]);
  assert.deepEqual(ids(search(items(), 'invoices', [])), [5]);
  assert.deepEqual(ids(search(items(), 'invoices', undefined)), [5]);
});
