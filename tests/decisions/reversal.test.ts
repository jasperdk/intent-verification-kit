// decision-records (#467): superseding or removing a decision is named in change.yaml and shown to the owner.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runValidate } from '../../src/commands/validate.js';
import { intentSummary } from '../../src/summary.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { archive, changeWith, decision, published, read, recordPath } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const today = () => new Date().toISOString().slice(0, 10);
const gate = (root: string, id = 'c1') => {
  const c = loadChange(root, id);
  return flowGates(c, changeHashes(c), readRuns(c.dir)).intent;
};

test('a supersede not named in change.yaml is refused by validate and archive', () => {
  const root = project({ ...published('Old way'), ...changeWith('c1', [decision('New way', { supersedes: ['Old way'] })]) });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(1);
  expect(validated.stdout).toContain('decision-unnamed');
  approveIntentAs(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode).not.toBe(0);
  expect(r.stdout + r.stderr).toContain('decision-unnamed');
  expect(read(root, recordPath('Old way'))).not.toContain('Superseded by');
});

test('validate reports a named decision that is not current or not superseded', () => {
  const root = project({
    ...published('Gone way', { supersededBy: 'Current way (change c0, 2026-12-02)' }),
    ...published('Current way', { supersedes: ['Gone way'] }),
    ...changeWith('c1', [decision('Unrelated')], { extra: 'decisions:\n  supersede: [Gone way, Current way]\n' }),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(1);
  expect(r.stdout).toMatch(/decision-not-current .*Gone way/);
  expect(r.stdout).toMatch(/decision-named-unused .*Current way/);
});

test('decisions in change.yaml are part of what the owner approves', () => {
  const root = project({ ...published('Current way'), ...changeWith('c1', []) });
  approveIntentAs(root, 'c1');
  const before = changeHashes(loadChange(root, 'c1')).approval;
  appendFileSync(join(root, 'ivk/changes/c1/change.yaml'), 'decisions:\n  supersede: []\n  remove: []\n');
  expect(changeHashes(loadChange(root, 'c1')).approval, 'an empty key hashes as before').toBe(before);
  expect(gate(root).open).toBe(true);
  const yaml = readFileSync(join(root, 'ivk/changes/c1/change.yaml'), 'utf8').replace('  remove: []\n', '  remove: [Current way]\n');
  writeFileSync(join(root, 'ivk/changes/c1/change.yaml'), yaml);
  expect(gate(root)).toMatchObject({ open: false });
  expect(gate(root).reason).toMatch(/stale/);
});

test('the approve summary shows one line for each decision the change supersedes or removes', () => {
  const root = project({
    ...published('Current way'),
    ...published('Other way'),
    ...changeWith('c1', [decision('New way', { supersedes: ['Current way'] }), decision('Added one')], {
      extra: 'decisions:\n  supersede: [Current way]\n  remove: [Other way]\n',
    }),
  });
  const text = intentSummary(loadChange(root, 'c1'), 200).join('\n');
  expect(text).toContain('Supersedes decision: Current way (project) by New way');
  expect(text).toContain('Removes decision: Other way (project)');
  expect(text).not.toContain('Added one');
});

test('archive marks a superseded record with its successor and a removed one with the change', () => {
  const root = project({
    ...published('Current way'),
    ...published('Other way'),
    ...changeWith('c1', [decision('New way', { supersedes: ['Current way'] })], {
      extra: 'decisions:\n  supersede: [Current way]\n  remove: [Other way]\n',
    }),
  });
  const current = read(root, recordPath('Current way'));
  const other = read(root, recordPath('Other way'));
  makeVerified(root, 'c1');
  archive(root);
  const superseded = `Superseded by: New way (change c1, ${today()})\n`;
  const removed = `Removed by: change c1 (${today()})\n`;
  expect(read(root, recordPath('Current way'))).toContain(superseded);
  expect(read(root, recordPath('Other way'))).toContain(removed);
  expect(read(root, recordPath('Current way')).replace(superseded, '')).toBe(current);
  expect(read(root, recordPath('Other way')).replace(removed, '')).toBe(other);
  expect(read(root, recordPath('New way'))).toContain('Supersedes: Current way');
});
