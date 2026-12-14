import { chmodSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { flow2Files, INTENT_OK, project, snapshot, SPEC_OK } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';

const NOW = new Date('2026-11-26T10:00:00Z');
const isRoot = process.getuid?.() === 0;

/** A change that writes "zed" and a new capability "abc", which sorts first. */
function ready(): string {
  const root = project({
    ...flow2Files('c1', { capability: 'zed' }),
    'ivk/changes/c1/intents/abc/intent.md': INTENT_OK,
    'ivk/changes/c1/specs/abc/spec.md': SPEC_OK,
  });
  makeVerified(root, 'c1');
  return root;
}

function refused(root: string, pattern: RegExp) {
  const before = snapshot(root);
  const r = runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner });
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(pattern);
  expect(snapshot(root)).toEqual(before);
  expect(existsSync(join(root, 'ivk/intents/zed'))).toBe(false);
}

test('refused before publishing when openintend/changes/archive is a file', () => {
  const root = ready();
  writeFileSync(join(root, 'ivk/changes/archive'), 'x');
  refused(root, /the archive folder ivk\/changes\/archive is a file, not a folder; archive cannot move the change there/);
});

test('the archive-folder refusal is listed with the other refusals', () => {
  const root = ready();
  writeFileSync(join(root, 'ivk/changes/archive'), 'x');
  mkdirSync(join(root, 'ivk/intents/abc/intent.md'), { recursive: true });
  refused(root, /abc: ivk\/intents\/abc\/intent\.md is a folder[\s\S]*ivk\/changes\/archive is a file/);
});

test('refused when openintend/changes/archive is a link to nothing', () => {
  const root = ready();
  symlinkSync(join(root, 'missing'), join(root, 'ivk/changes/archive'));
  refused(root, /the archive folder ivk\/changes\/archive is a link to nothing, not a folder/);
});

test('a link to a folder works as the archive folder', () => {
  const root = ready();
  mkdirSync(join(root, 'elsewhere'));
  symlinkSync(join(root, 'elsewhere'), join(root, 'ivk/changes/archive'));
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  expect(existsSync(join(root, 'elsewhere/2026-11-26-c1/change.yaml'))).toBe(true);
});

test.skipIf(isRoot)('refused when the archive folder cannot be written', () => {
  const root = ready();
  const dir = join(root, 'ivk/changes/archive');
  mkdirSync(dir);
  chmodSync(dir, 0o500);
  try {
    refused(root, /the archive folder ivk\/changes\/archive cannot be written \(EACCES\)/);
  } finally {
    chmodSync(dir, 0o755);
  }
});

test.skipIf(isRoot)('refused before publishing when openintend/changes cannot be written and archive is missing', () => {
  const root = ready();
  const dir = join(root, 'ivk/changes');
  chmodSync(dir, 0o500);
  try {
    refused(root, /ivk\/changes cannot be written \(EACCES\); archive cannot move the change out of it/);
  } finally {
    chmodSync(dir, 0o755);
  }
});

test.skipIf(isRoot)('refused when openintend/changes cannot be written and archive exists', () => {
  const root = ready();
  const dir = join(root, 'ivk/changes');
  mkdirSync(join(dir, 'archive'));
  chmodSync(dir, 0o500);
  try {
    refused(root, /ivk\/changes cannot be written \(EACCES\); archive cannot move the change out of it/);
  } finally {
    chmodSync(dir, 0o755);
  }
});

test('refused when the dated destination is a link to nothing', () => {
  const root = ready();
  mkdirSync(join(root, 'ivk/changes/archive'));
  symlinkSync(join(root, 'missing'), join(root, 'ivk/changes/archive/2026-11-26-c1'));
  refused(root, /the archive folder for 2026-11-26-c1 already exists/);
});
