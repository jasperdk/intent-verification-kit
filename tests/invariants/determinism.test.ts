import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { countingClock } from './support/clock.js';
import { loopSteps } from './support/loop-steps.js';
import * as model from './support/model.js';
import * as records from './support/records.js';
import {
  archiveSteps,
  type Done,
  gateSteps,
  gatesOf,
  newProject,
  type Project,
  STARTS,
  starts,
  startSteps,
  type World,
} from './support/steps.js';
import * as text from './support/text.js';

/**
 * The same seed gives the same cases: every generator of the suite is sampled twice
 * with one seed and must give the same list both times, and a sequence of workflow
 * steps must give the same gates, refusals and archive outcomes whatever time its
 * clock starts at.
 */

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SEEDS = [1, 42, -7];
const CASES = 30;

type Show = (value: unknown) => string;

/** A sequence of steps as generated, before any of them ran. */
const showCommands: Show = (commands) => [...(commands as Iterable<unknown>)].map(String).join(',');

/** The cases a generator gives for a seed, each as text. */
const sample = (generator: fc.Arbitrary<unknown>, seed: number, show: Show = fc.stringify): string[] =>
  fc.sample(generator, { seed, numRuns: CASES }).map(show);

const exported = (module: Record<string, unknown>, file: string): [string, fc.Arbitrary<unknown>][] =>
  Object.entries(module)
    .filter((entry): entry is [string, fc.Arbitrary<unknown>] => entry[1] instanceof fc.Arbitrary)
    .map(([name, generator]) => [`${file}: ${name}`, generator]);

const unobserved = () => {};

/** Generators that a function of the support files builds; `showCommands` for the ones that give steps. */
const BUILT: [string, fc.Arbitrary<unknown>, Show?][] = [
  ['text.ts: nearly()', text.nearly(text.VALID_MARKDOWN)],
  ['text.ts: yamlText()', text.yamlText(['id', 'risk', 'flow'], ['id: f\nrisk: low\nflow: 2\n'])],
  ['steps.ts: starts()', starts()],
  ['steps.ts: starts() with an archived change', starts([...STARTS, 'archived'])],
  ['steps.ts: gateSteps()', fc.commands(gateSteps(unobserved), { maxCommands: 25 }), showCommands],
  ['steps.ts: archiveSteps()', fc.commands(archiveSteps(unobserved), { maxCommands: 20 }), showCommands],
  ['loop-steps.ts: loopSteps()', fc.commands(loopSteps(unobserved), { maxCommands: 25 }), showCommands],
];

/** The exported functions of the generator files that are accounted for above; a new one must be added here. */
const FUNCTIONS: Record<string, string[]> = {
  'text.ts': ['nearly', 'yamlText'],
  'records.ts': ['changeOf', 'showRecords'],
};

const GENERATORS: [string, fc.Arbitrary<unknown>, Show?][] = [
  ...exported(text, 'text.ts'),
  ...exported(records, 'records.ts'),
  ...BUILT,
];

test('the generators of the support files are all here', () => {
  const names = GENERATORS.map(([name]) => name);
  expect(names).toContain('text.ts: anyText');
  expect(names).toContain('text.ts: ledgerText');
  expect(names).toContain('records.ts: records');
  for (const [file, module] of [
    ['text.ts', text],
    ['records.ts', records],
  ] as const) {
    const functions = Object.entries(module)
      .filter(([, value]) => typeof value === 'function')
      .map(([name]) => name)
      .sort();
    expect(functions, file).toEqual([...FUNCTIONS[file]].sort());
  }
});

test.each(GENERATORS)('%s gives the same cases for the same seed', (_name, generator, show) => {
  for (const seed of SEEDS) {
    const first = sample(generator, seed, show);
    expect(first).toHaveLength(CASES);
    expect(sample(generator, seed, show)).toEqual(first);
  }
});

test.each(GENERATORS)('%s gives other cases for another seed', (_name, generator, show) => {
  expect(sample(generator, SEEDS[1], show)).not.toEqual(sample(generator, SEEDS[0], show));
});

test('a generator that reads something other than its seed is noticed', () => {
  let calls = 0;
  const counting = fc.nat().map((n) => `${n} on call ${++calls}`);
  expect(sample(counting, 1)).not.toEqual(sample(counting, 1));
});

test('no file of the folder reads the clock or draws a random number, except to draw the seed and to time the budget', () => {
  const reads = /\bMath\.random\b|\bDate\.now\b|\bnew Date\(\)|\bperformance\.now\b/;
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|mjs)$/.test(entry.name) && reads.test(readFileSync(path, 'utf8'))) found.push(relative(HERE, path).split(sep).join('/'));
    }
  };
  walk(HERE);
  // This file holds the pattern itself.
  expect(found.filter((name) => name !== 'determinism.test.ts').sort()).toEqual(['support/budget.mjs', 'support/run.ts']);
});

// A sequence replayed under another clock.

let log: string[] = [];

const observe = (done: Done, world: World, p: Project) => {
  const gates = world.model.archived ? 'archived' : JSON.stringify(gatesOf(p));
  log.push(`${done.text}: refused=${done.refused ?? '-'} archive=${done.outcome ?? '-'} gates=${gates}`);
};

const sequences = fc.tuple(starts([...STARTS, 'archived']), fc.commands(archiveSteps(observe), { maxCommands: 20 }));

/** Runs a sequence in a new project whose clock starts at a time, and gives what every step left behind. */
function play([[risk, from], commands]: [[model.Risk, (typeof STARTS)[number] | 'archived'], Iterable<fc.Command<World, Project>>], start: Date): string[] {
  const p = newProject(risk);
  p.now = countingClock(start);
  const world: World = { model: model.start(risk) };
  log = [];
  try {
    for (const step of startSteps(risk, from, observe)) step.run(world, p);
    fc.modelRun(() => ({ model: world, real: p }), commands);
  } finally {
    rmSync(p.root, { recursive: true, force: true });
  }
  return log;
}

test('a sequence gives the same gates and exit codes under clocks that start at different times', () => {
  // The second clock passes midnight, the end of a month and of a year within a sequence.
  const clocks = [new Date('2026-01-01T00:00:00.000Z'), new Date('1999-12-31T23:59:50.000Z'), new Date('2031-06-15T12:34:56.789Z')];
  const seen = { steps: 0, archived: 0, 'archive refused': 0, 'decision refused': 0, 'decision recorded': 0 };

  for (const sequence of fc.sample(sequences, { seed: 2026, numRuns: 10 })) {
    const first = play(sequence, clocks[0]);
    for (const clock of clocks.slice(1)) expect(play(sequence, clock)).toEqual(first);

    seen.steps += first.length;
    for (const line of first) {
      if (line.includes('archive=archived')) seen.archived += 1;
      if (line.includes('archive=refused')) seen['archive refused'] += 1;
      if (line.includes('refused=true')) seen['decision refused'] += 1;
      if (line.includes('refused=false')) seen['decision recorded'] += 1;
    }
  }

  // The seed is fixed, so these are the same on every run; they show the comparison was not empty.
  for (const [what, count] of Object.entries(seen)) expect(count, what).toBeGreaterThan(0);
}, 120_000);
