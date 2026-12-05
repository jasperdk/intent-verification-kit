import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateUsername } from './username.js';

const letters = (n) => 'a'.repeat(n);

test('[outcome: Names have a good length] a name of 3 characters is accepted', () => {
  assert.equal(validateUsername('ann').ok, true);
});

test('[outcome: Names have a good length] a name of 20 characters is accepted', () => {
  assert.equal(validateUsername(letters(20)).ok, true);
});

test('[outcome: Names have a good length] a name of 21 characters is accepted', () => {
  assert.equal(validateUsername(letters(21)).ok, true);
});

test('[outcome: Names have a good length] a name of 25 characters is accepted', () => {
  assert.equal(validateUsername('acme_widgets_and_gadgets').ok, true);
  assert.equal(validateUsername(letters(25)).ok, true);
});

test('[outcome: Names have a good length] a name of 30 characters is accepted', () => {
  assert.equal(validateUsername(letters(30)).ok, true);
});

test('[outcome: Names have a good length] a name of 31 characters is refused', () => {
  assert.equal(validateUsername(letters(31)).ok, false);
});

test('[outcome: Names have a good length] a very long name is refused', () => {
  assert.equal(validateUsername(letters(200)).ok, false);
});

test('[outcome: Names have a good length] names under 3 characters are refused', () => {
  assert.equal(validateUsername('ab').ok, false);
  assert.equal(validateUsername('a').ok, false);
  assert.equal(validateUsername('').ok, false);
});

test('[outcome: Names use only safe characters] letters, digits and underscore are accepted', () => {
  assert.equal(validateUsername('Ann_Lee_1984').ok, true);
});

test('[outcome: Names use only safe characters] other characters are refused', () => {
  for (const name of ['ann lee', 'ann-lee', 'ann.lee', 'anna@home', 'année']) assert.equal(validateUsername(name).ok, false, name);
});

test('[outcome: A name starts with a letter] a digit or an underscore first is refused', () => {
  assert.equal(validateUsername('7ann').ok, false);
  assert.equal(validateUsername('_ann').ok, false);
});

test('[outcome: A name starts with a letter] a capital letter first is accepted', () => {
  assert.equal(validateUsername('Ann').ok, true);
});

test('[constraint: A refusal says what is wrong] a refusal has a reason', () => {
  for (const name of ['ab', 'ann-lee', '7ann', 'ann lee']) {
    const result = validateUsername(name);
    assert.equal(result.ok, false, name);
    assert.equal(typeof result.reason, 'string', name);
    assert.notEqual(result.reason.trim(), '', name);
  }
});

test('[constraint: A refusal says what is wrong] an accepted name has no reason', () => {
  assert.equal(validateUsername('ann_lee').reason, null);
  assert.equal(validateUsername('Ann1984').reason, null);
});
