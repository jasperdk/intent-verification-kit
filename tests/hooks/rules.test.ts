import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { approveAs } from '../helpers/cli.js';
import { changeFiles, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

// The rules take plain values: a shell command, or a path and the file it would leave.
// Nothing in them knows a harness's input format.

test('a shell command that records an approval is refused, and verify is allowed', () => {
  expect(checkCommand('openintend approve demo')).toMatch(/Rule 1/);
  expect(checkCommand('openintend verify demo')).toBeNull();
});

test('a write to the ledger or an approved file is refused; other files are allowed', () => {
  const root = project(changeFiles('demo'));
  approveAs(root, 'demo', ['intent']);
  expect(checkWrite(root, join(root, 'openintend/ledger.jsonl'), '')).toMatch(/Rule 4/);
  expect(checkWrite(root, 'openintend/changes/demo/intents/cap/intent.md', 'x')).toMatch(/Rule 2/);
  expect(checkWrite(root, 'src/x.ts', 'x')).toBeNull();
});

test('a write whose result is unknown is still checked by its path', () => {
  const root = project();
  expect(checkWrite(root, 'openintend/ledger.jsonl', undefined)).toMatch(/Rule 4/);
  expect(checkWrite(root, 'notes.md', undefined)).toBeNull();
});
