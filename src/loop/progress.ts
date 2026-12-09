import type { Change } from '../change/load.js';
import type { VerifyRun } from '../verify/record.js';
import type { LoopEvent } from './record.js';
import { afterOwner } from './state.js';

/** A loop that made no progress: the rounds it covers and the checks that kept failing. */
export interface NoProgress {
  /** How many rounds in a row failed the same checks. */
  rounds: number;
  /** The first and the last of those rounds, counted since the owner's latest record. */
  from: number;
  to: number;
  /** The checks that kept failing, in the order the latest run ran them. */
  checks: string[];
}

/**
 * The checks a run did not pass: every distinct command whose status is not `passed`,
 * in run order. `null` for a run recorded before check results existed.
 */
export function failingOf(run: VerifyRun): string[] | null {
  if (run.results === undefined) return null;
  const failing: string[] = [];
  for (const result of run.results) {
    if (result.status !== 'passed' && !failing.includes(result.command)) failing.push(result.command);
  }
  return failing;
}

/** What a round records about the latest run: its failing checks and spec, when the run has check results. */
export function roundFacts(run: VerifyRun | null): { failing?: string[]; spec?: string } {
  const failing = run === null ? null : failingOf(run);
  return run === null || failing === null ? {} : { failing, spec: run.spec };
}

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((command) => b.includes(command));

/**
 * Whether the loop made no progress, from the recorded rounds and the latest run only.
 * Pure. It counts, back from the last round since the owner's latest record, the rounds
 * whose run failed the same non-empty set of checks on the same spec as the latest run;
 * the first other round ends the count (one without a run or without `failing`, one
 * whose run passed, failed other checks or ran another spec). It is no progress when
 * the count reaches `threshold`; `null` otherwise, and whenever the latest run is
 * missing, has no check results or failed nothing.
 */
export function noProgress(
  change: Change,
  events: readonly LoopEvent[],
  latest: VerifyRun | null,
  threshold: number,
): NoProgress | null {
  const checks = latest === null ? null : failingOf(latest);
  if (latest === null || checks === null || checks.length === 0) return null;
  const after = afterOwner(change);
  const rounds = events.filter(
    (event): event is Extract<LoopEvent, { type: 'round' }> => event.type === 'round' && after(event),
  );
  let count = 0;
  for (let i = rounds.length - 1; i >= 0; i--) {
    const { failing, spec } = rounds[i];
    if (failing === undefined || spec !== latest.spec || !sameSet(failing, checks)) break;
    count++;
  }
  if (count === 0 || count < threshold) return null;
  return { rounds: count, from: rounds.length - count + 1, to: rounds.length, checks };
}

/** `rounds 2-4`, or `round 2` for one round. */
export function roundsText({ from, to }: NoProgress): string {
  return from === to ? `round ${from}` : `rounds ${from}-${to}`;
}

/** `the same checks failed at rounds 2-4: <check>, <check>`. */
export function describeNoProgress(stalled: NoProgress): string {
  return `the same checks failed at ${roundsText(stalled)}: ${stalled.checks.join(', ')}`;
}
