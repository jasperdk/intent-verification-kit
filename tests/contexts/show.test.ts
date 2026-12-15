// contexts (#465): show, status and the approval summary name a capability's context and give its language.
import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runShow } from '../../src/commands/show.js';
import { runStatus } from '../../src/commands/status.js';
import { intentSummary } from '../../src/summary.js';
import { INTENT_OK, project, SPEC_OK } from '../helpers/project.js';
import { change, context, contextFile, flat, inContext } from './fixture.js';

const words = (text: string) => text.replace(/\s+/g, ' ');
const summary = (root: string, id = 'c1') => words(intentSummary(loadChange(root, id), 200).join('\n'));

test("show gives the language of a capability's context", () => {
  const root = project({ ...context('billing'), ...inContext('billing', 'invoices') });
  const r = runShow({ cwd: root, name: 'invoices' });
  expect(r.exitCode, r.stderr).toBe(0);
  expect(r.stdout).toMatch(/^Context: billing$/m);
  expect(words(r.stdout)).toContain('Invoice: a request for payment for one order');
});

test('the approval summary shows the context files and the moves', () => {
  const root = project({
    ...flat('old'),
    ...change('c1', 'place:\n  old: billing\n', { 'contexts/billing/context.md': contextFile('billing') }),
  });
  const text = summary(root);
  expect(text).toMatch(/context billing: created/i);
  expect(text).toContain('ivk/changes/c1/contexts/billing/context.md');
  expect(text).toMatch(/old: moves from the flat layout to the context billing/i);
});

test('the approval summary gives the language of the context', () => {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...change('c1', '', { 'intents/invoices/intent.md': INTENT_OK.replace('why', 'why, and more'), 'specs/invoices/spec.md': SPEC_OK }),
  });
  expect(summary(root)).toContain('Invoice: a request for payment for one order');
});

test('status and show of a change name the context of each capability', () => {
  const root = project({
    ...flat('old'),
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...change('c1', 'capabilities: [invoices]\nplace:\n  old: billing\n'),
  });
  for (const out of [runStatus({ cwd: root, change: 'c1' }).stdout, runShow({ cwd: root, name: 'c1' }).stdout]) {
    const line = out.split('\n').find((l) => l.startsWith('Contexts:'));
    expect(line, out).toBeDefined();
    expect(line).toContain('invoices in billing');
    expect(line).toContain('old -> billing');
  }
});
