import { expect, test } from 'vitest';
// @ts-expect-error a plain script without type declarations
import { COMMAND, LIMIT_SECONDS, verdict } from './support/budget.mjs';

/**
 * `support/budget.mjs` runs this folder once and fails when the run fails or takes
 * longer than the limit. It cannot be run from a test of the folder it runs, so its
 * decision is a function, tested here; importing the script runs nothing.
 */

test('the budget is 120 seconds for one run of this folder', () => {
  expect(LIMIT_SECONDS).toBe(120);
  expect(COMMAND).toBe('npx vitest run tests/invariants');
});

test('a passing run within the limit exits 0 and says how long it took', () => {
  expect(verdict({ status: 0, seconds: 41.26 })).toEqual({ exitCode: 0, line: 'invariants: passed in 41.3 s, limit 120 s' });
  expect(verdict({ status: 0, seconds: 120 }).exitCode).toBe(0);
});

test('a passing run over the limit exits 1', () => {
  expect(verdict({ status: 0, seconds: 120.04 })).toEqual({
    exitCode: 1,
    line: 'invariants: passed in 120.04 s, over the limit of 120 s',
  });
  expect(verdict({ status: 0, seconds: 300 }).exitCode).toBe(1);
});

test('a failing run exits 1 however fast it was', () => {
  expect(verdict({ status: 1, seconds: 3 })).toEqual({ exitCode: 1, line: 'invariants: the run failed (exit 1) after 3.0 s' });
});

test('a run that did not end by itself exits 1', () => {
  expect(verdict({ status: null, seconds: 3 })).toEqual({ exitCode: 1, line: 'invariants: the run did not finish (no exit code) after 3.0 s' });
});
