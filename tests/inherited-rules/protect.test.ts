// inherited-rules (#466): the hooks, the guard and the ledger check protect a rule set like a canonical intent and spec.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runLedger } from '../../src/commands/ledger.js';
import { guard } from '../../src/guard/guard.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { change, context, copy, flat, inContext, ruleSet, ruleSetInChange, ruleSpec } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const RULES = [{ name: 'Logs have a time' }];

/** A project with an approved, verified change that creates the project rule set. */
function ready(): string {
  const root = project({ ...flat('old'), ...change('c1', '', ruleSetInChange('rules', RULES)) });
  makeVerified(root, 'c1');
  return root;
}
const archive = (root: string) => {
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
};

test('the hook refuses an edit of a rule set', () => {
  const root = project({ ...flat('old'), ...ruleSet('rules', RULES) });
  for (const path of ['ivk/rules/intent.md', 'ivk/rules/spec.md', 'ivk/rules/capability.yaml']) {
    expect(checkWrite(root, path, 'x'), path).toMatch(/Rule 4/);
  }
});

test('the guard finds a rule set changed other than by an archive', () => {
  const base = project({ ...flat('old'), ...context('billing'), ...inContext('billing', 'invoices'), ...ruleSet('rules', RULES) });
  const edits: Array<[string, (head: string) => void, string]> = [
    ['a project rule', (head) => writeFileSync(join(head, 'ivk/rules/spec.md'), ruleSpec('rules', [{ name: 'Logs have a time', checks: ['true'] }])), 'ivk/rules/spec.md'],
    ['a context rule by hand', (head) => {
      mkdirSync(join(head, 'ivk/contexts/billing/rules'), { recursive: true });
      writeFileSync(join(head, 'ivk/contexts/billing/rules/intent.md'), '# rules/billing\n');
    }, 'ivk/contexts/billing/rules/intent.md'],
  ];
  for (const [what, edit, path] of edits) {
    const head = copy(base);
    edit(head);
    const { violations } = guard({ base, head, allowOwnerStep: true });
    expect(violations.some((v) => v.startsWith(`${path}:`)), `${what}: ${violations.join('\n')}`).toBe(true);
  }

  const before = ready();
  const archived = copy(before);
  archive(archived);
  expect(guard({ base: before, head: archived })).toEqual({ violations: [], notices: [], ownerStep: [], closedGates: [] });
});

test('ledger check finds a rule set that differs from its ledger line', () => {
  const root = ready();
  archive(root);
  expect(runLedger({ cwd: root, check: true }).exitCode).toBe(0);
  const file = join(root, 'ivk/rules/intent.md');
  const text = readFileSync(file, 'utf8');
  writeFileSync(file, `${text}\nedited\n`);
  const r = runLedger({ cwd: root, check: true });
  expect(r.exitCode).toBe(1);
  expect(r.stdout + r.stderr).toContain('ivk/rules');
  writeFileSync(file, text);
  expect(runLedger({ cwd: root, check: true }).exitCode).toBe(0);
});
