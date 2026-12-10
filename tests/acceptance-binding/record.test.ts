// acceptance-binding: an acceptance records the state of the files it was made on, and
// `accept` says whether those are the files the verify run it shows was made on.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { checkedState } from '../../src/verify/state.js';
import { words } from '../helpers/cli.js';
import { write } from '../helpers/project.js';
import { decideAs } from '../helpers/workflow.js';
import { accept, accepted, C, decisions, verified } from './setup.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

test('an acceptance records the accepted state and the hash of each file', () => {
  const root = verified();
  const state = checkedState(root, 'c1');
  decideAs(root, 'c1', 'accept-with-gaps', 'read by hand');
  const [decision] = decisions(root);
  expect(decision.state).toBe(state);
  const list = readFileSync(join(root, C, 'reviews/01/files.txt'), 'utf8');
  const lines = list.trimEnd().split('\n');
  for (const line of lines) expect(line).toMatch(/^([0-9a-f]{64}|link:.*|other) .+$/);
  expect(lines.some((l) => l.endsWith(' src/a.ts'))).toBe(true);
  // The change's own records are no part of the state.
  expect(lines.some((l) => l.includes(`${C}/change.yaml`))).toBe(false);
});

test('accept says the files are those the verify run was made on and records it', async () => {
  const root = verified();
  const r = await accept(root);
  expect(r.exitCode).toBe(0);
  expect(words(r.shown)).toContain('Files: the same as verify run 1 was made on');
  expect(decisions(root)[0].files).toBe('verified');
});

test('accept says the files changed since the verify run, does not refuse, and records it', async () => {
  const root = verified();
  write(root, { 'src/a.ts': 'export const a = 2;\n' });
  const r = await accept(root);
  expect(r.exitCode).toBe(0);
  expect(words(r.shown)).toContain('Files: changed since verify run 1 was made');
  expect(decisions(root)[0].files).toBe('changed');
  expect(decisions(root)[0].state).toBe(checkedState(root, 'c1'));
});

test('accept says when the verify run recorded no state', async () => {
  const root = verified();
  const file = join(root, C, 'verify.yaml');
  const doc = parse(readFileSync(file, 'utf8'));
  delete doc.runs[0].state;
  writeFileSync(file, stringify(doc));
  const r = await accept(root);
  expect(r.exitCode).toBe(0);
  expect(words(r.shown)).toContain('Files: verify run 1 recorded no state, so whether they changed since cannot be told');
  expect(decisions(root)[0].files).toBe('unknown');
});

test('the record holds hashes and paths, never the content of a file', () => {
  const root = verified();
  write(root, { 'src/secret.ts': 'export const token = "SECRET-CONTENT-42";\n' });
  decideAs(root, 'c1', 'accept-with-gaps', 'read by hand');
  expect(readFileSync(join(root, C, 'change.yaml'), 'utf8')).not.toContain('SECRET-CONTENT-42');
  const list = readFileSync(join(root, C, 'reviews/01/files.txt'), 'utf8');
  expect(list).toContain(' src/secret.ts');
  expect(list).not.toContain('SECRET-CONTENT-42');
});

test('an acceptance of an earlier answer keeps its own list', () => {
  const root = accepted();
  write(root, { 'src/a.ts': 'export const a = 3;\n' });
  decideAs(root, 'c1', 'accept-with-gaps', 'read by hand again');
  const [first, second] = decisions(root);
  expect(first.state).not.toBe(second.state);
  expect(readFileSync(join(root, C, 'reviews/02/files.txt'), 'utf8')).toContain(' src/a.ts');
});
