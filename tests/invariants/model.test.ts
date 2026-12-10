import { expect, test } from 'vitest';
import {
  approve,
  archive,
  canDecide,
  decide,
  editFile,
  editIntent,
  editOther,
  editSpec,
  effectiveRisk,
  elsewhere,
  gates,
  type Model,
  reviewNeeded,
  setChecked,
  reusable,
  setRisk,
  start,
  verify,
} from './support/model.js';

// Examples of the reference model itself, one group per rule. They say what the model
// claims; the generated tests compare the product with it.

const through = (m: Model, ...steps: Array<(m: Model) => Model>) => steps.reduce((state, step) => step(state), m);
const pass = (m: Model) => verify(m, true);
const fail = (m: Model) => verify(m, false);
// A new model leaves a row unchecked, so the accepting decision is `accept-with-gaps`.
const accept = (m: Model) => decide(m, 'accept-with-gaps').model;
const check = (m: Model) => setChecked(m, true);
const uncheck = (m: Model) => setChecked(m, false);

test('intent: closed until approved, closed again by an edit the approval covers', () => {
  expect(gates(start('standard')).intent).toBe(false);
  expect(gates(through(start('standard'), approve)).intent).toBe(true);
  expect(gates(through(start('standard'), approve, editIntent)).intent).toBe(false);
  expect(gates(through(start('standard'), approve, editIntent, approve)).intent).toBe(true);
});

test('intent: edits to the spec or to files nothing covers close nothing', () => {
  expect(gates(through(start('standard'), approve, editSpec, editOther)).intent).toBe(true);
});

test('intent: changing the risk closes it; the approved risk again is the approved content again', () => {
  const approved = approve(start('standard'));
  expect(gates(setRisk(approved, 'high')).intent).toBe(false);
  expect(gates(setRisk(approved, 'standard')).intent).toBe(true);
  expect(gates(setRisk(setRisk(approved, 'high'), 'standard')).intent).toBe(true);
  // An edited intent never has its approved content again.
  expect(gates(setRisk(setRisk(editIntent(approved), 'high'), 'standard')).intent).toBe(false);
});

test('intent: a reopen closes it until a later approval', () => {
  const reopened = decide(through(start('high'), approve, pass), 'revise-intent');
  expect(reopened.refused).toBe(false);
  expect(gates(reopened.model).intent).toBe(false);
  expect(gates(through(reopened.model, editSpec, pass)).intent).toBe(false);
  expect(gates(approve(reopened.model)).intent).toBe(true);
});

test('review: at high it is asked only while a row is unchecked or the last review decided correct', () => {
  const checked = through(start('high'), approve, check);
  expect(reviewNeeded(checked)).toBe(false);
  expect(gates(checked).review).toBe(true);
  expect(gates(through(start('high'), check)).review).toBe(false);
  expect(reviewNeeded(uncheck(checked))).toBe(true);
  expect(gates(uncheck(checked)).review).toBe(false);
  expect(reviewNeeded(through(start('standard'), approve))).toBe(false);

  // Nobody is asked, so nothing is recorded.
  expect(decide(pass(checked), 'accept').refused).toBe(true);
  expect(decide(pass(checked), 'fix').refused).toBe(true);

  // After a correct, a person says whether it is right now, although every row is checked.
  const corrected = through(decide(through(start('high'), approve, pass), 'fix').model, check, pass);
  expect(reviewNeeded(corrected)).toBe(true);
  expect(gates(corrected).review).toBe(false);
  const accepted = decide(corrected, 'accept');
  expect(accepted.refused).toBe(false);
  expect(gates(accepted.model).review).toBe(true);
  // The acceptance goes stale with the spec, and then nobody needs to be asked again.
  expect(gates(editSpec(accepted.model)).review).toBe(true);

  // A reopen is answered by the new approval.
  const reopened = through(decide(through(start('high'), approve, pass), 'revise-intent').model, check, approve);
  expect(gates(reopened).review).toBe(true);
  expect(gates(uncheck(reopened)).review).toBe(false);
});

test('accept is refused while a row is unchecked', () => {
  const verified = through(start('high'), approve, pass);
  expect(decide(verified, 'accept').refused).toBe(true);
  expect(decide(verified, 'accept-with-gaps').refused).toBe(false);
});

test('giving the constraint a check is an edit of the spec; taking it away again gives the spec it was', () => {
  const m = through(start('high'), approve, pass);
  expect(gates(m).archive).toBe(false);
  expect(check(m).files.spec).not.toBe(m.files.spec);
  expect(uncheck(m).files.spec).toBe(m.files.spec);
  expect(through(m, check, uncheck).files.spec).toBe(m.files.spec);
  expect(through(m, check, editSpec, uncheck).files.spec).not.toBe(m.files.spec);
  expect(gates(through(m, check, pass)).archive).toBe(true);
  // The run and the acceptance were made on this content, so they stand when it comes back.
  const accepted = accept(m);
  expect(gates(through(accepted, check, uncheck)).archive).toBe(true);
});

test('review: not asked below high; at high with an unchecked row it needs an acceptance of the files as they are', () => {
  expect(gates(start('low')).review).toBe(true);
  expect(gates(start('standard')).review).toBe(true);
  const verified = through(start('high'), approve, pass);
  expect(gates(verified).review).toBe(false);
  expect(gates(accept(verified)).review).toBe(true);
  expect(gates(decide(verified, 'fix').model).review).toBe(false);
  expect(gates(editSpec(accept(verified))).review).toBe(false);
  expect(gates(editIntent(accept(verified))).review).toBe(false);
});

test('review: another archive ends an acceptance only by an unchecked row in other words', () => {
  const accepted = accept(through(start('high'), approve, pass));
  const reworded = elsewhere(accepted, 'text');
  // The acceptance stands; the checks have to pass again.
  expect(gates(reworded)).toEqual({ intent: true, review: true, archive: false });
  expect(gates(pass(reworded)).archive).toBe(true);
  const unchecked = elsewhere(accepted, 'unchecked');
  expect(gates(unchecked).review).toBe(false);
  const again = accept(pass(unchecked));
  expect(gates(again).review).toBe(true);
  expect(gates(elsewhere(again, 'unchecked')).review).toBe(false);
  expect(gates(elsewhere(again, 'checked')).review).toBe(true);
});

test('review: a stored high risk asks for a review of a standard change', () => {
  const m = start('standard', 'high');
  expect(effectiveRisk(m)).toBe('high');
  expect(gates(through(m, approve, pass)).review).toBe(false);
  expect(effectiveRisk(start('high', 'low'))).toBe('high');
});

test('a decision is refused without high risk, an open intent gate and a passing run on these files', () => {
  expect(canDecide(through(start('standard'), approve, pass))).toBe(false);
  expect(canDecide(through(start('high'), pass))).toBe(false);
  expect(canDecide(through(start('high'), approve))).toBe(false);
  expect(canDecide(through(start('high'), approve, fail))).toBe(false);
  expect(canDecide(through(start('high'), approve, pass, editSpec))).toBe(false);
  expect(canDecide(through(start('high'), approve, pass))).toBe(true);
  const refused = decide(start('high'), 'accept-with-gaps');
  expect(refused.refused).toBe(true);
  expect(refused.model.decision).toBeNull();
});

test('after a correct decision a newer run is needed before the next decision', () => {
  const corrected = decide(through(start('high'), approve, pass), 'fix').model;
  expect(canDecide(corrected)).toBe(false);
  expect(canDecide(pass(corrected))).toBe(true);
});

test('the archive gate needs both earlier gates and a passing run on the files as they are', () => {
  expect(gates(through(start('standard'), approve)).archive).toBe(false);
  expect(gates(through(start('standard'), approve, fail)).archive).toBe(false);
  expect(gates(through(start('standard'), approve, pass)).archive).toBe(true);
  expect(gates(through(start('standard'), approve, pass, editSpec)).archive).toBe(false);
  expect(gates(through(start('standard'), pass)).archive).toBe(false);
  expect(gates(through(start('high'), approve, pass)).archive).toBe(false);
  expect(gates(through(start('high'), approve, pass, accept)).archive).toBe(true);
});

test('archive: refused at a closed gate, refused by a failing check, otherwise one ledger line', () => {
  const unapproved = archive(pass(start('standard')), true);
  expect(unapproved.outcome).toBe('refused-gate');
  expect(unapproved.model.run).toEqual(pass(start('standard')).run);

  const failing = archive(approve(start('standard')), false);
  expect(failing.outcome).toBe('refused-check');
  expect(failing.model.run?.passed).toBe(false);
  expect(failing.model.ledgerLines).toBe(0);

  // No earlier run is needed: archive runs the checks itself.
  const done = archive(approve(start('standard')), true);
  expect(done.outcome).toBe('archived');
  expect(done.model.ledgerLines).toBe(1);
  expect(done.model.archived).toBe(true);

  expect(archive(through(start('high'), approve, pass), true).outcome).toBe('refused-gate');
  expect(archive(through(start('high'), approve, pass, accept), true).outcome).toBe('archived');
});

test('archive: it publishes on the last run when that run passed on the files as they are, and runs no check', () => {
  const verified = through(start('standard'), approve, pass);
  expect(reusable(verified)).toBe(true);
  // Whatever the checks would do now: they are not run.
  const reused = archive(verified, false);
  expect(reused.outcome).toBe('archived');
  expect(reused.model.run).toEqual(verified.run);
  expect(reused.model.ledgerLines).toBe(1);

  // An approval, a review or the implementer written after the run changes no file a check reads.
  expect(reusable(through(start('standard'), pass, approve, editOther))).toBe(true);
  expect(reusable(through(start('high'), approve, pass, accept))).toBe(true);
});

test('archive: it runs the checks when the last run failed or is not of the files as they are', () => {
  for (const edit of [editSpec, editFile]) {
    const edited = through(start('standard'), approve, pass, edit);
    expect(reusable(edited)).toBe(false);
    expect(archive(edited, false).outcome).toBe('refused-check');
    expect(archive(edited, true).outcome).toBe('archived');
    expect(archive(edited, true).model.run?.at).toBeGreaterThan(edited.run!.at);
  }
  // A failed run is not reused, and neither is the passing run before it.
  const failed = through(start('standard'), approve, pass, fail);
  expect(reusable(failed)).toBe(false);
  expect(archive(failed, false).outcome).toBe('refused-check');
  expect(reusable(approve(start('standard')))).toBe(false);
});

test('archive: the stored risk becomes the higher of the two and never falls', () => {
  expect(archive(approve(start('standard')), true).model.stored).toBe('standard');
  expect(archive(through(start('low', 'high'), approve, pass, accept), true).model.stored).toBe('high');
  expect(archive(approve(start('standard', 'low')), true).model.stored).toBe('standard');
});
