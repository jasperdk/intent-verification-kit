import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../src/commands/archive.js';
import { runBlock } from '../src/commands/block.js';
import { runGate } from '../src/commands/gate.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runLedger } from '../src/commands/ledger.js';
import { runLoop } from '../src/commands/loop.js';
import { runNew } from '../src/commands/new.js';
import { runStatus } from '../src/commands/status.js';
import { runValidate } from '../src/commands/validate.js';
import { runVerify } from '../src/commands/verify.js';
import { guard } from '../src/guard/guard.js';
import { checkWrite } from '../src/hooks/rules.js';
import type { Runner } from '../src/verify/run.js';
import { approveIntentAs } from './helpers/cli.js';
import { repoFile } from './helpers/docs.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from './helpers/project.js';
import { onMain, repo } from './helpers/remote.js';
import { passingRunner } from './helpers/workflow.js';

/**
 * configurable-gates: a project hands the intent approval (and, as before, the acceptance)
 * to its risk policy per class. The tests drive the commands as an agent would, without a
 * terminal, and the guard and the hook as CI and the harness would.
 */

const NOW = new Date('2026-12-17T10:00:00.000Z');
const failingRunner: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'failed' });
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const BASE_CONFIG = 'version: 1\ndefault_risk: standard\n';
const config = (risk: string) => `${BASE_CONFIG}${risk}`;
const STANDARD_ONLY = config('risk:\n  standard:\n    intent: policy\n');
/** Every person step handed to the policy; `default_risk: low`, since a change below it stays a person's. */
const LIGHTS_OFF = `version: 1\ndefault_risk: low\n${'risk:\n  low:\n    intent: policy\n  standard:\n    intent: policy\n  high:\n    intent: policy\n    acceptance: never\n'}`;
const CONFIG = 'ivk/config.yaml';

const gate = (root: string, id: string, step = 'intent') => runGate({ cwd: root, change: id, step });
const changeYaml = (root: string, id: string) => parse(readFileSync(join(root, 'ivk/changes', id, 'change.yaml'), 'utf8')) as Record<string, unknown>;
const ledgerLines = (root: string) =>
  readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
const lineOf = (root: string, id: string) => ledgerLines(root).find((l) => l.id === id && l.type === 'archive')!;

/** A copy of a project folder, as a guard's base. */
function copyOf(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-gates-base-')));
  cpSync(root, copy, { recursive: true });
  return copy;
}

/** Verify a change red (every check failing), then green. */
function redThenGreen(root: string, id: string) {
  expect(runVerify({ cwd: root, change: id, red: true, runner: failingRunner, now: NOW }).exitCode).toBe(0);
  return runVerify({ cwd: root, change: id, runner: passingRunner, now: NOW });
}

test('configurable-gates: the person steps are documented', () => {
  const readme = repoFile('README.md');
  const page = repoFile('docs/workflow.md');
  for (const text of [readme, page]) {
    expect(text).toContain('risk.<class>.intent');
    expect(text).toContain('risk.<class>.acceptance');
  }
  // Every step that always stays a person's is named on the page.
  for (const step of ['risk statement', 'default_risk', 'force_high', 'ivk override', 'ivk verdict', 'weakens the risk policy']) {
    expect(page).toContain(step);
  }
  expect(page).toMatch(/lights-off/i);
});

test('configurable-gates: the intent rule per class', () => {
  const root = project(
    { ...flow2Files('std', { risk: 'standard' }), ...flow2Files('hi', { risk: 'high', intent: HIGH_INTENT }) },
    STANDARD_ONLY,
  );
  const std = gate(root, 'std');
  expect(std.exitCode).toBe(0);
  expect(std.stdout).toContain('by policy risk.standard.intent: policy');
  const hi = gate(root, 'hi');
  expect(hi.exitCode).toBe(1);
  expect(hi.stdout).toContain('ivk approve hi');
  // status and loop agree with the gate.
  const status = JSON.parse(runStatus({ cwd: root, change: 'std', json: true }).stdout);
  expect(status.gates.intent).toMatchObject({ open: true });
  expect(status.next.who).not.toBe('owner');
  expect(runLoop({ cwd: root, change: 'std' }).exitCode).toBe(1);
  expect(runLoop({ cwd: root, change: 'hi' }).exitCode).toBe(0);
  // The record is not a person's approval.
  expect(changeYaml(root, 'std').approvals ?? []).toEqual([]);
});

test('configurable-gates: no intent rule is today', () => {
  const files = flow2Files('c1');
  const today = project(files, BASE_CONFIG);
  const person = project(files, config('risk:\n  standard:\n    intent: person\n  high:\n    intent: person\n'));
  // `person` is today's rule: validate takes it without a word.
  expect(runValidate({ cwd: person }).exitCode).toBe(0);
  for (const root of [today, person]) {
    const g = gate(root, 'c1');
    expect(g.exitCode).toBe(1);
    expect(g.stdout).toBe('c1 intent: closed (no approval)\nNext (owner): ivk approve c1. An agent stops here and says so.');
    expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(1);
    expect(runLoop({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  }
  const human = (root: string) => runStatus({ cwd: root, change: 'c1' }).stdout;
  expect(human(person)).toBe(human(today));
  // Without a policy-opened gate verify writes no record and archive no policy fact.
  approveIntentAs(today, 'c1');
  expect(runVerify({ cwd: today, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  expect('policy' in changeYaml(today, 'c1')).toBe(false);
  expect(runArchive({ cwd: today, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  expect('policy' in lineOf(today, 'c1')).toBe(false);
});

test('configurable-gates: an unknown intent rule', () => {
  const root = project({}, config('risk:\n  low:\n    intent: maybe\n'));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/ivk\/config\.yaml:5 error risk-policy-invalid risk\.low\.intent "maybe" is not person or policy/);
});

test('configurable-gates: lights off from new to archive', () => {
  const root = project({}, LIGHTS_OFF);
  for (const risk of ['low', 'standard', 'high'] as const) {
    const id = `c-${risk}`;
    const capability = `cap-${risk}`;
    expect(runNew({ cwd: root, id, risk, implementer: 'agent:test', capabilities: [capability], now: NOW }).exitCode).toBe(0);
    write(root, {
      [`ivk/changes/${id}/intents/${capability}/intent.md`]: risk === 'high' ? HIGH_INTENT : INTENT_OK,
      [`ivk/changes/${id}/specs/${capability}/spec.md`]: risk === 'high' ? SPEC_UNCHECKED : SPEC_OK,
    });
    expect(gate(root, id).exitCode).toBe(0);
    expect(redThenGreen(root, id).exitCode).toBe(0);
    const archived = runArchive({ cwd: root, change: id, now: NOW, runner: passingRunner });
    expect(archived.stderr).toBe('');
    expect(archived.exitCode).toBe(0);
    expect(lineOf(root, id).review).toBeNull();
  }
  // The high change had an unchecked row: the default rules would have asked a person to accept it.
  expect(lineOf(root, 'c-high').policy).toEqual(
    expect.arrayContaining([expect.objectContaining({ step: 'accept', key: 'risk.high.acceptance', value: 'never' })]),
  );
});

test('configurable-gates: checks still decide', () => {
  const root = project(flow2Files('c1', { extra: 'red: required\n' }), LIGHTS_OFF);
  expect(gate(root, 'c1').exitCode).toBe(0);
  // No red run: the archive refuses, as it does with a person's approval.
  runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW });
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(1);
  // A failing check: verify fails and the archive refuses.
  expect(runVerify({ cwd: root, change: 'c1', red: true, runner: failingRunner, now: NOW }).exitCode).toBe(0);
  expect(runVerify({ cwd: root, change: 'c1', runner: failingRunner, now: NOW }).exitCode).toBe(1);
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: failingRunner }).exitCode).toBe(1);
  expect(ledgerLines(root)).toEqual([]);
});

test('configurable-gates: the record names the policy', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }), LIGHTS_OFF);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  const yaml = changeYaml(root, 'c1');
  expect(yaml.approvals ?? []).toEqual([]);
  expect(yaml.reviews ?? []).toEqual([]);
  const records = yaml.policy as Array<Record<string, unknown>>;
  expect(records).toEqual([
    { step: 'intent', key: 'risk.high.intent', value: 'policy', commit: null },
    { step: 'accept', key: 'risk.high.acceptance', value: 'never', commit: null },
  ]);
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  const line = lineOf(root, 'c1');
  expect(line.policy).toEqual(records);
  expect(line.approvals).toBe(0);
  expect(JSON.stringify(records)).not.toMatch(/human|reviewer/);
});

test('configurable-gates: a branch cannot open its own gate', () => {
  const r = repo(flow2Files('c1'));
  // The branch sets the policy; the default branch still has a person.
  r.git(r.clone, 'checkout', '-q', '-b', 'work');
  writeFileSync(join(r.root, CONFIG), STANDARD_ONLY);
  const g = gate(r.root, 'c1');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('ivk approve c1');

  // A policy record written on the branch is a finding: the base's policy does not give it.
  const base = project(flow2Files('c1'), BASE_CONFIG);
  const head = copyOf(base);
  write(head, {
    'ivk/changes/c1/change.yaml':
      readFileSync(join(head, 'ivk/changes/c1/change.yaml'), 'utf8') +
      'policy:\n  - step: intent\n    key: risk.standard.intent\n    value: policy\n    commit: null\n',
  });
  const { violations } = guard({ base, head });
  expect(violations.some((v) => v.includes('ivk/changes/c1/change.yaml') && v.includes('risk.standard.intent'))).toBe(true);
  // With the owner's label too: a policy record is never an owner step.
  expect(guard({ base, head, allowOwnerStep: true }).violations.some((v) => v.includes('risk.standard.intent'))).toBe(true);
  // The same record passes when the base's policy gives it.
  const policyBase = project(flow2Files('c1'), STANDARD_ONLY);
  const policyHead = copyOf(policyBase);
  write(policyHead, { 'ivk/changes/c1/change.yaml': readFileSync(join(head, 'ivk/changes/c1/change.yaml'), 'utf8') });
  expect(guard({ base: policyBase, head: policyHead }).violations).toEqual([]);
});

test('configurable-gates: open changes follow the setting', () => {
  const r = repo({ ...flow2Files('waits'), ...flow2Files('approved') }, {});
  onMain(r, { [CONFIG]: STANDARD_ONLY }, 'policy at standard');
  approveIntentAs(r.root, 'approved');
  expect(gate(r.root, 'waits').exitCode).toBe(0);
  expect(gate(r.root, 'approved').exitCode).toBe(0);

  onMain(r, { [CONFIG]: BASE_CONFIG }, 'a person again');
  expect(gate(r.root, 'waits').exitCode).toBe(1);
  expect(gate(r.root, 'approved').exitCode).toBe(0);

  onMain(r, { [CONFIG]: STANDARD_ONLY }, 'policy again');
  expect(gate(r.root, 'waits').exitCode).toBe(0);
  expect(gate(r.root, 'approved').stdout).toContain('approved by test:reviewer');
});

test('configurable-gates: policy changes are shown', () => {
  const root = project(
    {
      ...flow2Files('by-policy'),
      ...flow2Files('by-person', { risk: 'high', intent: HIGH_INTENT, capability: 'cap2' }),
      ...flow2Files('open-one', { capability: 'cap3' }),
    },
    STANDARD_ONLY,
  );
  approveIntentAs(root, 'by-person');
  for (const id of ['by-policy', 'by-person']) {
    expect(runArchive({ cwd: root, change: id, now: NOW, runner: passingRunner }).exitCode).toBe(0);
  }
  const overview = runStatus({ cwd: root }).stdout;
  expect(overview).toMatch(/Opened by policy, not by a person:\n\s+open-one\s+intent \(risk\.standard\.intent: policy\)/);

  const ledger = runLedger({ cwd: root }).stdout;
  const row = (id: string) => ledger.split('\n').find((l) => l.startsWith(`${id}  `))!;
  expect(row('by-policy')).toContain('by policy');
  expect(row('by-person')).not.toContain('by policy');
  expect(ledger).toContain('by policy 1');
  expect(ledger).toContain('Verdicts of changes a policy passed, per risk class');
  const json = JSON.parse(runLedger({ cwd: root, json: true }).stdout);
  expect(json.rows.find((r: { id: string }) => r.id === 'by-policy').policy).toBe(true);
  expect(json.policyVerdictRates).toHaveLength(1);
});

test('configurable-gates: a block stands', () => {
  const root = project(flow2Files('c1'), LIGHTS_OFF);
  expect(runBlock({ cwd: root, change: 'c1', reason: 'the intent is silent on deletion', now: NOW }).exitCode).toBe(0);
  const status = JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);
  expect(status.gates.intent.open).toBe(true);
  expect(status.next).toMatchObject({ who: 'owner', stop: 'blocked' });
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('waiting for a person');
  expect(runLoop({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

test('configurable-gates: instructions without a person', () => {
  const root = project({}, BASE_CONFIG);
  const loop = runInstructions({ cwd: root, artefact: 'loop' }).stdout;
  expect(loop).toMatch(/A block stands under any risk policy/);
  const intent = runInstructions({ cwd: root, artefact: 'intent' }).stdout;
  expect(intent).toMatch(/risk\.<class>\.intent is policy/);
  expect(intent).toContain('quote the request');
  expect(intent).toContain('*My call*');
});

test("configurable-gates: risk statements stay a person's", () => {
  const capability = {
    'ivk/intents/cap/intent.md': HIGH_INTENT,
    'ivk/intents/cap/spec.md': SPEC_OK,
    'ivk/intents/cap/capability.yaml': 'risk: high\n',
  };
  const statement = 'risk_statements:\n  - capability: cap\n    from: high\n    to: standard\n    reason: "Text only."\n';
  const root = project({ ...capability, ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, extra: statement }) }, LIGHTS_OFF);
  const g = gate(root, 'c1');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('risk statement');
  expect(g.stdout).toContain('ivk approve c1');
  // A change risk below default_risk stays a person's too.
  const low = project(flow2Files('c2', { risk: 'low' }), LIGHTS_OFF.replace('default_risk: low', 'default_risk: high'));
  const g2 = gate(low, 'c2');
  expect(g2.exitCode).toBe(1);
  expect(g2.stdout).toContain('below default_risk');
});

test('configurable-gates: the governing class decides', () => {
  const policy = config('risk:\n  standard:\n    intent: policy\n  high:\n    intent: person\n');
  const capability = {
    'ivk/intents/cap/intent.md': HIGH_INTENT,
    'ivk/intents/cap/spec.md': SPEC_OK,
    'ivk/intents/cap/capability.yaml': 'risk: high\n',
  };
  const root = project({ ...capability, ...flow2Files('c1', { risk: 'standard', intent: HIGH_INTENT }) }, policy);
  const g = gate(root, 'c1');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('ivk approve c1');

  // The guard reports a policy record the governing class does not give.
  const head = copyOf(root);
  write(head, {
    'ivk/changes/c1/change.yaml':
      readFileSync(join(root, 'ivk/changes/c1/change.yaml'), 'utf8') +
      'policy:\n  - step: intent\n    key: risk.standard.intent\n    value: policy\n    commit: null\n',
  });
  expect(guard({ base: root, head }).violations.some((v) => v.includes('risk.standard.intent'))).toBe(true);

  // A zone path needs a covering change of risk high; a standard change the policy opened is none.
  const zoned = project(flow2Files('c2', { risk: 'standard' }), `${policy}force_high:\n  - "src/**"\n`);
  const zonedHead = copyOf(zoned);
  write(zonedHead, { 'src/a.ts': 'export {};\n', 'ivk/changes/c2/design.md': '# Design\nchanged\n' });
  expect(guard({ base: zoned, head: zonedHead }).violations.some((v) => v.includes('src/a.ts'))).toBe(true);
});

test('configurable-gates: the hook refuses a weaker policy', () => {
  const root = project({}, BASE_CONFIG);
  const refusal = checkWrite(root, join(root, CONFIG), config('risk:\n  high:\n    intent: policy\n'));
  expect(refusal).toMatch(/^Refused: /);
  expect(refusal).toContain('risk.high.intent');
  expect(refusal).toContain('Next (owner)');
  // A stronger policy, or the same, passes.
  expect(checkWrite(root, join(root, CONFIG), config('risk:\n  standard:\n    acceptance: always\n'))).toBeNull();
  expect(checkWrite(root, join(root, CONFIG), BASE_CONFIG)).toBeNull();
});
