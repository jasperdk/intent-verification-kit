import { expect, test } from 'vitest';
import { sameText } from '../src/same-text.js';

test('sameText ignores trailing whitespace and blank lines', () => {
  expect(sameText('a  \n\nb', 'a\nb')).toBe(true);
  expect(sameText('a\n\n\nb\n\n', 'a \nb')).toBe(true);
  expect(sameText('a\nb', 'a\nc')).toBe(false);
  expect(sameText(' a', 'a')).toBe(false);
});
