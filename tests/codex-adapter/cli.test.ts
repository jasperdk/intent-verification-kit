import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { installHooks } from '../../src/hooks/installed.js';
import { BOTH } from './helpers.js';

// These tests start the CLI: on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

function hook(cwd: string, event: string, input: string, change?: string) {
  const env = { ...process.env };
  delete env.IVK_CHANGE;
  delete env.OPENINTEND_CHANGE;
  delete env.CLAUDE_PROJECT_DIR;
  if (change) env.IVK_CHANGE = change;
  const r = spawnSync('node', [BIN, 'hook', 'codex', event], { cwd, input, env, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const preToolUse = (cwd: string, tool_name: string, tool_input: unknown) =>
  JSON.stringify({ session_id: 's', transcript_path: null, cwd, hook_event_name: 'PreToolUse', model: 'm', turn_id: 't', tool_name, tool_use_id: 'u', tool_input, permission_mode: 'default' });

const stopInput = (cwd: string) =>
  JSON.stringify({ session_id: 's', transcript_path: null, cwd, hook_event_name: 'Stop', model: 'm', turn_id: 't', stop_hook_active: false, last_assistant_message: 'done' });

/** A project choosing both harnesses, with change `demo` approved and not verified, and the hooks installed. */
function looping(): string {
  const root = project(flow2Files('demo'), BOTH);
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  return root;
}

test('pre-tool-use exits 2 on a refusal and 0 otherwise', () => {
  const root = project({}, BOTH);
  const refused = hook(root, 'pre-tool-use', preToolUse(root, 'Bash', { command: 'ivk approve demo' }));
  expect(refused.exitCode).toBe(2);
  expect(refused.stderr).toMatch(/Rule 1/);
  expect(refused.stdout).toBe('');
  const patch = hook(root, 'pre-tool-use', preToolUse(root, 'apply_patch', { command: '*** Begin Patch\n*** Delete File: ivk/ledger.jsonl\n*** End Patch' }));
  expect(patch.exitCode).toBe(2);
  expect(patch.stderr).toMatch(/is the ledger/);
  const allowed = hook(root, 'pre-tool-use', preToolUse(root, 'Bash', { command: 'ivk verify demo' }));
  expect(allowed).toEqual({ exitCode: 0, stdout: '', stderr: '' });
});

test('unreadable input is refused as a hook failure', () => {
  const root = project({}, BOTH);
  for (const input of ['not json', '[]', JSON.stringify({ cwd: root, tool_input: {} }), preToolUse(root, 'Bash', { command: ['ls'] })]) {
    const r = hook(root, 'pre-tool-use', input);
    expect(r.exitCode, input).toBe(2);
    expect(r.stderr, input).toMatch(/could not read its input/);
    expect(r.stderr, input).toMatch(/hook failing, not a rule/);
  }
});

test('stop keeps the agent working while the loop says continue', () => {
  const root = looping();
  const r = hook(root, 'stop', stopInput(root), 'demo');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/continue/);
  expect(r.stdout).toBe('');
});

test('stop lets the agent stop and prints nothing on stdout', () => {
  const root = looping();
  expect(hook(root, 'stop', stopInput(root))).toEqual({ exitCode: 0, stdout: '', stderr: '' });
  // A change still waiting for its intent approval: the next step is the owner's, the agent may stop.
  const waiting = project(flow2Files('demo'), BOTH);
  installHooks(waiting, {});
  const r = hook(waiting, 'stop', stopInput(waiting), 'demo');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('');
});

test('stop finds the project from a subfolder', () => {
  const root = looping();
  const sub = join(root, 'src', 'deep');
  mkdirSync(sub, { recursive: true });
  const r = hook(sub, 'stop', stopInput(sub), 'demo');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/continue/);
});
