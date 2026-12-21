import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runGate } from '../src/commands/gate.js';
import { runValidate } from '../src/commands/validate.js';
import { guard } from '../src/guard/guard.js';
import { repoFile } from './helpers/docs.js';
import { flow2Files, project, write } from './helpers/project.js';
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
