import { rmSync } from 'node:fs';
import fc from 'fast-check';
import { test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { readRuns } from '../../src/verify/record.js';
import * as model from './support/model.js';
import { checkInvariant } from './support/run.js';
import {
  type Done,
  gateSteps,
  ID,
  newProject,
  type Project,
  showSteps,
  STARTS,
  startSteps,
  type StepKind,
  type World,
} from './support/steps.js';

/** The gates of the change in the project, as open or closed. */
function gatesOf(p: Project) {
  const change = loadChange(p.root, ID);
  const g = flowGates(change, changeHashes(change), readRuns(change.dir));
  return { intent: g.intent.open, review: g.review.open, archive: g.archive.open };
}

const NOT_COVERED: StepKind[] = ['edit spec', 'edit design', 'edit tasks', 'edit progress', 'set implementer'];

// gate-sequences, in four parts.
// intent-gate-covers: the intent gate is open exactly when the risk and the intent are what
//   the last approval covered and that approval is later than every reopen.
// review-gate-follows: at high risk the review gate is open exactly when the intent gate is
//   open and the last decision accepted the intent and spec as they are; below high it is open.
// archive-gate-follows: the archive gate is open exactly when both earlier gates are open
//   and the last verify run passed on the intent and spec as they are.
// gate-order: no gate is open after a closed one, after every step.
test('the gates are open or closed as the rules say after every step of a generated sequence', () => {
  const steps: Record<StepKind, number> = {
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
    'archive gate open': 0,
  };

  /** Whether the intent gate was open before the step that just ran. */
  let wasOpen = false;

  const observe = (done: Done, world: World, p: Project) => {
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
    if (actual.archive && !(actual.review && actual.intent)) throw new Error(`after "${done.text}" archive is open after a closed gate`);
    if (model.effectiveRisk(world.model) === 'high' && actual.review && !actual.intent) {
      throw new Error(`after "${done.text}" review is open at high risk while intent is closed`);
    }

    steps[done.kind] += 1;
    const m = world.model;
    if (wasOpen && !actual.intent && (done.kind === 'edit intent' || done.kind === 'set risk')) {
      reach['intent closed by an edit the approval covers'] += 1;
    }
    if (wasOpen && actual.intent && NOT_COVERED.includes(done.kind)) reach['intent still open after an edit it does not cover'] += 1;
    if (!wasOpen && actual.intent && done.kind === 'set risk') reach['risk set back to the approved risk'] += 1;
    if (done.kind === 'decide') reach[done.refused ? 'review refused' : 'review recorded'] += 1;
    if (done.kind === 'decide' && !done.refused && done.decision === 'reopen') reach['reopened'] += 1;
    if (m.reopenAt !== null && !actual.intent && m.approval !== null && m.approval.at < m.reopenAt && done.kind !== 'decide') {
      reach['intent closed after a reopen'] += 1;
    }
    if (model.effectiveRisk(m) === 'high' && actual.review) reach['review gate open at high risk'] += 1;
    if (actual.archive) reach['archive gate open'] += 1;
    wasOpen = actual.intent;
  };

  const risk = fc.constantFrom<model.Risk>('high', 'high', 'standard', 'low');
  const start = fc.constantFrom(...STARTS);
  const property = fc.property(risk, start, fc.commands(gateSteps(observe), { maxCommands: 25 }), (startRisk, from, commands) => {
    const p = newProject(startRisk);
    const world: World = { model: model.start(startRisk) };
    wasOpen = false;
    try {
      for (const step of startSteps(from, observe, startRisk)) step.run(world, p);
      fc.modelRun(() => ({ model: world, real: p }), commands);
    } finally {
      rmSync(p.root, { recursive: true, force: true });
    }
  });

  checkInvariant('gate-sequences', property, {
    runs: 60,
    steps,
    reach,
    show: ([startRisk, from, commands]) => showSteps(startRisk, startSteps(from, observe, startRisk), commands),
  });
}, 120_000);
