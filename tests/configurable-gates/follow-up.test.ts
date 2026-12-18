import { cpSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import { runGuard } from '../../src/commands/guard.js';
import { guard } from '../../src/guard/guard.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { repo } from '../helpers/remote.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

/**
 * configurable-gates, as its archived intent, spec and design say: a person's answer stands
 * under the policy, the owner's own policy step can pass the guard, and a policy record has
 * one shape.
 */

const NOW = new Date('2026-12-18T10:00:00.000Z');
const failingRunner: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'failed' });
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const BASE_CONFIG = 'version: 1\ndefault_risk: standard\n';
const STANDARD_ONLY = `${BASE_CONFIG}risk:\n  standard:\n    intent: policy\n`;
const HIGH_ONLY = `${BASE_CONFIG}risk:\n  high:\n    intent: policy\n`;
const BOTH = `${BASE_CONFIG}risk:\n  standard:\n    intent: policy\n  high:\n    intent: policy\n`;
const CONFIG = 'ivk/config.yaml';
const RECORD = '  - step: intent\n    key: risk.standard.intent\n    value: policy\n    commit: null\n';

const gate = (root: string, id: string) => runGate({ cwd: root, change: id, step: 'intent' });
const changeText = (root: string, id: string) => readFileSync(join(root, 'ivk/changes', id, 'change.yaml'), 'utf8');

function copyOf(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-gates-follow-up-')));
  cpSync(root, copy, { recursive: true });
  return copy;
}

test("configurable-gates follow-up: a person's revise-intent answer stands under the policy", () => {
  const root = project({ ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }) }, HIGH_ONLY);
  expect(gate(root, 'c1').exitCode).toBe(0);
  expect(runVerify({ cwd: root, change: 'c1', red: true, runner: failingRunner, now: NOW }).exitCode).toBe(0);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  // A person is asked and answers that the intent is wrong.
  decideAs(root, 'c1', 'revise-intent', 'the intent is wrong', NOW);
  const closed = gate(root, 'c1');
  expect(closed.exitCode).toBe(1);
  expect(closed.stdout).toContain('revise-intent');
  expect(closed.stdout).toContain('ivk approve c1');
  // Whatever happens to the spec afterwards, the answer stands until a person approves.
  write(root, { 'ivk/changes/c1/specs/cap/spec.md': SPEC_OK });
  runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW });
  expect(gate(root, 'c1').exitCode).toBe(1);
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(1);
  expect(readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').trim()).toBe('');
  // A person's approval after the answer opens it again.
  approveIntentAs(root, 'c1');
  expect(gate(root, 'c1').exitCode).toBe(0);
});

test("configurable-gates follow-up: the owner's policy step with a policy-opened change open", () => {
  const base = project(flow2Files('c1'), STANDARD_ONLY);
  expect(gate(base, 'c1').exitCode).toBe(0);
  const head = copyOf(base);
  write(head, { [CONFIG]: BOTH });
  const plain = guard({ base, head });
  const aboutC1 = plain.violations.filter((v) => v.startsWith('c1:'));
  expect(aboutC1.length).toBeGreaterThan(0);
  // Every finding is the owner's: the label, counted from a named owner, waives them, nothing else does.
  expect(plain.violations.every((v) => plain.ownerStep.includes(v))).toBe(true);
  expect(guard({ base, head, allowOwnerStep: true }).violations).toEqual([]);

  // A gate closed for another reason as well stays a finding the label does not waive.
  const broken = copyOf(head);
  write(broken, { 'ivk/changes/c1/intents/cap/intent.md': '# Intent: cap\n', 'ivk/changes/c1/change.yaml': `${changeText(head, 'c1')}# note\n` });
  const labelled = guard({ base, head: broken, allowOwnerStep: true });
  expect(labelled.violations.some((v) => v.startsWith('c1:'))).toBe(true);
});

test('configurable-gates follow-up: a policy record has one shape', () => {
  const shapes: Array<[string, string]> = [
    [BASE_CONFIG, 'policy:\n  step: intent\n  key: risk.standard.intent\n  value: policy\n  commit: null\n'],
    [BASE_CONFIG, 'policy: "opened by policy risk.standard.intent"\n'],
    [STANDARD_ONLY, `policy:\n${RECORD}    by: human\n`],
  ];
  for (const [config, policy] of shapes) {
    const base = project(flow2Files('c1'), config);
    const head = copyOf(base);
    write(head, { 'ivk/changes/c1/change.yaml': `${changeText(base, 'c1')}${policy}` });
    for (const allowOwnerStep of [false, true]) {
      const { violations } = guard({ base, head, allowOwnerStep });
      expect(violations.some((v) => v.startsWith('ivk/changes/c1/change.yaml: policy:')), policy).toBe(true);
    }
    const validated = runValidate({ cwd: head });
    expect(validated.exitCode, policy).not.toBe(0);
    expect(validated.stdout + validated.stderr).toContain('policy-record-invalid');
  }
  // The shape verify writes passes both.
  const base = project(flow2Files('c1'), STANDARD_ONLY);
  const head = copyOf(base);
  write(head, { 'ivk/changes/c1/change.yaml': `${changeText(base, 'c1')}policy:\n${RECORD}` });
  expect(guard({ base, head }).violations).toEqual([]);
  expect(runValidate({ cwd: head }).exitCode).toBe(0);
});

test("configurable-gates follow-up: a policy record's commit is the default branch's", () => {
  // Only a full commit hash, or null where no default branch was read.
  for (const commit of ['human', '"not a commit"', '""', 'deadbeef', `"${'0'.repeat(40)}"`]) {
    const base = project(flow2Files('c1'), STANDARD_ONLY);
    const head = copyOf(base);
    write(head, { 'ivk/changes/c1/change.yaml': `${changeText(base, 'c1')}policy:\n${RECORD.replace('commit: null', `commit: ${commit}`)}` });
    expect(guard({ base, head, allowOwnerStep: true }).violations.some((v) => v.startsWith('ivk/changes/c1/change.yaml: policy:')), commit).toBe(true);
    expect(runValidate({ cwd: head }).stdout, commit).toContain('policy-record-invalid');
  }

  // Under git, the guard holds the commit to one of the base branch's.
  const r = repo({ ...flow2Files('c1'), [CONFIG]: STANDARD_ONLY });
  const onMain = r.git(r.clone, 'rev-parse', 'HEAD');
  r.git(r.clone, 'switch', '--quiet', '-c', 'work');
  const withCommit = (commit: string) =>
    write(r.root, { 'ivk/changes/c1/change.yaml': `${changeText(r.root, 'c1').replace(/policy:[\s\S]*$/, '')}policy:\n${RECORD.replace('commit: null', `commit: ${commit}`)}` });
  withCommit(onMain);
  r.git(r.clone, 'commit', '-qam', 'record');
  expect(runGuard({ cwd: r.root, base: 'origin/main', env: {} }).exitCode).toBe(0);
  const onBranch = r.git(r.clone, 'rev-parse', 'HEAD');
  withCommit(onBranch);
  r.git(r.clone, 'commit', '-qam', 'record again');
  const branch = runGuard({ cwd: r.root, base: 'origin/main', env: {} });
  expect(branch.exitCode).toBe(1);
  expect(branch.stdout).toContain('ivk/changes/c1/change.yaml: policy:');
});

test('configurable-gates follow-up: a change archived in the pull request has its policy records judged', () => {
  const base = project(flow2Files('c1'), STANDARD_ONLY);
  const archivedWith = (edit: ((text: string) => string) | null) => {
    const head = copyOf(base);
    expect(runVerify({ cwd: head, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
    if (edit !== null) write(head, { 'ivk/changes/c1/change.yaml': edit(changeText(head, 'c1')) });
    expect(runArchive({ cwd: head, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
    return head;
  };
  const policyFindings = (head: string, allowOwnerStep = false) =>
    guard({ base, head, allowOwnerStep }).violations.filter((v) => /^ivk\/changes\/archive\/[^/]+-c1\/change\.yaml: policy:/.test(v));
  // What verify wrote passes.
  expect(policyFindings(archivedWith(null))).toEqual([]);
  const forged: Array<(text: string) => string> = [
    (text) => text.replace(/policy:[\s\S]*$/, 'policy:\n  step: intent\n'),
    (text) => `${text.trimEnd()}\n    by: human\n`,
    (text) => text.replace('key: risk.standard.intent', 'key: risk.high.intent'),
    (text) => `${text.trimEnd()}\n${RECORD.replace('intent\n', 'accept\n').replace('risk.standard.intent', 'risk.standard.acceptance').replace('value: policy', 'value: never')}`,
  ];
  for (const edit of forged) {
    const head = archivedWith(edit);
    expect(policyFindings(head).length, edit.toString()).toBeGreaterThan(0);
    expect(policyFindings(head, true).length, edit.toString()).toBeGreaterThan(0);
  }
});
