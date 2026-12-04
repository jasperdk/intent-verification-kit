import { expect, test } from 'vitest';
import {
  approve,
  archive,
  canDecide,
  decide,
  editIntent,
  editOther,
  editSpec,
  effectiveRisk,
  gates,
  type Model,
  setRisk,
  start,
  verify,
} from './support/model.js';

// Examples of the reference model itself, one group per rule. They say what the model
// claims; the generated tests compare the product with it.

const through = (m: Model, ...steps: Array<(m: Model) => Model>) => steps.reduce((state, step) => step(state), m);
const pass = (m: Model) => verify(m, true);
const fail = (m: Model) => verify(m, false);
const accept = (m: Model) => decide(m, 'accept').model;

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
  const reopened = decide(through(start('high'), approve, pass), 'reopen');
  expect(reopened.refused).toBe(false);
  expect(gates(reopened.model).intent).toBe(false);
  expect(gates(through(reopened.model, editSpec, pass)).intent).toBe(false);
  expect(gates(approve(reopened.model)).intent).toBe(true);
});

test('review: not asked below high; at high it needs an acceptance of the files as they are', () => {
  expect(gates(start('low')).review).toBe(true);
  expect(gates(start('standard')).review).toBe(true);
  const verified = through(start('high'), approve, pass);
  expect(gates(verified).review).toBe(false);
  expect(gates(accept(verified)).review).toBe(true);
  expect(gates(decide(verified, 'accept-deviation').model).review).toBe(true);
  expect(gates(decide(verified, 'correct').model).review).toBe(false);
  expect(gates(editSpec(accept(verified))).review).toBe(false);
  expect(gates(editIntent(accept(verified))).review).toBe(false);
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
  const refused = decide(start('high'), 'accept');
  expect(refused.refused).toBe(true);
  expect(refused.model.decision).toBeNull();
});

test('after a correct decision a newer run is needed before the next decision', () => {
  const corrected = decide(through(start('high'), approve, pass), 'correct').model;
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

test('archive: the stored risk becomes the higher of the two and never falls', () => {
  expect(archive(approve(start('standard')), true).model.stored).toBe('standard');
  expect(archive(through(start('low', 'high'), approve, pass, accept), true).model.stored).toBe('high');
  expect(archive(approve(start('standard', 'low')), true).model.stored).toBe('standard');
});
