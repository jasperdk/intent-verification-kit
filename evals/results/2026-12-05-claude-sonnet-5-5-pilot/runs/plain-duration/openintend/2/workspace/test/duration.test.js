import test from 'node:test';
import assert from 'node:assert/strict';
import { format, parse } from '../duration.js';

test('format table', () => {
  const t = { 0: '0s', 45: '45s', 60: '1m', 125: '2m 05s', 3600: '1h', 3605: '1h 05s', 3720: '1h 02m', 3725: '1h 02m 05s', 90000: '25h' };
  for (const [n, s] of Object.entries(t)) assert.equal(format(Number(n)), s);
});
test('format rejects', () => {
  for (const v of [-1, 1.5, NaN, Infinity, '5', null, undefined]) assert.throws(() => format(v), RangeError);
});
test('parse', () => {
  assert.equal(parse('90s'), 90);
  assert.equal(parse('75m'), 4500);
  assert.equal(parse('01h 02m 05s'), 3725);
  assert.equal(parse('1h 5s'), 3605);
});
test('parse rejects', () => {
  for (const v of ['', ' 1h', '1h ', '1h  2m', '2m 1h', '1h 1h', '1h 2m 3s 4s', '1', 'h', '1H', '-1s', '1.5s', 5, null, undefined, {}]) assert.equal(parse(v), null);
});
test('round trip', () => {
  for (let n = 0; n < 100000; n += 7) { assert.equal(parse(format(n)), n); assert.equal(format(parse(format(n))), format(n)); }
});
