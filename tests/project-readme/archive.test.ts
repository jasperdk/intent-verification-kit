// project-readme (#497): archive and archive --undo rewrite the project README; it decides nothing.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runInit } from '../../src/commands/init.js';
import { renderReadme } from '../../src/readme/render.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archive, fullFiles, inFormat, read, README, writeCurrent } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** The fixture project with a verified change c1 that adds the capability `wishlist`. */
function ready(): string {
  const root = project({ ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }) });
  makeVerified(root, 'c1');
  return root;
}

test('archive rewrites the README from the canonical files it leaves', () => {
  const root = ready();
  writeCurrent(root);
  expect(read(root, README)).not.toContain('[wishlist]');
  const r = archive(root);
  expect(read(root, README)).toBe(renderReadme(root));
  expect(read(root, README)).toContain('- [wishlist](intents/wishlist/intent.md): why\n');
  expect(r.stdout).toContain(`${README} rewritten`);
  // A project without a README gets one.
  const without = ready();
  archive(without);
  expect(read(without, README)).toBe(renderReadme(without));
});

test('archive --undo rewrites the README from the canonical files it restores', () => {
  const root = ready();
  const before = writeCurrent(root);
  archive(root);
  const r = runArchive({ cwd: root, change: 'c1', undo: true });
  expect(r.exitCode, r.stderr).toBe(0);
  expect(read(root, README)).toBe(before);
  expect(r.stdout).toContain(`${README} rewritten`);
});

test('archive leaves a README of another format as it is and says so', () => {
  const root = ready();
  write(root, { [README]: inFormat(0) });
  const r = archive(root);
  expect(read(root, README)).toBe(inFormat(0));
  expect(r.stdout).toContain(
    `${README} is format 0, and this version writes 1: left as it is. Once this version is on the default branch, ` +
      'the next pull request runs ivk init to rewrite it.',
  );
  // One that ivk did not write is left too.
  const other = ready();
  write(other, { [README]: '# Our notes\n' });
  expect(archive(other).stdout).toContain(`${README} was not written by ivk: left as it is`);
  expect(read(other, README)).toBe('# Our notes\n');
});

test('writing the README closes no gate and changes no ledger line', () => {
  const root = project({ ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }), ...flow2Files('c2', { capability: 'reviews' }) });
  makeVerified(root, 'c1');
  approveIntentAs(root, 'c2');
  writeCurrent(root);
  const ledgerBefore = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8');
  archive(root);
  expect(runGate({ cwd: root, change: 'c2', step: 'intent' }).exitCode).toBe(0);
  const added = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').slice(ledgerBefore.length);
  expect(added).not.toMatch(/readme/i);
  // A rewrite by init, after a hand edit, keeps the gate open and the ledger as it was.
  write(root, { [README]: inFormat(1, 'stale\n') });
  const ledger = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8');
  runInit({ cwd: root });
  expect(read(root, README)).toBe(renderReadme(root));
  expect(runGate({ cwd: root, change: 'c2', step: 'intent' }).exitCode).toBe(0);
  expect(readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8')).toBe(ledger);
});
