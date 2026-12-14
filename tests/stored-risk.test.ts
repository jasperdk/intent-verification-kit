// The change stored-risk (#415): an approved change can state a capability's stored risk.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { effectiveRisk } from '../src/change/capabilities.js';
import { flowGates, reviewNeeded } from '../src/change/gates.js';
import { changeHashes } from '../src/change/hashes.js';
import { loadChange } from '../src/change/load.js';
import { runArchive } from '../src/commands/archive.js';
import { briefPrompt, intentPrompt } from '../src/commands/approve.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runValidate } from '../src/commands/validate.js';
import { runVerify } from '../src/commands/verify.js';
import type { Runner } from '../src/verify/run.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED } from './helpers/project.js';
import { makeVerified, passingRunner } from './helpers/workflow.js';

/** An intent valid at every risk. */
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A canonical capability stored at `risk`. */
const canonical = (capability: string, risk: string, spec = SPEC_OK) => ({
  [`ivk/intents/${capability}/intent.md`]: HIGH_INTENT,
  [`ivk/intents/${capability}/spec.md`]: spec.replace('# Spec: cap', `# Spec: ${capability}`),
  [`ivk/intents/${capability}/capability.yaml`]: `risk: ${risk}\n`,
});

/** One entry of `risk_statements:`. */
const statement = (capability: string, from: string, to: string, reason = 'Text only; the tests check it.') =>
  `  - capability: ${capability}\n    from: ${from}\n    to: ${to}\n    reason: "${reason}"\n`;

const statements = (...entries: string[]) => `risk_statements:\n${entries.join('')}`;

/** A change that holds nothing but risk statements. */
const onlyStatements = (id: string, risk: string, ...entries: string[]) => ({
  [`ivk/changes/${id}/change.yaml`]: `id: ${id}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\n${statements(...entries)}`,
});

const stored = (root: string, capability: string) => readFileSync(join(root, `ivk/intents/${capability}/capability.yaml`), 'utf8');
const archive = (root: string, id = 'c1', runner: Runner = passingRunner) => runArchive({ cwd: root, change: id, runner });

interface Report {
  path: string;
  issues: Array<{ level: string; code: string; message: string }>;
}
function validate(root: string): { exitCode: number; issues: Report['issues'] } {
  const r = runValidate({ cwd: root, json: true });
  const reports = (JSON.parse(r.stdout) as { files?: Report[]; reports?: Report[] });
  const all = reports.files ?? reports.reports ?? [];
  return { exitCode: r.exitCode, issues: all.flatMap((report) => report.issues) };
}
const codes = (issues: Report['issues'], level: string) => issues.filter((i) => i.level === level).map((i) => i.code);
const oneLine = (text: string) => text.replace(/\s+/g, ' ');
const intentGate = (root: string, id = 'c1') => {
  const change = loadChange(root, id);
  return flowGates(change, changeHashes(change), []).intent;
};

test('a statement lowers the stored risk', () => {
  const root = project({
    ...canonical('cap', 'high'),
    ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, extra: statements(statement('cap', 'high', 'standard')) }),
  });
  makeVerified(root, 'c1');
  expect(archive(root)).toMatchObject({ exitCode: 0 });
  expect(stored(root, 'cap')).toBe('risk: standard\n');
});

test('a statement keeps a risk the change would raise', () => {
  const root = project({
    ...canonical('cap', 'standard'),
    ...canonical('other', 'standard'),
    ...flow2Files('c1', {
      risk: 'high',
      intent: HIGH_INTENT,
      extra: `capabilities: [other]\n${statements(statement('cap', 'standard', 'standard'))}`,
    }),
  });
  makeVerified(root, 'c1');
  expect(archive(root)).toMatchObject({ exitCode: 0 });
  expect(stored(root, 'cap')).toBe('risk: standard\n');
  expect(stored(root, 'other')).toBe('risk: high\n');
});

test('a statement may not raise', () => {
  const root = project({ ...canonical('cap', 'standard'), ...onlyStatements('c1', 'standard', statement('cap', 'standard', 'high')) });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(1);
  expect(codes(issues, 'error')).toContain('risk-statement-raises');
});

test('malformed statements are reported', () => {
  const variants = [
    '  - capability: cap\n    from: high\n    to: standard\n',
    statement('cap', 'high', 'severe'),
    statement('cap', 'high', 'standard', ''),
    statement('cap', 'high', 'standard') + statement('cap', 'high', 'low'),
    '  - just a line\n',
  ];
  for (const entries of [...variants.map((v) => statements(v)), 'risk_statements: yes\n']) {
    const root = project({
      ...canonical('cap', 'high'),
      'ivk/changes/c1/change.yaml': `id: c1\nflow: 2\nrisk: standard\nimplementer: agent:test\n${entries}`,
    });
    const { exitCode, issues } = validate(root);
    expect(exitCode, entries).toBe(1);
    expect(codes(issues, 'error'), entries).toContain('risk-statement-invalid');
  }
});

test('a statement another archive overtook is a warning', () => {
  const root = project({
    ...canonical('cap', 'high'),
    ...onlyStatements('c1', 'standard', statement('cap', 'standard', 'standard'), statement('gone', 'high', 'standard')),
  });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(0);
  expect(codes(issues, 'warning')).toEqual(expect.arrayContaining(['risk-statement-moved', 'risk-statement-unknown']));
});

test('archive refuses a statement for a capability that does not exist', () => {
  const root = project({
    ...canonical('cap', 'high'),
    ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, extra: statements(statement('gone', 'high', 'standard')) }),
  });
  approveIntentAs(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/gone/);
});

test('a change of statements only is validated, verified and archived', () => {
  const root = project({
    ...canonical('one', 'high'),
    ...canonical('two', 'high'),
    ...canonical('three', 'standard'),
    ...onlyStatements('c1', 'standard', statement('one', 'high', 'standard'), statement('two', 'high', 'low'), statement('three', 'standard', 'low')),
  });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(0);
  expect(issues.filter((i) => /c1/.test(i.message) || i.level === 'error')).toEqual([]);
  approveIntentAs(root, 'c1');
  expect(intentGate(root).open).toBe(true);
  const calls: string[] = [];
  const runner: Runner = (command) => {
    calls.push(command);
    return passingRunner(command);
  };
  expect(runVerify({ cwd: root, change: 'c1', runner })).toMatchObject({ exitCode: 0 });
  expect(calls.length).toBeGreaterThan(0);
  const before = readFileSync(join(root, 'ivk/intents/one/intent.md'), 'utf8');
  expect(archive(root)).toMatchObject({ exitCode: 0 });
  expect([stored(root, 'one'), stored(root, 'two'), stored(root, 'three')]).toEqual(['risk: standard\n', 'risk: low\n', 'risk: low\n']);
  expect(readFileSync(join(root, 'ivk/intents/one/intent.md'), 'utf8')).toBe(before);
});

test('a change of statements only asks for an acceptance only as today', () => {
  const asked = (spec: string) => {
    const root = project({ ...canonical('cap', 'high', spec), ...onlyStatements('c1', 'standard', statement('cap', 'high', 'standard')) });
    approveIntentAs(root, 'c1');
    expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner })).toMatchObject({ exitCode: 0 });
    return reviewNeeded(loadChange(root, 'c1'));
  };
  expect(asked(SPEC_UNCHECKED)).toBe(true);
  expect(asked(SPEC_OK)).toBe(false);
});

test('the prompts show every move of a stored risk', () => {
  const root = project({
    ...canonical('cap', 'standard'),
    ...canonical('low1', 'high'),
    ...flow2Files('c1', {
      risk: 'high',
      intent: HIGH_INTENT,
      extra: statements(statement('low1', 'high', 'standard', 'Text only; the tests check every page.')),
    }),
  });
  const change = loadChange(root, 'c1');
  for (const prompt of [intentPrompt(change, false, 80), briefPrompt(change, 1, 1, 80)]) {
    const text = oneLine(prompt);
    expect(text).toContain('Stored risk:');
    expect(text).toContain('low1: high -> standard. Stated: Text only; the tests check every page.');
    expect(text).toContain("cap: standard -> high, raised by this change's risk");
  }
});

test('a prompt without a move of a stored risk is as before', () => {
  const root = project({ ...canonical('cap', 'standard'), ...flow2Files('c1', { risk: 'standard', intent: HIGH_INTENT }) });
  const change = loadChange(root, 'c1');
  for (const prompt of [intentPrompt(change, false, 80), briefPrompt(change, 1, 1, 80)]) {
    expect(prompt).not.toMatch(/stored risk/i);
  }
});

test('the instructions propose a statement', () => {
  const root = project();
  for (const artefact of ['intent', 'delta']) {
    const r = runInstructions({ cwd: root, artefact });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('risk_statements');
    expect(oneLine(r.stdout)).toMatch(/high-risk change only rewords/);
  }
});

test('editing a statement closes the intent gate', () => {
  const root = project({ ...canonical('cap', 'high'), ...onlyStatements('c1', 'standard', statement('cap', 'high', 'standard')) });
  approveIntentAs(root, 'c1');
  expect(intentGate(root).open).toBe(true);
  const file = join(root, 'ivk/changes/c1/change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace('to: standard', 'to: low'));
  expect(intentGate(root)).toMatchObject({ open: false, reason: 'stale' });
});

test('a stored risk that moved after the approval closes the gate', () => {
  const root = project({ ...canonical('cap', 'standard'), ...onlyStatements('c1', 'high', statement('cap', 'standard', 'standard')) });
  approveIntentAs(root, 'c1');
  expect(intentGate(root).open).toBe(true);
  writeFileSync(join(root, 'ivk/intents/cap/capability.yaml'), 'risk: high\n');
  expect(intentGate(root)).toMatchObject({ open: false, reason: 'stored risk moved: cap is high, the approval saw standard' });
});

test('the change is held to the stored risk from before it', () => {
  const root = project({ ...canonical('cap', 'high'), ...onlyStatements('c1', 'low', statement('cap', 'high', 'low')) });
  expect(effectiveRisk(loadChange(root, 'c1'))).toBe('high');
});

test('without statements the approval hash and the archive are as before', () => {
  const files = { ...canonical('cap', 'standard'), ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT }) };
  const root = project(files);
  const withEmpty = project({ ...files, 'ivk/changes/c1/change.yaml': `${files['ivk/changes/c1/change.yaml']}risk_statements: []\n` });
  expect(changeHashes(loadChange(withEmpty, 'c1')).approval).toBe(changeHashes(loadChange(root, 'c1')).approval);
  makeVerified(root, 'c1');
  expect(archive(root)).toMatchObject({ exitCode: 0 });
  expect(stored(root, 'cap')).toBe('risk: high\n');
});
