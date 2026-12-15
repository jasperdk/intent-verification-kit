// rules-hardening (#486): a change that creates or alters a rule set is checked against
// the canonical intents it will govern and against the other rule sets' names.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { INTENT_OK, project, SPEC_OK } from '../helpers/project.js';
import { change, context, flat, inContext, recording, ruleSet, ruleSetInChange } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** INTENT_OK with one more constraint. */
const withConstraint = (name: string, body: string) => INTENT_OK.replace('### Constraint: A\nx\n', `### Constraint: A\nx\n### Constraint: ${name}\n${body}\n`);
/** A canonical spec for `withConstraint`, with a check of the extra constraint. */
const specWith = (capability: string, name: string) =>
  `${SPEC_OK.replace('# Spec: cap', `# Spec: ${capability}`)}### Constraint: ${name}\n- CHECK: \`check-own\`\n`;

/** A canonical capability whose intent has the constraint `name` with `body`. */
function governed(capability: string, name: string, body: string, contextName?: string): Record<string, string> {
  const files = contextName ? inContext(contextName, capability, 'standard', withConstraint(name, body)) : flat(capability, 'standard', withConstraint(name, body));
  const folder = contextName ? `ivk/contexts/${contextName}/intents` : 'ivk/intents';
  return { ...files, [`${folder}/${capability}/spec.md`]: specWith(capability, name) };
}

const DEPS = 'No new runtime dependency';
const DEPS_TEXT = 'The runtime dependencies stay commander and yaml.';
const CENTS = 'Amounts in cents';

/** validate, verify and archive of `c1` all refuse with `code` on the change's rule-set intent, and publish nothing. */
function refusedEverywhere(root: string, code: string, ruleSetFile: string, published: string): string {
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(1);
  expect(validated.stdout).toMatch(new RegExp(`${ruleSetFile.replace(/\//g, '\\/')}.*${code}`));

  approveIntentAs(root, 'c1');
  const { runner, calls } = recording();
  const verified = runVerify({ cwd: root, change: 'c1', runner });
  expect(verified.exitCode, verified.stdout + verified.stderr).toBe(1);
  expect(verified.stdout + verified.stderr).toContain(code);
  expect(calls).toEqual([]);

  const archived = runArchive({ cwd: root, change: 'c1', runner: recording().runner });
  expect(archived.exitCode, archived.stdout + archived.stderr).toBe(1);
  expect(existsSync(join(root, published))).toBe(false);
  return validated.stdout;
}

test('a new rule that differs from an untouched canonical constraint is refused', () => {
  const root = project({
    ...governed('pay', DEPS, 'Any dependency the task needs may be added.'),
    ...change('c1', '', ruleSetInChange('rules', [{ name: DEPS, body: DEPS_TEXT }])),
  });
  const out = refusedEverywhere(root, 'inherited-constraint-differs', 'ivk/changes/c1/intents/rules/intent.md', 'ivk/rules/intent.md');
  expect(out).toMatch(/inherited-constraint-differs.*"pay"/);
  expect(out).toMatch(/inherited-constraint-differs.*rules/);
});

test('a capability the change touches only by its spec is checked against the new rule', () => {
  const root = project({
    ...governed('pay', DEPS, 'Any dependency the task needs may be added.'),
    ...change('c1', '', {
      ...ruleSetInChange('rules', [{ name: DEPS, body: DEPS_TEXT }]),
      'specs/pay/delta.md': '# Spec delta: pay\n## ADDED Assumptions\n### Assumption: B\nx\n',
    }),
  });
  const out = refusedEverywhere(root, 'inherited-constraint-differs', 'ivk/changes/c1/intents/rules/intent.md', 'ivk/rules/intent.md');
  expect(out).toMatch(/inherited-constraint-differs.*"pay"/);
});

test("an added context rule is checked against its own context's intents only", () => {
  const root = project({
    ...context('billing'),
    ...context('shipping'),
    ...governed('invoices', CENTS, 'Amounts are stored as decimals.', 'billing'),
    ...governed('parcels', CENTS, 'Amounts are stored as decimals.', 'shipping'),
    ...change('c1', '', ruleSetInChange('rules/billing', [{ name: CENTS, body: 'Every amount is a whole number of cents.' }])),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(1);
  expect(r.stdout).toMatch(/ivk\/changes\/c1\/intents\/rules\/billing\/intent\.md.*inherited-constraint-differs.*"invoices"/);
  expect(r.stdout).not.toContain('"parcels"');
});

test('a new rule that repeats an untouched canonical constraint is no issue', () => {
  const root = project({
    ...governed('pay', DEPS, 'The runtime dependencies\nstay commander and yaml.'),
    ...change('c1', '', ruleSetInChange('rules', [{ name: DEPS, body: DEPS_TEXT }])),
  });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(0);
  expect(validated.stdout).not.toContain('inherited-constraint-differs');
  approveIntentAs(root, 'c1');
  const verified = runVerify({ cwd: root, change: 'c1', runner: recording().runner });
  expect(verified.exitCode, verified.stdout + verified.stderr).toBe(0);
});

test("a new project rule under a context rule's name is refused", () => {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...ruleSet('rules/billing', [{ name: CENTS, body: 'Every amount is a whole number of cents.' }]),
    ...change('c1', '', ruleSetInChange('rules', [{ name: 'amounts in cents', body: 'Amounts are whole cents everywhere.' }])),
  });
  refusedEverywhere(root, 'rule-name-twice', 'ivk/changes/c1/intents/rules/intent.md', 'ivk/rules/intent.md');
});

test("a new context rule under another context rule's name is refused", () => {
  const root = project({
    ...context('billing'),
    ...context('platform'),
    ...inContext('billing', 'invoices'),
    ...ruleSet('rules/platform', [{ name: CENTS, body: 'Every amount is a whole number of cents.\nApplies to: every context' }]),
    ...change('c1', '', ruleSetInChange('rules/billing', [{ name: 'amounts in cents', body: 'Amounts are whole cents in billing.' }])),
  });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(1);
  expect(validated.stdout).toMatch(/ivk\/changes\/c1\/intents\/rules\/billing\/intent\.md.*rule-name-twice/);
  approveIntentAs(root, 'c1');
  const verified = runVerify({ cwd: root, change: 'c1', runner: recording().runner });
  expect(verified.exitCode, verified.stdout + verified.stderr).toBe(1);
  expect(verified.stdout + verified.stderr).toContain('rule-name-twice');
});
