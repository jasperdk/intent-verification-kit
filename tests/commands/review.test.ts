// Tests of `openintend accept`, the command that was called `review`, and of the old
// name that now only points to it. The file name and the earlier test titles are named
// by the checks of the canonical spec of decision-prompts, so they keep their words.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runAccept } from '../../src/commands/accept.js';
import { runReview } from '../../src/commands/review.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Terminal } from '../../src/prompt.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs, cli, fakeTerminal, words } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';

const C = 'openintend/changes/c1';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const UNCHECKED_SPEC = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (read by hand)');
const AGAIN = 'run "openintend verify c1" first';

const high = (spec = UNCHECKED_SPEC) => project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec }));
const failing: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });
const verify = (root: string, runner: Runner = passingRunner) => runVerify({ cwd: root, change: 'c1', runner });

async function ask(root: string, answers: string[], terminal: Terminal & { output: () => string } = fakeTerminal(answers)) {
  const r = await runAccept({ cwd: root, change: 'c1', terminal, defaultName: () => null });
  return { ...r, shown: terminal.output() };
}
const decisions = (root: string) => loadChange(root, 'c1').decisions;
const gates = (root: string) => {
  const change = loadChange(root, 'c1');
  return flowGates(change, changeHashes(change), []);
};

/** A high change with an approved intent and one passing verify run; by default constraint A is unchecked, so an acceptance is asked. */
function verified(spec = UNCHECKED_SPEC) {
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

// Answers: the name, the number of the choice, then the numbers of the reasons.
const ACCEPT_WITH_GAPS = ['Ada', '1', '1'];
const BY_HAND = 'Accepted without a check: constraint "A" (read by hand)';

// Refusals, in order

test('without a terminal: exit 2, nothing written', async () => {
  const root = verified();
  const before = snapshot(root);
  const r = await ask(root, ACCEPT_WITH_GAPS, fakeTerminal(ACCEPT_WITH_GAPS, false));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toBe('accept needs an interactive terminal: this step records a person\'s decision and cannot be scripted');
  expect(snapshot(root)).toEqual(before);
});

test('the CLI registers review and refuses input that is not a terminal', () => {
  const root = verified();
  const r = cli(root, ['accept', 'c1'], 'Ada\n1\n1\n');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('accept needs an interactive terminal');
  expect(decisions(root)).toEqual([]);
});

test('an old-flow change: refused, pointing at fidelity --review', async () => {
  const root = project(changeFiles('c1', { risk: 'high' }));
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('"c1" is not an intent-first change: use "openintend fidelity c1 --review"');
});

test('below high effective risk no review is asked', async () => {
  const root = project(flow2Files('c1', { spec: UNCHECKED_SPEC }));
  approveIntentAs(root, 'c1');
  verify(root);
  const before = snapshot(root);
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('c1: no acceptance is asked at risk "standard"');
  expect(snapshot(root)).toEqual(before);
});

test('at high risk with every row checked no review is asked: nothing is shown or written', async () => {
  const root = verified(SPEC_OK);
  const before = snapshot(root);
  const r = await ask(root, ['Ada', '1']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('c1: no acceptance is asked: every row is checked');
  expect(r.shown).toBe('');
  expect(snapshot(root)).toEqual(before);
  expect(gates(root).accept).toEqual({ open: true, note: 'not asked: every row is checked' });
});

test('a low change on a capability stored high is reviewed when a row is unchecked', async () => {
  const root = project({
    ...flow2Files('c1', { risk: 'low', intent: HIGH_INTENT, spec: UNCHECKED_SPEC }),
    'openintend/intents/cap/intent.md': HIGH_INTENT,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  approveIntentAs(root, 'c1');
  expect(verify(root).exitCode).toBe(0);
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
});

test('the intent gate closed: refused with its reason', async () => {
  const root = high();
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('c1: the intent gate is closed (no approval): run "openintend approve c1" first');
});

test('no verify run: refused', async () => {
  const root = high();
  approveIntentAs(root, 'c1');
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe(`c1: no verify run: ${AGAIN}`);
});

test('the latest run failed: refused, even after an earlier passing run, also when every row is checked', async () => {
  for (const spec of [UNCHECKED_SPEC, SPEC_OK]) {
    const root = verified(spec);
    verify(root, failing);
    const r = await ask(root, ACCEPT_WITH_GAPS);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toBe(`c1: the last verify run failed: ${AGAIN}`);
    expect(decisions(root)).toEqual([]);
  }
});

test('the latest run was made against other files: refused', async () => {
  const root = verified();
  write(root, { [`${C}/specs/cap/spec.md`]: UNCHECKED_SPEC.replace('It SHALL work.', 'It SHALL work well.') });
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe(`c1: the last verify run was made against other files: ${AGAIN}`);
});

test('a broken verify.yaml is a broken project file: exit 2', async () => {
  const root = verified();
  write(root, { [`${C}/verify.yaml`]: 'runs: 3\n' });
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('verify.yaml');
});

test('correct, then refused until a newer run; then a review is asked although every row is checked, and accept works', async () => {
  const root = verified();
  const corrected = await ask(root, ['Ada', '2', '1']);
  expect(corrected.exitCode).toBe(0);
  expect(corrected.stdout).toContain('c1: acceptance 1 recorded (fix)');
  expect(decisions(root)[0]).toMatchObject({ decision: 'fix', reason: 'Needs a check: constraint "A"' });

  const refused = await ask(root, ACCEPT_WITH_GAPS);
  expect(refused.exitCode).toBe(1);
  expect(refused.stderr).toBe(`c1: the last acceptance answered fix and no verify run is newer: ${AGAIN}`);

  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK });
  verify(root);
  expect(gates(root).accept).toEqual({ open: false, reason: 'answered fix' });
  const accepted = await ask(root, ['Ada', '1']);
  expect(accepted.exitCode).toBe(0);
  expect(accepted.shown).toContain('  1. accept: the result is right: it may be archived\n');
  expect(accepted.shown).not.toContain('Reason');
  expect(decisions(root).map((d) => d.decision)).toEqual(['fix', 'accept']);
  expect(decisions(root)[1]).not.toHaveProperty('reason');
  expect(gates(root).accept.open).toBe(true);
});

// Decisions

test('accept-deviation opens the review gate, keeps a snapshot and records the decision and the picked reason in words', async () => {
  const root = verified();
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe(
    'c1: acceptance 1 recorded (accept-with-gaps)\nThe accept gate is open. Next: "openintend archive c1".\n' +
      'Written: openintend/changes/c1/change.yaml, openintend/changes/c1/reviews/01/fidelity.md, openintend/changes/c1/reviews/01/verify.yaml',
  );
  const hashes = changeHashes(loadChange(root, 'c1'));
  expect(decisions(root)).toEqual([
    { seq: 2, n: 1, by: 'Ada', at: expect.any(String), decision: 'accept-with-gaps', reason: BY_HAND, intent: hashes.intent, spec: hashes.spec, run: 1 },
  ]);
  expect(readFileSync(join(root, C, 'change.yaml'), 'utf8')).toContain('decision: accept-with-gaps');
  expect(gates(root).accept).toMatchObject({ open: true, by: 'Ada' });
  expect(readFileSync(join(root, C, 'reviews/01/fidelity.md'), 'utf8')).toBe(readFileSync(join(root, C, 'fidelity.md'), 'utf8'));
  expect(readFileSync(join(root, C, 'reviews/01/verify.yaml'), 'utf8')).toBe(readFileSync(join(root, C, 'verify.yaml'), 'utf8'));
});

test('the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row', async () => {
  const root = verified(`${UNCHECKED_SPEC}## Assumptions\n### Assumption: Z\nZero counts as none.\n`);
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.shown).toContain('Accept "c1"? Verify run 1 passed');
  expect(words(r.shown)).toContain('1 of 1 checks passed');
  expect(words(r.shown)).toContain('Changed by this change: 1 outcome(s), 1 criterion(s), 1 check(s), 1 unchecked, 1 assumption(s)');
  expect(r.shown).toContain('Not shown by any check:\n  - cap / constraint / A: read by hand\n');
  expect(r.shown).toContain('The agent assumed:\n  - cap / Z: Zero counts as none.\n');
  expect(r.shown).toContain('Every row: openintend/changes/c1/fidelity.md\n');
  expect(r.shown).not.toContain('Failures:');
});

test('the decision is three numbered choices, each saying what it leads to; no word is typed', async () => {
  const root = verified();
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(r.shown).toContain(
    '  1. accept-with-gaps: the result may be archived, with the unchecked rows on record as accepted without a check\n' +
      '  2. fix: the work is wrong although its checks pass: it goes back to be fixed and verified again\n' +
      '  3. revise-intent: the intent was wrong: it is revised and approved again before more work\n' +
      'Choice (1-3): ',
  );
  expect(r.shown).not.toMatch(/\d+\. accept:/);
  expect(r.shown).not.toMatch(/0 to 100|0-100|score/i);
});

test('a decision typed as a word, an empty answer or a number outside the list records nothing', async () => {
  for (const answers of [['Ada', 'accept', 'accept-with-gaps', 'yes'], ['Ada', '', '', ''], ['Ada', '0', '4', '1.5'], ['Ada']]) {
    const root = verified();
    const r = await ask(root, answers);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toBe('No acceptance recorded: the answers were incomplete');
    expect(decisions(root)).toEqual([]);
    expect(existsSync(join(root, C, 'reviews'))).toBe(false);
  }
});

test('an invalid choice is asked again and explained', async () => {
  const root = verified();
  const r = await ask(root, ['Ada', 'maybe', '1', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Type a number from 1 to 3.');
});

test('reasons are offered from the spec and picked by number; several are joined', async () => {
  const root = verified(`${UNCHECKED_SPEC}## Assumptions\n### Assumption: Z\nZero counts as none.\n`);
  const r = await ask(root, ['Ada', '2', '2, 1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain(
    'Reasons:\n  1. Needs a check: constraint "A"\n  2. Wrong assumption: "Z"\n' +
      '  3. Not met although its checks pass: outcome "O"\n  4. Write my own\nReason (numbers, separated by commas): ',
  );
  expect(decisions(root)[0]).toMatchObject({ decision: 'fix', reason: 'Needs a check: constraint "A"; Wrong assumption: "Z"' });
});

test('writing a reason stays possible, alone or with picked ones; an empty one is asked again', async () => {
  const own = verified();
  const r = await ask(own, ['Ada', '1', '2', '', '  A is read by hand.  ']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('  1. Accepted without a check: constraint "A" (read by hand)\n  2. Write my own\n');
  expect(r.shown).toContain('A short reason is needed');
  expect(decisions(own)[0]).toMatchObject({ decision: 'accept-with-gaps', reason: 'A is read by hand.' });

  const both = verified();
  expect((await ask(both, ['Ada', '1', '1,2', 'Agreed with the team.'])).exitCode).toBe(0);
  expect(decisions(both)[0].reason).toBe(`${BY_HAND}; Agreed with the team.`);
});

test('no reason picked: nothing is recorded', async () => {
  for (const answers of [['Ada', '1', '', '', ''], ['Ada', '1', '3', 'x', '0'], ['Ada', '1', '2', '', '', ''], ['Ada', '1']]) {
    const root = verified();
    const r = await ask(root, answers);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toBe('No acceptance recorded: the answers were incomplete');
    expect(decisions(root)).toEqual([]);
  }
});

test('reopen offers the outcomes and constraints of the intent as reasons and closes the intent gate', async () => {
  const root = verified();
  const r = await ask(root, ['Ada', '3', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('  1. Wrong or incomplete: outcome "O"\n  2. Wrong or incomplete: constraint "A"\n  3. Write my own\n');
  expect(r.stdout).toContain('The intent gate is closed: revise the intent, then "openintend approve c1"');
  expect(decisions(root)[0]).toMatchObject({ decision: 'revise-intent', reason: 'Wrong or incomplete: outcome "O"' });
  expect(gates(root).intent).toEqual({ open: false, reason: 'superseded by revise-intent' });
  expect(gates(root).accept).toEqual({ open: false, reason: 'intent closed' });
});

test('the wording of an offered reason comes from the tool: text in the spec that looks like a reason is only quoted', async () => {
  const root = verified(UNCHECKED_SPEC.replace('none (read by hand)', 'none (1. Looks fine to me)'));
  const r = await ask(root, ACCEPT_WITH_GAPS);
  expect(decisions(root)[0].reason).toBe('Accepted without a check: constraint "A" (1. Looks fine to me)');
  expect(r.shown).toContain('  1. Accepted without a check: constraint "A" (1. Looks fine to me)\n  2. Write my own\n');
});

// Currency

test('a decision stays current after another verify run', () => {
  const root = verified();
  decideAs(root, 'c1', 'accept-with-gaps');
  verify(root);
  expect(gates(root).accept).toMatchObject({ open: true, by: 'test:reviewer' });
});

test('a decision goes stale after an edit to the spec', () => {
  const root = verified();
  decideAs(root, 'c1', 'accept-with-gaps');
  write(root, { [`${C}/specs/cap/spec.md`]: UNCHECKED_SPEC.replace('It SHALL work.', 'It SHALL work well.') });
  expect(gates(root).accept).toEqual({ open: false, reason: 'stale' });
});

test('a decision goes stale after an edit to the intent', () => {
  const root = verified();
  decideAs(root, 'c1', 'accept-with-gaps');
  write(root, { [`${C}/intents/cap/intent.md`]: HIGH_INTENT.replace('Something is true.', 'Something else is true.') });
  expect(gates(root).accept).toEqual({ open: false, reason: 'intent closed' });
  approveIntentAs(root, 'c1');
  expect(gates(root).accept).toEqual({ open: false, reason: 'stale' });
});

// Bound to what was shown

test('a verify run made while the person was asked: refused, nothing recorded', async () => {
  const root = verified();
  const terminal = meddling(ACCEPT_WITH_GAPS, () => verify(root));
  const r = await ask(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('No acceptance recorded: the change or its verify runs changed while you were asked; run "openintend accept c1" again');
  expect(decisions(root)).toEqual([]);
});

test('a spec edited while the person was asked: refused', async () => {
  const root = verified();
  const terminal = meddling(ACCEPT_WITH_GAPS, () =>
    write(root, { [`${C}/specs/cap/spec.md`]: UNCHECKED_SPEC.replace('It SHALL work.', 'It SHALL work well.') }),
  );
  const r = await ask(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
  expect(decisions(root)).toEqual([]);
});

test('fidelity.md edited while the person was asked: refused', async () => {
  const root = verified();
  const file = join(root, C, 'fidelity.md');
  const terminal = meddling(ACCEPT_WITH_GAPS, () => write(root, { [`${C}/fidelity.md`]: `${readFileSync(file, 'utf8')}extra\n` }));
  const r = await ask(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
});

test('a concurrent edit of change.yaml outside what is reviewed is kept', async () => {
  const root = verified();
  const file = join(root, C, 'change.yaml');
  const terminal = meddling(ACCEPT_WITH_GAPS, () =>
    write(root, { [`${C}/change.yaml`]: readFileSync(file, 'utf8').replace('implementer: agent:test', 'implementer: agent:other') }),
  );
  const r = await ask(root, [], terminal);
  expect(r.exitCode).toBe(0);
  expect(readFileSync(file, 'utf8')).toContain('implementer: agent:other');
  expect(decisions(root)).toHaveLength(1);
});

// Helpers

test('makeVerified opens every gate of a high change, with a decision only when one is asked', () => {
  for (const [spec, count] of [[SPEC_OK, 0], [UNCHECKED_SPEC, 1]] as const) {
    const root = high(spec);
    makeVerified(root, 'c1');
    const change = loadChange(root, 'c1');
    expect(change.decisions).toHaveLength(count);
    expect(flowGates(change, changeHashes(change), []).accept.open).toBe(true);
    expect(cli(root, ['gate', 'c1', 'archive']).exitCode).toBe(0);
  }
});

// The old name

const LINE = '"openintend review" is now "openintend accept": run "openintend accept c1"';

test('the old word on an intent-first change: one line naming accept, exit 2, nothing recorded', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerified(root, 'c1');
  const before = snapshot(root);
  const r = runReview({ cwd: root, change: 'c1' });
  expect(r).toEqual({ exitCode: 2, stdout: '', stderr: LINE });
  expect(r.stderr.split('\n')).toHaveLength(1);
  expect(snapshot(root)).toEqual(before);
});

test('the old word through the CLI asks nothing, with or without a terminal, and records nothing', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  const before = snapshot(root);
  const r = cli(root, ['review', 'c1'], 'Ada\n1\n1\n');
  expect(r.exitCode).toBe(2);
  expect(r.stdout).toBe('');
  expect(r.stderr.trim()).toBe(LINE);
  expect(snapshot(root)).toEqual(before);
});

test('the old word on an earlier-workflow change still points at fidelity --review', () => {
  const root = project(changeFiles('c1', { risk: 'high' }));
  const r = runReview({ cwd: root, change: 'c1' });
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('"c1" is not an intent-first change: use "openintend fidelity c1 --review"');
});

test('the old word is not in the list of commands', () => {
  const root = project({});
  const help = cli(root, ['--help']).stdout;
  expect(help).not.toMatch(/^ {2}review\b/m);
  expect(help).toMatch(/^\s+accept\b/m);
});

// readable-approve: the prompt is wrapped to the terminal; accept is bound by hashes,
// the run and fidelity.md, never by its width.
const LONG_REASON =
  'read by hand by a person who opens the file and compares every line of it with what the intent asks for, one by one';
const LONG_SPEC = `${UNCHECKED_SPEC.replace('read by hand', LONG_REASON)}## Assumptions\n### Assumption: Z\n${LONG_REASON}.\n`;

test('readable-approve: no line wider than the width', async () => {
  for (const screen of [undefined, { columns: 60 }]) {
    const root = verified(LONG_SPEC);
    const terminal = fakeTerminal(ACCEPT_WITH_GAPS, true, screen);
    await ask(root, ACCEPT_WITH_GAPS, terminal);
    const shown = terminal.output();
    const prompt = shown.slice(0, shown.indexOf('Your name'));
    const width = screen?.columns ?? 80;
    expect(prompt.split('\n').filter((l) => l.length > width && l.trim().replace(/^(- |\d+\. )/, '').includes(' '))).toEqual([]);
    expect(words(prompt)).toContain(`cap / constraint / A: ${LONG_REASON}`);
    expect(words(prompt)).toContain(`cap / Z: ${LONG_REASON}.`);
  }
});

test('readable-approve: a resize does not refuse', async () => {
  const root = verified(LONG_SPEC);
  const terminal = fakeTerminal(ACCEPT_WITH_GAPS, true, { columns: 100, resizeTo: 50 });
  const r = await ask(root, ACCEPT_WITH_GAPS, terminal);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(decisions(root)).toHaveLength(1);
});
