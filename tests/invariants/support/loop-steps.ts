import { rmSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { runBlock } from '../../../src/commands/block.js';
import { runLoop } from '../../../src/commands/loop.js';
import { runStatus } from '../../../src/commands/status.js';
import { flow2Files, project, SPEC_UNCHECKED } from '../../helpers/project.js';
import { countingClock } from './clock.js';
import * as loopModel from './loop-model.js';
import * as model from './model.js';
import {
  Approve,
  Decide,
  type Done,
  Edit,
  gateSteps,
  ID,
  INTENT,
  type Observe,
  type Project,
  SetImplementer,
  SetRisk,
  type StepKind,
  Verify,
  type World,
} from './steps.js';

/**
 * The steps of a loop as fast-check commands, beside the steps of the gates in
 * `steps.ts`: asking the loop, a block and a lift. Each does the thing in the
 * temporary project with the command itself, moves the loop's reference model the
 * same way, and calls `observe`.
 */

export type LoopKind = 'ask the loop' | 'block' | 'lift';

/** The reference models of the gates and of the loop. */
export interface LoopWorld extends World {
  loop: loopModel.Loop;
}

export interface LoopDone extends Omit<Done, 'kind'> {
  kind: StepKind | LoopKind;
  /** For `ask the loop`: why it said stop, or null when it said continue. */
  stop?: loopModel.Stop | null;
  /** For `ask the loop`: what the rules say the answer is. */
  expected?: loopModel.Stop | null;
  /** For `ask the loop`: whether `status` gave the next step to the owner just before. */
  ownerBefore?: boolean;
}

export type LoopObserve = (done: LoopDone, world: LoopWorld, project: Project) => void;

/** A new change with a round budget, at a risk. */
export function newLoopProject(risk: model.Risk, maxRounds: number): Project {
  const root = project(flow2Files(ID, { risk, intent: INTENT, spec: SPEC_UNCHECKED, extra: `loop:\n  max_rounds: ${maxRounds}\n` }));
  return { root, id: ID, dir: join(root, 'openintend/changes', ID), approvedIntent: null, now: countingClock(), edits: 0 };
}

export const newLoopWorld = (risk: model.Risk, maxRounds: number): LoopWorld => ({
  model: model.start(risk),
  loop: loopModel.startLoop(maxRounds),
});

/**
 * Whether `status` gives the next step, or the step after it, to the owner. `status`
 * reads only, so asking it changes nothing.
 */
export function ownersTurn(p: Project): boolean {
  const result = runStatus({ cwd: p.root, change: p.id, json: true });
  if (result.exitCode !== 0) throw new Error(`status: exit ${result.exitCode}: ${result.stderr}`);
  const { next } = JSON.parse(result.stdout) as { next: { who: string; then?: { who: string } } };
  return next.who === 'owner' || next.then?.who === 'owner';
}

/** Throws unless `status` gives the next step to the owner exactly when the rules say the agent may stop. */
export function sameTurn(done: LoopDone, world: LoopWorld, p: Project): void {
  const stop = loopModel.mayStop(world.model, world.loop);
  const owner = ownersTurn(p);
  if (owner !== (stop !== null)) {
    throw new Error(
      `after "${done.text}" status gives the next step to the ${owner ? 'owner' : 'implementer'}; ` +
        `the rules say ${stop === null ? 'the agent goes on' : `the agent may stop (${stop})`}`,
    );
  }
}

abstract class LoopStep implements fc.Command<World, Project> {
  constructor(protected readonly observe: LoopObserve) {}
  abstract readonly text: string;
  check(world: Readonly<World>): boolean {
    return !world.model.archived;
  }
  abstract run(world: World, p: Project): void;
  toString(): string {
    return this.text;
  }
}

/** The next tick of the shared step counter: a step that changes no file of the change's approval. */
function tick(world: World): number {
  world.model = model.editOther(world.model);
  return world.model.tick;
}

class Ask extends LoopStep {
  readonly text = 'ask the loop';
  run(w: World, p: Project): void {
    const world = w as LoopWorld;
    const ownerBefore = ownersTurn(p);
    const result = runLoop({ cwd: p.root, change: p.id, json: true, now: p.now() });
    if (result.exitCode !== 0 && result.exitCode !== 1) throw new Error(`${this.text}: exit ${result.exitCode}: ${result.stderr}`);
    const answer = JSON.parse(result.stdout) as { answer: string; reason: loopModel.Stop | null };
    const stop = result.exitCode === 0 ? answer.reason : null;
    if ((answer.answer === 'stop') !== (result.exitCode === 0)) {
      throw new Error(`${this.text}: exit ${result.exitCode} with the answer "${answer.answer}"`);
    }

    // The test compares the answer with the rules. The round is counted as the loop
    // counted it, so that a test which only compares `status` with `loop` goes on.
    const at = tick(world);
    const expected = loopModel.ask(world.model, world.loop, at).stop;
    if (stop === null) world.loop = { ...world.loop, rounds: [...world.loop.rounds, at] };
    this.observe({ kind: 'ask the loop', text: this.text, stop, expected, ownerBefore }, world, p);
  }
}

class Block extends LoopStep {
  readonly text = 'block';
  run(w: World, p: Project): void {
    const world = w as LoopWorld;
    const result = runBlock({ cwd: p.root, change: p.id, reason: `stuck ${++p.edits}`, now: p.now() });
    refusal(this.text, result.exitCode, result.stderr);
    const expected = loopModel.block(world.model, world.loop, tick(world));
    sameRefusal(this.text, result.exitCode === 1, expected.refused);
    world.loop = expected.loop;
    this.observe({ kind: 'block', text: this.text, refused: expected.refused }, world, p);
  }
}

class Lift extends LoopStep {
  readonly text = 'lift the block';
  run(w: World, p: Project): void {
    const world = w as LoopWorld;
    const result = runBlock({ cwd: p.root, change: p.id, lift: true, now: p.now() });
    refusal(this.text, result.exitCode, result.stderr);
    tick(world);
    const expected = loopModel.lift(world.model, world.loop);
    sameRefusal(this.text, result.exitCode === 1, expected.refused);
    world.loop = expected.loop;
    this.observe({ kind: 'lift', text: this.text, refused: expected.refused }, world, p);
  }
}

function refusal(text: string, exitCode: number, stderr: string): void {
  if (exitCode !== 0 && exitCode !== 1) throw new Error(`${text}: exit ${exitCode}: ${stderr}`);
}

function sameRefusal(text: string, refused: boolean, expected: boolean): void {
  if (refused !== expected) {
    throw new Error(refused ? `${text} was refused; the rules say it is recorded` : `${text} was recorded; the rules say it is refused`);
  }
}

/**
 * The steps of the gates with the loop's own among them. The loop is asked most
 * often: a budget is spent only by asking, and what a sequence shows is the answer.
 */
export function loopSteps(observe: LoopObserve): fc.Arbitrary<fc.Command<World, Project>>[] {
  const one = (step: LoopStep) => fc.constant<fc.Command<World, Project>>(step);
  const ask = one(new Ask(observe));
  const block = one(new Block(observe));
  const lift = one(new Lift(observe));
  return [...gateSteps(observe as Observe), ...Array<typeof ask>(12).fill(ask), block, block, block, lift, lift, lift];
}

/**
 * One change at high risk with a budget of two rounds, taken through everything the
 * loop invariants are about, in a project of its own: a budget spent with work left
 * and the approval that grants it anew, a block and its lift, a block answered by an
 * approval and one answered by a review decision, a budget spent while the checks
 * pass, and a reopen, after which the owner's step is the one after the next. It
 * begins with one step of every other kind. The sequence tests run it once before
 * their generated sequences and compare it like them, so that none of this, and no
 * kind of step, depends on the seed.
 */
export function walkTheLoop(observe: LoopObserve): void {
  const p = newLoopProject('high', 2);
  const world = newLoopWorld('high', 2);
  const gates = observe as Observe;
  const ask = new Ask(observe);
  const block = new Block(observe);
  const approve = new Approve(gates);
  const passes = new Verify(gates, true);
  const steps: fc.Command<World, Project>[] = [
    ...(['edit intent', 'edit spec', 'edit design', 'edit tasks', 'edit progress'] as const).map((kind) => new Edit(gates, kind)),
    new SetImplementer(gates),
    new SetRisk(gates, 'high'),
    ask, // stop: the approval is the owner's
    approve,
    ask, // round 1
    ask, // round 2
    ask, // stop: the budget
    approve, // grants the rounds anew
    ask, // round 1
    block,
    ask, // stop: blocked
    new Lift(observe),
    ask, // round 2
    ask, // stop: the budget
    block,
    approve, // answers the block and the budget
    ask, // round 1
    new Verify(gates, false),
    ask, // round 2
    passes,
    ask, // stop: the review is the owner's, whatever the budget
    new Decide(gates, 'fix'), // a review decision: rounds anew, and work left
    ask, // round 1
    block,
    passes,
    ask, // stop: blocked
    new Decide(gates, 'accepting'), // a review decision answers the block
    ask, // the archive is next: round 1
    ask, // round 2
    ask, // the budget is spent and the checks pass: round 3
    new Edit(gates, 'edit spec'),
    ask, // stop: work left with the budget spent
    approve,
    passes,
    new Decide(gates, 'revise-intent'), // closes the intent gate: revise the intent, then the owner approves
    ask, // stop: the step after the next is the owner's
  ];
  try {
    for (const step of steps) step.run(world, p);
  } finally {
    rmSync(p.root, { recursive: true, force: true });
  }
}
