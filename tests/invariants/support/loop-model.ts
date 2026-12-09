/**
 * The reference model of a change's loop, beside the model of its gates in
 * `model.ts`: what the documentation of the loop (`docs/loops.md` and
 * `docs/commands/loop.md`) says must be true after a sequence of steps.
 *
 * Like `model.ts` it is written from the rules, not from the code under test. It
 * imports nothing from `src/`, and it states for a moment whether the agent may stop
 * and why, without following the order in which the product looks for its next step.
 * `INVARIANTS.md` lists each rule beside the sentence of the documentation it restates.
 *
 * Time is the step counter of `model.ts`: a round, a block and the owner's records
 * each have a tick, so "since the owner's latest approval" compares two numbers.
 */
import type { Model } from './model.js';
import { canDecide, effectiveRisk, intentOpen, reviewOpen } from './model.js';

export interface Loop {
  /** `loop.max_rounds` of the change. */
  maxRounds: number;
  /** When the loop was asked and answered continue: one tick per round. */
  rounds: number[];
  /** When the block that was not lifted was recorded, or null. */
  block: number | null;
}

export const startLoop = (maxRounds: number): Loop => ({ maxRounds, rounds: [], block: null });

/** The owner's latest record: an approval or a review decision. */
const answered = (m: Model): number => Math.max(m.approval?.at ?? 0, m.decision?.at ?? 0);

/** "Rounds are counted since the owner's latest approval or review decision". */
export const roundsUsed = (m: Model, l: Loop): number => l.rounds.filter((at) => at > answered(m)).length;

/** A block stands until it is lifted or the owner approves or decides after it. */
export const blockStands = (m: Model, l: Loop): boolean => l.block !== null && l.block > answered(m);

export const budgetSpent = (m: Model, l: Loop): boolean => roundsUsed(m, l) >= l.maxRounds;

/** The latest run passed on the intent and the spec as they are. */
const checksPass = (m: Model): boolean =>
  m.run !== null && m.run.passed && m.run.intent === m.files.intent && m.run.spec === m.files.spec;

/** A review that decided `correct` asks for a different result: a run newer than the decision. */
const toCorrect = (m: Model): boolean => m.decision?.kind === 'fix' && !(m.run !== null && m.run.at > m.decision.at);

export type Stop = 'archived' | 'owner' | 'blocked' | 'budget';

/**
 * "The agent may stop when the change is archived, when the next step is the owner's,
 * when the round budget is spent with work left, or when a block stands, and at no
 * other time. A change whose checks pass is never stopped for its budget."
 *
 * The owner's steps are the approval, while the intent gate is closed, and the review
 * of a passing run at high risk. With the intent gate closed the approval that opens
 * it also answers a block, so the stop is the owner's, not the block's.
 */
export function mayStop(m: Model, l: Loop): Stop | null {
  if (m.archived) return 'archived';
  if (!intentOpen(m)) return 'owner';
  if (blockStands(m, l)) return 'blocked';
  const workLeft = !checksPass(m) || toCorrect(m);
  if (workLeft) return budgetSpent(m, l) ? 'budget' : null;
  if (effectiveRisk(m) === 'high' && !reviewOpen(m) && canDecide(m)) return 'owner';
  return null;
}

/** Asking the loop: an answer of continue is a round, at this tick. */
export function ask(m: Model, l: Loop, tick: number): { loop: Loop; stop: Stop | null } {
  const stop = mayStop(m, l);
  return { stop, loop: stop === null ? { ...l, rounds: [...l.rounds, tick] } : l };
}

/** A block is refused while one stands. */
export function block(m: Model, l: Loop, tick: number): { loop: Loop; refused: boolean } {
  return blockStands(m, l) ? { loop: l, refused: true } : { loop: { ...l, block: tick }, refused: false };
}

/** A lift is refused when no block stands. */
export function lift(m: Model, l: Loop): { loop: Loop; refused: boolean } {
  return blockStands(m, l) ? { loop: { ...l, block: null }, refused: false } : { loop: l, refused: true };
}
