import { rmSync } from 'node:fs';
import fc from 'fast-check';
import { test } from 'vitest';
import * as model from './support/model.js';
import { checkInvariant } from './support/run.js';
import {
  type Done,
  gateSteps,
  gatesOf,
  newProjectWithOther,
  otherArchiveSteps,
  sameGates,
  type Project,
  showSteps,
  STARTS,
  starts,
  startSteps,
  type StepKind,
  walkEveryKind,
  walkOtherArchives,
  type World,
} from './support/steps.js';

const NOT_COVERED: StepKind[] = ['edit spec', 'edit design', 'edit tasks', 'edit progress', 'set implementer'];

// gate-sequences, in four parts.
// intent-gate-covers: the intent gate is open exactly when the risk and the intent are what
//   the last approval covered and that approval is later than every reopen.
// review-gate-follows: at high risk the review gate is open exactly when the intent gate is
//   open and either nobody needs to be asked (no row is unchecked and the last decision is not
//   a correct) or the last decision accepts and what it was made on stands; below high it is open.
// archive-gate-follows: the archive gate is open exactly when both earlier gates are open
//   and the last verify run passed on the intent and spec as they are.
// gate-order: no gate is open after a closed one, after every step.
test('the gates are open or closed as the rules say after every step of a generated sequence', () => {
  const steps: Record<Exclude<StepKind, 'archive'>, number> = {
    'edit intent': 0,
    'edit spec': 0,
    'edit design': 0,
    'edit tasks': 0,
    'set check': 0,
    'other archive': 0,
    'edit progress': 0,
    'set risk': 0,
    'set implementer': 0,
    approve: 0,
    verify: 0,
    decide: 0,
  };
  const count = (kind: StepKind) => {
    if (kind !== 'archive') steps[kind] += 1;
  };
  const reach = {
    'intent closed by an edit the approval covers': 0,
    'intent still open after an edit it does not cover': 0,
    'risk set back to the approved risk': 0,
    'review recorded': 0,
    'review refused': 0,
    'reopened': 0,
    'intent closed after a reopen': 0,
    'review gate open at high risk': 0,
    'review gate open at high risk with nobody asked': 0,
    'archive gate open': 0,
    'acceptance current after another archive': 0,
    'acceptance ended by another archive': 0,
  };

  /** Whether the intent gate was open before the step that just ran. */
  let wasOpen = false;
  /** Whether the review gate was open by an acceptance before the step that just ran. */
  let wasAccepted = false;

  const observe = (done: Done, world: World, p: Project) => {
    sameGates(done, world, p);
    const actual = gatesOf(p);
    if (actual.archive && !(actual.review && actual.intent)) throw new Error(`after "${done.text}" archive is open after a closed gate`);
    if (model.effectiveRisk(world.model) === 'high' && actual.review && !actual.intent) {
      throw new Error(`after "${done.text}" review is open at high risk while intent is closed`);
    }

    count(done.kind);
    const m = world.model;
    if (wasOpen && !actual.intent && (done.kind === 'edit intent' || done.kind === 'set risk')) {
      reach['intent closed by an edit the approval covers'] += 1;
    }
    if (wasOpen && actual.intent && NOT_COVERED.includes(done.kind)) reach['intent still open after an edit it does not cover'] += 1;
    if (!wasOpen && actual.intent && done.kind === 'set risk') reach['risk set back to the approved risk'] += 1;
    if (done.kind === 'decide') reach[done.refused ? 'review refused' : 'review recorded'] += 1;
    if (done.kind === 'decide' && !done.refused && done.decision === 'revise-intent') reach['reopened'] += 1;
    if (m.reopenAt !== null && !actual.intent && m.approval !== null && m.approval.at < m.reopenAt && done.kind !== 'decide') {
      reach['intent closed after a reopen'] += 1;
    }
    if (model.effectiveRisk(m) === 'high' && actual.review) reach['review gate open at high risk'] += 1;
    if (model.effectiveRisk(m) === 'high' && actual.review && !model.reviewNeeded(m)) {
      reach['review gate open at high risk with nobody asked'] += 1;
    }
    if (actual.archive) reach['archive gate open'] += 1;
    if (done.kind === 'other archive' && wasAccepted) {
      reach[actual.review ? 'acceptance current after another archive' : 'acceptance ended by another archive'] += 1;
    }
    wasAccepted = actual.review && model.reviewNeeded(m);
    wasOpen = actual.intent;
  };

  // Every start once, at high risk where each of them exists, before the generated
  // sequences: the generator picks a start at random, and sixty picks can miss one, so
  // a restored risk, a reopen and an open archive gate would otherwise depend on the
  // seed. These steps are compared with the model like the generated ones.
  for (const from of STARTS) {
    const p = newProjectWithOther('high');
    const world: World = { model: model.start('high') };
    wasOpen = false;
    wasAccepted = false;
    try {
      for (const step of startSteps('high', from, observe)) step.run(world, p);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  }

  const commands = fc.commands([...gateSteps(observe), ...otherArchiveSteps(observe)], { maxCommands: 25 });
  const property = fc.property(starts(), commands, ([startRisk, from], commands) => {
    const p = newProjectWithOther(startRisk);
    const world: World = { model: model.start(startRisk) };
    wasOpen = false;
    wasAccepted = false;
    try {
      for (const step of startSteps(startRisk, from, observe)) step.run(world, p);
      fc.modelRun(() => ({ model: world, real: p }), commands);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  });

  walkEveryKind(observe, { archive: false });
  wasOpen = false;
  wasAccepted = false;
  walkOtherArchives(observe);
  wasOpen = false;
  checkInvariant('gate-sequences', property, {
    runs: 60,
    steps,
    reach,
    show: ([[startRisk, from], commands]) => showSteps(startRisk, startSteps(startRisk, from, observe), commands),
  });
}, 120_000);
