import { appendFileSync, cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { guard } from '../../src/guard/guard.js';
import { checkCommand } from '../../src/hooks/rules.js';
import { project } from '../helpers/project.js';
import { archivedFiles, NOW, verdictLine } from './fixture.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

// What this change keeps as it was: the overview without a waiting change, the hook and the guard.

test('with nothing waiting the overview is as without a ledger', () => {
  const opts = (cwd: string) => ({ cwd, now: NOW }) as Parameters<typeof runStatus>[0];
  const bare = runStatus(opts(project()));
  const judged = runStatus(opts(project(archivedFiles([['judged', 30], ['fresh', 3]], ['judged']))));
  expect(judged).toEqual(bare);
  expect(judged.stdout).toBe('No open changes.');
});

test('the hook refuses a sitting to an agent', () => {
  for (const command of ['ivk verdict --all', 'npx ivk verdict --all --no-pr', 'cd x && ivk verdict --all']) {
    expect(checkCommand(command), command).toMatch(/Rule 1/);
  }
});

test('the guard reports each verdict line of a sitting', () => {
  const head = project(archivedFiles([['a', 30], ['b', 20]]));
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  appendFileSync(join(head, 'ivk/ledger.jsonl'), `${verdictLine('a')}${verdictLine('b', 'partly')}`);
  const plain = guard({ base, head });
  expect(plain.violations.filter((v) => v.includes('a verdict on "a" was added'))).toHaveLength(1);
  expect(plain.violations.filter((v) => v.includes('a verdict on "b" was added'))).toHaveLength(1);
  const owner = guard({ base, head, allowOwnerStep: true });
  expect(owner.violations).toEqual([]);
  expect(owner.notices).toEqual(plain.violations);
});
