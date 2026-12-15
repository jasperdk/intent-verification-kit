import { spawnSync } from 'node:child_process';
import { expect, test, vi } from 'vitest';
import { installHooks } from '../../src/hooks/installed.js';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { BOTH, claudeShell, keep } from './helpers.js';

// These tests start the CLI: on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

function hook(cwd: string, event: string, input: string, change?: string) {
  const env = { ...process.env };
  delete env.IVK_CHANGE;
  delete env.CLAUDE_PROJECT_DIR;
  if (change) env.IVK_CHANGE = change;
  const r = spawnSync('node', [BIN, 'hook', 'pi', event], { cwd, input, env, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const call = (root: string, toolName: unknown, input: unknown) => JSON.stringify({ toolName, input, cwd: root, root });

test('pre-tool-use exits 2 on a refusal and 0 otherwise', () => {
  const root = keep(project({}, BOTH));
  const refused = hook(root, 'pre-tool-use', call(root, 'bash', { command: 'ivk approve demo' }));
  expect(refused.exitCode).toBe(2);
  expect(refused.stderr).toMatch(/Rule 1/);
  expect(refused.stderr.trim()).toBe(claudeShell(root, 'ivk approve demo'));
  expect(refused.stdout).toBe('');
  const write = hook(root, 'pre-tool-use', call(root, 'write', { path: 'ivk/ledger.jsonl', content: '' }));
  expect(write.exitCode).toBe(2);
  expect(write.stderr).toMatch(/is the ledger/);
  const allowed = hook(root, 'pre-tool-use', call(root, 'bash', { command: 'ivk verify demo' }));
  expect(allowed).toEqual({ exitCode: 0, stdout: '', stderr: '' });
});

test('unreadable input is refused as a hook failure', () => {
  const root = keep(project({}, BOTH));
  const inputs = [
    'not json',
    '[]',
    JSON.stringify({ input: {}, cwd: root, root }),
    call(root, 'bash', { command: ['ls'] }),
    call(root, 'edit', { edits: [{ oldText: 'a', newText: 'b' }] }),
    call(root, 'edit', { path: 'src/a.ts', edits: 'a' }),
    call(root, 'write', { path: 'src/a.ts' }),
  ];
  for (const input of inputs) {
    const r = hook(root, 'pre-tool-use', input);
    expect(r.exitCode, input).toBe(2);
    expect(r.stderr, input).toMatch(/could not read its input/);
    expect(r.stderr, input).toMatch(/hook failing, not a rule/);
  }
});

test('stop gives the answer of ivk loop', () => {
  const root = keep(project(flow2Files('demo'), BOTH));
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  const stop = JSON.stringify({ root });
  // The loop says continue: the change is approved and not verified.
  const going = hook(root, 'stop', stop, 'demo');
  expect(going.exitCode).toBe(2);
  expect(going.stderr).toMatch(/continue/);
  // No IVK_CHANGE: the agent may stop.
  expect(hook(root, 'stop', stop)).toEqual({ exitCode: 0, stdout: '', stderr: '' });
  // A budget of one round: the first stop continues, the second finds it spent and lets the agent stop.
  const spent = keep(project(flow2Files('demo', { extra: 'loop:\n  max_rounds: 1\n' }), BOTH));
  approveIntentAs(spent, 'demo');
  expect(hook(spent, 'stop', JSON.stringify({ root: spent }), 'demo').exitCode).toBe(2);
  const r = hook(spent, 'stop', JSON.stringify({ root: spent }), 'demo');
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toBe('');
  expect(r.stdout).toMatch(/stop/);
});
