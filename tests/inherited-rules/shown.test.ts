// inherited-rules (#466): the owner sees inherited rules by name; the agent is told the rules of its change.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runShow } from '../../src/commands/show.js';
import { runStatus } from '../../src/commands/status.js';
import { addedWords, intentBrief, intentSummary } from '../../src/summary.js';
import { words } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { change, context, flat, inContext, inherited, ownIntent, ruleSet, ruleSetInChange } from './fixture.js';

const PROJECT = [
  { name: 'Project one', body: 'The first project rule holds everywhere.' },
  { name: 'Project two', body: 'The second project rule holds everywhere.' },
];
const PLATFORM = [{ name: 'Tests run on Node 26', body: 'Every test runs on Node.js 26.\n\nApplies to: every context' }];

function touching(): string {
  return project({
    ...context('platform'),
    ...flat('old'),
    ...ruleSet('rules', PROJECT),
    ...ruleSet('rules/platform', PLATFORM),
    ...change('c1', '', ownIntent('old')),
  });
}

test('the approval summary names the inherited rules without their text', () => {
  const root = touching();
  const c = loadChange(root, 'c1');
  for (const [what, text] of [
    ['summary', words(intentSummary(c, 200).join('\n'))],
    ['brief', words(intentBrief(c, 200).join('\n'))],
  ] as const) {
    expect(text, what).toMatch(/Inherited rules/);
    expect(text, what).toContain('rules: Project one, Project two');
    expect(text, what).toContain('rules/platform: Tests run on Node 26');
    for (const rule of [...PROJECT, ...PLATFORM]) expect(text, what).not.toContain(rule.body.split('\n')[0]);
  }
});

test('inherited rules add no word to the reading limit', () => {
  const root = touching();
  const withRules = addedWords(loadChange(root, 'c1'));
  rmSync(join(root, 'ivk/rules'), { recursive: true });
  rmSync(join(root, 'ivk/contexts/platform/rules'), { recursive: true });
  expect(addedWords(loadChange(root, 'c1'))).toEqual(withRules);
});

test('a change that adds a rule shows its full text', () => {
  const rule = { name: 'Log lines have a time', body: 'Every log line starts with the time it was written.' };
  const root = project({ ...flat('old'), ...change('c1', 'capabilities: [old]\n', ruleSetInChange('rules', [rule])) });
  const text = words(intentSummary(loadChange(root, 'c1'), 200).join('\n'));
  expect(text).toContain(rule.body);
  expect(text).not.toMatch(/Inherited rules/);
});

function areas(): string {
  return project({
    ...context('billing'),
    ...context('shipping'),
    ...inContext('billing', 'invoices'),
    ...ruleSet('rules', [{ name: 'Project one', body: 'The first project rule holds everywhere.' }]),
    ...ruleSet('rules/billing', [{ name: 'Amounts in cents', body: 'Every amount is a whole number of cents.' }]),
    ...ruleSet('rules/shipping', [{ name: 'Weights in grams', body: 'Every weight is a whole number of grams.' }]),
    ...change('c1', 'capabilities: [invoices]\n'),
  });
}

test('status names the rule sets in scope', () => {
  const out = runStatus({ cwd: areas(), change: 'c1' }).stdout;
  const line = out.split('\n').find((l) => l.startsWith('Rules:'));
  expect(line, out).toBe('Rules: rules, rules/billing');
});

test('show prints the rules in scope in full and no other', () => {
  const r = runShow({ cwd: areas(), name: 'c1' });
  expect(r.exitCode, r.stderr).toBe(0);
  const rules = words(inherited(r.stdout));
  expect(rules).toContain('rules');
  expect(rules).toContain('The first project rule holds everywhere.');
  expect(rules).toContain('rules/billing');
  expect(rules).toContain('Every amount is a whole number of cents.');
  expect(rules).not.toContain('rules/shipping');
  expect(rules).not.toContain('grams');
});
