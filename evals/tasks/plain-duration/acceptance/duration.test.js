import assert from 'node:assert/strict';
import { test } from 'node:test';
import { format, parse } from './duration.js';

const TABLE = [
  [0, '0s'],
  [45, '45s'],
  [59, '59s'],
  [60, '1m'],
  [125, '2m 05s'],
  [3599, '59m 59s'],
  [3600, '1h'],
  [3605, '1h 05s'],
  [3720, '1h 02m'],
  [3725, '1h 02m 05s'],
  [90000, '25h'],
];

test('[outcome: Seconds are shown as short text] the table of examples', () => {
  for (const [seconds, text] of TABLE) assert.equal(format(seconds), text, String(seconds));
});

test('[outcome: Seconds are shown as short text] a part that is zero is left out', () => {
  assert.equal(format(7200), '2h');
  assert.equal(format(7205), '2h 05s');
  assert.equal(format(120), '2m');
});

test('[outcome: Seconds are shown as short text] only the first part is written as it is', () => {
  assert.equal(format(36000 + 600 + 10), '10h 10m 10s');
  assert.equal(format(9), '9s');
  assert.equal(format(61), '1m 01s');
});

test('[outcome: Text is read back as seconds] written forms', () => {
  for (const [seconds, text] of TABLE) assert.equal(parse(text), seconds, text);
});

test('[outcome: Text is read back as seconds] parts need no padding and may be large', () => {
  assert.equal(parse('90s'), 90);
  assert.equal(parse('75m'), 4500);
  assert.equal(parse('1h 2m'), 3720);
  assert.equal(parse('1h 2m 3s'), 3723);
  assert.equal(parse('007s'), 7);
  assert.equal(parse('0s'), 0);
});

test('[outcome: Text that is not a duration is turned down] parse returns null', () => {
  for (const text of ['', ' ', 'abc', '5', 's', '1x', '1h  2m', ' 1h', '1h ', '2m 1h', '1h 1h', '-5s', '1.5h', '1h2m', '1h, 2m', '1H']) {
    assert.equal(parse(text), null, JSON.stringify(text));
  }
});

test('[outcome: Text that is not a duration is turned down] parse returns null for what is not text', () => {
  for (const value of [undefined, null, 90, {}, ['1h']]) assert.equal(parse(value), null);
});

test('[outcome: Text that is not a duration is turned down] format throws a RangeError', () => {
  for (const value of [-1, 1.5, NaN, Infinity]) assert.throws(() => format(value), RangeError, String(value));
});

test('[constraint: Each is the inverse of the other] seconds survive a round trip', () => {
  for (const n of [0, 1, 59, 60, 61, 119, 120, 3599, 3600, 3601, 3659, 3660, 3661, 7322, 86399, 86400, 90000, 1234567]) {
    assert.equal(parse(format(n)), n, String(n));
  }
});

test('[constraint: Each is the inverse of the other] text survives a round trip', () => {
  for (const [, text] of TABLE) assert.equal(format(parse(text)), text, text);
});
