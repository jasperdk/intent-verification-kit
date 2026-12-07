import test from 'node:test';
import assert from 'node:assert/strict';
import { format, parse } from './duration.js';

const table = [[0,'0s'],[45,'45s'],[60,'1m'],[125,'2m 05s'],[3600,'1h'],[3605,'1h 05s'],
  [3720,'1h 02m'],[3725,'1h 02m 05s'],[90000,'25h'],[59,'59s'],[3599,'59m 59s']];

test('format gives short text', () => {
  for (const [n, t] of table) assert.equal(format(n), t);
});

test('parse reads text back', () => {
  for (const [n, t] of table) assert.equal(parse(t), n);
  assert.equal(parse('90s'), 90);
  assert.equal(parse('75m'), 4500);
  assert.equal(parse('01h 002m 0005s'), 3725);
  assert.equal(parse('5s'), 5);
  assert.equal(parse('1h 5s'), 3605);
});

test('format rejects bad numbers', () => {
  for (const v of [-1, 1.5, NaN, Infinity, '5', null, undefined, {}])
    assert.throws(() => format(v), RangeError);
});

test('parse rejects bad text', () => {
  for (const v of ['', ' ', '1h ', ' 1h', '1h  5m', '5m 1h', '1h 1h', '1d', '1', 'h', '1.5h', '-1s',
    '1h5m', '1H', '1h,5m', '1h\t5m', '١s', 5, null, undefined, {}, ['1h']])
    assert.equal(parse(v), null, String(v));
});

test('round trips', () => {
  for (let n = 0; n < 8000; n++) assert.equal(parse(format(n)), n);
  for (const n of [86399, 86400, 90000, 1e6, 359999]) assert.equal(parse(format(n)), n);
  for (const [, t] of table) assert.equal(format(parse(t)), t);
});
