// decision-records (#467): archive publishes each decision of a change as its own record.
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { project, snapshot } from '../helpers/project.js';
import { approveIntentAs } from '../helpers/cli.js';
import { makeVerified } from '../helpers/workflow.js';
import { commitAll, git } from '../close-in-one-pr/fixture.js';
import { context } from '../contexts/fixture.js';
import { archive, changeWith, decision, lastLine, published, read, recordPath } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const today = () => new Date().toISOString().slice(0, 10);
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

/** The files under the decision folders of a project, with their content. */
const decisionFiles = (root: string) =>
  Object.fromEntries(Object.entries(snapshot(root)).filter(([path]) => /^ivk\/(decisions|contexts\/[^/]+\/decisions)\//.test(path)));

test('archive writes each decision as its own record with the change and the date', () => {
  const root = project({
    ...context('billing'),
    ...changeWith('c1', [decision('Keep records as plain files'), decision('Billing reads no checkout code', { applies: 'context billing' })]),
  });
  makeVerified(root, 'c1');
  archive(root);
  const project_ = read(root, recordPath('Keep records as plain files'));
  const billing = read(root, recordPath('Billing reads no checkout code', 'billing'));
  for (const [text, applies, name] of [
    [project_, 'project', 'Keep records as plain files'],
    [billing, 'context billing', 'Billing reads no checkout code'],
  ]) {
    expect(text).toMatch(new RegExp(`^# Decision: ${name}\n`));
    expect(text).toContain('\nChange: c1\n');
    expect(text).toContain(`\nDate: ${today()}\n`);
    expect(text).toContain(`\nApplies to: ${applies}\n`);
    expect(text).toContain(`## Chosen\n${name}, as chosen.`);
    expect(text).toContain(`## Reason\nit keeps ${name} simple.`);
    expect(text).toContain('## Rejected\nthe other way.');
    expect(text).toContain('## Checks\n- CHECK: `check-d`');
  }
  expect(Object.keys(decisionFiles(root)).sort()).toEqual([recordPath('Billing reads no checkout code', 'billing'), recordPath('Keep records as plain files')].sort());
});

test('two archives that add decisions write no shared file', () => {
  const root = project({ ...changeWith('c1', [decision('First choice')]), ...changeWith('c2', [decision('Second choice')], { capability: 'other' }) });
  makeVerified(root, 'c1');
  makeVerified(root, 'c2');
  archive(root, 'c1');
  const after1 = decisionFiles(root);
  expect(Object.keys(after1)).toEqual([recordPath('First choice')]);
  archive(root, 'c2');
  const after2 = decisionFiles(root);
  const written = Object.keys(after2).filter((path) => after1[path] !== after2[path]);
  expect(written).toEqual([recordPath('Second choice')]);
});

test('the ledger line holds the hash of every record the archive wrote', () => {
  const root = project({ ...changeWith('c1', [decision('First choice')]), ...changeWith('c2', [], { capability: 'other' }) });
  makeVerified(root, 'c1');
  archive(root, 'c1');
  expect(lastLine(root).decisions).toEqual({ [recordPath('First choice')]: sha(read(root, recordPath('First choice'))) });
  makeVerified(root, 'c2');
  archive(root, 'c2');
  expect(lastLine(root)).not.toHaveProperty('decisions');
});

test('archive --undo removes the records it wrote and restores those it marked', () => {
  const root = project({
    ...published('Old way'),
    ...changeWith('c1', [decision('New way', { supersedes: ['Old way'] })], { extra: 'decisions:\n  supersede: [Old way]\n' }),
  });
  const before = read(root, recordPath('Old way'));
  approveIntentAs(root, 'c1');
  commitAll(root, 'base');
  const origin = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-dec-origin-')));
  git(root, 'clone', '--quiet', '--bare', root, origin);
  git(root, 'remote', 'add', 'origin', origin);
  git(root, 'fetch', '--quiet', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'switch', '--quiet', '-c', 'work');
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, recordPath('Old way'))).not.toBe(before);
  expect(existsSync(join(root, recordPath('New way')))).toBe(true);
  commitAll(root, 'archive');
  const r = runArchive({ cwd: root, change: 'c1', undo: true });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  expect(read(root, recordPath('Old way'))).toBe(before);
  expect(existsSync(join(root, recordPath('New way')))).toBe(false);
});

test('a decision record names its change and no person', () => {
  const root = project(changeWith('c1', [decision('Keep records as plain files')]));
  makeVerified(root, 'c1');
  archive(root);
  const text = read(root, recordPath('Keep records as plain files'));
  const header = text.split('\n## ')[0];
  const keys = header
    .split('\n')
    .slice(1)
    .filter((l) => l.trim())
    .map((l) => l.slice(0, l.indexOf(':')));
  expect(keys).toEqual(['Change', 'Date', 'Applies to']);
  expect(text).toContain('Change: c1');
  for (const person of ['test:reviewer', 'agent:test', 'human']) expect(text, person).not.toContain(person);
});
