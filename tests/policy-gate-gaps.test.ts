import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { acceptanceAsked } from '../src/change/gates.js';
import { loadChange } from '../src/change/load.js';
import { runGate } from '../src/commands/gate.js';
import { runValidate } from '../src/commands/validate.js';
import { guard } from '../src/guard/guard.js';
import { approveIntentAs } from './helpers/cli.js';
import { repoFile } from './helpers/docs.js';
import { flow2Files, INTENT_OK, project, write } from './helpers/project.js';
import { onMain, repo } from './helpers/remote.js';

// policy-gate-gaps: default_risk read from the default branch, an owner's stronger setting,
// one policy record per step, and the local default branch as a documented limit.

const CONFIG = 'ivk/config.yaml';
const POLICY = 'risk:\n  standard:\n    intent: policy\n';
const withDefault = (risk: string) => `version: 1\ndefault_risk: ${risk}\n${POLICY}`;
const STANDARD_ONLY = withDefault('standard');
const gate = (root: string, id: string) => runGate({ cwd: root, change: id, step: 'intent' });

function copyOf(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-gaps-head-')));
  cpSync(root, copy, { recursive: true });
  return copy;
}

const record = (key: string) => `  - step: intent\n    key: ${key}\n    value: policy\n    commit: null\n`;

test('policy-gate-gaps: default_risk counts from the default branch', () => {
  const r = repo(flow2Files('c1'));
  onMain(r, { [CONFIG]: STANDARD_ONLY }, 'policy at standard');
  expect(gate(r.root, 'c1').exitCode).toBe(0);

  // A branch that raises default_risk in its own config: the default branch's still counts.
  r.git(r.clone, 'checkout', '-q', '-b', 'raise');
  writeFileSync(join(r.root, CONFIG), withDefault('high'));
  const raised = gate(r.root, 'c1');
  expect(raised.exitCode).toBe(0);
  expect(raised.stdout).toContain('by policy risk.standard.intent');

  // A branch that lowers it below the default branch's opens nothing by policy.
  writeFileSync(join(r.root, CONFIG), withDefault('low'));
  const lowered = gate(r.root, 'c1');
  expect(lowered.exitCode).toBe(1);
  expect(lowered.stdout).toContain('default_risk');
});

test('policy-gate-gaps: a stronger setting is no finding', () => {
  const base = project(flow2Files('c1'), STANDARD_ONLY);
  expect(gate(base, 'c1').exitCode).toBe(0);

  // The owner raises default_risk while the policy-opened change is open.
  const raised = copyOf(base);
  write(raised, { [CONFIG]: withDefault('high') });
  expect(guard({ base, head: raised }).violations).toEqual([]);
  // Once that is the base, the change waits for a person.
  expect(gate(raised, 'c1').exitCode).toBe(1);

  // A stronger intent rule is no finding either.
  const person = copyOf(base);
  write(person, { [CONFIG]: 'version: 1\ndefault_risk: standard\nrisk:\n  standard:\n    intent: person\n' });
  expect(guard({ base, head: person }).violations).toEqual([]);

  // A weaker default fails without the owner's label and passes with it.
  const lowered = copyOf(base);
  write(lowered, { [CONFIG]: withDefault('low') });
  expect(guard({ base, head: lowered }).violations.some((v) => v.includes('default_risk'))).toBe(true);
  expect(guard({ base, head: lowered, allowOwnerStep: true }).violations).toEqual([]);
});

test('policy-gate-gaps: a step has one policy record', () => {
  for (const second of ['risk.standard.intent', 'risk.high.intent']) {
    const base = project(flow2Files('c1'), STANDARD_ONLY);
    const head = copyOf(base);
    const path = 'ivk/changes/c1/change.yaml';
    write(head, { [path]: `${readFileSync(join(head, path), 'utf8')}policy:\n${record('risk.standard.intent')}${record(second)}` });

    const out = runValidate({ cwd: head, json: true });
    expect(out.stdout).toContain('policy-record-invalid');
    expect(out.stdout).toContain('repeats the step \\"intent\\"');
    expect(out.exitCode).not.toBe(0);

    const finding = (v: string) => v.includes(path) && v.includes('repeats the step "intent"');
    expect(guard({ base, head }).violations.some(finding)).toBe(true);
    expect(guard({ base, head, allowOwnerStep: true }).violations.some(finding)).toBe(true);
  }
});

test('policy-gate-gaps: the local default branch is a documented limit', () => {
  const limits = repoFile('README.md').split('## Limits')[1]!.split('\n## ')[0]!;
  const workflow = repoFile('docs/workflow.md');
  for (const text of [limits, workflow].map((t) => t.replace(/\s+/g, ' '))) {
    expect(text).toMatch(/default branch as the checkout's git has it/);
    expect(text).toMatch(/stale or locally changed copy/);
    expect(text).toMatch(/the guard[^.]*is the check that binds/i);
  }
});

// A policy that is looser at a higher class: raising default_risk hands a step over.
const LOOSER_HIGH =
  'version: 1\ndefault_risk: standard\nrisk:\n  standard:\n    intent: person\n    acceptance: always\n  high:\n    intent: policy\n    acceptance: never\n';
const raised = (config: string) => config.replace('default_risk: standard', 'default_risk: high');
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
/** A change whose change.yaml declares no risk: it reads default_risk. */
function undeclared(id: string): Record<string, string> {
  const files = flow2Files(id, { intent: HIGH_INTENT });
  const path = `ivk/changes/${id}/change.yaml`;
  return { ...files, [path]: files[path]!.replace('risk: standard\n', '') };
}

test('policy-gate-gaps: an undeclared risk follows the default branch', () => {
  const r = repo(undeclared('c1'));
  onMain(r, { [CONFIG]: LOOSER_HIGH }, 'a policy looser at high');
  expect(gate(r.root, 'c1').exitCode).toBe(1);
  expect(acceptanceAsked(loadChange(r.root, 'c1'))).toBe(true);

  // A branch that raises its own default_risk hands neither step to the policy.
  r.git(r.clone, 'checkout', '-q', '-b', 'raise');
  writeFileSync(join(r.root, CONFIG), raised(LOOSER_HIGH));
  expect(gate(r.root, 'c1').exitCode).toBe(1);
  expect(acceptanceAsked(loadChange(r.root, 'c1'))).toBe(true);

  // The guard reports a policy record such a branch writes, with the owner's label too.
  const base = project(undeclared('c1'), LOOSER_HIGH);
  const head = copyOf(base);
  const path = 'ivk/changes/c1/change.yaml';
  write(head, { [CONFIG]: raised(LOOSER_HIGH), [path]: `${readFileSync(join(head, path), 'utf8')}policy:\n${record('risk.high.intent')}` });
  const finding = (v: string) => v.includes(path) && v.includes('risk.high.intent');
  expect(guard({ base, head }).violations.some(finding)).toBe(true);
  expect(guard({ base, head, allowOwnerStep: true }).violations.some(finding)).toBe(true);

  // Nor does a raise make an undeclared change one that covers a zone.
  const zoned = project(undeclared('c2'), 'version: 1\ndefault_risk: standard\nforce_high:\n  - "src/**"\n');
  approveIntentAs(zoned, 'c2');
  const zonedHead = copyOf(zoned);
  write(zonedHead, { [CONFIG]: 'version: 1\ndefault_risk: high\nforce_high:\n  - "src/**"\n', 'src/a.ts': 'export {};\n', 'ivk/changes/c2/design.md': '# Design\nchanged\n' });
  expect(guard({ base: zoned, head: zonedHead }).violations.some((v) => v.includes('src/a.ts'))).toBe(true);
});

test('policy-gate-gaps: a raise to a looser class is a weaker default', () => {
  const base = project(undeclared('c1'), LOOSER_HIGH);
  const head = copyOf(base);
  write(head, { [CONFIG]: raised(LOOSER_HIGH) });
  const weaker = (v: string) => v.includes('default_risk') && v.includes('weaker');
  expect(guard({ base, head }).violations.some(weaker)).toBe(true);
  expect(guard({ base, head, allowOwnerStep: true }).violations).toEqual([]);
});

test('policy-gate-gaps: a raise lets no change the policy opened cover a zone', () => {
  const zoned = (risk: string) =>
    `version: 1\ndefault_risk: ${risk}\nrisk:\n  standard:\n    intent: policy\n  high:\n    intent: policy\nforce_high:\n  - "src/**"\n`;
  const base = project(undeclared('c3'), zoned('standard'));
  expect(gate(base, 'c3').exitCode).toBe(0);
  const zone = (v: string) => v.includes('src/a.ts') && v.includes('force_high');
  for (const risk of ['standard', 'high']) {
    const head = copyOf(base);
    write(head, { [CONFIG]: zoned(risk), 'src/a.ts': 'export {};\n', 'ivk/changes/c3/design.md': '# Design\nchanged\n' });
    expect(guard({ base, head }).violations.some(zone), risk).toBe(true);
  }
});

test("policy-gate-gaps: a capability's unstored risk follows the default branch", () => {
  // A canonical capability without a stored risk, which a change with a declared risk touches.
  const canonical = { 'ivk/intents/cap/intent.md': HIGH_INTENT, 'ivk/intents/cap/spec.md': '# Spec: cap\n## Criteria\n' };
  const files = { ...canonical, ...flow2Files('c1', { intent: HIGH_INTENT }) };
  const r = repo(files);
  onMain(r, { [CONFIG]: LOOSER_HIGH }, 'a policy looser at high');
  expect(gate(r.root, 'c1').exitCode).toBe(1);
  r.git(r.clone, 'checkout', '-q', '-b', 'raise');
  writeFileSync(join(r.root, CONFIG), raised(LOOSER_HIGH));
  expect(gate(r.root, 'c1').exitCode).toBe(1);
  expect(acceptanceAsked(loadChange(r.root, 'c1'))).toBe(true);

  // The guard reports a policy record such a branch writes.
  const base = project(files, LOOSER_HIGH);
  const head = copyOf(base);
  const path = 'ivk/changes/c1/change.yaml';
  write(head, { [CONFIG]: raised(LOOSER_HIGH), [path]: `${readFileSync(join(head, path), 'utf8')}policy:\n${record('risk.high.intent')}` });
  expect(guard({ base, head }).violations.some((v) => v.includes(path) && v.includes('risk.high.intent'))).toBe(true);
});
