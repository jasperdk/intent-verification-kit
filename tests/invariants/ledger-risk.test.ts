import { rmSync } from 'node:fs';
import fc from 'fast-check';
import { test } from 'vitest';
import * as model from './support/model.js';
import { checkInvariant } from './support/run.js';
import {
  archiveSteps,
  type Done,
  finishSteps,
  ledgerLines,
  newProject,
  oneOfEach,
  openSecond,
  type Project,
  showSteps,
  type StepKind,
  storedRisk,
  type World,
} from './support/steps.js';

const ORDER = ['low', 'standard', 'high'];

// ledger-grows: after every step the ledger starts with what it held before the step;
//   it gains exactly one line on a successful archive and none on any other step.
// risk-never-falls: the risk a capability is stored with is never lower than it was,
//   and after an archive it is the higher of what was stored and the change's risk,
//   unless the archived change held an approved risk statement: then it is the stated risk.
// The first change of every case begins with one step of each kind, so the steps the
// run reports per kind do not depend on what was generated.
test('across two changes on one capability the ledger only grows and the stored risk never falls', () => {
  const steps: Record<StepKind, number> = {
    'edit intent': 0,
    'edit spec': 0,
    'edit design': 0,
    'edit tasks': 0,
    'set check': 0,
    'edit progress': 0,
    'set risk': 0,
    'set implementer': 0,
    approve: 0,
    verify: 0,
    decide: 0,
    archive: 0,
  };
  const reach = {
    'second change archived': 0,
    'archive refused': 0,
    'stored risk rose with the second change': 0,
    'stored risk stayed above the risk of the second change': 0,
    'stored risk set by a statement': 0,
    'a step other than an archive left the ledger alone': 0,
  };

  /** The ledger and the stored risk as they were before the step that just ran. */
  let ledger: string[] = [];
  let stored: string | null = null;

  const observe = (done: Done, world: World, p: Project) => {
    steps[done.kind] += 1;
    const m = world.model;
    const now = ledgerLines(p);
    if (ledger.some((line, i) => now[i] !== line)) throw new Error(`after "${done.text}" an earlier ledger line changed or is gone`);
    const gained = now.length - ledger.length;
    const expected = done.outcome === 'archived' ? 1 : 0;
    if (gained !== expected) throw new Error(`after "${done.text}" the ledger gained ${gained} line(s); the rules say ${expected}`);
    if (now.length !== m.ledgerLines) throw new Error(`after "${done.text}" the ledger has ${now.length} line(s); the rules say ${m.ledgerLines}`);

    const risk = storedRisk(p);
    if (risk !== m.stored) throw new Error(`after "${done.text}" the stored risk is ${risk}; the rules say ${m.stored}`);
    const stated = done.outcome === 'archived' && m.stated !== null;
    if (stated && risk !== m.stated) throw new Error(`after "${done.text}" the stored risk is ${risk}; the statement says ${m.stated}`);
    if (!stated && stored !== null && (risk === null || ORDER.indexOf(risk) < ORDER.indexOf(stored))) {
      throw new Error(`after "${done.text}" the stored risk fell from ${stored} to ${risk}`);
    }

    if (done.kind === 'archive' && done.outcome !== 'archived') reach['archive refused'] += 1;
    if (done.kind !== 'archive') reach['a step other than an archive left the ledger alone'] += 1;
    if (done.outcome === 'archived' && p.id !== 'f') {
      reach['second change archived'] += 1;
      if (m.stated !== null) reach['stored risk set by a statement'] += 1;
      else if (stored !== null && ORDER.indexOf(risk!) > ORDER.indexOf(stored)) reach['stored risk rose with the second change'] += 1;
      if (ORDER.indexOf(risk!) > ORDER.indexOf(m.risk)) reach['stored risk stayed above the risk of the second change'] += 1;
    }
    ledger = now;
    stored = risk;
  };

  /** Runs the generated steps on a change and then, unless they archived it, the steps that do. */
  const through = (world: World, p: Project, commands: Iterable<fc.Command<World, Project>>) => {
    fc.modelRun(() => ({ model: world, real: p }), commands);
    for (const step of finishSteps(observe)) if (step.check(world)) step.run(world, p);
    if (!world.model.archived) throw new Error(`change ${p.id} is not archived after approve, verify, accept and archive`);
  };

  const risk = fc.constantFrom<model.Risk>('low', 'standard', 'high');
  const commands = () => fc.commands(archiveSteps(observe), { maxCommands: 10 });
  // A statement on the second change, about one case in three; its risk is taken no higher than what is stored.
  const statement = fc.option(risk, { freq: 2 });
  const property = fc.property(risk, risk, statement, commands(), commands(), (firstRisk, secondRisk, to, first, second) => {
    const p = newProject(firstRisk);
    ledger = [];
    stored = null;
    try {
      const world: World = { model: model.start(firstRisk) };
      for (const step of oneOfEach(observe, firstRisk)) step.run(world, p);
      through(world, p, first);
      const from = world.model.stored!;
      const stated = to !== null && ORDER.indexOf(to) <= ORDER.indexOf(from) ? to : null;
      const next: World = { model: model.start(secondRisk, from, world.model.ledgerLines, true, stated) };
      through(next, openSecond(p, secondRisk, stated === null ? undefined : { from, to: stated }), second);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  });

  checkInvariant('ledger-grows', property, {
    runs: 40,
    steps,
    reach,
    show: ([firstRisk, secondRisk, to, first, second]) =>
      [showSteps(firstRisk, oneOfEach(observe, firstRisk), first), '(then approve, verify, accept and archive, where still needed)', showSteps(secondRisk, [], second).replace('a new change', `a second change on the capability${to === null ? '' : `, stating ${to} if that is no higher than stored`}`), '(then the same)'].join('\n'),
  });
}, 120_000);
