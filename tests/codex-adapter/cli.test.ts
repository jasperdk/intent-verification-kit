import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { BIN, REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { installHooks } from '../../src/hooks/installed.js';
import { BOTH } from './helpers.js';

// These tests start the CLI: on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

/** The environment of a hook: no change named and no project folder, unless given. */
function hookEnv(change?: string, projectDir?: string): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.IVK_CHANGE;
  delete env.OPENINTEND_CHANGE;
  delete env.CLAUDE_PROJECT_DIR;
  delete env.IVK_PROJECT_DIR;
  if (change) env.IVK_CHANGE = change;
  if (projectDir) env.IVK_PROJECT_DIR = projectDir;
  return env;
}

/** The hook as the installed entry runs it: in `cwd`, handed the project folder (the folder itself unless given). */
function hook(cwd: string, event: string, input: string, change?: string, projectDir = cwd) {
  const env = hookEnv(change, projectDir);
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
  installHooks(root, {});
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
  // The installed stop entry, run in the subfolder, finds the project and hands it to the hook.
  installHooks(root, { command: `node "${BIN}"` });
  const r = entry(root, 'Stop', sub, stopInput(sub), { env: hookEnv('demo') });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/continue/);
});

// --- codex-adapter-hardening ----------------------------------------------------------

/** The command of Intent Verification Kit's entry under an event in a project's `.codex/hooks.json`. */
function entryCommand(root: string, event: 'PreToolUse' | 'Stop'): string {
  const hooks = JSON.parse(readFileSync(join(root, '.codex/hooks.json'), 'utf8'));
  const list = (hooks.hooks[event] as Array<{ hooks: Array<{ command: string }> }>).flatMap((e) => e.hooks.map((h) => h.command));
  const command = list.find((c) => / hook codex (pre-tool-use|stop)$/.test(c));
  if (command === undefined) throw new Error(`no ${event} entry`);
  return command;
}

/** Run an installed entry's command through the shell in `cwd`, as Codex runs a hook. */
function entry(root: string, event: 'PreToolUse' | 'Stop', cwd: string, input: string, opts: { env?: NodeJS.ProcessEnv; command?: string } = {}) {
  const r = spawnSync('sh', ['-c', opts.command ?? entryCommand(root, event)], { cwd, input, env: opts.env ?? hookEnv(), encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const LEDGER_PATCH = '*** Begin Patch\n*** Add File: ivk/ledger.jsonl\n+{}\n*** End Patch';
const FAILED_HOOK = /hook (?:is )?failing, not a rule/;

/** The project's own packages hold this CLI, as after "npm ci" in a project that brings it. */
function linkCli(dir: string): void {
  mkdirSync(join(dir, 'node_modules'), { recursive: true });
  symlinkSync(REPO, join(dir, 'node_modules', 'ivk'));
}

test('the installed entry finds the project from a folder with its own repository', () => {
  const root = looping();
  linkCli(root);
  const sub = join(root, 'sub');
  mkdirSync(sub, { recursive: true });
  expect(spawnSync('git', ['init', '-q'], { cwd: sub }).status).toBe(0);
  const patch = entry(root, 'PreToolUse', sub, preToolUse(sub, 'apply_patch', { command: LEDGER_PATCH.replace('ivk/', '../ivk/') }));
  expect(patch.exitCode).toBe(2);
  expect(patch.stderr).toMatch(/is the ledger/);
  const plain = entry(root, 'PreToolUse', sub, preToolUse(sub, 'Bash', { command: 'ls -la' }));
  expect(plain).toEqual({ exitCode: 0, stdout: '', stderr: '' });
});

test('the installed entry exits 2 whenever it cannot find or run the launcher', () => {
  const root = looping();
  const call = preToolUse(root, 'Bash', { command: 'ls -la' });
  const expectFailed = (r: { exitCode: number | null; stderr: string }, what: string) => {
    expect(r.exitCode, what).toBe(2);
    expect(r.stderr, what).toMatch(FAILED_HOOK);
    expect(r.stderr, what).toMatch(/ivk hooks install/);
  };
  // No launcher in the project; the stop entry then lets the agent stop, saying why.
  rmSync(join(root, '.codex/ivk-hook.mjs'));
  expectFailed(entry(root, 'PreToolUse', root, call), 'no launcher');
  const stop = entry(root, 'Stop', root, stopInput(root));
  expect(stop.exitCode).toBe(0);
  expect(stop.stderr).toMatch(/ivk hooks install/);
  // A launcher that ends with code 1.
  writeFileSync(join(root, '.codex/ivk-hook.mjs'), 'process.exit(1);\n');
  expectFailed(entry(root, 'PreToolUse', root, call), 'a launcher ending with 1');
  // No node on the path: only sh is there.
  installHooks(root, {});
  const bin = realpathSync(mkdtempSync(join(tmpdir(), 'codex-path-')));
  symlinkSync('/bin/sh', join(bin, 'sh'));
  expectFailed(entry(root, 'PreToolUse', root, call, { env: { ...hookEnv(), PATH: bin } }), 'no node');
  // A folder with no project at or above it.
  const nowhere = realpathSync(mkdtempSync(join(tmpdir(), 'codex-nowhere-')));
  expectFailed(entry(root, 'PreToolUse', nowhere, preToolUse(nowhere, 'Bash', { command: 'ls' })), 'no project folder');
});

test('a hook without its project folder refuses and names hooks install', () => {
  const root = looping();
  const call = preToolUse(root, 'Bash', { command: 'ls -la' });
  const run = (projectDir: string | undefined) => {
    const r = spawnSync('node', [BIN, 'hook', 'codex', 'pre-tool-use'], { cwd: root, input: call, env: hookEnv(undefined, projectDir), encoding: 'utf8' });
    return { exitCode: r.status, stderr: r.stderr };
  };
  // No folder handed; a folder without ivk/; a folder whose hooks file lacks the entries.
  const bare = realpathSync(mkdtempSync(join(tmpdir(), 'codex-bare-')));
  cpSync(join(root, '.codex'), join(bare, '.codex'), { recursive: true });
  const foreign = project({ '.codex/hooks.json': '{"hooks": {}}\n' }, BOTH);
  for (const [what, dir] of [['none', undefined], ['no ivk/', bare], ['no entries', foreign]] as const) {
    const r = run(dir);
    expect(r.exitCode, what).toBe(2);
    expect(r.stderr, what).toMatch(FAILED_HOOK);
    expect(r.stderr, what).toMatch(/ivk hooks install/);
  }
  expect(run(root).exitCode).toBe(0);
});
