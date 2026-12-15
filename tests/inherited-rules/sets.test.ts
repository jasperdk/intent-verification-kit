// inherited-rules (#466): a rule set is kept once, in its own place, and written only by an archive.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runNew } from '../../src/commands/new.js';
import { runValidate } from '../../src/commands/validate.js';
import { project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { change, context, flat, inContext, lastLine, read, ruleIntent, ruleSet, ruleSetInChange, ruleSpec } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const archive = (root: string, id = 'c1') => {
  const r = runArchive({ cwd: root, change: id, runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
};
const validate = (root: string) => {
  const r = runValidate({ cwd: root });
  return { exitCode: r.exitCode, out: r.stdout + r.stderr };
};

test('an archive creates the project rule set', () => {
  const rules = [{ name: 'No new runtime dependency', body: 'The runtime dependencies stay commander and yaml.' }];
  const root = project({ ...flat('pay'), ...change('c1', '', ruleSetInChange('rules', rules)) });
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, 'ivk/rules/intent.md')).toBe(ruleIntent('rules', rules));
  expect(read(root, 'ivk/rules/spec.md')).toBe(ruleSpec('rules', rules));
  expect(existsSync(join(root, 'ivk/intents/rules'))).toBe(false);
  const content = lastLine(root).content as Record<string, Record<string, string>>;
  expect(Object.keys(content.rules)).toEqual(expect.arrayContaining(['intent', 'spec']));
  expect(validate(root).exitCode).toBe(0);
});

test("an archive alters a context's rule set by a delta", () => {
  const rules = [{ name: 'Amounts in cents', body: 'Every amount is a whole number of cents.' }, { name: 'One currency', body: 'Every amount is in euro.' }];
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...ruleSet('rules/billing', rules),
    ...change('c1', '', {
      'intents/rules/billing/delta.md':
        '# Delta: rules/billing\n## MODIFIED Constraints\n### Constraint: Amounts in cents\nEvery amount is a whole number of cents, never a float.\n',
      'specs/rules/billing/delta.md':
        '# Spec delta: rules/billing\n## MODIFIED Constraint Checks\n### Constraint: Amounts in cents\n- CHECK: `check-cents-again`\n',
    }),
  });
  makeVerified(root, 'c1');
  archive(root);
  const intent = read(root, 'ivk/contexts/billing/rules/intent.md');
  expect(intent).toContain('Every amount is a whole number of cents, never a float.');
  expect(intent).toContain('Every amount is in euro.');
  expect(read(root, 'ivk/contexts/billing/rules/spec.md')).toContain('check-cents-again');
});

test('a rule set with an outcome, a criterion or no constraint is reported', () => {
  const rules = [{ name: 'One currency' }];
  const withOutcome = ruleIntent('rules', rules).replace('## Constraints', '## Outcomes\n### Outcome: Paid\nInvoices are paid.\n\n## Constraints');
  const withCriterion = ruleSpec('rules', rules).replace(
    '## Constraint Checks',
    '## Criteria\n### Criterion: C\nServes: One currency\nIt SHALL hold.\n#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-c`\n\n## Constraint Checks',
  );
  const root = project({
    ...context('billing'),
    'ivk/rules/intent.md': withOutcome,
    'ivk/rules/spec.md': withCriterion,
    'ivk/contexts/billing/rules/intent.md': '# rules/billing\n\n## Intent\nNothing yet.\n\n## Constraints\n',
    'ivk/contexts/billing/rules/spec.md': '# Spec: rules/billing\n\n## Constraint Checks\n',
  });
  const r = validate(root);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/ivk\/rules\/intent\.md:?\d*.*rule-set-section/);
  expect(r.out).toMatch(/ivk\/rules\/spec\.md:?\d*.*rule-set-section/);
  expect(r.out).toMatch(/ivk\/contexts\/billing\/rules\/intent\.md.*rule-set-empty/);
});

test('the rule-set names are reserved', () => {
  const root = project({
    ...flat('rules/other'),
    ...flat('pay'),
    ...ruleSet('rules', [{ name: 'One currency' }]),
    ...change('c1', 'place:\n  rules: billing\n', { 'contexts/billing/context.md': '# Context: billing\n\n## Purpose\nx\n\n## Language\n- **A:** b\n\n## Paths\n- `src/billing/**`\n' }),
    ...change('c2', '', ruleSetInChange('rules/nobody', [{ name: 'Nobody' }])),
  });
  const r = validate(root);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/ivk\/intents\/rules\/other.*reserved-capability-name/);
  expect(r.out).toContain('place-rule-set');
  expect(r.out).toContain('rule-set-unknown-context');

  let refused: string;
  try {
    const created = runNew({ cwd: root, id: 'c3', capabilities: ['rules/mine'] });
    refused = created.exitCode === 0 ? '' : created.stderr;
  } catch (cause) {
    refused = cause instanceof Error ? cause.message : String(cause);
  }
  expect(refused).toMatch(/rule set/i);
});
