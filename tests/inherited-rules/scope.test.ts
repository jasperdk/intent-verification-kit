// inherited-rules (#466): which rules are in scope for a change, as `show <change>` prints them.
import { expect, test } from 'vitest';
import { runShow } from '../../src/commands/show.js';
import { runValidate } from '../../src/commands/validate.js';
import { INTENT_OK, project } from '../helpers/project.js';
import { change, context, count, flat, inContext, inherited, ruleSet } from './fixture.js';

const rulesOf = (root: string, id: string) => {
  const r = runShow({ cwd: root, name: id });
  expect(r.exitCode, r.stderr).toBe(0);
  return inherited(r.stdout);
};
const EVERYWHERE = { name: 'Tests run on Node 26', body: 'Every test runs on Node.js 26.\n\nApplies to: every context' };

test("a context's rule is in scope for its own context only", () => {
  const root = project({
    ...context('billing'),
    ...context('shipping'),
    ...inContext('billing', 'invoices'),
    ...inContext('shipping', 'parcels'),
    ...ruleSet('rules/billing', [{ name: 'Amounts in cents' }]),
    ...change('c1', 'capabilities: [parcels]\n'),
    ...change('c2', 'capabilities: [invoices]\n'),
  });
  expect(rulesOf(root, 'c1')).not.toContain('Amounts in cents');
  const c2 = rulesOf(root, 'c2');
  expect(c2).toContain('rules/billing');
  expect(c2).toContain('Amounts in cents');
});

test('a rule that applies to every context is in scope everywhere', () => {
  const root = project({
    ...context('platform'),
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...flat('old'),
    ...ruleSet('rules/platform', [EVERYWHERE, { name: 'Platform only' }]),
    ...change('c1', 'capabilities: [invoices]\n'),
    ...change('c2', 'capabilities: [old]\n'),
  });
  for (const id of ['c1', 'c2']) {
    const rules = rulesOf(root, id);
    expect(rules, id).toContain('Tests run on Node 26');
    expect(rules, id).not.toContain('Platform only');
  }
});

test('the every-context line in the project rule set is a warning', () => {
  const root = project({ ...flat('old'), ...ruleSet('rules', [EVERYWHERE]) });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toMatch(/warning\s+rule-applies-project/);
});

test('project rules are in scope for every capability, each once', () => {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...flat('old'),
    ...ruleSet('rules', [{ name: 'Project one' }, { name: 'Project two' }]),
    ...change('c1', 'capabilities: [old, invoices]\n'),
  });
  const rules = rulesOf(root, 'c1');
  expect(count(rules, 'Constraint: Project one')).toBe(1);
  expect(count(rules, 'Constraint: Project two')).toBe(1);
});

test('a placed capability inherits the rules of the context it is placed in', () => {
  const root = project({
    ...context('billing'),
    ...context('shipping'),
    ...inContext('shipping', 'parcels'),
    ...ruleSet('rules/billing', [{ name: 'Amounts in cents' }]),
    ...ruleSet('rules/shipping', [{ name: 'Weights in grams' }]),
    ...change('c1', 'capabilities: [parcels]\nplace:\n  parcels: billing\n'),
  });
  const rules = rulesOf(root, 'c1');
  expect(rules).toContain('Amounts in cents');
  expect(rules).not.toContain('Weights in grams');
});

test('a rule set the change alters is read as the change leaves it', () => {
  const root = project({
    ...flat('old'),
    ...ruleSet('rules', [{ name: 'Logs', body: 'Every log line has a time, old text.' }]),
    ...change('c1', 'capabilities: [old]\n', {
      'intents/rules/delta.md': '# Delta: rules\n## MODIFIED Constraints\n### Constraint: Logs\nEvery log line has a time, new text.\n',
      'specs/rules/delta.md': '# Spec delta: rules\n## MODIFIED Constraint Checks\n### Constraint: Logs\n- CHECK: `check-logs-again`\n',
    }),
  });
  const rules = rulesOf(root, 'c1');
  expect(rules).toContain('new text');
  expect(rules).not.toContain('old text');
  expect(INTENT_OK).not.toContain('new text');
});
