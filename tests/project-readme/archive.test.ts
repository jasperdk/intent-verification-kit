// project-readme (#497): archive and archive --undo rewrite the project README; it decides nothing.
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runInit } from '../../src/commands/init.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { commitAll, git } from '../close-in-one-pr/fixture.js';
import { README, archive, fullFiles, inFormat, read, render, writeCurrent } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** The fixture project with a verified change c1 that adds the capability `wishlist`. */
async function ready(): Promise<string> {
  const root = project({ ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }) });
  makeVerified(root, 'c1');
  return root;
}

test('archive rewrites the README from the canonical files it leaves', async () => {
  const root = await ready();
  await writeCurrent(root);
  expect(read(root, README)).not.toContain('[wishlist]');
  const r = archive(root);
  expect(read(root, README)).toBe(await render(root));
  expect(read(root, README)).toContain('- [wishlist](intents/wishlist/intent.md): why\n');
  expect(r.stdout).toContain(`${README} rewritten`);
  // A project without a README gets one.
  const without = await ready();
  archive(without);
  expect(read(without, README)).toBe(await render(without));
});

test('archive --undo rewrites the README from the canonical files it restores', async () => {
  const root = project({ ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }) });
  const before = await writeCurrent(root);
  approveIntentAs(root, 'c1');
  // Undo takes back only an archive that is not on the default branch: a repository with one.
  commitAll(root, 'base');
  const origin = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-readme-origin-')));
  git(root, 'clone', '--quiet', '--bare', root, origin);
  git(root, 'remote', 'add', 'origin', origin);
  git(root, 'fetch', '--quiet', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'switch', '--quiet', '-c', 'work');
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, README)).not.toBe(before);
  commitAll(root, 'archive');
  const r = runArchive({ cwd: root, change: 'c1', undo: true });
  expect(r.exitCode, r.stderr).toBe(0);
  expect(read(root, README)).toBe(before);
  expect(r.stdout).toContain(`${README} rewritten`);
});

test('archive leaves a README of another format as it is and says so', async () => {
  const root = await ready();
  write(root, { [README]: inFormat(0) });
  const r = archive(root);
  expect(read(root, README)).toBe(inFormat(0));
  expect(r.stdout).toContain(
    `${README} is format 0, and this version writes 1: left as it is. Once this version is on the default branch, ` +
      'the next pull request runs ivk init to rewrite it.',
  );
  // One that ivk did not write is left too.
  const other = await ready();
  write(other, { [README]: '# Our notes\n' });
  expect(archive(other).stdout).toContain(`${README} was not written by ivk: left as it is`);
  expect(read(other, README)).toBe('# Our notes\n');
});

test('writing the README closes no gate and changes no ledger line', async () => {
  const root = project({ ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }), ...flow2Files('c2', { capability: 'reviews' }) });
  makeVerified(root, 'c1');
  approveIntentAs(root, 'c2');
  await writeCurrent(root);
  const ledgerBefore = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8');
  archive(root);
  expect(runGate({ cwd: root, change: 'c2', step: 'intent' }).exitCode).toBe(0);
  const added = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').slice(ledgerBefore.length);
  expect(added).not.toMatch(/readme/i);
  // A rewrite by init, after a hand edit, keeps the gate open and the ledger as it was.
  write(root, { [README]: inFormat(1, 'stale\n') });
  const ledger = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8');
  runInit({ cwd: root });
  expect(read(root, README)).toBe(await render(root));
  expect(runGate({ cwd: root, change: 'c2', step: 'intent' }).exitCode).toBe(0);
  expect(readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8')).toBe(ledger);
});
