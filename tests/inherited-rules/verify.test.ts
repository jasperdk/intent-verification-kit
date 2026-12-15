// inherited-rules (#466): the checks of the rules in scope run with the change, and `verify` runs every rule set.
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { change, checkOf, context, count, flat, inContext, read, recording, ruleSet } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

function billing(extra: Record<string, string> = {}): string {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...ruleSet('rules', [{ name: 'Project one' }]),
    ...ruleSet('rules/billing', [{ name: 'Amounts in cents' }]),
    ...change('c1', 'capabilities: [invoices]\n'),
    ...extra,
  });
  approveIntentAs(root, 'c1');
  return root;
}

test('fidelity has a row for each inherited rule with its rule set', () => {
  const root = billing();
  const { runner, calls } = recording();
  const r = runVerify({ cwd: root, change: 'c1', runner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(calls).toEqual(expect.arrayContaining(['check-s', 'check-a', checkOf('Project one'), checkOf('Amounts in cents')]));
  const fidelity = read(root, 'ivk/changes/c1/fidelity.md');
  expect(fidelity).toContain('check-s');
  const section = fidelity.slice(fidelity.search(/^## Inherited rules/m));
  expect(fidelity).toMatch(/^## Inherited rules/m);
  expect(section).toMatch(/\|\s*rules\s*\|\s*Project one\s*\|.*passed/);
  expect(section).toMatch(/\|\s*rules\/billing\s*\|\s*Amounts in cents\s*\|.*passed/);
});

test('a failing inherited check fails verify and refuses the archive', () => {
  const root = billing();
  const failing = checkOf('Amounts in cents');
  const verified = runVerify({ cwd: root, change: 'c1', runner: recording([failing]).runner });
  expect(verified.exitCode).toBe(1);
  expect(verified.stdout + verified.stderr).toContain(failing);
  const archived = runArchive({ cwd: root, change: 'c1', runner: recording([failing]).runner });
  expect(archived.exitCode, archived.stdout + archived.stderr).toBe(1);
});

test('a check shared with a rule runs once', () => {
  const root = project({
    ...flat('old'),
    ...ruleSet('rules', [{ name: 'Shared', checks: ['check-a', 'check-rule-only'] }]),
    ...change('c1', 'capabilities: [old]\n'),
  });
  approveIntentAs(root, 'c1');
  const { runner, calls } = recording();
  expect(runVerify({ cwd: root, change: 'c1', runner }).exitCode).toBe(0);
  expect(calls).toContain('check-rule-only');
  expect(calls.filter((c) => c === 'check-a')).toHaveLength(1);
});

test('verify without a change runs every rule set once', () => {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...ruleSet('rules', [{ name: 'Project one', checks: ['check-a', 'check-project-one'] }]),
    ...ruleSet('rules/billing', [{ name: 'Amounts in cents' }]),
  });
  const { runner, calls } = recording();
  const r = runVerify({ cwd: root, runner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(r.stdout).toMatch(/^\s*rules: passed$/m);
  expect(r.stdout).toMatch(/^\s*rules\/billing: passed$/m);
  for (const command of ['check-a', 'check-project-one', checkOf('Amounts in cents')]) expect(count(calls.join('\n') + '\n', `${command}\n`), command).toBe(1);
});
