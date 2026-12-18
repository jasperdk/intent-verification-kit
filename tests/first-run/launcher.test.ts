// first-run: a missing tool stops the agent, and no local hook asks a registry.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { hookStates, installHooks, prePushPath, readHookFiles, weakened } from '../../src/hooks/installed.js';
import { project } from '../helpers/project.js';
import { temporaryFolder } from '../helpers/temp-root.js';
import { hookCommand, installIntoProject, npxCalls, pathWith, runHook, SETTINGS } from './hooks-setup.js';

vi.setConfig({ testTimeout: 30_000 });

const edit = (root: string, file: string) => ({
  tool_name: 'Edit',
  tool_input: { file_path: join(root, file), old_string: 'a', new_string: 'b' },
  cwd: root,
});
const shell = (root: string, command: string) => ({ tool_name: 'Bash', tool_input: { command }, cwd: root });

function installed(): string {
  const root = project({ 'src/a.js': 'a\n' });
  installHooks(root, {});
  return root;
}

test('a missing tool refuses an edit and a command', () => {
  const root = installed();
  const { bin } = pathWith();
  for (const input of [edit(root, 'src/a.js'), shell(root, 'ls')]) {
    const r = runHook(hookCommand(root, 'PreToolUse'), root, bin, input);
    expect(r.exitCode, JSON.stringify(input)).toBe(2);
    expect(r.stderr).toMatch(/ivk is not installed/);
    expect(r.stderr).toContain('npm ci');
    expect(r.stderr).toMatch(/hook (is )?fail/);
  }
});

test('only npm ci passes while the tool is missing', () => {
  const root = installed();
  const { bin } = pathWith();
  const pre = hookCommand(root, 'PreToolUse');
  expect(runHook(pre, root, bin, shell(root, 'npm ci')).exitCode).toBe(0);
  expect(runHook(pre, root, bin, shell(root, '  npm ci ')).exitCode).toBe(0);
  for (const command of ['npm ci && rm -rf src', 'npm ci; ls', 'npm install', 'npm ci --foo']) {
    expect(runHook(pre, root, bin, shell(root, command)).exitCode, command).toBe(2);
  }
});

test('the stop hook lets the agent stop when the tool is missing', () => {
  const root = installed();
  const { bin } = pathWith();
  const r = runHook(hookCommand(root, 'Stop'), root, bin, { hook_event_name: 'Stop', cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toMatch(/ivk is not installed/);
});

test('an installed tool answers through the launcher', () => {
  const inProject = installed();
  installIntoProject(inProject);
  const onPath = installed();
  const projectBin = pathWith().bin;
  const machineBin = pathWith({ ivk: true }).bin;
  for (const [root, bin] of [[inProject, projectBin], [onPath, machineBin]] as const) {
    const pre = hookCommand(root, 'PreToolUse');
    const ledger = runHook(pre, root, bin, edit(root, 'ivk/ledger.jsonl'));
    expect(ledger.exitCode, root).toBe(2);
    expect(ledger.stderr).toMatch(/Refused by Rule 4/);
    expect(runHook(pre, root, bin, edit(root, 'src/a.js')).exitCode, root).toBe(0);
  }
});

test('the earlier command is out of date and its replacement is no finding', () => {
  const root = project();
  installHooks(root, { command: 'npx --no-install ivk' });
  const before = readHookFiles(root);
  const states = Object.fromEntries(hookStates(root).map((h) => [h.id, h.state]));
  expect(states['claude-code pre-tool-use']).toBe('out of date');
  expect(states['claude-code stop']).toBe('out of date');

  installHooks(root, {});
  expect(hookCommand(root, 'PreToolUse')).not.toContain('npx');
  const after = readHookFiles(root);
  expect(weakened(before, after)).toEqual([]);

  // Any other edit of the entry still counts as weakening it.
  const parsed = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'));
  parsed.hooks.PreToolUse[0].hooks[0].command = 'true hook claude-code pre-tool-use';
  const swapped = JSON.stringify(parsed, null, 2);
  expect(weakened(after, { ...after, files: { ...after.files, [SETTINGS]: swapped } }).map((h) => h.id)).toContain('claude-code pre-tool-use');
});

test('no local hook asks a registry', () => {
  const root = installed();
  spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: root });
  installHooks(root, { prePush: true, base: 'origin/main' });
  const { bin, npxLog } = pathWith();
  runHook(hookCommand(root, 'PreToolUse'), root, bin, shell(root, 'ls'));
  runHook(hookCommand(root, 'Stop'), root, bin, { hook_event_name: 'Stop', cwd: root });
  const prePush = prePushPath(root)!;
  expect(readFileSync(prePush, 'utf8')).not.toContain('npx');
  const push = spawnSync('/bin/sh', [prePush, 'origin', 'x'], { cwd: root, input: '', encoding: 'utf8', env: { ...temporaryFolder(), PATH: bin, HOME: root } });
  expect(push.status).not.toBe(0);
  expect(push.stderr + push.stdout).toMatch(/ivk is not installed/);
  expect(npxCalls(npxLog)).toEqual([]);
});
