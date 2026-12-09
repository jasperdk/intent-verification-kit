import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { answerOf, ANSWERS, loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { readLedger } from '../../src/ledger.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

const C = 'openintend/changes/c1';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const verify = (root: string) => expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
const gates = (root: string) => {
  const change = loadChange(root, 'c1');
  return flowGates(change, changeHashes(change), []);
};
const status = (root: string) => JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);

/** A verified high change with an unchecked row, so an acceptance is asked. */
function verified() {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(root, 'c1');
  verify(root);
  return root;
}

/** Record an acceptance and give it the word it would have had before decision-words, as the old command wrote it. */
function recordedBefore(root: string, answer: 'accept-with-gaps' | 'fix' | 'revise-intent', old: string) {
  decideAs(root, 'c1', answer);
  const file = join(root, C, 'change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace(`decision: ${answer}`, `decision: ${old}`));
  expect(read(root, `${C}/change.yaml`)).toContain(`decision: ${old}`);
}

test('the four answers, and what each earlier word means', () => {
  expect(ANSWERS).toEqual(['accept', 'accept-with-gaps', 'fix', 'revise-intent']);
  expect(answerOf('accept')).toBe('accept');
  expect(answerOf('accept-deviation')).toBe('accept-with-gaps');
  expect(answerOf('correct')).toBe('fix');
  expect(answerOf('reopen')).toBe('revise-intent');
});

test('an earlier accept-deviation opens the accept gate and the change archives, its ledger line as written', () => {
  const root = verified();
  recordedBefore(root, 'accept-with-gaps', 'accept-deviation');
  expect(gates(root).accept).toMatchObject({ open: true, by: 'test:reviewer', note: expect.stringMatching(/^accept-with-gaps by /) });
  expect(status(root).next).toMatchObject({ command: 'openintend archive c1', who: 'implementer' });
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  const line = readLedger(read(root, 'openintend/ledger.jsonl'))[0].data as { review: unknown };
  expect(line.review).toEqual({ decision: 'accept-deviation', revisions: 1, changed_after: false, changed_files: 0 });
});

test('an earlier correct still sends the work back and asks a person again', () => {
  const root = verified();
  recordedBefore(root, 'fix', 'correct');
  expect(gates(root).accept).toEqual({ open: false, reason: 'answered fix' });
  expect(status(root).next.command).toBe('fix the implementation, then openintend verify c1');
  expect(status(root).decision.decision).toBe('fix');
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK });
  verify(root);
  // Every row is checked now, but the earlier correct still means a person says whether it is right.
  expect(status(root).next).toMatchObject({ command: 'openintend accept c1', who: 'owner' });
});

test('an earlier reopen still closes the intent gate until the intent is approved again', () => {
  const root = verified();
  recordedBefore(root, 'revise-intent', 'reopen');
  expect(gates(root).intent).toEqual({ open: false, reason: 'superseded by revise-intent' });
  expect(status(root).next).toMatchObject({ command: 'revise the intent', then: { command: 'openintend approve c1', who: 'owner' } });
  approveIntentAs(root, 'c1');
  expect(gates(root).intent.open).toBe(true);
});

test('an earlier record is never rewritten: a new acceptance after it is added in the new words', () => {
  const root = verified();
  recordedBefore(root, 'fix', 'correct');
  verify(root);
  decideAs(root, 'c1', 'accept-with-gaps');
  const text = read(root, `${C}/change.yaml`);
  expect(text).toContain('decision: correct');
  expect(text).toContain('decision: accept-with-gaps');
  expect(loadChange(root, 'c1').decisions.map((d) => d.decision)).toEqual(['correct', 'accept-with-gaps']);
});

test('a new acceptance is written with the new answer', () => {
  for (const [answer, gate] of [['accept-with-gaps', true], ['fix', false], ['revise-intent', false]] as const) {
    const root = verified();
    decideAs(root, 'c1', answer);
    expect(read(root, `${C}/change.yaml`)).toContain(`decision: ${answer}`);
    expect(gates(root).accept.open).toBe(gate);
  }
});

test('an answer that is no word, old or new, is a broken project file', () => {
  const root = verified();
  decideAs(root, 'c1', 'fix');
  const file = join(root, C, 'change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace('decision: fix', 'decision: review'));
  expect(() => loadChange(root, 'c1')).toThrow(/an acceptance needs/);
});
