/**
 * One budget per tool-call hook call (hook-shell-spellings). `ivk hook <harness> pre-tool-use`
 * starts it when it reads the call; the hook-file check and the shell rules spend from it in
 * every loop whose work grows with the input, and a process they start gets the time left as
 * its timeout. Past the deadline the call ends with `OutOfTime`, which every hook answers with
 * a refusal: nothing catches it and carries on, so no call is let through, and none is judged
 * in part, because the hook ran out of time.
 */

/** The budget of one call: well under the shortest timeout an installed hook entry has (Claude Code's 10 seconds). */
export const BUDGET_MS = 2000;

/** The largest hook input read, in bytes; a larger one is refused as too large, never cut. */
export const MAX_INPUT = 1 << 20;

/** What the clock is read for: the site that spends (tests fake the clock per site). */
export type Site = 'start' | 'shell' | 'rules' | 'intact' | 'spawn';

const realClock = () => performance.now();

/**
 * The call's deadline and clock, kept once per process: the adapters load their own copy of
 * this module (`harness.ts` loads them apart from the CLI), and every copy spends from the
 * same budget.
 */
interface State {
  clock: (site: Site) => number;
  deadline: number | null;
}
const KEY = Symbol.for('intent-verification-kit.hook-budget');
const state: State = ((globalThis as Record<symbol, unknown>)[KEY] as State | undefined) ?? { clock: realClock, deadline: null };
(globalThis as Record<symbol, unknown>)[KEY] = state;

/** Replace the clock (tests); null puts the real one back. */
export function useClock(fake: ((site: Site) => number) | null): void {
  state.clock = fake ?? realClock;
}

export class OutOfTime extends Error {
  constructor(site: Site) {
    super(`the hook ran out of time (${BUDGET_MS / 1000} seconds) in ${site === 'intact' ? 'the hook-file check' : 'the shell rules'}`);
    this.name = 'OutOfTime';
  }
}

/** Whether an error is the budget running out, from this module or another copy of it. */
export function isOutOfTime(error: unknown): boolean {
  return error instanceof Error && error.name === 'OutOfTime';
}

/** Start the budget of one call. */
export function startBudget(ms = BUDGET_MS): void {
  state.deadline = state.clock('start') + ms;
}

/** End the budget of the call: what runs after it is not timed. */
export function endBudget(): void {
  state.deadline = null;
}

/** Spend from the budget: throws `OutOfTime` once the deadline has passed. Without a budget it does nothing. */
export function spend(site: Site): void {
  if (state.deadline !== null && state.clock(site) > state.deadline) throw new OutOfTime(site);
}

/** The time left for a process the call starts, in ms; undefined without a budget. Throws when none is left. */
export function timeLeft(site: Site): number | undefined {
  if (state.deadline === null) return undefined;
  const left = state.deadline - state.clock(site);
  if (left <= 0) throw new OutOfTime(site);
  return Math.max(1, Math.ceil(left));
}
