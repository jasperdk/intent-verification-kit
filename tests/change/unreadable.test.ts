import { chmodSync, existsSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { cli } from '../helpers/cli.js';
import { changeFiles, project, snapshot, STANDARD_OK } from '../helpers/project.js';
import { makeReady } from '../helpers/workflow.js';
import { withoutHint } from '../helpers/hints.js';

const NOW = new Date('2026-11-26T10:00:00Z');
const isRoot = process.getuid?.() === 0;

function setup(name: string): { root: string; restore: () => void } {
  const root = project({
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': STANDARD_OK,
    'openintend/intents/zed/intent.md': STANDARD_OK,
    'openintend/intents/zed/capability.yaml': 'risk: standard\n',
  });
  makeReady(root, 'c1');
  const file = join(root, 'openintend/intents/zed', name);
  chmodSync(file, 0o000);
  return { root, restore: () => chmodSync(file, 0o644) };
}

const message = (name: string) =>
  new RegExp(`^Cannot read openintend/intents/zed/${name.replace('.', '\\.')}: EACCES: permission denied[^\\n]*$`);

test.skipIf(isRoot).each(['intent.md', 'capability.yaml'])('an unreadable canonical %s: archive exits 2 and writes nothing', (name) => {
  const { root, restore } = setup(name);
  try {
    const r = runArchive({ cwd: root, change: 'c1', now: NOW });
    expect(r).toMatchObject({ exitCode: 2, stdout: '' });
    expect(withoutHint(r.stderr)).toMatch(message(name));
    expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
    expect(existsSync(join(root, 'openintend/changes/c1'))).toBe(true);
    expect(readdirSync(join(root, 'openintend/changes'))).toEqual(['c1']);
  } finally {
    restore();
  }
});

test.skipIf(isRoot)('an unreadable canonical intent.md: gate, validate and status exit 2 with one line', () => {
  const { root, restore } = setup('intent.md');
  try {
    for (const r of [
      runGate({ cwd: root, change: 'c1', step: 'tasks' }),
      runValidate({ cwd: root }),
      runStatus({ cwd: root }),
      runStatus({ cwd: root, change: 'c1' }),
    ]) {
      expect(r.exitCode).toBe(2);
      expect(withoutHint(r.stderr)).toMatch(message('intent.md'));
    }
  } finally {
    restore();
  }
});

test.skipIf(isRoot)('the built binary prints no stack trace', () => {
  const { root, restore } = setup('intent.md');
  try {
    const r = cli(root, ['archive', 'c1']);
    expect(r.exitCode).toBe(2);
    expect(withoutHint(r.stderr).trim()).toMatch(message('intent.md'));
  } finally {
    restore();
  }
}, 30_000);

test('validate: a discovered intent.md that is a link to nothing exits 2 naming the file', () => {
  const root = project({ 'openintend/intents/zed/intent.md': STANDARD_OK });
  const file = join(root, 'openintend/intents/zed/intent.md');
  rmSync(file);
  symlinkSync(join(root, 'missing.md'), file);
  const before = snapshot(root);
  const r = runValidate({ cwd: root });
  expect(r).toMatchObject({ exitCode: 2, stdout: '' });
  expect(withoutHint(r.stderr)).toMatch(/^Cannot read openintend\/intents\/zed\/intent\.md: ENOENT[^\n]*$/);
  expect(snapshot(root)).toEqual(before);
});
