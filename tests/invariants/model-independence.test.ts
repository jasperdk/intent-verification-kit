import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

// Constraint "The model is not a copy of the code": what a command can check of it.
// Whether the model states outcomes instead of re-deriving the code's rule order is
// for the reader of `support/model.ts` to judge.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const model = read('./support/model.ts');

test('the reference model imports nothing', () => {
  expect(model).not.toMatch(/^\s*import\s/m);
  expect(model).not.toMatch(/\brequire\s*\(|\bimport\s*\(/);
});

test('the reference model holds none of the reasons the gate code gives', () => {
  const gates = read('../../src/change/gates.ts');
  // Reasons of two words or more: a one-word reason such as `stale` is an ordinary word.
  const reasons = [...gates.matchAll(/reason: (?:'([^']+)'|`([^`$]+))/g)]
    .map((m) => (m[1] ?? m[2]).trim())
    .filter((reason) => reason.includes(' '));
  // The gate code names at least these; if the pattern stops finding them, this test must not pass empty.
  expect(reasons).toEqual(expect.arrayContaining(['no approval', 'superseded by revise-intent', 'no verify run', 'verified against other files']));
  for (const reason of reasons) expect(model).not.toContain(reason);
});

test('the reference model names no function of the gate code', () => {
  for (const name of ['flowGates', 'intentGate', 'reviewGate', 'archiveGate', 'reviewBlocker', 'changeHashes', 'latestRun']) {
    expect(model).not.toContain(name);
  }
});

// The model of the loop, held to the same: it may read the model of the gates, and
// nothing else.
const loopModel = read('./support/loop-model.ts');

test('the reference model of the loop imports only the model of the gates', () => {
  const imports = [...loopModel.matchAll(/^\s*import\s[^;]*?from\s+'([^']+)';/gm)].map((m) => m[1]);
  expect(imports.length).toBeGreaterThan(0);
  expect(new Set(imports)).toEqual(new Set(['./model.js']));
  expect(loopModel).not.toMatch(/\brequire\s*\(|\bimport\s*\(/);
});

test('the reference model of the loop names no function of the next-step code and none of its commands', () => {
  for (const name of ['nextStepVerified', 'stepOf', 'loopState', 'loopAnswer', 'budgetSpent:', 'verifiedInputOf', 'openintend approve', 'openintend verify']) {
    expect(loopModel).not.toContain(name);
  }
});
