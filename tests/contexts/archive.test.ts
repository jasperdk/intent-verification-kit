// contexts (#465): contexts are created, altered and capabilities moved only by archive of an approved change.
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { commitAll, git } from '../close-in-one-pr/fixture.js';
import { ruleSetInChange } from '../inherited-rules/fixture.js';
import { change, context, contextFile, flat, inContext, lastLine, read } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const archive = (root: string, id = 'c1') => {
  const r = runArchive({ cwd: root, change: id, runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
};
const gates = (root: string, id: string) => {
  const c = loadChange(root, id);
  return flowGates(c, changeHashes(c), readRuns(c.dir));
};
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const SPEC = (capability: string) => SPEC_OK.replace('# Spec: cap', `# Spec: ${capability}`);

/** A change that creates `billing`, places the new `invoices` in it and moves `old` there. */
const creating = () =>
  change('c1', 'place:\n  invoices: billing\n  old: billing\n', {
    'contexts/billing/context.md': contextFile('billing'),
    'intents/invoices/intent.md': INTENT_OK,
    'specs/invoices/spec.md': SPEC('invoices'),
  });

test('a change creates a context and places a new capability in it', () => {
  const root = project({ ...change('c1', 'place:\n  invoices: billing\n', {
    'contexts/billing/context.md': contextFile('billing'),
    'intents/invoices/intent.md': INTENT_OK,
    'specs/invoices/spec.md': SPEC('invoices'),
  }) });
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, 'ivk/contexts/billing/context.md')).toBe(contextFile('billing'));
  for (const name of ['intent.md', 'spec.md', 'capability.yaml']) {
    expect(existsSync(join(root, 'ivk/contexts/billing/intents/invoices', name)), name).toBe(true);
  }
  expect(existsSync(join(root, 'ivk/intents/invoices'))).toBe(false);
});

test('a change alters a context file', () => {
  const altered = contextFile('billing', ['src/billing/**', 'src/payments/**']);
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...change('c1', 'capabilities: [invoices]\n', { 'contexts/billing/context.md': altered }),
  });
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, 'ivk/contexts/billing/context.md')).toBe(altered);
});

test('a move keeps the text and the stored risk', () => {
  const root = project({ ...flat('cap', 'low'), ...context('billing'), ...change('m1', 'place:\n  cap: billing\n') });
  const original = ['intent.md', 'spec.md', 'capability.yaml'].map((name) => readFileSync(join(root, 'ivk/intents/cap', name)));
  makeVerified(root, 'm1');
  archive(root, 'm1');
  ['intent.md', 'spec.md', 'capability.yaml'].forEach((name, i) => {
    expect(readFileSync(join(root, 'ivk/contexts/billing/intents/cap', name)).equals(original[i]), name).toBe(true);
  });
  expect(existsSync(join(root, 'ivk/intents/cap'))).toBe(false);

  write(root, change('m2', 'place:\n  cap: null\n'));
  makeVerified(root, 'm2');
  archive(root, 'm2');
  ['intent.md', 'spec.md', 'capability.yaml'].forEach((name, i) => {
    expect(readFileSync(join(root, 'ivk/intents/cap', name)).equals(original[i]), name).toBe(true);
  });
  expect(existsSync(join(root, 'ivk/contexts/billing/intents/cap'))).toBe(false);
});

test('context files and place are approved files', () => {
  const root = project({ ...flat('old'), ...creating() });
  approveIntentAs(root, 'c1');
  expect(gates(root, 'c1').intent.open).toBe(true);
  const file = join(root, 'ivk/changes/c1/contexts/billing/context.md');
  const text = readFileSync(file, 'utf8');
  writeFileSync(file, `${text}\nOne more line.\n`);
  expect(gates(root, 'c1').intent.open).toBe(false);
  writeFileSync(file, text);
  expect(gates(root, 'c1').intent.open).toBe(true);
  const yaml = join(root, 'ivk/changes/c1/change.yaml');
  writeFileSync(yaml, readFileSync(yaml, 'utf8').replace('old: billing', 'old: null'));
  expect(gates(root, 'c1').intent.open).toBe(false);
});

test('the ledger line records the context files, the moves and where each capability lives', () => {
  const root = project({ ...flat('old'), ...creating() });
  makeVerified(root, 'c1');
  archive(root);
  const line = lastLine(root);
  expect(line.contexts).toEqual({ billing: sha(contextFile('billing')) });
  expect(line.moves).toEqual({ old: { from: null, to: 'billing' } });
  const content = line.content as Record<string, Record<string, unknown>>;
  expect(content.invoices.context).toBe('billing');
  expect(content.old.context).toBe('billing');
  const keys = Object.keys(line);
  expect(keys.indexOf('contexts')).toBeLessThan(keys.indexOf('content'));
  expect(keys.indexOf('moves')).toBeLessThan(keys.indexOf('content'));
});

test('archive --undo takes back a move and a context file', () => {
  const root = project({ ...flat('old'), ...creating() });
  approveIntentAs(root, 'c1');
  commitAll(root, 'base');
  const origin = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-ctx-origin-')));
  git(root, 'clone', '--quiet', '--bare', root, origin);
  git(root, 'remote', 'add', 'origin', origin);
  git(root, 'fetch', '--quiet', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'switch', '--quiet', '-c', 'work');
  const old = readFileSync(join(root, 'ivk/intents/old/spec.md'));
  makeVerified(root, 'c1');
  archive(root);
  expect(existsSync(join(root, 'ivk/contexts/billing/context.md'))).toBe(true);
  expect(existsSync(join(root, 'ivk/intents/old'))).toBe(false);
  commitAll(root, 'archive');
  const r = runArchive({ cwd: root, change: 'c1', undo: true });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  expect(existsSync(join(root, 'ivk/contexts/billing'))).toBe(false);
  expect(readFileSync(join(root, 'ivk/intents/old/spec.md')).equals(old)).toBe(true);
  expect(existsSync(join(root, 'ivk/changes/c1/change.yaml'))).toBe(true);
});

test('a change names a capability by its name wherever it lives', () => {
  const delta = '# Delta: invoices\n\n## ADDED Outcomes\n\n### Outcome: Paid\nAn invoice can be paid.\n';
  const spec = `${SPEC('invoices').replace('## Constraint Checks', '### Criterion: P\nServes: Paid\nIt SHALL be paid.\n#### Scenario: Q\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-p`\n## Constraint Checks')}`;
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...change('c1', '', { 'intents/invoices/delta.md': delta, 'specs/invoices/spec.md': spec }),
  });
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, 'ivk/contexts/billing/intents/invoices/intent.md')).toMatch(/### Outcome: Paid/);
  expect(existsSync(join(root, 'ivk/intents/invoices'))).toBe(false);
});

test('a move ends no decision of another open change', () => {
  const high = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
  const root = project({
    ...flat('shared', 'standard', high),
    ...context('billing'),
    ...change('o1', '', { 'intents/shared/intent.md': high.replace('why', 'why, and more'), 'specs/shared/spec.md': SPEC_UNCHECKED.replace('# Spec: cap', '# Spec: shared') }, 'high'),
    ...change('m1', 'place:\n  shared: billing\n'),
  });
  makeVerified(root, 'o1');
  const before = gates(root, 'o1');
  expect(before.intent.open).toBe(true);
  expect(before.accept.open).toBe(true);
  makeVerified(root, 'm1');
  archive(root, 'm1');
  const after = gates(root, 'o1');
  expect(after.intent).toMatchObject({ open: true });
  expect(after.accept).toMatchObject({ open: true });
});

// contexts-hardening (#483): undo keeps the default branch's records in a context; archive refuses an invalid context file.

/** Verify c1, commit on `main`, push to a bare `origin` whose HEAD names `main`, and go on on the branch `work`. */
function onWork(root: string): void {
  makeVerified(root, 'c1');
  commitAll(root, 'an approved change');
  const bare = join(realpathSync(mkdtempSync(join(tmpdir(), 'ivk-origin-'))), 'origin.git');
  git(root, 'clone', '-q', '--bare', root, bare);
  git(root, 'remote', 'add', 'origin', bare);
  git(root, 'fetch', '-q', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'checkout', '-q', '-b', 'work');
}

test('undo refuses a record of the default branch in a context', () => {
  // `cap` lives in the context `b`; c1 edits it without moving it.
  const root = project({
    ...context('b'),
    ...inContext('b', 'cap'),
    ...change('c1', 'capabilities: [cap]\n', { 'specs/cap/spec.md': SPEC('cap').replace('It SHALL work.', 'It SHALL work, always.') }),
  });
  onWork(root);
  archive(root);
  commitAll(root, 'archive c1');
  // The default branch got the published spec by another way.
  const spec = 'ivk/contexts/b/intents/cap/spec.md';
  const published = read(root, spec);
  git(root, 'checkout', '-q', 'main');
  write(root, { [spec]: published });
  commitAll(root, 'same canonical spec');
  git(root, 'push', '-q', 'origin', 'main');
  git(root, 'checkout', '-q', 'work');
  git(root, 'fetch', '-q', 'origin');
  const result = runArchive({ cwd: root, change: 'c1', undo: true });
  expect(result.exitCode, result.stdout).toBe(1);
  expect(result.stderr).toContain(`${spec} is as it is on origin/main`);
  expect(read(root, spec)).toBe(published);
  expect(existsSync(join(root, 'ivk/changes/c1'))).toBe(false);
});

/** Archive `c9`, which supplies `file` as a context file; it must refuse, name `named` and write nothing. */
function refusedWith(folder: string, file: string, named: string) {
  const root = project({ ...flat('old'), ...change('c9', 'capabilities: [old]\n', { [`contexts/${folder}/context.md`]: file }) });
  makeVerified(root, 'c9');
  const ledger = read(root, 'ivk/ledger.jsonl');
  const r = runArchive({ cwd: root, change: 'c9', runner: passingRunner });
  expect(r.exitCode, r.stdout).toBe(1);
  expect(r.stderr + r.stdout).toContain(named);
  expect(existsSync(join(root, 'ivk/contexts'))).toBe(false);
  expect(read(root, 'ivk/ledger.jsonl')).toBe(ledger);
  expect(existsSync(join(root, 'ivk/changes/c9'))).toBe(true);
}

test('archive refuses a context file under an invalid name', () => {
  refusedWith('.hidden', contextFile('hidden'), '.hidden');
});

test('archive refuses an incomplete context file', () => {
  const noPaths = contextFile('billing').replace(/## Paths[\s\S]*$/, '');
  refusedWith('billing', noPaths, 'ivk/changes/c9/contexts/billing/context.md');
});

test('undo takes back an archive of a rule set', () => {
  for (const [set, extra, folder] of [
    ['rules', {}, 'ivk/rules'],
    ['rules/billing', context('billing'), 'ivk/contexts/billing/rules'],
  ] as const) {
    const root = project({ ...flat('old'), ...extra, ...change('c1', '', ruleSetInChange(set, [{ name: 'Logs have a time' }])) });
    onWork(root);
    archive(root);
    expect(existsSync(join(root, folder, 'intent.md')), set).toBe(true);
    commitAll(root, 'archive c1');
    const result = runArchive({ cwd: root, change: 'c1', undo: true });
    expect(result.exitCode, `${set}: ${result.stderr}${result.stdout}`).toBe(0);
    expect(existsSync(join(root, folder, 'intent.md')), set).toBe(false);
    expect(existsSync(join(root, 'ivk/changes/c1'))).toBe(true);
  }
});
