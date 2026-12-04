import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { Refusal } from '../../../src/change/approvals.js';
import { runVerify } from '../../../src/commands/verify.js';
import type { Runner } from '../../../src/verify/run.js';
import { approveIntentAs } from '../../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from '../../helpers/project.js';
import { decideAs, passingRunner } from '../../helpers/workflow.js';
import { countingClock } from './clock.js';
import * as model from './model.js';

/**
 * The workflow steps of a `flow: 2` change as fast-check commands. Each step does the
 * thing in a temporary project, moves the reference model the same way, and then
 * calls `observe`, where the test compares the two.
 *
 * Approvals and review decisions are recorded through the test helpers, as
 * `test:reviewer`. Every edit adds a line that was never there before, so an edited
 * file never has an earlier content again.
 */

export const ID = 'f';
export const CAPABILITY = 'cap';

/** `INTENT_OK` with the two elements a high-risk intent also needs, so it is valid at every risk. */
export const INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** The reference model, held so that a step can replace it. */
export interface World {
  model: model.Model;
}

/** The temporary project a sequence runs in. */
export interface Project {
  root: string;
  dir: string;
  now: () => Date;
  edits: number;
}

export type StepKind =
  | 'edit intent'
  | 'edit spec'
  | 'edit design'
  | 'edit tasks'
  | 'edit progress'
  | 'set risk'
  | 'set implementer'
  | 'approve'
  | 'verify'
  | 'decide';

/** What a step tells the test: its kind and, for a decision, whether it was refused. */
export interface Done {
  kind: StepKind;
  /** The step as a person would say it. */
  text: string;
  refused?: boolean;
  decision?: model.Decision;
}

export type Observe = (done: Done, world: World, project: Project) => void;

export function newProject(risk: model.Risk): Project {
  const root = project(flow2Files(ID, { risk, intent: INTENT, spec: SPEC_OK }));
  return { root, dir: join(root, 'openintend/changes', ID), now: countingClock(), edits: 0 };
}

/** A runner under which the first check fails and the rest pass. */
export function failingRunner(): Runner {
  let first = true;
  return (command, cwd, timeoutMs) => {
    const result = passingRunner(command, cwd, timeoutMs);
    if (!first) return result;
    first = false;
    return { ...result, status: 'failed', exitCode: 1, tail: 'generated failure' };
  };
}

const append = (p: Project, file: string, line: (n: number) => string) => appendFileSync(join(p.dir, file), `${line(++p.edits)}\n`);

function rewrite(p: Project, pattern: RegExp, replacement: string): void {
  const file = join(p.dir, 'change.yaml');
  const text = readFileSync(file, 'utf8');
  if (!pattern.test(text)) throw new Error(`change.yaml has no line matching ${pattern}`);
  writeFileSync(file, text.replace(pattern, replacement));
}

abstract class Step implements fc.Command<World, Project> {
  constructor(protected readonly observe: Observe) {}
  abstract readonly text: string;
  check(_world: Readonly<World>): boolean {
    return true;
  }
  abstract run(world: World, p: Project): void;
  toString(): string {
    return this.text;
  }
}

class Edit extends Step {
  constructor(
    observe: Observe,
    private readonly kind: Extract<StepKind, `edit ${string}`>,
  ) {
    super(observe);
  }
  get text() {
    return this.kind;
  }
  run(world: World, p: Project): void {
    switch (this.kind) {
      case 'edit intent':
        append(p, `intents/${CAPABILITY}/intent.md`, (n) => `Note ${n}.`);
        world.model = model.editIntent(world.model);
        break;
      case 'edit spec':
        append(p, `specs/${CAPABILITY}/spec.md`, (n) => `<!-- note ${n} -->`);
        world.model = model.editSpec(world.model);
        break;
      case 'edit design':
        append(p, 'design.md', (n) => `Note ${n}.`);
        world.model = model.editOther(world.model);
        break;
      case 'edit tasks':
        append(p, 'tasks.md', (n) => `${n}. more`);
        world.model = model.editOther(world.model);
        break;
      case 'edit progress':
        append(p, 'progress.md', (n) => `- ${n}. done`);
        world.model = model.editOther(world.model);
        break;
    }
    this.observe({ kind: this.kind, text: this.text }, world, p);
  }
}

class SetRisk extends Step {
  constructor(
    observe: Observe,
    private readonly risk: model.Risk,
  ) {
    super(observe);
  }
  get text() {
    return `set risk to ${this.risk}`;
  }
  run(world: World, p: Project): void {
    rewrite(p, /^risk: .*$/m, `risk: ${this.risk}`);
    world.model = model.setRisk(world.model, this.risk);
    this.observe({ kind: 'set risk', text: this.text }, world, p);
  }
}

/** Sets the risk to the one the last approval covered: the approved content again. */
class RestoreRisk extends Step {
  readonly text = 'set risk to the risk that was approved';
  check(world: Readonly<World>): boolean {
    return world.model.approval !== null && world.model.approval.risk !== world.model.risk;
  }
  run(world: World, p: Project): void {
    const risk = world.model.approval!.risk;
    rewrite(p, /^risk: .*$/m, `risk: ${risk}`);
    world.model = model.setRisk(world.model, risk);
    this.observe({ kind: 'set risk', text: this.text }, world, p);
  }
}

class SetImplementer extends Step {
  readonly text = 'set the implementer and a performer';
  run(world: World, p: Project): void {
    const who = `agent:other${++p.edits}`;
    rewrite(p, /^implementer: .*$/m, `implementer: ${who}`);
    rewrite(p, /^( +)implement: .*$/m, `$1implement: ${who}`);
    world.model = model.editOther(world.model);
    this.observe({ kind: 'set implementer', text: this.text }, world, p);
  }
}

class Approve extends Step {
  readonly text = 'approve';
  run(world: World, p: Project): void {
    approveIntentAs(p.root, ID, undefined, p.now());
    world.model = model.approve(world.model);
    this.observe({ kind: 'approve', text: this.text }, world, p);
  }
}

class Verify extends Step {
  constructor(
    observe: Observe,
    private readonly passes: boolean,
  ) {
    super(observe);
  }
  get text() {
    return this.passes ? 'verify (every check passes)' : 'verify (a check fails)';
  }
  run(world: World, p: Project): void {
    const result = runVerify({ cwd: p.root, change: ID, now: p.now(), runner: this.passes ? passingRunner : failingRunner() });
    const expected = this.passes ? 0 : 1;
    if (result.exitCode !== expected) {
      throw new Error(`${this.text}: exit ${result.exitCode}, expected ${expected}: ${result.stderr || result.stdout}`);
    }
    world.model = model.verify(world.model, this.passes);
    this.observe({ kind: 'verify', text: this.text }, world, p);
  }
}

class Decide extends Step {
  constructor(
    observe: Observe,
    private readonly decision: model.Decision,
  ) {
    super(observe);
  }
  get text() {
    return `review: ${this.decision}`;
  }
  run(world: World, p: Project): void {
    let refused = false;
    let why = '';
    try {
      decideAs(p.root, ID, this.decision, undefined, p.now());
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      refused = true;
      why = error.message;
    }
    const expected = model.decide(world.model, this.decision);
    if (refused !== expected.refused) {
      throw new Error(
        refused
          ? `${this.text} was refused (${why}); the model says it is recorded`
          : `${this.text} was recorded; the model says it is refused`,
      );
    }
    world.model = expected.model;
    this.observe({ kind: 'decide', text: this.text, refused, decision: this.decision }, world, p);
  }
}

/**
 * The steps of the gates, weighted so that a sequence often gets as far as a review:
 * approvals, passing runs and accepting decisions are more common than the rest.
 */
export function gateSteps(observe: Observe): fc.Arbitrary<fc.Command<World, Project>>[] {
  const one = (step: Step) => fc.constant<fc.Command<World, Project>>(step);
  const edits = (['edit intent', 'edit spec', 'edit design', 'edit tasks', 'edit progress'] as const).map((kind) =>
    one(new Edit(observe, kind)),
  );
  const approve = one(new Approve(observe));
  const passes = one(new Verify(observe, true));
  const accept = one(new Decide(observe, 'accept'));
  const reopen = one(new Decide(observe, 'reopen'));
  // High twice: a review is only recorded at high risk.
  const setRisk = fc.constantFrom<model.Risk>('high', 'high', 'standard', 'low').map((risk) => new SetRisk(observe, risk));
  return [
    ...edits,
    setRisk,
    setRisk,
    one(new RestoreRisk(observe)),
    one(new SetImplementer(observe)),
    approve,
    approve,
    approve,
    passes,
    passes,
    passes,
    one(new Verify(observe, false)),
    accept,
    accept,
    fc.constantFrom<model.Decision>('accept-deviation', 'correct').map((d) => new Decide(observe, d)),
    reopen,
    reopen,
  ];
}

/**
 * How far a change has come when the generated steps begin. Random steps alone seldom
 * get an approval, a passing run and a review in a row, so some sequences start there.
 */
export const STARTS = ['new', 'approved', 'verified', 'accepted', 'risk restored', 'reopened'] as const;
export type Start = (typeof STARTS)[number];

/**
 * The steps that bring a new change at `risk` to a start; they run and are compared
 * like any other. Two starts walk a path that random steps find too seldom for a run
 * of sixty sequences to rely on:
 * - `risk restored`: approved, the risk changed and set back, so the intent gate
 *   closes and opens again without a new approval;
 * - `reopened`: at high risk, approved, verified and reopened by a review, then one
 *   step the approval does not cover, with the intent gate still closed.
 */
export function startSteps(start: Start, observe: Observe, risk: model.Risk): fc.Command<World, Project>[] {
  if (start === 'risk restored') {
    const other: model.Risk = risk === 'standard' ? 'low' : 'standard';
    return [new Approve(observe), new SetRisk(observe, other), new RestoreRisk(observe)];
  }
  if (start === 'reopened') {
    return [
      ...(risk === 'high' ? [] : [new SetRisk(observe, 'high')]),
      new Approve(observe),
      new Verify(observe, true),
      new Decide(observe, 'reopen'),
      new Edit(observe, 'edit progress'),
    ];
  }
  const all = [new Approve(observe), new Verify(observe, true), new Decide(observe, 'accept')];
  return all.slice(0, STARTS.indexOf(start));
}

/** A sequence as the steps that ran, one per line. */
export const showSteps = (risk: model.Risk, start: readonly { toString(): string }[], commands: unknown): string =>
  [
    `a new change at risk ${risk}`,
    ...start.map(String),
    // fast-check adds a replay path in a comment after the last step.
    ...String(commands)
      .replace(/ \/\*replayPath=.*$/, '')
      .split(',')
      .filter((step) => step !== ''),
  ].join('\n');
