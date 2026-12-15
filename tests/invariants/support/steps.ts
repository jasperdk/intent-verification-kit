import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { Refusal } from '../../../src/change/approvals.js';
import { flowGates } from '../../../src/change/gates.js';
import { changeHashes } from '../../../src/change/hashes.js';
import { loadChange } from '../../../src/change/load.js';
import { runArchive } from '../../../src/commands/archive.js';
import { runVerify } from '../../../src/commands/verify.js';
import { README_PATH, renderReadme } from '../../../src/readme/render.js';
import { readRuns } from '../../../src/verify/record.js';
import type { Runner } from '../../../src/verify/run.js';
import { approveIntentAs } from '../../helpers/cli.js';
import { flow2Files, INTENT_OK, project, snapshot, SPEC_OK, SPEC_UNCHECKED, write } from '../../helpers/project.js';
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
  /** The change the steps act on. */
  id: string;
  dir: string;
  /** The intent as it was when it was last approved. */
  approvedIntent: string | null;
  now: () => Date;
  edits: number;
}

export type StepKind =
  | 'edit intent'
  | 'edit spec'
  | 'set check'
  | 'other archive'
  | 'edit design'
  | 'edit tasks'
  | 'edit progress'
  | 'set risk'
  | 'set implementer'
  | 'approve'
  | 'verify'
  | 'decide'
  | 'archive';

/** What a step tells the test: its kind and, for a decision, whether it was refused. */
export interface Done {
  kind: StepKind;
  /** The step as a person would say it. */
  text: string;
  refused?: boolean;
  decision?: model.Decision;
  /** For an archive: what came of it. */
  outcome?: model.ArchiveOutcome;
  /** For an archive: whether the rules let it publish on the last run without running a check. */
  reused?: boolean;
}

export type Observe = (done: Done, world: World, project: Project) => void;

export function newProject(risk: model.Risk): Project {
  const root = project(flow2Files(ID, { risk, intent: INTENT, spec: SPEC_UNCHECKED }));
  return { root, id: ID, dir: join(root, 'ivk/changes', ID), approvedIntent: null, now: countingClock(), edits: 0 };
}

/** A capability the change only touches, for the steps in which another change was archived on it. */
const ELSEWHERE = 'other';

/** `newProject` with a change that also touches a capability it holds no file for. */
export function newProjectWithOther(risk: model.Risk): Project {
  const root = project({
    ...flow2Files(ID, { risk, intent: INTENT, spec: SPEC_UNCHECKED, extra: `capabilities: [${ELSEWHERE}]\n` }),
    [`ivk/intents/${ELSEWHERE}/intent.md`]: INTENT,
    [`ivk/intents/${ELSEWHERE}/spec.md`]: SPEC_OK,
    [`ivk/intents/${ELSEWHERE}/capability.yaml`]: 'risk: low\n',
  });
  return { root, id: ID, dir: join(root, 'ivk/changes', ID), approvedIntent: null, now: countingClock(), edits: 0 };
}

/**
 * A second change on the same capability, in the project of the first, with a complete intent
 * and spec; with `stated`, a risk statement from the stored risk `from` to it, in its change.yaml.
 */
export function openSecond(first: Project, risk: model.Risk, stated?: { from: model.Risk; to: model.Risk }): Project {
  const id = 'g';
  const extra =
    stated === undefined
      ? ''
      : `risk_statements:\n  - capability: ${CAPABILITY}\n    from: ${stated.from}\n    to: ${stated.to}\n    reason: "generated"\n`;
  write(first.root, flow2Files(id, { risk, intent: INTENT, spec: SPEC_UNCHECKED, extra }));
  return { ...first, id, dir: join(first.root, 'ivk/changes', id), approvedIntent: null };
}

const LEDGER = 'ivk/ledger.jsonl';
const CANONICAL = `ivk/intents/${CAPABILITY}`;

/** The gates of the project's change, as open or closed. */
export function gatesOf(p: Project): { intent: boolean; review: boolean; archive: boolean } {
  const change = loadChange(p.root, p.id);
  const g = flowGates(change, changeHashes(change), readRuns(change.dir));
  return { intent: g.intent.open, review: g.accept.open, archive: g.archive.open };
}

/** Throws unless the gates of the project's change are as the model says. */
export function sameGates(done: Done, world: World, p: Project): void {
  const expected = model.gates(world.model);
  const actual = gatesOf(p);
  for (const gate of ['intent', 'review', 'archive'] as const) {
    if (actual[gate] !== expected[gate]) {
      throw new Error(
        `after "${done.text}" the ${gate} gate is ${actual[gate] ? 'open' : 'closed'}; ` +
          `the rules say ${expected[gate] ? 'open' : 'closed'}`,
      );
    }
  }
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
  /** An archived change takes no further step. */
  check(world: Readonly<World>): boolean {
    return !world.model.archived;
  }
  abstract run(world: World, p: Project): void;
  toString(): string {
    return this.text;
  }
}

export class Edit extends Step {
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
        world.model = model.editFile(world.model);
        break;
      case 'edit tasks':
        append(p, 'tasks.md', (n) => `${n}. more`);
        world.model = model.editFile(world.model);
        break;
      case 'edit progress':
        append(p, 'progress.md', (n) => `- ${n}. done`);
        world.model = model.editFile(world.model);
        break;
    }
    this.observe({ kind: this.kind, text: this.text }, world, p);
  }
}

export class SetRisk extends Step {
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
    return !world.model.archived && world.model.approval !== null && world.model.approval.risk !== world.model.risk;
  }
  run(world: World, p: Project): void {
    const risk = world.model.approval!.risk;
    rewrite(p, /^risk: .*$/m, `risk: ${risk}`);
    world.model = model.setRisk(world.model, risk);
    this.observe({ kind: 'set risk', text: this.text }, world, p);
  }
}

export class SetImplementer extends Step {
  readonly text = 'set the implementer and a performer';
  run(world: World, p: Project): void {
    const who = `agent:other${++p.edits}`;
    rewrite(p, /^implementer: .*$/m, `implementer: ${who}`);
    rewrite(p, /^( +)implement: .*$/m, `$1implement: ${who}`);
    world.model = model.editOther(world.model);
    this.observe({ kind: 'set implementer', text: this.text }, world, p);
  }
}

export class Approve extends Step {
  readonly text = 'approve';
  run(world: World, p: Project): void {
    approveIntentAs(p.root, p.id, undefined, p.now());
    p.approvedIntent = readFileSync(join(p.dir, `intents/${CAPABILITY}/intent.md`), 'utf8');
    world.model = model.approve(world.model);
    this.observe({ kind: 'approve', text: this.text }, world, p);
  }
}

export class Verify extends Step {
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
    const result = runVerify({ cwd: p.root, change: p.id, now: p.now(), runner: this.passes ? passingRunner : failingRunner() });
    const expected = this.passes ? 0 : 1;
    if (result.exitCode !== expected) {
      throw new Error(`${this.text}: exit ${result.exitCode}, expected ${expected}: ${result.stderr || result.stdout}`);
    }
    world.model = model.verify(world.model, this.passes);
    this.observe({ kind: 'verify', text: this.text }, world, p);
  }
}

const CHECKED_LINE = '- CHECK: `check-a`';
const UNCHECKED_LINE = '- CHECK: none (by hand)';

/** Give the constraint of the spec a check, or declare it unchecked. */
class SetCheck extends Step {
  constructor(
    observe: Observe,
    private readonly checked: boolean,
  ) {
    super(observe);
  }
  get text() {
    return this.checked ? 'give the constraint a check' : 'declare the constraint unchecked';
  }
  run(world: World, p: Project): void {
    const file = join(p.dir, `specs/${CAPABILITY}/spec.md`);
    const text = readFileSync(file, 'utf8');
    const [from, to] = this.checked ? [UNCHECKED_LINE, CHECKED_LINE] : [CHECKED_LINE, UNCHECKED_LINE];
    if (!text.includes(from) && !text.includes(to)) throw new Error('the spec has no constraint check line');
    writeFileSync(file, text.replace(from, to));
    world.model = model.setChecked(world.model, this.checked);
    this.observe({ kind: 'set check', text: this.text }, world, p);
  }
}

/** What the archive of another change leaves in a capability this change only touches. */
export class OtherArchive extends Step {
  constructor(
    observe: Observe,
    private readonly what: 'text' | 'unchecked' | 'checked',
  ) {
    super(observe);
  }
  get text() {
    return { text: 'another archive rewords a criterion elsewhere', unchecked: 'another archive leaves a row unchecked elsewhere, in new words', checked: 'another archive gives the row elsewhere a check' }[this.what];
  }
  run(world: World, p: Project): void {
    const file = join(p.root, `ivk/intents/${ELSEWHERE}/spec.md`);
    const before = readFileSync(file, 'utf8');
    const n = ++p.edits;
    const row = /- CHECK: (?:`check-a`|none \(.*\))/;
    const after =
      this.what === 'text'
        ? before.replace(/^It SHALL work.*$/m, `It SHALL work as in ${n}.`)
        : before.replace(row, this.what === 'unchecked' ? `- CHECK: none (reason ${n})` : CHECKED_LINE);
    writeFileSync(file, after);
    world.model = model.elsewhere(world.model, this.what);
    this.observe({ kind: 'other archive', text: this.text }, world, p);
  }
}

/** The steps of other archives, for a project of `newProjectWithOther`. */
export function otherArchiveSteps(observe: Observe): fc.Arbitrary<fc.Command<World, Project>>[] {
  return (['text', 'text', 'unchecked', 'checked'] as const).map((what) => fc.constant<fc.Command<World, Project>>(new OtherArchive(observe, what)));
}

/** An accepted change through every kind of other archive: what leaves its acceptance, what ends it, and the answer again. */
export function walkOtherArchives(observe: Observe): void {
  const p = newProjectWithOther('high');
  const world: World = { model: model.start('high') };
  const accepted = [new Verify(observe, true), new Decide(observe, 'accepting')];
  const steps: Step[] = [
    new Approve(observe),
    ...accepted,
    new OtherArchive(observe, 'text'),
    new Verify(observe, true),
    new OtherArchive(observe, 'unchecked'),
    ...accepted,
    new OtherArchive(observe, 'text'),
    new OtherArchive(observe, 'unchecked'),
    ...accepted,
    new OtherArchive(observe, 'checked'),
  ];
  try {
    for (const step of steps) step.run(world, p);
  } finally {
    rmSync(p.root, { recursive: true, force: true });
  }
}

/** `accepting`: the accepting decision the rules allow, `accept-with-gaps` while a row is unchecked. */
type Asked = model.Decision | 'accepting';

export class Decide extends Step {
  constructor(
    observe: Observe,
    private readonly asked: Asked,
  ) {
    super(observe);
  }
  get text() {
    return `review: ${this.asked}`;
  }
  run(world: World, p: Project): void {
    const decision: model.Decision =
      this.asked === 'accepting' ? (model.anyUnchecked(world.model) ? 'accept-with-gaps' : 'accept') : this.asked;
    let refused = false;
    let why = '';
    try {
      decideAs(p.root, p.id, decision, undefined, p.now());
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      refused = true;
      why = error.message;
    }
    const expected = model.decide(world.model, decision);
    if (refused !== expected.refused) {
      throw new Error(
        refused
          ? `${this.text} was refused (${why}); the model says it is recorded`
          : `${this.text} was recorded; the model says it is refused`,
      );
    }
    world.model = expected.model;
    this.observe({ kind: 'decide', text: this.text, refused, decision }, world, p);
  }
}

const differing = (before: Record<string, string>, after: Record<string, string>): string[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]).sort();

const lines = (text: string | undefined): string[] => (text ?? '').split('\n').filter((line) => line !== '');

/**
 * Archive, with checks that pass or with one that fails. The exit code must be what
 * the model says, and the files must be what the outcome allows: everything as it was
 * after a refusal at a gate, only the recorded run after a failing check, and after a
 * success the approved intent and the verified spec published, the change moved to the
 * archive and one more ledger line.
 */
class Archive extends Step {
  constructor(
    observe: Observe,
    private readonly passes: boolean,
  ) {
    super(observe);
  }
  get text() {
    return this.passes ? 'archive (every check passes)' : 'archive (a check fails)';
  }
  run(world: World, p: Project): void {
    const fail = (message: string): never => {
      throw new Error(`${this.text}: ${message}`);
    };
    const before = snapshot(p.root);
    const result = runArchive({ cwd: p.root, change: p.id, now: p.now(), runner: this.passes ? passingRunner : failingRunner() });
    const after = snapshot(p.root);
    const { model: expected, outcome } = model.archive(world.model, this.passes);
    const reused = outcome === 'archived' && model.reusable(world.model);

    const exit = outcome === 'archived' ? 0 : 1;
    if (result.exitCode !== exit) {
      fail(`exit ${result.exitCode}; the rules say ${exit} (${outcome}): ${result.stderr || result.stdout}`);
    }
    const changed = differing(before, after);
    const own = `ivk/changes/${p.id}/`;
    if (outcome === 'refused-gate' && changed.length > 0) fail(`refused at a gate, yet changed ${changed.join(', ')}`);
    if (outcome === 'refused-check') {
      const others = changed.filter((path) => path !== `${own}verify.yaml` && path !== `${own}fidelity.md`);
      if (others.length > 0) fail(`refused by a failing check, yet changed ${others.join(', ')}`);
      if (!changed.includes(`${own}verify.yaml`)) fail('refused by a failing check without recording the run');
    }
    if (outcome === 'archived') {
      // A reused run: no check ran, so no run was recorded; otherwise archive recorded its own.
      const ranBefore = (before[`${own}verify.yaml`] ?? '').split('\n').filter((line) => /^ +- n: /.test(line)).length;
      const archived = Object.keys(after).find((path) => path.startsWith('ivk/changes/archive/') && path.endsWith(`-${p.id}/verify.yaml`));
      const ranAfter = (archived === undefined ? '' : after[archived]).split('\n').filter((line) => /^ +- n: /.test(line)).length;
      if (ranAfter !== ranBefore + (reused ? 0 : 1)) {
        fail(`${ranBefore} run(s) before and ${ranAfter} after; the rules say archive ${reused ? 'reuses the last run' : 'runs the checks'}`);
      }
      if (p.approvedIntent === null) fail('archived a change that was never approved');
      if (after[`${CANONICAL}/intent.md`] !== p.approvedIntent) fail('the published intent is not the intent that was approved');
      if (after[`${CANONICAL}/intent.md`] !== before[`${own}intents/${CAPABILITY}/intent.md`]) {
        fail('the published intent is not the intent of the change');
      }
      if (after[`${CANONICAL}/spec.md`] !== before[`${own}specs/${CAPABILITY}/spec.md`]) {
        fail('the published spec is not the spec the checks ran on');
      }
      if (after[`${CANONICAL}/capability.yaml`] !== `risk: ${expected.stored}\n`) {
        fail(`capability.yaml is ${JSON.stringify(after[`${CANONICAL}/capability.yaml`])}; the rules say risk ${expected.stored}`);
      }
      if (Object.keys(after).some((path) => path.startsWith(own))) fail('the change folder is still among the open changes');
      const was = lines(before[LEDGER]);
      const now = lines(after[LEDGER]);
      if (now.length !== was.length + 1 || was.some((line, i) => now[i] !== line)) {
        fail(`the ledger went from ${was.length} to ${now.length} lines, or an earlier line changed`);
      }
      // The project README (project-readme) is rewritten too, to exactly what the tool writes from the files the archive left.
      if (changed.includes(README_PATH) && after[README_PATH] !== renderReadme(p.root)) fail(`${README_PATH} is not what the canonical files give`);
      const outside = changed.filter(
        (path) =>
          !path.startsWith(own) && !path.startsWith(`${CANONICAL}/`) && !path.startsWith('ivk/changes/archive/') && path !== LEDGER && path !== README_PATH,
      );
      if (outside.length > 0) fail(`archived, and also changed ${outside.join(', ')}`);
    }
    world.model = expected;
    this.observe({ kind: 'archive', text: this.text, outcome, reused }, world, p);
  }
}

/** The steps of the gates and, more often with passing checks than failing, an archive. */
export function archiveSteps(observe: Observe): fc.Arbitrary<fc.Command<World, Project>>[] {
  const passes = fc.constant<fc.Command<World, Project>>(new Archive(observe, true));
  const fails = fc.constant<fc.Command<World, Project>>(new Archive(observe, false));
  return [...gateSteps(observe), passes, passes, passes, fails, fails];
}

/**
 * The steps that archive a change from wherever a sequence left it: approve, verify,
 * accept (refused below high risk, where nobody is asked) and archive.
 */
export function finishSteps(observe: Observe): fc.Command<World, Project>[] {
  return [new Approve(observe), new Verify(observe, true), new Decide(observe, 'accepting'), new Archive(observe, true)];
}

/**
 * One step of every kind, none of which archives the change: the edits, the risk set
 * to what it is, approve, verify, accept (refused below high risk) and an archive with
 * a failing check. The edit to the design comes after the run, so that the archive
 * cannot reuse it and runs the failing check. A test that reports its steps per kind
 * runs these in every case, so that no kind depends on what was generated.
 */
export function oneOfEach(observe: Observe, risk: model.Risk): fc.Command<World, Project>[] {
  return [
    ...(['edit intent', 'edit spec', 'edit tasks', 'edit progress'] as const).map((kind) => new Edit(observe, kind)),
    new SetRisk(observe, risk),
    new SetImplementer(observe),
    new SetCheck(observe, false),
    new Approve(observe),
    new Verify(observe, true),
    new Decide(observe, 'accepting'),
    new Edit(observe, 'edit design'),
    new Archive(observe, false),
  ];
}

/** What a file holds, or undefined when it is not there. Read after every step, so it reads the one file. */
const textOf = (path: string): string | undefined => (existsSync(path) ? readFileSync(path, 'utf8') : undefined);

/**
 * One change taken through every kind of step, in a project of its own: each edit, the
 * implementer, the risk raised to high, an approval, a passing run, an accepting review
 * and, where the test has an archive step, the archive. The gate and archive sequence
 * tests run it once before their generated sequences and compare it like them, so that
 * every kind of step has run whatever the seed; generated steps alone leave a kind out
 * about once in eighty runs. The ledger test runs `oneOfEach` in every case instead.
 */
export function walkEveryKind(observe: Observe, options: { archive: boolean }): void {
  const p = newProject('standard');
  const world: World = { model: model.start('standard') };
  const steps: Step[] = [
    ...(['edit intent', 'edit spec', 'edit design', 'edit tasks', 'edit progress'] as const).map((kind) => new Edit(observe, kind)),
    new SetImplementer(observe),
    new SetRisk(observe, 'high'),
    new Approve(observe),
    // With every row checked nobody is asked at high risk; unchecked again, the review is.
    new SetCheck(observe, true),
    new SetCheck(observe, false),
    new Verify(observe, true),
    new Decide(observe, 'accepting'),
    ...(options.archive ? [new Archive(observe, true)] : []),
  ];
  try {
    for (const step of steps) step.run(world, p);
  } finally {
    rmSync(p.root, { recursive: true, force: true });
  }
}

/** What the project's ledger holds, line by line. */
export const ledgerLines = (p: Project): string[] => lines(textOf(join(p.root, LEDGER)));

/** The risk the capability is stored with, as its `capability.yaml` says, or null before the first archive. */
export function storedRisk(p: Project): string | null {
  const text = textOf(join(p.root, CANONICAL, 'capability.yaml'));
  return text === undefined ? null : text.replace(/^risk: /, '').trim();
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
  const accept = one(new Decide(observe, 'accepting'));
  const restoreRisk = one(new RestoreRisk(observe));
  const reopen = one(new Decide(observe, 'revise-intent'));
  // High twice: a review is only recorded at high risk.
  const setRisk = fc.constantFrom<model.Risk>('high', 'high', 'standard', 'low').map((risk) => new SetRisk(observe, risk));
  return [
    ...edits,
    setRisk,
    setRisk,
    setRisk,
    restoreRisk,
    restoreRisk,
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
    fc.constantFrom<model.Decision>('accept', 'accept-with-gaps', 'fix').map((d) => new Decide(observe, d)),
    // The spec decides whether a review is asked at all: a checked constraint, or one declared unchecked.
    one(new SetCheck(observe, true)),
    one(new SetCheck(observe, false)),
    reopen,
    reopen,
  ];
}

/**
 * How far a change has come when the generated steps begin. Random steps alone seldom
 * get an approval, a passing run and a review in a row, and a run must reach what its
 * invariant is about every time, whatever the seed. So the generator picks a start, and
 * the steps that lead there run first and are compared like any other. The generated
 * steps follow from there.
 */
export const STARTS = ['new', 'approved', 'verified', 'accepted', 'reopened', 'risk restored'] as const;
export type Start = (typeof STARTS)[number] | (typeof ARCHIVE_STARTS)[number];

/**
 * Starts that end in an archive, for the tests about archiving: one that succeeds on
 * the accepted run, one that succeeds on that run although a check would fail now, one
 * that runs the checks because a file was edited after the run, one refused at the
 * review gate with the intent gate open and a passing run, and one refused because a
 * check fails when archive runs it.
 */
export const ARCHIVE_STARTS = [
  'archived',
  'archived on the last run although a check would fail',
  'archived after an edit, on the checks archive ran',
  'archive refused at the review gate',
  'archive refused by a check',
] as const;

/** Starts that only exist at high risk: nobody is asked for a review below it. */
const AT_HIGH: Start[] = ['accepted', 'reopened', ...ARCHIVE_STARTS];

/** A start and the risk the change begins at: high where the start needs a review, any risk otherwise. */
export function starts(from: readonly Start[] = STARTS): fc.Arbitrary<[model.Risk, Start]> {
  const anyRisk = fc.constantFrom<model.Risk>('high', 'high', 'standard', 'low');
  return fc.constantFrom(...from).chain((start) =>
    fc.tuple(AT_HIGH.includes(start) ? fc.constant<model.Risk>('high') : anyRisk, fc.constant(start)),
  );
}

/** The steps that bring a new change at a risk to a start. */
export function startSteps(risk: model.Risk, start: Start, observe: Observe): fc.Command<World, Project>[] {
  const approve = new Approve(observe);
  const verified = [approve, new Verify(observe, true)];
  const accepted = [...verified, new Decide(observe, 'accepting')];
  switch (start) {
    case 'new':
      return [];
    case 'approved':
      return [approve];
    case 'verified':
      return verified;
    case 'accepted':
      return accepted;
    case 'reopened':
      return [...verified, new Decide(observe, 'revise-intent'), new Edit(observe, 'edit design')];
    case 'risk restored':
      return [approve, new SetRisk(observe, risk === 'low' ? 'standard' : 'low'), new RestoreRisk(observe)];
    case 'archived':
      return [...accepted, new Archive(observe, true)];
    case 'archived on the last run although a check would fail':
      return [...accepted, new Archive(observe, false)];
    case 'archived after an edit, on the checks archive ran':
      return [...accepted, new Edit(observe, 'edit design'), new Archive(observe, true)];
    case 'archive refused at the review gate':
      return [...verified, new Archive(observe, true)];
    case 'archive refused by a check':
      // An edit after the accepted run: the run is of other files, so archive runs the checks.
      return [...accepted, new Edit(observe, 'edit design'), new Archive(observe, false)];
  }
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
