// inherited-rules (#466): a constraint is compared with the rules in scope, and a rule name is used once.
import { expect, test } from 'vitest';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { INTENT_OK, project, SPEC_OK } from '../helpers/project.js';
import { change, context, flat, recording, ruleSet } from './fixture.js';

const RULE = { name: 'No new runtime dependency', body: 'The runtime dependencies stay commander and yaml.' };
const withConstraint = (body: string) => INTENT_OK.replace('### Constraint: A\nx\n', `### Constraint: A\nx\n### Constraint: No new runtime dependency\n${body}\n`);
const withCheck = (capability: string) =>
  `${SPEC_OK.replace('# Spec: cap', `# Spec: ${capability}`)}### Constraint: No new runtime dependency\n- CHECK: \`check-deps\`\n`;

test("a constraint with a rule's name and other text is an error", () => {
  const root = project({
    ...flat('old'),
    ...ruleSet('rules', [RULE]),
    ...change('c1', '', { 'intents/pay/intent.md': withConstraint('Any dependency will do.'), 'specs/pay/spec.md': withCheck('pay') }),
  });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(1);
  expect(validated.stdout).toMatch(/ivk\/changes\/c1\/intents\/pay\/intent\.md.*inherited-constraint-differs/);
  expect(validated.stdout).toMatch(/inherited-constraint-differs.*rules/);

  approveIntentAs(root, 'c1');
  const { runner, calls } = recording();
  const verified = runVerify({ cwd: root, change: 'c1', runner });
  expect(verified.exitCode, verified.stdout + verified.stderr).toBe(1);
  expect(verified.stdout + verified.stderr).toContain('inherited-constraint-differs');
  expect(calls).toEqual([]);
});

test('a constraint that repeats a rule with the same text is no issue', () => {
  const root = project({
    ...flat('pay', 'standard', withConstraint('The runtime dependencies\nstay commander and yaml.')),
    'ivk/intents/pay/spec.md': withCheck('pay'),
    ...ruleSet('rules', [RULE]),
  });
  const r = runValidate({ cwd: root });
  const out = r.stdout + r.stderr;
  expect(r.exitCode, out).toBe(0);
  expect(out).not.toContain('inherited-constraint-differs');
  expect(out).not.toMatch(/ivk\/rules\/.*error/);
});

test('a rule name in two rule sets is an error', () => {
  const root = project({
    ...context('billing'),
    ...ruleSet('rules', [{ name: 'Same rule' }]),
    ...ruleSet('rules/billing', [{ name: 'same RULE', body: 'A weaker text.' }]),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(1);
  expect(r.stdout).toMatch(/ivk\/contexts\/billing\/rules\/intent\.md.*rule-name-twice/);
});
