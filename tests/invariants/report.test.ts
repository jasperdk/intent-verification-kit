import { afterAll, beforeAll, expect, test } from 'vitest';

/**
 * The real sequence tests print their line. Importing a test file adds its tests to
 * this file, so the three sequence tests run here once more, as they are, before the
 * tests below; what they print is read from `console.log`, which still prints it.
 *
 * A sequence test that fails here fails in its own file too; start there.
 */
const printed: unknown[][] = [];
const print = console.log;
beforeAll(() => {
  console.log = (...values: unknown[]) => {
    printed.push(values);
    print(...values);
  };
});
afterAll(() => {
  console.log = print;
});

import './gate-sequences.test.js';
import './archive-sequences.test.js';
import './ledger-risk.test.js';

const SEQUENCE_TESTS = ['gate-sequences', 'archive-only-verified', 'ledger-grows'];

const KINDS = ['approve', 'decide', 'edit design', 'edit intent', 'edit progress', 'edit spec', 'edit tasks', 'set check', 'set implementer', 'set risk', 'verify'];

/** The lines the sequence tests printed, as the report line of `support/run.ts` reads. */
function lines(): { id: string; seed: number; cases: number; skipped: number; steps: Record<string, number> }[] {
  return printed
    .map((call) => /^invariant (\S+) seed=(-?\d+) cases=(\d+) skipped=(\d+)(?: steps=(.+))?$/.exec(String(call[0])))
    .filter((match) => match !== null)
    .map(([, id, seed, cases, skipped, steps]) => ({
      id,
      seed: Number(seed),
      cases: Number(cases),
      skipped: Number(skipped),
      steps: Object.fromEntries((steps ?? '').split(',').filter((part) => part !== '').map((part) => [part.slice(0, part.lastIndexOf(':')), Number(part.slice(part.lastIndexOf(':') + 1))])),
    }));
}

test('each sequence test printed one line with its invariant, seed and counts', () => {
  const read = lines();
  expect(read.map((line) => line.id)).toEqual(SEQUENCE_TESTS);
  for (const line of read) {
    expect(Number.isInteger(line.seed), line.id).toBe(true);
    expect(line.cases, line.id).toBeGreaterThan(0);
    expect(line.skipped, line.id).toBeLessThanOrEqual(line.cases);
  }
  expect(new Set(read.map((line) => line.seed)).size).toBe(1);
});

test('each line counts the steps that ran, per kind of step, and none is zero', () => {
  const read = lines();
  expect(read).toHaveLength(SEQUENCE_TESTS.length);
  for (const line of read) {
    const kinds = line.id === 'gate-sequences' ? [...KINDS, 'other archive'].sort() : [...KINDS, 'archive'].sort();
    expect(Object.keys(line.steps), line.id).toEqual(kinds);
    for (const kind of kinds) expect(line.steps[kind], `${line.id}: ${kind}`).toBeGreaterThan(0);
  }
});

test('the sequence tests printed nothing else', () => {
  expect(printed).toHaveLength(SEQUENCE_TESTS.length);
});
