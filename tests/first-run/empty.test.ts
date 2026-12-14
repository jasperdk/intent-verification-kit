// first-run: an empty change does not look ready.
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runApprove, runApproveAll } from '../../src/commands/approve.js';
import { runInit } from '../../src/commands/init.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { fakeTerminal } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from '../helpers/project.js';
import { EMPTY_CHANGE, NAME } from './setup.js';

vi.setConfig({ testTimeout: 30_000 });

test('an empty change is reported, not offered for approval', async () => {
  const root = project({ 'ivk/changes/e1/change.yaml': EMPTY_CHANGE('e1') });
  const v = runValidate({ cwd: root });
  expect(v.exitCode).toBe(1);
  expect(v.stdout).toMatch(/ivk\/changes\/e1\/change\.yaml\S* error change-empty /);

  const s = runStatus({ cwd: root, change: 'e1' });
  const next = s.stdout.split('\n').find((l) => l.startsWith('Next'))!;
  expect(next).not.toContain('ivk approve');
  expect(next).toContain('intent');

  const terminal = fakeTerminal(['', '1']);
  const a = await runApprove({ cwd: root, change: 'e1', terminal, defaultName: () => NAME });
  expect(a.exitCode).toBe(1);
  expect(a.stderr).toContain('changes nothing');
  expect(terminal.output()).toBe('');
  expect(loadChange(root, 'e1').approvals).toEqual([]);
});

test('approve all skips an empty change', async () => {
  const root = project({ 'ivk/changes/e1/change.yaml': EMPTY_CHANGE('e1'), ...flow2Files('c1') });
  const terminal = fakeTerminal(['', '1']);
  const r = await runApproveAll({ cwd: root, terminal, defaultName: () => NAME });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/e1: skipped.*changes nothing/);
  expect(terminal.output()).not.toContain('"e1"');
  expect(terminal.output()).toContain('"c1"');
  expect(loadChange(root, 'c1').approvals).toHaveLength(1);
  expect(loadChange(root, 'e1').approvals).toEqual([]);
});

test('a change of only a spec or a named capability is not empty', () => {
  const canonical = { 'ivk/intents/cap/intent.md': INTENT_OK, 'ivk/intents/cap/spec.md': SPEC_OK, 'ivk/intents/cap/capability.yaml': 'risk: standard\n' };
  const root = project({
    ...canonical,
    'ivk/changes/s1/change.yaml': EMPTY_CHANGE('s1'),
    'ivk/changes/s1/specs/cap/spec.md': SPEC_OK,
    'ivk/changes/n1/change.yaml': `${EMPTY_CHANGE('n1')}capabilities: [cap]\n`,
    'ivk/changes/r1/change.yaml':
      `${EMPTY_CHANGE('r1')}risk_statements:\n  - capability: cap\n    from: standard\n    to: low\n    reason: only words\n`,
  });
  const v = runValidate({ cwd: root });
  expect(v.stdout).not.toContain('change-empty');
  for (const id of ['s1', 'n1', 'r1']) expect(runStatus({ cwd: root, change: id }).stdout, id).not.toContain('changes nothing');
});

test('init suggests a change with a capability', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-first-run-')));
  expect(runInit({ cwd: root }).stdout).toContain('Open a first change: ivk new <id> --capability <name>');
});
