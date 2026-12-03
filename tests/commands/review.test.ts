import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runReview } from '../../src/commands/review.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Terminal } from '../../src/prompt.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs, cli, fakeTerminal } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, write } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';

const C = 'openintend/changes/c1';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const UNCHECKED_SPEC = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (read by hand)');
const AGAIN = 'run "openintend verify c1" first';

const high = (spec = SPEC_OK) => project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec }));
const failing: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });
const verify = (root: string, runner: Runner = passingRunner) => runVerify({ cwd: root, change: 'c1', runner });

async function review(root: string, answers: string[], terminal: Terminal & { output: () => string } = fakeTerminal(answers)) {
  const r = await runReview({ cwd: root, change: 'c1', terminal, defaultName: () => null });
  return { ...r, shown: terminal.output() };
}
const decisions = (root: string) => loadChange(root, 'c1').decisions;
const gates = (root: string) => {
  const change = loadChange(root, 'c1');
  return flowGates(change, changeHashes(change), []);
};

/** A high change with an approved intent and one passing verify run. */
function verified(spec = SPEC_OK) {
  const root = high(spec);
  approveIntentAs(root, 'c1');
  expect(verify(root).exitCode).toBe(0);
  return root;
}

/** A terminal that runs `during` when the first question is asked. */
function meddling(answers: string[], during: () => void) {
  const terminal = fakeTerminal(answers);
  let done = false;
  const ask = terminal.ask.bind(terminal);
  terminal.ask = (question) => {
    if (!done) {
      done = true;
      during();
    }
    return ask(question);
  };
  return terminal;
}

// Refusals, in order

test('without a terminal: exit 2, nothing written', async () => {
  const root = verified();
  const before = snapshot(root);
  const r = await review(root, ['Ada', 'accept'], fakeTerminal(['Ada', 'accept'], false));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toBe('review needs an interactive terminal: this step records a person\'s decision and cannot be scripted');
  expect(snapshot(root)).toEqual(before);
});

test('the CLI registers review and refuses input that is not a terminal', () => {
  const root = verified();
  const r = cli(root, ['review', 'c1'], 'Ada\naccept\n');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('review needs an interactive terminal');
  expect(decisions(root)).toEqual([]);
});

test('an old-flow change: refused, pointing at fidelity --review', async () => {
  const root = project(changeFiles('c1', { risk: 'high' }));
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('"c1" is not an intent-first change: use "openintend fidelity c1 --review"');
});

test('below high effective risk no review is asked', async () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  verify(root);
  const before = snapshot(root);
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('c1: no review is asked at risk "standard"');
  expect(snapshot(root)).toEqual(before);
});

test('a low change on a capability stored high is reviewed', async () => {
  const root = project({
    ...flow2Files('c1', { risk: 'low', intent: HIGH_INTENT }),
    'openintend/intents/cap/intent.md': HIGH_INTENT,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  approveIntentAs(root, 'c1');
  expect(verify(root).exitCode).toBe(0);
  const r = await review(root, ['Ada', 'accept']);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
});

test('the intent gate closed: refused with its reason', async () => {
  const root = high();
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('c1: the intent gate is closed (no approval): run "openintend approve c1" first');
});

test('no verify run: refused', async () => {
  const root = high();
  approveIntentAs(root, 'c1');
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe(`c1: no verify run: ${AGAIN}`);
});

test('the latest run failed: refused, even after an earlier passing run', async () => {
  const root = verified();
  verify(root, failing);
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe(`c1: the last verify run failed: ${AGAIN}`);
});

test('the latest run was made against other files: refused', async () => {
  const root = verified();
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('It SHALL work.', 'It SHALL work well.') });
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe(`c1: the last verify run was made against other files: ${AGAIN}`);
});

test('a broken verify.yaml is a broken project file: exit 2', async () => {
  const root = verified();
  write(root, { [`${C}/verify.yaml`]: 'runs: 3\n' });
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('verify.yaml');
});

test('correct, then refused until a newer run; then accept works', async () => {
  const root = verified();
  const corrected = await review(root, ['Ada', 'correct', 'Scenario S misses the empty list.']);
  expect(corrected.exitCode).toBe(0);
  expect(corrected.stdout).toContain('c1: review 1 recorded (correct)');
  expect(decisions(root)[0]).toMatchObject({ decision: 'correct', reason: 'Scenario S misses the empty list.' });

  const refused = await review(root, ['Ada', 'accept']);
  expect(refused.exitCode).toBe(1);
  expect(refused.stderr).toBe(`c1: the last review asked for a correction and no verify run is newer: ${AGAIN}`);

  verify(root);
  const accepted = await review(root, ['Ada', 'accept']);
  expect(accepted.exitCode).toBe(0);
  expect(decisions(root).map((d) => d.decision)).toEqual(['correct', 'accept']);
  expect(gates(root).review.open).toBe(true);
});

// Decisions

test('accept on a clean change opens the review gate and keeps a snapshot', async () => {
  const root = verified();
  const r = await review(root, ['Ada', 'accept']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1: review 1 recorded (accept)\nThe review gate is open. Next: "openintend archive c1".');
  const hashes = changeHashes(loadChange(root, 'c1'));
  expect(decisions(root)).toEqual([
    expect.objectContaining({ n: 1, by: 'Ada', decision: 'accept', intent: hashes.intent, spec: hashes.spec, run: 1 }),
  ]);
  expect(decisions(root)[0]).not.toHaveProperty('reason');
  expect(gates(root).review).toMatchObject({ open: true, by: 'Ada' });
  expect(readFileSync(join(root, C, 'reviews/01/fidelity.md'), 'utf8')).toBe(readFileSync(join(root, C, 'fidelity.md'), 'utf8'));
  expect(readFileSync(join(root, C, 'reviews/01/verify.yaml'), 'utf8')).toBe(readFileSync(join(root, C, 'verify.yaml'), 'utf8'));
});

test('the terminal shows the run, the counts, the rows not passed and the failures section', async () => {
  const root = verified(`${UNCHECKED_SPEC}## Assumptions\n### Assumption: Z\nZero counts as none.\n`);
  const r = await review(root, ['Ada', 'accept-deviation', 'A is read by hand.']);
  expect(r.shown).toContain('Reviewing "c1": verify run 1 passed');
  expect(r.shown).toContain('1 of 1 checks passed');
  expect(r.shown).toContain('Changed by this change: 1 outcome(s), 1 criterion(s), 1 check(s), 1 unchecked, 1 assumption(s)');
  expect(r.shown).toContain('2 row(s) not passed:');
  expect(r.shown).toContain('  cap / constraint / A: unchecked (none (read by hand))');
  expect(r.shown).toContain('  cap / assumption / Z: not checked');
  expect(r.shown).toContain('Failures:\nNone.');
});

test('accept with an unchecked row is refused at the prompt; accept-deviation with a reason is recorded', async () => {
  const root = verified(UNCHECKED_SPEC);
  const refused = await review(root, ['Ada', 'accept', 'accept', 'accept']);
  expect(refused.exitCode).toBe(1);
  expect(refused.stderr).toBe('No review recorded: the answers were incomplete');
  expect(refused.shown).toContain('every row must be checked to accept: accept-deviation is needed');
  expect(decisions(root)).toEqual([]);
  expect(existsSync(join(root, C, 'reviews'))).toBe(false);

  const deviated = await review(root, ['Ada', 'accept-deviation', '', 'A is read by hand.']);
  expect(deviated.exitCode).toBe(0);
  expect(deviated.shown).toContain('A short reason is needed');
  expect(decisions(root)[0]).toMatchObject({ decision: 'accept-deviation', reason: 'A is read by hand.' });
  expect(gates(root).review.open).toBe(true);
});

test('reopen closes the intent gate', async () => {
  const root = verified();
  const r = await review(root, ['Ada', 'reopen', 'The outcome is not what we need.']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('The intent gate is closed: edit the intent, then "openintend approve c1"');
  expect(gates(root).intent).toEqual({ open: false, reason: 'superseded by reopen' });
  expect(gates(root).review).toEqual({ open: false, reason: 'intent closed' });
});

test('an unknown decision is asked again', async () => {
  const root = verified();
  const r = await review(root, ['Ada', 'maybe', 'accept']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Type one of: accept, accept-deviation, correct, reopen.');
});

// Currency

test('a decision stays current after another verify run', () => {
  const root = verified();
  decideAs(root, 'c1');
  verify(root);
  expect(gates(root).review.open).toBe(true);
});

test('a decision goes stale after an edit to the spec', () => {
  const root = verified();
  decideAs(root, 'c1');
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('It SHALL work.', 'It SHALL work well.') });
  expect(gates(root).review).toEqual({ open: false, reason: 'stale' });
});

test('a decision goes stale after an edit to the intent', () => {
  const root = verified();
  decideAs(root, 'c1');
  write(root, { [`${C}/intents/cap/intent.md`]: HIGH_INTENT.replace('Something is true.', 'Something else is true.') });
  expect(gates(root).review).toEqual({ open: false, reason: 'intent closed' });
  approveIntentAs(root, 'c1');
  expect(gates(root).review).toEqual({ open: false, reason: 'stale' });
});

// Bound to what was shown

test('a verify run made while the person was asked: refused, nothing recorded', async () => {
  const root = verified();
  const terminal = meddling(['Ada', 'accept'], () => verify(root));
  const r = await review(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('No review recorded: the change or its verify runs changed while you were asked; run "openintend review c1" again');
  expect(decisions(root)).toEqual([]);
});

test('a spec edited while the person was asked: refused', async () => {
  const root = verified();
  const terminal = meddling(['Ada', 'accept'], () =>
    write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('It SHALL work.', 'It SHALL work well.') }),
  );
  const r = await review(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
  expect(decisions(root)).toEqual([]);
});

test('fidelity.md edited while the person was asked: refused', async () => {
  const root = verified();
  const file = join(root, C, 'fidelity.md');
  const terminal = meddling(['Ada', 'accept'], () => write(root, { [`${C}/fidelity.md`]: `${readFileSync(file, 'utf8')}extra\n` }));
  const r = await review(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
});

test('a concurrent edit of change.yaml outside what is reviewed is kept', async () => {
  const root = verified();
  const file = join(root, C, 'change.yaml');
  const terminal = meddling(['Ada', 'accept'], () =>
    write(root, { [`${C}/change.yaml`]: readFileSync(file, 'utf8').replace('implementer: agent:test', 'implementer: agent:other') }),
  );
  const r = await review(root, [], terminal);
  expect(r.exitCode).toBe(0);
  expect(readFileSync(file, 'utf8')).toContain('implementer: agent:other');
  expect(decisions(root)).toHaveLength(1);
});

// Helpers

test('makeVerified opens every gate of a high change', () => {
  const root = high();
  makeVerified(root, 'c1');
  const change = loadChange(root, 'c1');
  expect(flowGates(change, changeHashes(change), []).review.open).toBe(true);
  expect(cli(root, ['gate', 'c1', 'archive']).exitCode).toBe(0);
});
