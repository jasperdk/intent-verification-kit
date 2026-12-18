import { existsSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runGuard } from '../../src/commands/guard.js';
import { runVerify } from '../../src/commands/verify.js';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { project, snapshot, write } from '../helpers/project.js';
import { canonical, change as itemsChange, REMOVE_FIRST } from '../items/fixture.js';
import { runValidate } from '../../src/commands/validate.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { C1, C2, commitAll, deltaProject, git } from './fixture.js';
import { withCurrentReadme } from '../helpers/readme.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const NOW = new Date('2026-12-08T10:00:00Z');
const archive = (root: string, change = 'c1') => runArchive({ cwd: root, change, runner: passingRunner, now: NOW });
const undo = (root: string, change = 'c1') => runArchive({ cwd: root, change, undo: true, now: NOW });
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const tree = (root: string) => Object.fromEntries(Object.entries(snapshot(join(root, 'ivk'))));
/**
 * The tree without the change's own run record: a run `archive` made stays with the
 * change when its archive is taken back, and `published:` goes.
 */
function restored(root: string) {
  const { 'changes/c1/verify.yaml': verify, 'changes/c1/fidelity.md': _fidelity, ...rest } = tree(root);
  expect(verify).not.toContain('published');
  return rest;
}
const withoutRuns = (t: Record<string, string>) => {
  const { 'changes/c1/verify.yaml': _v, 'changes/c1/fidelity.md': _f, ...rest } = t;
  return rest;
};

/** A project on `main`, pushed to a bare `origin` whose HEAD names `main`; c1 and c2 approved and verified. */
function published(withHead = true): string {
  const root = deltaProject(C1, C2);
  makeVerified(root, 'c1');
  makeVerified(root, 'c2');
  return onWork(root, withHead);
}

/** Commit the project on `main`, push it to a bare `origin` (HEAD naming `main` when `withHead`) and check out `work`. */
function onWork(root: string, withHead = true): string {
  // A current project README (project-readme): archive rewrites it, and undo puts it back as it was.
  withCurrentReadme(root);
  commitAll(root, 'approved changes');
  const bare = join(realpathSync(mkdtempSync(join(tmpdir(), 'openintend-origin-'))), 'origin.git');
  git(root, 'clone', '-q', '--bare', root, bare);
  git(root, 'remote', 'add', 'origin', bare);
  git(root, 'fetch', '-q', 'origin');
  if (withHead) git(root, 'remote', 'set-head', 'origin', 'main');
  else git(root, 'remote', 'set-head', 'origin', '--delete');
  git(root, 'checkout', '-q', '-b', 'work');
  return root;
}

test('archive keeps what it replaced in before.yaml', () => {
  const root = published();
  expect(archive(root).exitCode).toBe(0);
  const before = read(root, 'ivk/changes/archive/2026-12-08-c1/before.yaml');
  expect(before).toContain('capability: cap');
  expect(before).toContain('Something is true.');
});

test('an unmerged archive is taken back to exactly what was there before', () => {
  const root = published();
  const was = tree(root);
  expect(archive(root).exitCode).toBe(0);
  commitAll(root, 'archive c1');
  const result = undo(root);
  expect(result.stderr).toBe('');
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('c1: archive taken back');
  expect(restored(root)).toEqual(withoutRuns(was));
});

test('an archive not yet committed can be taken back too', () => {
  const root = published();
  const was = tree(root);
  expect(archive(root).exitCode).toBe(0);
  expect(undo(root).exitCode).toBe(0);
  expect(restored(root)).toEqual(withoutRuns(was));
});

// #567: undo takes back every path the archive's plan wrote, items.yaml (item-states) included.
test('an archive that writes items.yaml is taken back without it', () => {
  const root = project({ ...canonical(), ...itemsChange('c1', REMOVE_FIRST) });
  makeVerified(root, 'c1');
  onWork(root);
  const was = tree(root);
  expect(existsSync(join(root, 'ivk/intents/cap/items.yaml'))).toBe(false);
  expect(archive(root).exitCode).toBe(0);
  expect(existsSync(join(root, 'ivk/intents/cap/items.yaml'))).toBe(true);
  commitAll(root, 'archive c1');
  const result = undo(root);
  expect(result.exitCode, result.stderr).toBe(0);
  expect(restored(root)).toEqual(withoutRuns(was));
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('a merged archive is never taken back', () => {
  const root = published();
  expect(archive(root).exitCode).toBe(0);
  commitAll(root, 'archive c1');
  git(root, 'push', '-q', 'origin', 'work:main');
  git(root, 'fetch', '-q', 'origin');
  const was = tree(root);
  const result = undo(root);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('origin/main');
  expect(result.stderr).toContain('a merged archive is never taken back');
  expect(tree(root)).toEqual(was);
});

test('without a readable default branch nothing is taken back', () => {
  const root = published(false);
  expect(archive(root).exitCode).toBe(0);
  const was = tree(root);
  const result = undo(root);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('the default branch cannot be read');
  expect(tree(root)).toEqual(was);
});

test('outside git nothing is taken back', () => {
  const root = deltaProject(C1);
  makeVerified(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  const was = tree(root);
  const result = undo(root);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('the default branch cannot be read');
  expect(tree(root)).toEqual(was);
});

test('only the last line of the ledger is taken back', () => {
  const root = published();
  expect(archive(root, 'c1').exitCode).toBe(0);
  expect(archive(root, 'c2').exitCode).toBe(0);
  const was = tree(root);
  const result = undo(root, 'c1');
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('a later line follows');
  expect(tree(root)).toEqual(was);
  // Taken back in order, both go.
  expect(undo(root, 'c2').exitCode).toBe(0);
  expect(undo(root, 'c1').exitCode).toBe(0);
  expect(read(root, 'ivk/ledger.jsonl')).toBe('');
});

test('an open change is not archived, so there is nothing to take back', () => {
  const root = published();
  const result = undo(root);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('c1 is not archived');
});

test('--undo with --fresh is wrong usage', () => {
  const root = published();
  expect(runArchive({ cwd: root, change: 'c1', undo: true, fresh: true }).exitCode).toBe(2);
});

test('a branch that archived follows main with the CLI alone, and the guard accepts it', () => {
  const root = published();
  // The branch archives c1 ...
  expect(archive(root, 'c1').exitCode).toBe(0);
  commitAll(root, 'archive c1');
  // ... while main archives the unrelated c2 on the same capability.
  git(root, 'checkout', '-q', 'main');
  expect(archive(root, 'c2').exitCode).toBe(0);
  commitAll(root, 'archive c2');
  git(root, 'push', '-q', 'origin', 'main');
  git(root, 'checkout', '-q', 'work');
  git(root, 'fetch', '-q', 'origin');

  expect(undo(root, 'c1').exitCode).toBe(0);
  commitAll(root, 'take back the archive of c1');
  git(root, 'merge', '-q', '--no-edit', 'origin/main');

  const change = loadChange(root, 'c1');
  expect(flowGates(change, changeHashes(change), []).intent.open).toBe(true);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  expect(archive(root, 'c1').exitCode).toBe(0);
  commitAll(root, 'archive c1 again');

  expect(read(root, 'ivk/intents/cap/intent.md')).toContain('### Constraint: B');
  expect(read(root, 'ivk/intents/cap/intent.md')).toContain('### Outcome: N');
  const lines = read(root, 'ivk/ledger.jsonl').trim().split('\n').map((l) => JSON.parse(l).id);
  expect(lines).toEqual(['c2', 'c1']);
  expect(existsSync(join(root, 'ivk/changes/c1'))).toBe(false);
  const guarded = runGuard({ cwd: root, base: 'origin/main', env: {} });
  expect(guarded.stdout).toContain('Workflow guard: ok');
  expect(guarded.exitCode).toBe(0);
});

test('a canonical file that is as it is on the default branch is never taken back', () => {
  const root = published();
  expect(archive(root).exitCode).toBe(0);
  commitAll(root, 'archive c1');
  // The default branch got the published canonical intent by another way.
  const published_ = read(root, 'ivk/intents/cap/intent.md');
  git(root, 'checkout', '-q', 'main');
  write(root, { 'ivk/intents/cap/intent.md': published_ });
  commitAll(root, 'same canonical intent');
  git(root, 'push', '-q', 'origin', 'main');
  git(root, 'checkout', '-q', 'work');
  git(root, 'fetch', '-q', 'origin');
  const was = tree(root);
  const result = undo(root);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('ivk/intents/cap/intent.md is as it is on origin/main');
  expect(tree(root)).toEqual(was);
});

test('the rules for the agent stay: undo is the CLI\'s, a hand edit is still refused', () => {
  expect(checkCommand('ivk archive c1 --undo')).toBeNull();
  expect(checkCommand('ivk approve c1')).toMatch(/Rule 1/);
  const root = published();
  expect(checkWrite(root, join(root, 'ivk/ledger.jsonl'), '')).not.toBeNull();
  expect(checkWrite(root, join(root, 'ivk/intents/cap/intent.md'), 'x')).not.toBeNull();
  expect(checkWrite(root, join(root, 'ivk/changes/archive/2026-12-08-c1/before.yaml'), 'x')).not.toBeNull();
});
