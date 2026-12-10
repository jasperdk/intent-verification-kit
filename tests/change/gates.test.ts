import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates, FLOW2_STEPS, recordDecision, recordIntentApproval, type VerifyRun } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { type Decision, loadChange, nextSeq, saveChange } from '../../src/change/load.js';
import { Refusal } from '../../src/change/approvals.js';
import { runVerify } from '../../src/commands/verify.js';
import { checkedState } from '../../src/verify/state.js';
import { passingRunner } from '../helpers/workflow.js';
import { approveIntentAs } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';

const C = 'openintend/changes/c1';
const NOW = new Date('2026-11-26T10:00:00.000Z');

const gates = (root: string, runs: VerifyRun[] = []) => {
  const change = loadChange(root, 'c1');
  return flowGates(change, changeHashes(change), runs);
};

/** Test-only: append a hand-made decision, made against the current hashes unless given. */
function decide(root: string, decision: Decision, against: { intent?: string; spec?: string } = {}) {
  const change = loadChange(root, 'c1');
  const hashes = changeHashes(change);
  change.decisions.push({
    seq: nextSeq(change),
    n: change.decisions.length + 1,
    by: 'test:reviewer',
    at: NOW.toISOString(),
    decision,
    ...(decision === 'accept' ? {} : { reason: 'because' }),
    intent: against.intent ?? hashes.intent,
    spec: against.spec ?? hashes.spec,
  });
  saveChange(change);
}

/** A hand-made verify run against the current hashes unless given. */
function run(root: string, ok: boolean, n = 1, against: { intent?: string; spec?: string } = {}): VerifyRun {
  const hashes = changeHashes(loadChange(root, 'c1'));
  return {
    n,
    at: NOW.toISOString(),
    by: 'verify',
    intent: against.intent ?? hashes.intent,
    spec: against.spec ?? hashes.spec,
    checks: 2,
    passed: ok ? 2 : 1,
    failed: ok ? 0 : 1,
    unchecked: 0,
    ok,
  };
}

const standard = () => project(flow2Files('c1'));
/** High risk with every row checked: no acceptance is asked. */
const high = () => project(flow2Files('c1', { risk: 'high' }));
/** High risk with an unchecked constraint: an acceptance is asked. */
const highUnchecked = () => project(flow2Files('c1', { risk: 'high', spec: SPEC_UNCHECKED }));
const NOT_ASKED = { open: true, note: 'not asked: every row is checked' };

test('the steps of an intent-driven change', () => {
  expect(FLOW2_STEPS).toEqual(['intent', 'accept', 'archive']);
});

// intent

test('intent: no approval', () => {
  expect(gates(standard()).intent).toEqual({ open: false, reason: 'no approval' });
});

test('intent: open after an approval, with who and when', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  expect(gates(root).intent).toMatchObject({ open: true, by: 'test:reviewer' });
});

test('intent: stale after editing an intent file', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  write(root, { [`${C}/intents/cap/intent.md`]: `${INTENT_OK}more\n` });
  expect(gates(root).intent).toEqual({ open: false, reason: 'stale' });
});

test('intent: stale after editing the risk', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  const file = join(root, C, 'change.yaml');
  write(root, { [`${C}/change.yaml`]: readFileSync(file, 'utf8').replace('risk: standard', 'risk: high') });
  expect(gates(root).intent).toEqual({ open: false, reason: 'stale' });
});

test('intent: canonical changed after editing the canonical intent', () => {
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': INTENT_OK });
  approveIntentAs(root, 'c1');
  write(root, { 'openintend/intents/cap/intent.md': `${INTENT_OK}more\n` });
  expect(gates(root).intent).toEqual({ open: false, reason: 'canonical changed' });
});

test('intent: stays open after editing a spec, design.md and tasks.md', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  write(root, {
    [`${C}/specs/cap/spec.md`]: `${SPEC_OK}more\n`,
    [`${C}/design.md`]: '# Design\nedited\n',
    [`${C}/tasks.md`]: '# Tasks\n1. edited\n',
  });
  expect(gates(root).intent.open).toBe(true);
});

test('intent: superseded by revise-intent, and open again after a new approval', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  decide(root, 'revise-intent');
  expect(gates(root).intent).toEqual({ open: false, reason: 'superseded by revise-intent' });
  approveIntentAs(root, 'c1');
  expect(gates(root).intent.open).toBe(true);
});

// accept

test('accept: not asked below high risk, whatever else holds', () => {
  for (const risk of ['low', 'standard']) {
    const root = project(flow2Files('c1', { risk }));
    expect(gates(root).accept).toEqual({ open: true, note: 'not asked at this risk' });
  }
});

test('accept: a low change on a capability stored high asks for it when a row is unchecked', () => {
  const stored = {
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  };
  const root = project({ ...flow2Files('c1', { risk: 'low', spec: SPEC_UNCHECKED }), ...stored });
  approveIntentAs(root, 'c1');
  expect(gates(root).accept).toEqual({ open: false, reason: 'no acceptance' });
  const checked = project({ ...flow2Files('c1', { risk: 'low' }), ...stored });
  approveIntentAs(checked, 'c1');
  expect(gates(checked).accept).toEqual(NOT_ASKED);
});

test('accept: intent closed', () => {
  expect(gates(high()).accept).toEqual({ open: false, reason: 'intent closed' });
  expect(gates(highUnchecked()).accept).toEqual({ open: false, reason: 'intent closed' });
});

test('accept: no acceptance, when a row is unchecked', () => {
  const root = highUnchecked();
  approveIntentAs(root, 'c1');
  expect(gates(root).accept).toEqual({ open: false, reason: 'no acceptance' });
});

test('accept: not asked at high risk when every row is checked', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  expect(gates(root).accept).toEqual(NOT_ASKED);
});

test('accept: asked at high risk before there is a spec', () => {
  const root = project(flow2Files('c1', { risk: 'high', spec: null }));
  approveIntentAs(root, 'c1');
  expect(gates(root).accept).toEqual({ open: false, reason: 'no acceptance' });
});

test('accept: an acceptance that went stale is not needed when every row is checked', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  decide(root, 'accept');
  write(root, { [`${C}/specs/cap/spec.md`]: `${SPEC_OK}more\n` });
  expect(gates(root).accept).toEqual(NOT_ASKED);
});

test('accept: after a revise-intent and a new approval, asked only when a row is unchecked', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  decide(root, 'revise-intent');
  approveIntentAs(root, 'c1');
  expect(gates(root).accept).toEqual(NOT_ASKED);

  const unchecked = highUnchecked();
  approveIntentAs(unchecked, 'c1');
  decide(unchecked, 'revise-intent');
  approveIntentAs(unchecked, 'c1');
  expect(gates(unchecked).accept).toEqual({ open: false, reason: 'answered revise-intent' });
});

test('accept: open after accept and after accept-with-gaps', () => {
  for (const decision of ['accept', 'accept-with-gaps'] as const) {
    const root = high();
    approveIntentAs(root, 'c1');
    decide(root, decision);
    expect(gates(root).accept).toMatchObject({ open: true, by: 'test:reviewer', at: NOW.toISOString() });
  }
});

test('accept: closed after fix, also when every row is checked', () => {
  for (const make of [high, highUnchecked]) {
    const root = make();
    approveIntentAs(root, 'c1');
    decide(root, 'accept');
    decide(root, 'fix');
    expect(gates(root).accept).toEqual({ open: false, reason: 'answered fix' });
  }
});

test('accept: stale after editing the spec, when a row is unchecked', () => {
  const root = highUnchecked();
  approveIntentAs(root, 'c1');
  decide(root, 'accept-with-gaps');
  write(root, { [`${C}/specs/cap/spec.md`]: `${SPEC_UNCHECKED}more\n` });
  expect(gates(root).accept).toEqual({ open: false, reason: "stale: the change's own files changed" });
});

test('accept: a revise-intent closes the intent, so the accept gate answers intent closed', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  decide(root, 'revise-intent');
  expect(gates(root).accept).toEqual({ open: false, reason: 'intent closed' });
});

// archive

test('archive: the reason of the first closed gate', () => {
  expect(gates(standard()).archive).toEqual({ open: false, reason: 'no approval' });
  const root = highUnchecked();
  approveIntentAs(root, 'c1');
  expect(gates(root, [run(root, true)]).archive).toEqual({ open: false, reason: 'no acceptance' });
});

test('archive: open at high risk without an acceptance when every row is checked', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  expect(gates(root, [run(root, true)]).archive).toMatchObject({ open: true });
});

test('archive: no verify run', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  expect(gates(root).archive).toEqual({ open: false, reason: 'no verify run' });
});

test('archive: last verify run failed, judged by the latest run', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  expect(gates(root, [run(root, true, 1), run(root, false, 2)]).archive).toEqual({
    open: false,
    reason: 'last verify run failed',
  });
  expect(gates(root, [run(root, false, 2), run(root, true, 1)]).archive.open).toBe(false);
});

test('archive: verified against other files', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  expect(gates(root, [run(root, true, 1, { spec: 'other' })]).archive).toEqual({
    open: false,
    reason: 'verified against other files',
  });
});

test('archive: open after a passing run on the current files, at standard and high', () => {
  const root = standard();
  approveIntentAs(root, 'c1');
  expect(gates(root, [run(root, false, 1), run(root, true, 2)]).archive).toMatchObject({ open: true });
  const h = high();
  approveIntentAs(h, 'c1');
  decide(h, 'accept');
  expect(gates(h, [run(h, true)]).archive.open).toBe(true);
});

// recordIntentApproval

test('recordIntentApproval stores the approval and base hashes as an intent approval', () => {
  const root = standard();
  const change = loadChange(root, 'c1');
  const hashes = changeHashes(change);
  const approval = recordIntentApproval(change, '  test:reviewer ', NOW);
  expect(approval).toEqual({
    seq: 1,
    step: 'intent',
    by: 'test:reviewer',
    at: NOW.toISOString(),
    digest: hashes.approval,
    base: hashes.base,
  });
  expect(loadChange(root, 'c1').approvals).toEqual([approval]);
});

test('recordIntentApproval refuses an empty name and a change without flow 2', () => {
  const root = standard();
  expect(() => recordIntentApproval(loadChange(root, 'c1'), ' ', NOW)).toThrow(Refusal);
  const old = project(changeFiles('c1'));
  expect(() => recordIntentApproval(loadChange(old, 'c1'), 'test:reviewer', NOW)).toThrow(Refusal);
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('recordIntentApproval refuses when the hashes differ from the ones shown, and writes nothing', () => {
  const root = standard();
  const shown = changeHashes(loadChange(root, 'c1'));
  const before = readFileSync(join(root, C, 'change.yaml'), 'utf8');
  for (const expected of [{ ...shown, approval: 'other' }, { ...shown, base: 'other' }]) {
    expect(() => recordIntentApproval(loadChange(root, 'c1'), 'test:reviewer', NOW, expected)).toThrow(Refusal);
  }
  expect(readFileSync(join(root, C, 'change.yaml'), 'utf8')).toBe(before);
  expect(recordIntentApproval(loadChange(root, 'c1'), 'test:reviewer', NOW, shown).digest).toBe(shown.approval);
});

test('intent: an approval with the same seq as a revise-intent is superseded', () => {
  const root = high();
  approveIntentAs(root, 'c1');
  const change = loadChange(root, 'c1');
  const hashes = changeHashes(change);
  change.decisions.push({ seq: change.approvals[0].seq, n: 1, by: 'test:reviewer', at: NOW.toISOString(),
    decision: 'revise-intent', reason: 'because', intent: hashes.intent, spec: hashes.spec });
  saveChange(change);
  expect(gates(root).intent).toEqual({ open: false, reason: 'superseded by revise-intent' });
});

// recordDecision

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A high change with an approved intent and one passing verify run; by default a row is unchecked, so an acceptance is asked. */
function verifiedHigh(spec = SPEC_UNCHECKED) {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec }));
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  return root;
}

test('recordDecision stores the hashes and the run, and snapshots fidelity.md and verify.yaml', () => {
  const root = verifiedHigh();
  const decision = recordDecision(
    loadChange(root, 'c1'),
    { by: ' test:reviewer ', decision: 'accept-with-gaps', reason: ' by hand ' },
    NOW,
  );
  const hashes = changeHashes(loadChange(root, 'c1'));
  expect(decision).toEqual({
    seq: 2,
    n: 1,
    by: 'test:reviewer',
    at: NOW.toISOString(),
    decision: 'accept-with-gaps',
    reason: 'by hand',
    intent: hashes.intent,
    spec: hashes.spec,
    run: 1,
    state: checkedState(root, 'c1'),
    files: 'verified',
    bound: expect.objectContaining({ own: expect.any(String) }),
  });
  expect(loadChange(root, 'c1').decisions).toEqual([decision]);
  for (const name of ['fidelity.md', 'verify.yaml']) {
    expect(readFileSync(join(root, C, 'reviews/01', name), 'utf8')).toBe(readFileSync(join(root, C, name), 'utf8'));
  }
});

test('recordDecision refuses what accept refuses', () => {
  const by = 'test:reviewer';
  const refuses = (root: string, decision: Decision, reason?: string) =>
    expect(() => recordDecision(loadChange(root, 'c1'), { by, decision, reason }, NOW)).toThrow(Refusal);

  refuses(verifiedHigh(), 'accept-with-gaps');
  refuses(verifiedHigh(), 'fix', '  ');
  refuses(verifiedHigh(), 'revise-intent');
  refuses(verifiedHigh(), 'accept');
  expect(() =>
    recordDecision(loadChange(verifiedHigh(), 'c1'), { by: ' ', decision: 'accept-with-gaps', reason: 'r' }, NOW),
  ).toThrow(Refusal);
  expect(() =>
    recordDecision(loadChange(verifiedHigh(), 'c1'), { by, decision: 'maybe' as Decision }, NOW),
  ).toThrow(Refusal);
  refuses(standard(), 'accept');
  refuses(high(), 'accept');

  const fixed = verifiedHigh();
  recordDecision(loadChange(fixed, 'c1'), { by, decision: 'fix', reason: 'fix S' }, NOW);
  refuses(fixed, 'accept-with-gaps', 'by hand');
});

test('recordDecision refuses a verified high change in which every row is checked: no acceptance is asked', () => {
  const root = verifiedHigh(SPEC_OK);
  for (const decision of ['accept', 'fix', 'revise-intent'] as const) {
    expect(() =>
      recordDecision(loadChange(root, 'c1'), { by: 'test:reviewer', decision, reason: 'because' }, NOW),
    ).toThrow(/no acceptance is asked: every row is checked/);
  }
  expect(loadChange(root, 'c1').decisions).toEqual([]);
});

test('recordDecision: after a fix, an acceptance is asked again even when every row is checked', () => {
  const root = verifiedHigh();
  const by = 'test:reviewer';
  recordDecision(loadChange(root, 'c1'), { by, decision: 'fix', reason: 'add a check' }, NOW);
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK });
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: new Date(NOW.getTime() + 1000) }).exitCode).toBe(0);
  expect(gates(root).accept).toEqual({ open: false, reason: 'answered fix' });
  expect(recordDecision(loadChange(root, 'c1'), { by, decision: 'accept' }, NOW).decision).toBe('accept');
  expect(gates(root).accept).toMatchObject({ open: true, by });
});

test('recordDecision refuses when what was shown no longer holds', () => {
  const root = verifiedHigh();
  const hashes = changeHashes(loadChange(root, 'c1'));
  const shown = { intent: hashes.intent, spec: hashes.spec, run: 1 };
  for (const changed of [{ ...shown, run: 2 }, { ...shown, spec: 'other' }, { ...shown, intent: 'other' }]) {
    expect(() =>
      recordDecision(loadChange(root, 'c1'), { by: 'test:reviewer', decision: 'accept-with-gaps', reason: 'r' }, NOW, changed),
    ).toThrow(Refusal);
  }
  expect(
    recordDecision(loadChange(root, 'c1'), { by: 'test:reviewer', decision: 'accept-with-gaps', reason: 'r' }, NOW, shown).run,
  ).toBe(1);
});
