import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import * as verdictModule from '../../src/commands/verdict.js';
import type { PublishOptions } from '../../src/owner-step.js';
import type { Terminal } from '../../src/prompt.js';
import { fakeTerminal } from '../helpers/cli.js';
import { commitsOn, repo, showOn, subjectOf } from '../helpers/remote.js';
import { archivedFiles, NOW } from './fixture.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

type Sitting = (opts: { cwd: string; terminal: Terminal; now?: Date; publish?: PublishOptions }) => Promise<{ exitCode: number; stdout: string }>;
const runVerdictAll = (verdictModule as unknown as { runVerdictAll: Sitting }).runVerdictAll;

test('the verdicts of a sitting are one commit and one pull request', async () => {
  const r = repo(archivedFiles([['x', 30], ['y', 20], ['z', 10]]));
  const before = readFileSync(join(r.root, 'ivk/ledger.jsonl'), 'utf8');
  const result = await runVerdictAll({ cwd: r.root, terminal: fakeTerminal(['1', '4', '3', '1']), now: NOW, publish: { env: r.env } });
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/verdict-all')).toEqual([['ivk/ledger.jsonl']]);
  expect(subjectOf(r, 'owner-step/verdict-all')).toBe('change: verdict 2 changes');
  expect(r.git(r.bare, 'log', '-1', '--format=%b', 'owner-step/verdict-all')).toContain('- `x`: met\n- `z`: missed');
  const lines = showOn(r, 'owner-step/verdict-all', 'ivk/ledger.jsonl').split('\n');
  expect(lines.slice(3).map((line) => JSON.parse(line))).toEqual([
    expect.objectContaining({ type: 'verdict', id: 'x', verdict: 'met' }),
    expect.objectContaining({ type: 'verdict', id: 'z', verdict: 'missed' }),
  ]);
  const create = r.ghCalls().filter((call) => call.startsWith('pr create'));
  expect(create).toHaveLength(1);
  expect(create[0]).toMatch(/--label owner-step$/);
  expect(result.stdout).toContain('Opened the pull request https://github.com/o/r/pull/7 (label owner-step).');
  // The checkout is as it was: the lines arrive with the merge.
  expect(readFileSync(join(r.root, 'ivk/ledger.jsonl'), 'utf8')).toBe(before);
});

test('a sitting that records nothing publishes nothing', async () => {
  const r = repo(archivedFiles([['x', 30]]));
  const result = await runVerdictAll({ cwd: r.root, terminal: fakeTerminal(['4']), now: NOW, publish: { env: r.env } });
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('No verdict recorded');
  expect(r.ghCalls().filter((call) => call.startsWith('pr create'))).toEqual([]);
  expect(r.git(r.bare, 'branch', '--list', 'owner-step/*')).toBe('');
});
