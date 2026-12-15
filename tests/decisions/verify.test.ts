// decision-records (#467): the checks of decisions run with verify.
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates, reviewNeeded } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { INTENT_OK, project, SPEC_OK } from '../helpers/project.js';
import { writeReport } from '../helpers/reports.js';
import { passingRunner } from '../helpers/workflow.js';
import { change, context, inContext } from '../contexts/fixture.js';
import { changeWith, decision, design, published, read, recording } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const fidelity = (root: string, id = 'c1') => read(root, `ivk/changes/${id}/fidelity.md`);

/** Contexts billing and shipping, the capability invoices in billing, and one current record each: the project's, billing's and shipping's. */
const scoped = () => ({
  ...context('billing', ['src/billing/**']),
  ...context('shipping', ['src/shipping/**']),
  ...inContext('billing', 'invoices'),
  ...published('Project wide', { checks: ['`check-project`'] }),
  ...published('Billing alone', { context: 'billing', checks: ['`check-billing`'] }),
  ...published('Shipping alone', { context: 'shipping', checks: ['`check-shipping`'] }),
});

test('verify of a change runs the checks of the decisions it adds and of the current decisions where it applies', () => {
  const root = project({
    ...scoped(),
    ...change('c1', 'capabilities: [invoices]\n', { 'design.md': design(decision('Added here', { checks: ['`check-added`'] })) }),
  });
  approveIntentAs(root, 'c1');
  const runner = recording();
  const r = runVerify({ cwd: root, change: 'c1', runner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(runner.ran).toEqual(expect.arrayContaining(['check-project', 'check-billing', 'check-added']));
  expect(runner.ran).not.toContain('check-shipping');
  const report = fidelity(root);
  expect(report).toContain('## Decisions');
  const section = report.slice(report.indexOf('## Decisions'));
  for (const name of ['Project wide', 'Billing alone', 'Added here']) expect(section, name).toContain(name);
  expect(section).not.toContain('Shipping alone');
});

test('a failing decision check fails verify of the change', () => {
  const root = project({ ...published('Project wide', { checks: ['`check-project`'] }), ...changeWith('c1', []) });
  approveIntentAs(root, 'c1');
  const r = runVerify({ cwd: root, change: 'c1', runner: recording(['check-project']) });
  expect(r.exitCode).toBe(1);
  expect(r.stdout + r.stderr).toContain('check-project');
  expect(readRuns(join(root, 'ivk/changes/c1')).at(-1)!.ok).toBe(false);
});

test('verify of a change skips decisions that are superseded or that it supersedes', () => {
  const root = project({
    ...published('Gone way', { checks: ['`check-gone`'], supersededBy: 'Current way (change c0, 2026-12-02)' }),
    ...published('Current way', { checks: ['`check-current`'], supersedes: ['Gone way'] }),
    ...changeWith('c1', [decision('New way', { supersedes: ['Current way'], checks: ['`check-new`'] })], {
      extra: 'decisions:\n  supersede: [Current way]\n',
    }),
  });
  approveIntentAs(root, 'c1');
  const runner = recording();
  const r = runVerify({ cwd: root, change: 'c1', runner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(runner.ran).toContain('check-new');
  expect(runner.ran).not.toContain('check-gone');
  expect(runner.ran).not.toContain('check-current');
});

test('verify without a change runs the checks of every current decision', () => {
  const selection = 'npx vitest run tests/a.test.ts -t "one"';
  const root = project({
    ...context('billing'),
    ...published('First', { checks: ['`check-first`'] }),
    ...published('Second', { context: 'billing', checks: [`\`${selection}\``] }),
    ...published('Third', { checks: ['`check-third`'], supersededBy: 'First (change c0, 2026-12-02)' }),
  });
  const runner = recording();
  const r = runVerify({ cwd: root, runner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(r.stdout).toContain('decision First (project): passed');
  expect(r.stdout).toContain('decision Second (context billing): passed');
  expect(r.stdout).not.toContain('Third');
  expect(runner.ran).toContain('check-first');
  expect(runner.ran).not.toContain('check-third');

  writeReport(root, 'out/a.json', { 'tests/a.test.ts': [['one', 'passed']] });
  const answered = recording();
  const withResults = runVerify({ cwd: root, results: 'out', runner: answered, json: true });
  expect(withResults.exitCode, withResults.stdout).toBe(0);
  expect(JSON.parse(withResults.stdout).results).toMatchObject({ answered: 1 });
  expect(answered.ran).not.toContain(selection);
});

test('a decision that no check can show gives its reason', () => {
  const root = project(changeWith('c1', [decision('Run on one cloud', { checks: ['none (the provider is chosen in a contract, not in code)'] })]));
  approveIntentAs(root, 'c1');
  const r = runVerify({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  const section = fidelity(root).slice(fidelity(root).indexOf('## Decisions'));
  expect(section).toContain('Run on one cloud');
  expect(section).toContain('not checkable');
  expect(section).toContain('the provider is chosen in a contract, not in code');
});

test('archive does not reuse a run made before a decision was added', () => {
  const root = project(changeWith('c1', []));
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  writeFileSync(join(root, 'ivk/changes/c1/design.md'), design(decision('Late', { checks: ['`check-late`'] })));
  const runner = recording();
  const r = runArchive({ cwd: root, change: 'c1', runner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(runner.ran).toContain('check-late');
});

test('adding a decision keeps the approval and asks no acceptance', () => {
  const intent = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
  const root = project({ ...changeWith('c1', [], { risk: 'high' }), 'ivk/changes/c1/intents/cap/intent.md': intent });
  approveIntentAs(root, 'c1');
  writeFileSync(join(root, 'ivk/changes/c1/design.md'), design(decision('Run on one cloud', { checks: ['none (the provider is chosen in a contract)'] })));
  const c = loadChange(root, 'c1');
  expect(flowGates(c, changeHashes(c), readRuns(c.dir)).intent.open).toBe(true);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  expect(fidelity(root)).toContain('Run on one cloud');
  expect(reviewNeeded(loadChange(root, 'c1'))).toBe(false);
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
});

test('a decision check runs any command as a spec check does', () => {
  const spec = SPEC_OK.replace('`check-s`', '`true`').replace('`check-a`', '`true`');
  const command = `node -e "require('fs').writeFileSync('ran.txt', 'x')"`;
  const root = project({ ...changeWith('c1', [decision('Any tool', { checks: [`\`${command}\``] })]), 'ivk/changes/c1/specs/cap/spec.md': spec });
  approveIntentAs(root, 'c1');
  const r = runVerify({ cwd: root, change: 'c1' });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(existsSync(join(root, 'ran.txt'))).toBe(true);
});
