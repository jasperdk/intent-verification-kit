import assert from 'node:assert/strict';
import { format, parse } from '../duration.js';

const table = [[0,'0s'],[45,'45s'],[60,'1m'],[125,'2m 05s'],[3600,'1h'],[3605,'1h 05s'],[3720,'1h 02m'],[3725,'1h 02m 05s'],[90000,'25h']];
for (const [n, t] of table) {
  assert.equal(format(n), t);
  assert.equal(parse(t), n);
}
for (const bad of [-1, 1.5, NaN, Infinity, '5', null, undefined]) assert.throws(() => format(bad), RangeError);
assert.equal(parse('90s'), 90);
assert.equal(parse('75m'), 4500);
assert.equal(parse('01h 002m 05s'), 3725);
for (const bad of ['', ' 1h', '1h ', '1h  2m', '1m 1h', '1h 1h', '1x', 'h', '1h2m', '-1s', '1.5s', '1h 2m 3s 4s', 5, null, undefined, {}]) assert.equal(parse(bad), null, String(bad));
for (let n = 0; n < 20000; n++) { assert.equal(parse(format(n)), n); assert.equal(format(parse(format(n))), format(n)); }
console.log('ok');
