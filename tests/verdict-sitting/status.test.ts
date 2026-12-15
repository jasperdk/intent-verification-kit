import { expect, test, vi } from 'vitest';
import { runGate } from '../../src/commands/gate.js';
import { runLoop } from '../../src/commands/loop.js';
import { runStatus } from '../../src/commands/status.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { archivedFiles, daysAgo, NOW } from './fixture.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const overview = (root: string) => runStatus({ cwd: root, now: NOW } as Parameters<typeof runStatus>[0]);

test('the overview ends with the changes waiting for a verdict, oldest first', () => {
  const root = project(
    archivedFiles([['ten', 10], ['thirty', 30], ['judged', 20], ['fresh', 3], ['eight', 8]], ['judged']),
  );
  const r = overview(root);
  expect(r.exitCode).toBe(0);
  const lines = r.stdout.split('\n');
  const start = lines.findIndex((line) => line.startsWith('Waiting for the owner'));
  expect(start).toBeGreaterThan(0);
  expect(lines.slice(start + 1)).toEqual([
    `  thirty, archived ${daysAgo(30)}: ivk verdict thirty`,
    `  ten, archived ${daysAgo(10)}: ivk verdict ten`,
    `  eight, archived ${daysAgo(8)}: ivk verdict eight`,
    '  All in one sitting: ivk verdict --all',
  ]);
  expect(r.stdout).not.toContain('judged');
  expect(r.stdout).not.toContain('fresh');
});

test('at most five waiting changes are named, with a count of the rest', () => {
  const root = project(archivedFiles([['a', 40], ['b', 39], ['c', 38], ['d', 37], ['e', 36], ['f', 35], ['g', 7]]));
  const lines = overview(root).stdout.split('\n');
  const start = lines.findIndex((line) => line.startsWith('Waiting for the owner'));
  expect(lines.slice(start + 1)).toEqual([
    ...['a', 'b', 'c', 'd', 'e'].map((id, i) => `  ${id}, archived ${daysAgo(40 - i)}: ivk verdict ${id}`),
    '  and 2 more',
    '  All in one sitting: ivk verdict --all',
  ]);
});

/** An open change whose intent is approved, beside the ledger `extra` gives. */
function withOpen(extra: Record<string, string>): string {
  const root = project({ ...flow2Files('c1'), ...extra });
  approveIntentAs(root, 'c1', 'test:reviewer', NOW);
  return root;
}

test('waiting changes change no exit code and no other answer', () => {
  const waiting = withOpen(archivedFiles([['old', 30]]));
  const none = withOpen(archivedFiles([['old', 30]], ['old']));
  const answers = (root: string) => [
    runStatus({ cwd: root, change: 'c1', now: NOW } as Parameters<typeof runStatus>[0]),
    runStatus({ cwd: root, change: 'c1', json: true, now: NOW } as Parameters<typeof runStatus>[0]),
    runGate({ cwd: root, change: 'c1', step: 'intent' }),
    runGate({ cwd: root, change: 'c1', step: 'archive' }),
    runLoop({ cwd: root, change: 'c1', now: NOW }),
  ];
  const a = answers(waiting);
  const b = answers(none);
  expect(a.map((r) => r.exitCode)).toEqual(b.map((r) => r.exitCode));
  expect(a.map((r) => r.stdout.replaceAll(waiting, '<root>'))).toEqual(b.map((r) => r.stdout.replaceAll(none, '<root>')));

  const listed = overview(waiting);
  const plain = overview(none);
  expect(listed.exitCode).toBe(0);
  expect(plain.exitCode).toBe(0);
  expect(listed.stdout.startsWith(`${plain.stdout}\n`)).toBe(true);
  expect(listed.stdout).toContain('ivk verdict old');
});

test('the list is for the owner and no agent\'s answer names it', () => {
  const root = withOpen(archivedFiles([['old', 30]]));
  const text = overview(root).stdout;
  const heading = text.split('\n').find((line) => line.startsWith('Waiting for the owner'));
  expect(heading).toBe("Waiting for the owner's verdict, oldest first (the owner's to give, not a step for an agent; nothing waits for it):");
  for (const r of [
    runStatus({ cwd: root, change: 'c1', now: NOW } as Parameters<typeof runStatus>[0]),
    runStatus({ cwd: root, json: true, now: NOW } as Parameters<typeof runStatus>[0]),
    runStatus({ cwd: root, change: 'c1', json: true, now: NOW } as Parameters<typeof runStatus>[0]),
    runLoop({ cwd: root, change: 'c1', now: NOW }),
    runLoop({ cwd: root, change: 'c1', json: true, now: NOW }),
  ]) {
    expect(r.stdout).not.toContain('old');
    expect(r.stdout).not.toContain('verdict');
  }
});
