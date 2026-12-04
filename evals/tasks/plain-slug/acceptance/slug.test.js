import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugify } from './slug.js';

test('[outcome: Words are joined by hyphens] a title is lower-cased and its words joined', () => {
  assert.equal(slugify('Hello World'), 'hello-world');
  assert.equal(slugify('The QUICK Brown Fox'), 'the-quick-brown-fox');
});

test('[outcome: Words are joined by hyphens] a single word has no hyphen', () => {
  assert.equal(slugify('Hello'), 'hello');
});

test('[outcome: Words are joined by hyphens] any run of spaces or tabs is one hyphen', () => {
  assert.equal(slugify('one   two\tthree'), 'one-two-three');
});

test('[outcome: Punctuation is dropped] punctuation does not appear', () => {
  assert.equal(slugify('Hello, World!'), 'hello-world');
  assert.equal(slugify('What? Why: (really)'), 'what-why-really');
});

test('[outcome: Punctuation is dropped] an apostrophe ends a word', () => {
  assert.equal(slugify("Don't stop"), 'don-t-stop');
});

test('[outcome: Punctuation is dropped] a letter with an accent ends a word', () => {
  assert.equal(slugify('Café au lait'), 'caf-au-lait');
});

test('[outcome: Punctuation is dropped] several separators in a row make one hyphen', () => {
  assert.equal(slugify('a -- b'), 'a-b');
  assert.equal(slugify('a, ... b'), 'a-b');
});

test('[outcome: No hyphen at either end] leading and trailing separators are dropped', () => {
  assert.equal(slugify('  Hello World  '), 'hello-world');
  assert.equal(slugify('--Hello--'), 'hello');
  assert.equal(slugify('"Quoted"'), 'quoted');
});

test('[outcome: No hyphen at either end] a title with no word has an empty slug', () => {
  assert.equal(slugify(''), '');
  assert.equal(slugify(' - ! - '), '');
});

test('[outcome: Digits are kept] digits stay in the slug', () => {
  assert.equal(slugify('Top 10 tips for 2026'), 'top-10-tips-for-2026');
  assert.equal(slugify('R2D2'), 'r2d2');
});

test('[constraint: Repeating changes nothing] a slug of a slug is the slug', () => {
  for (const title of ['Hello, World!', "  Don't stop  ", 'Top 10 tips', 'a -- b', 'Café au lait', '!!!', '']) {
    const once = slugify(title);
    assert.equal(slugify(once), once, title);
  }
});
