import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parseTag, runTests } from '../../evals/src/acceptance.js';

function folder(file: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-acc-'));
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}\n');
  writeFileSync(join(dir, 'a.test.js'), file);
  return dir;
}

test('parses top-level TAP results', () => {
  const dir = folder(`import { test } from 'node:test';
import assert from 'node:assert/strict';
test('[outcome: O] a', () => {});
test('[constraint: C] b', () => { assert.equal(1, 2); });
test('nested', async (t) => { await t.test('inner', () => {}); });
`);
  expect(runTests(dir, 'node --test').results).toEqual([
    { name: '[outcome: O] a', passed: true },
    { name: '[constraint: C] b', passed: false },
    { name: 'nested', passed: true },
  ]);
});

test('parseTag', () => {
  expect(parseTag('[Constraint: Read only] x')).toEqual({ tag: 'constraint', item: 'Read only' });
  expect(parseTag('[outcome: A b] x')).toEqual({ tag: 'outcome', item: 'A b' });
  expect(parseTag('[regression: R] x')).toEqual({ tag: 'regression', item: 'R' });
  expect(parseTag('no tag')).toBeNull();
});

test('a suite that never ends is stopped and reported', () => {
  const dir = folder(`import { test } from 'node:test';
test('[outcome: O] spin', () => { while (true) {} });
`);
  expect(runTests(dir, 'node --test', 2000)).toEqual({ results: [], timedOut: true });
});
