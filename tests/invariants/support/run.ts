import { relative, sep } from 'node:path';
import fc from 'fast-check';
import { expect } from 'vitest';

/**
 * The runner of the generated tests. A test states an invariant as a fast-check
 * property and hands it to `checkInvariant`, which
 *
 * - takes the seed from `INVARIANT_SEED`, or draws one per process, and the number of
 *   cases from `INVARIANT_RUNS`, or the test's own default;
 * - on a pass prints one line: the invariant, the seed and what the run exercised;
 * - fails a run that exercised too little (see `judge`), so a pass is never empty;
 * - on a broken invariant throws the seed, the smallest failing case and the command
 *   that replays it.
 *
 * The identifier is the invariant's row in `tests/invariants/INVARIANTS.md`.
 */

/** Counters a test fills while its property runs; every one must end above zero. */
export type Counters = Record<string, number>;

export interface InvariantOptions<Ts> {
  /** Cases to run when `INVARIANT_RUNS` is not set. Default 100. */
  runs?: number;
  /** Outcomes the invariant is about (`archived`, `refused`, ...), counted by the test. */
  reach?: Counters;
  /** Steps run per kind of step, counted by the test; printed in the report line. */
  steps?: Counters;
  /** How to print a failing case; by default each generated value on its own line. */
  show?: (counterexample: Ts) => string;
}

export interface InvariantReport {
  id: string;
  seed: number;
  cases: number;
  skipped: number;
  /** The line printed for a passing run. */
  line: string;
}

/** A broken invariant, or a run that exercised too little to count as evidence. */
export class InvariantFailure extends Error {
  constructor(
    message: string,
    readonly seed: number,
  ) {
    super(message);
    this.name = 'InvariantFailure';
  }
}

/** One seed for every invariant of a process, so a whole file replays from one number. */
const DRAWN_SEED = (Date.now() ^ Math.floor(Math.random() * 0x1_0000_0000)) | 0;

function seedFromEnv(): number {
  const raw = process.env.INVARIANT_SEED;
  if (raw === undefined || raw === '') return DRAWN_SEED;
  if (!/^-?\d+$/.test(raw)) throw new Error(`INVARIANT_SEED must be a whole number, not "${raw}"`);
  return Number(raw) | 0;
}

function runsFromEnv(fallback: number): number {
  const raw = process.env.INVARIANT_RUNS;
  if (raw === undefined || raw === '') return fallback;
  if (!/^\d+$/.test(raw) || Number(raw) === 0) {
    throw new Error(`INVARIANT_RUNS must be a whole number above zero, not "${raw}"`);
  }
  return Number(raw);
}

const zeros = (counters: Counters | undefined) =>
  Object.keys(counters ?? {})
    .filter((key) => counters![key] === 0)
    .sort();

/**
 * Why a run that broke nothing still exercised too little, or null. Skipped cases are
 * looked at first: a run cut short by its own precondition is reported as that.
 */
export function judge(run: { asked: number; cases: number; skipped: number; reach?: Counters; steps?: Counters }): string | null {
  if (run.skipped > run.cases) return `${run.skipped} cases skipped, ${run.cases} run`;
  if (run.cases < run.asked) return `${run.cases} of ${run.asked} cases ran`;
  const unreached = zeros(run.reach);
  if (unreached.length > 0) return `never reached ${unreached.join(', ')}`;
  const unrun = zeros(run.steps);
  if (unrun.length > 0) return `never ran a step of kind ${unrun.join(', ')}`;
  return null;
}

/** The test file that is running, as the path `npx vitest run` takes. */
function testFile(): string {
  const path = expect.getState().testPath;
  return path ? relative(process.cwd(), path).split(sep).join('/') : '<test file>';
}

const indent = (text: string) =>
  text
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');

const showValues = (counterexample: unknown): string =>
  Array.isArray(counterexample) ? counterexample.map((value) => fc.stringify(value)).join('\n') : fc.stringify(counterexample);

const errorText = (error: unknown): string => {
  if (error === null || error === undefined) return '';
  return error instanceof Error ? error.message : String(error);
};

export function checkInvariant<Ts>(id: string, property: fc.IProperty<Ts>, options: InvariantOptions<Ts> = {}): InvariantReport {
  const seed = seedFromEnv();
  const asked = runsFromEnv(options.runs ?? 100);
  const replay = `replay: INVARIANT_SEED=${seed} npx vitest run ${testFile()}`;

  const details = fc.check(property, { seed, numRuns: asked });
  const { numRuns: cases, numSkips: skipped } = details;

  if (details.failed && details.counterexample !== null) {
    const shown = (options.show ?? showValues)(details.counterexample);
    const why = errorText(details.errorInstance);
    throw new InvariantFailure(
      [
        `invariant ${id} broken (seed=${seed}, case ${cases}, ${details.numShrinks} shrinks)`,
        'smallest failing case:',
        indent(shown),
        ...(why === '' ? [] : ['because:', indent(why)]),
        replay,
      ].join('\n'),
      seed,
    );
  }

  // `failed` without a counterexample: fast-check gave up, on skipped cases or on time.
  const tooLittle = judge({ asked, cases, skipped, reach: options.reach, steps: options.steps });
  if (tooLittle !== null || details.failed) {
    const reason = tooLittle ?? `${cases} of ${asked} cases ran`;
    throw new InvariantFailure(`invariant ${id} not exercised: ${reason} (seed=${seed})\n${replay}`, seed);
  }

  const steps = Object.keys(options.steps ?? {}).sort();
  const line =
    `invariant ${id} seed=${seed} cases=${cases} skipped=${skipped}` +
    (steps.length > 0 ? ` steps=${steps.map((kind) => `${kind}:${options.steps![kind]}`).join(',')}` : '');
  console.log(line);
  return { id, seed, cases, skipped, line };
}
