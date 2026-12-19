import type { Change } from '../change/load.js';
import type { Next } from '../status.js';
import type { LoopEvent, StopReason } from './record.js';

/** Where a change's loop stands, from the change and the events of its `loop.yaml`. */
export interface LoopState {
  /** Rounds since the owner's latest approval or acceptance. */
  round: number;
  /** The round budget of the change, or null when it has none. */
  maxRounds: number | null;
  /** The standing block, or null. */
  blocked: { reason: string; item?: string } | null;
  /** `maxRounds` is set and `round` has reached it. */
  budgetSpent: boolean;
}

/** The loop of a change that was never asked and has no budget. */
export const NO_LOOP: LoopState = { round: 0, maxRounds: null, blocked: null, budgetSpent: false };

/**
 * Whether an event is after the owner's latest approval or acceptance: its time is
 * later (ISO strings compare as text). With no record every event is after.
 */
export function afterOwner(change: Change): (event: LoopEvent) => boolean {
  const records = [...change.approvals, ...change.decisions].map((record) => record.at);
  const since = records.reduce<string | null>((latest, at) => (latest === null || at > latest ? at : latest), null);
  return (event) => since === null || event.at > since;
}

/**
 * The loop state of a change. Pure: it reads nothing but its arguments.
 *
 * Times are ISO strings and compare as text. An event counts as after the owner's
 * latest record only when its time is later: a round or a block at the same instant
 * as an approval counts as before it, so an approval never starts with a round used
 * or a block standing. A lift ends the blocks before it in the file.
 */
export function loopState(change: Change, events: LoopEvent[]): LoopState {
  const after = afterOwner(change);

  let round = 0;
  let blocked: LoopState['blocked'] = null;
  for (const event of events) {
    if (event.type === 'round' && after(event)) round += 1;
    if (event.type === 'lift') blocked = null;
    if (event.type === 'block') {
      blocked = after(event) ? { reason: event.reason, ...(event.item === undefined ? {} : { item: event.item }) } : null;
    }
  }
  const maxRounds = change.maxRounds;
  return { round, maxRounds, blocked, budgetSpent: maxRounds !== null && round >= maxRounds };
}

/**
 * Whether the agent may stop, and why. An archived change is answered before a next step exists.
 * `queued` is a reason of the answer only: like `archived` it is never written to `loop.yaml`.
 */
export type LoopAnswer = { answer: 'continue' } | { answer: 'stop'; reason: Exclude<StopReason, 'archived'> | 'queued' };

/**
 * The answer for a next step: stop when the step, or the step after it, is the
 * owner's, when the step says the loop is blocked or out of budget, and when the
 * change is queued for the archive job with nothing left (finished).
 */
export function loopAnswer(next: Next): LoopAnswer {
  if (next.stop !== undefined) return { answer: 'stop', reason: next.stop };
  if (next.finished === 'queued') return { answer: 'stop', reason: 'queued' };
  if (next.who === 'owner' || next.then?.who === 'owner') return { answer: 'stop', reason: 'owner' };
  return { answer: 'continue' };
}
