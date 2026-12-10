import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { BIN } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const input = (root: string, tool_name: string, tool_input: Record<string, unknown>) =>
  JSON.stringify({ hook_event_name: 'PreToolUse', cwd: root, tool_name, tool_input });

test('pre-tool-use: a refused call exits 2 with the rule on stderr; an allowed one exits 0', () => {
  const root = project();
  const refused = cli(root, ['hook', 'claude-code', 'pre-tool-use'], input(root, 'Bash', { command: 'openintend approve demo' }));
  expect(refused.exitCode).toBe(2);
  expect(refused.stderr).toMatch(/Rule 1/);
  const ledger = cli(root, ['hook', 'claude-code', 'pre-tool-use'], input(root, 'Write', { file_path: join(root, 'openintend/ledger.jsonl'), content: '' }));
  expect(ledger.exitCode).toBe(2);
  const allowed = cli(root, ['hook', 'claude-code', 'pre-tool-use'], input(root, 'Bash', { command: 'openintend verify demo' }));
  expect(allowed.exitCode).toBe(0);
  expect(allowed.stderr).toBe('');
});

test('pre-tool-use: input it cannot read is refused: the hook fails closed', () => {
  const root = project();
  expect(cli(root, ['hook', 'claude-code', 'pre-tool-use'], 'not json').exitCode).toBe(2);
});

test('an unknown harness or event is a usage error', () => {
  const root = project();
  expect(cli(root, ['hook', 'cursor', 'pre-tool-use'], '{}').exitCode).toBe(2);
  expect(cli(root, ['hook', 'claude-code', 'post-tool-use'], '{}').exitCode).toBe(2);
});

function stop(root: string, change?: string) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root };
  delete env.OPENINTEND_CHANGE;
  if (change) env.OPENINTEND_CHANGE = change;
  const r = spawnSync('node', [BIN, 'hook', 'claude-code', 'stop'], {
    cwd: root,
    input: JSON.stringify({ hook_event_name: 'Stop', cwd: root }),
    env,
    encoding: 'utf8',
  });
  return { exitCode: r.status, stderr: r.stderr };
}

test('stop: without OPENINTEND_CHANGE the agent may stop', () => {
  const root = project(flow2Files('demo'));
  approveIntentAs(root, 'demo');
  expect(stop(root).exitCode).toBe(0);
});

test('stop: while the loop says continue the agent is kept working', () => {
  const root = project(flow2Files('demo'));
  approveIntentAs(root, 'demo');
  const r = stop(root, 'demo');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/continue/);
});

test('stop: when the next step is the owner\'s the agent may stop', () => {
  const root = project(flow2Files('demo'));
  expect(stop(root, 'demo').exitCode).toBe(0);
});
