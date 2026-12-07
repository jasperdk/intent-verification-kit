import { rmSync } from 'node:fs';
import fc from 'fast-check';
import { test } from 'vitest';
import * as model from './support/model.js';
import { checkInvariant } from './support/run.js';
import {
  ARCHIVE_STARTS,
  archiveSteps,
  type Done,
  newProject,
  type Project,
  sameGates,
  showSteps,
  STARTS,
  starts,
  startSteps,
  type StepKind,
  walkEveryKind,
  type World,
} from './support/steps.js';

// archive-only-verified: archive exits 0 exactly when the intent gate is open, the review
//   gate is open and either the last run passed on the files as they are, in which case
//   it runs no check, or the checks pass when archive runs them; what it publishes is
//   the intent that was approved and the spec those checks ran on.
// refused-archive-publishes-nothing: an archive refused at a gate changes no file; one
//   refused by a failing check changes only verify.yaml and fidelity.md of the change.
// The archive step in support/steps.ts makes both comparisons; this test generates the
// sequences and holds that every outcome was reached.
test('archive succeeds exactly when the rules say so, and a refusal publishes nothing', () => {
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
    archived: 0,
    'archived at high risk': 0,
    'archived on the last run, no check run again': 0,
    'archived on the last run although a check would fail now': 0,
    'archived on the checks archive ran, after an edit': 0,
    'refused at a gate': 0,
    'refused at the review gate alone': 0,
    'refused by a failing check': 0,
    'refused with passing checks after an earlier passing run': 0,
  };

  const observe = (done: Done, world: World, p: Project) => {
    steps[done.kind] += 1;
    const m = world.model;
    if (!m.archived) sameGates(done, world, p);
    if (done.kind !== 'archive') return;
    if (done.outcome === 'archived') {
      reach.archived += 1;
      if (m.stored === 'high') reach['archived at high risk'] += 1;
      if (done.reused) reach['archived on the last run, no check run again'] += 1;
      if (done.reused && done.text.includes('fails')) reach['archived on the last run although a check would fail now'] += 1;
      if (!done.reused) reach['archived on the checks archive ran, after an edit'] += 1;
    }
    if (done.outcome === 'refused-check') reach['refused by a failing check'] += 1;
    if (done.outcome === 'refused-gate') {
      reach['refused at a gate'] += 1;
      if (model.intentOpen(m)) reach['refused at the review gate alone'] += 1;
      if (m.run?.passed && done.text.includes('passes')) reach['refused with passing checks after an earlier passing run'] += 1;
    }
  };

  // Every start once, at high risk where each of them exists, before the generated
  // sequences: the generator picks a start at random, and sixty picks can miss one, so
  // what a run must reach would otherwise depend on the seed. These steps are compared
  // with the model like the generated ones.
  const everyStart = [...STARTS, ...ARCHIVE_STARTS];
  for (const from of everyStart) {
    const p = newProject('high');
    const world: World = { model: model.start('high') };
    try {
      for (const step of startSteps('high', from, observe)) step.run(world, p);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  }

  const commands = fc.commands(archiveSteps(observe), { maxCommands: 20 });
  const property = fc.property(starts(everyStart), commands, ([startRisk, from], commands) => {
    const p = newProject(startRisk);
    const world: World = { model: model.start(startRisk) };
    try {
      for (const step of startSteps(startRisk, from, observe)) step.run(world, p);
      fc.modelRun(() => ({ model: world, real: p }), commands);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  });

  walkEveryKind(observe, { archive: true });
  checkInvariant('archive-only-verified', property, {
    runs: 60,
    steps,
    reach,
    show: ([[startRisk, from], commands]) => showSteps(startRisk, startSteps(startRisk, from, observe), commands),
  });
}, 120_000);
