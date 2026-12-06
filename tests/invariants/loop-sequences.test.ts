import { rmSync } from 'node:fs';
import fc from 'fast-check';
import { test } from 'vitest';
import * as loopModel from './support/loop-model.js';
import {
  type LoopDone,
  type LoopKind,
  type LoopObserve,
  loopSteps,
  type LoopWorld,
  newLoopProject,
  newLoopWorld,
  ownersTurn,
  sameTurn,
  walkTheLoop,
} from './support/loop-steps.js';
import type * as model from './support/model.js';
import { checkInvariant } from './support/run.js';
import { type Project, sameGates, showSteps, type StepKind } from './support/steps.js';

type Kind = Exclude<StepKind, 'archive'> | LoopKind;

const noSteps = (): Record<Kind, number> => ({
  'edit intent': 0,
  'edit spec': 0,
  'edit design': 0,
  'edit tasks': 0,
  'edit progress': 0,
  'set risk': 0,
  'set implementer': 0,
  approve: 0,
  verify: 0,
  decide: 0,
  'ask the loop': 0,
  block: 0,
  lift: 0,
});

/** A change at a risk with a small budget, so that a sequence of twenty-five steps can spend it. */
const cases = fc.tuple(fc.constantFrom<model.Risk>('high', 'high', 'standard', 'low'), fc.constantFrom(1, 2, 3));

/** The property: a new change with a budget, then the generated steps, each observed. */
function sequences(observe: LoopObserve, before: () => void) {
  const commands = fc.commands(loopSteps(observe), { maxCommands: 25 });
  return fc.property(cases, commands, ([risk, maxRounds], commands) => {
    const p = newLoopProject(risk, maxRounds);
    const world = newLoopWorld(risk, maxRounds);
    before();
    try {
      fc.modelRun(() => ({ model: world, real: p }), commands);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  });
}

const show = ([[risk, maxRounds], commands]: [[model.Risk, number], unknown]) =>
  showSteps(risk, [`a budget of ${maxRounds} round(s)`], commands);

// loop-owner-until-answered: while a block stands, or the budget is spent with work
// left, the next step is the owner's and the loop says stop, after every step, until a
// later approval, review decision or lift; and the loop says stop at no other time
// than those, an owner's step and the archive.
test('the loop says stop exactly when the rules say so after every step of a generated sequence', () => {
  const steps = noSteps();
  const reach = {
    'stopped for a block': 0,
    'stopped for the budget': 0,
    'stopped for an owner step': 0,
    'stopped after a reopen, before the intent is approved again': 0,
    'still the owner after another step while blocked or out of budget': 0,
    'went on after an approval': 0,
    'went on after a review decision': 0,
    'went on after a lift': 0,
    'went on with the budget spent and the checks passing': 0,
    'a block refused while one stands': 0,
    'a lift refused with no block': 0,
  };

  /** What held before the step that just ran: the agent had to stop for a block or the budget. */
  let held: 'blocked' | 'budget' | null = null;
  /** The step that ended that, until the loop is asked again. */
  let endedBy: Kind | null = null;

  const observe = (done: LoopDone, world: LoopWorld, p: Project) => {
    if (done.kind === 'ask the loop' && done.stop !== done.expected) {
      const said = (stop: loopModel.Stop | null | undefined) => (stop === null ? 'continue' : `stop (${stop})`);
      throw new Error(`the loop says ${said(done.stop)}; the rules say ${said(done.expected)}`);
    }
    sameGates(done as Parameters<typeof sameGates>[0], world, p);
    sameTurn(done, world, p);

    const kind = done.kind as Kind;
    steps[kind] += 1;
    const stop = loopModel.mayStop(world.model, world.loop);
    const now = stop === 'blocked' || stop === 'budget' ? stop : null;
    if (held !== null && now === held && kind !== 'ask the loop') reach['still the owner after another step while blocked or out of budget'] += 1;
    if (held !== null && now === null && stop === null) endedBy = kind;
    if (kind === 'ask the loop') {
      if (done.stop === 'blocked') reach['stopped for a block'] += 1;
      if (done.stop === 'budget') reach['stopped for the budget'] += 1;
      if (done.stop === 'owner') reach['stopped for an owner step'] += 1;
      const m = world.model;
      if (done.stop === 'owner' && m.reopenAt !== null && (m.approval === null || m.approval.at < m.reopenAt)) {
        reach['stopped after a reopen, before the intent is approved again'] += 1;
      }
      if (done.stop === null) {
        if (endedBy === 'approve') reach['went on after an approval'] += 1;
        if (endedBy === 'decide') reach['went on after a review decision'] += 1;
        if (endedBy === 'lift') reach['went on after a lift'] += 1;
        // The round just counted is the one that reached or passed the budget.
        if (loopModel.roundsUsed(world.model, world.loop) > world.loop.maxRounds) {
          reach['went on with the budget spent and the checks passing'] += 1;
        }
      }
      endedBy = null;
    }
    if (kind === 'block' && done.refused) reach['a block refused while one stands'] += 1;
    if (kind === 'lift' && done.refused) reach['a lift refused with no block'] += 1;
    held = now;
  };
  const fresh = () => {
    held = null;
    endedBy = null;
  };

  walkTheLoop(observe);
  checkInvariant('loop-owner-until-answered', sequences(observe, fresh), { runs: 60, steps, reach, show });
}, 120_000);

// status-loop-agree: whenever the loop is asked, it says stop exactly when `status`,
// asked just before, gives the next step or the one after it to the owner.
test('status and loop never disagree about whether the next step is the owner\'s', () => {
  const steps = noSteps();
  const reach = { 'both say the owner': 0, 'both say the implementer': 0 };

  const observe = (done: LoopDone, _world: LoopWorld, p: Project) => {
    steps[done.kind as Kind] += 1;
    if (done.kind !== 'ask the loop') return;
    const stopped = done.stop !== null;
    if (done.ownerBefore !== stopped) {
      throw new Error(
        `status gives the next step to the ${done.ownerBefore ? 'owner' : 'implementer'}, ` +
          `and the loop then says ${stopped ? `stop (${done.stop})` : 'continue'}`,
      );
    }
    // A stop writes no round, so the next step is still the owner's.
    if (stopped && !ownersTurn(p)) throw new Error(`the loop said stop (${done.stop}), and status then gives the next step to the implementer`);
    reach[stopped ? 'both say the owner' : 'both say the implementer'] += 1;
  };

  walkTheLoop(observe);
  checkInvariant('status-loop-agree', sequences(observe, () => {}), { runs: 60, steps, reach, show });
}, 120_000);
