import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { events } from '../../adapters/claude-code/index.mjs';
import { runHook } from '../../src/commands/hook.js';
import { BIN, REPO } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';

const HOOK = join(REPO, 'scripts', 'claude-hook.mjs');
const UNREADABLE = /could not read its input/;
/** Every fail-closed message says the hook failed, not that a rule was broken. */
const NOT_A_RULE = /hook failing, not a rule being broken/;

const preToolUse = (input: string, root: string) => events['pre-tool-use'](input, { CLAUDE_PROJECT_DIR: root }, root);

function spawn(args: string[], input: string, cwd: string) {
  const r = spawnSync('node', args, { cwd, input, env: { ...process.env, CLAUDE_PROJECT_DIR: cwd }, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const unreadable = [
  ['empty input', ''],
  ['text that is not JSON', 'not json {'],
  ['a JSON array', '[]'],
  ['no tool name', JSON.stringify({ tool_input: { command: 'ls' } })],
  ['a Bash call with no command', JSON.stringify({ tool_name: 'Bash', tool_input: {} })],
  ['a PowerShell call whose command is not text', JSON.stringify({ tool_name: 'PowerShell', tool_input: { command: 7 } })],
  ['an Edit with no file', JSON.stringify({ tool_name: 'Edit', tool_input: { old_string: 'a', new_string: 'b' } })],
  ['tool input that is not an object', JSON.stringify({ tool_name: 'Bash', tool_input: 'ls' })],
];

test.each(unreadable)('cannot read: %s is refused through the adapter, the binary and the script', (_name, input) => {
  const root = project();
  const viaAdapter = preToolUse(input, root);
  expect(viaAdapter.exitCode).toBe(2);
  expect(viaAdapter.stderr).toMatch(UNREADABLE);
  expect(viaAdapter.stderr).toMatch(NOT_A_RULE);
  for (const args of [[BIN, 'hook', 'claude-code', 'pre-tool-use'], [HOOK]]) {
    const r = spawn(args, input, root);
    expect(r.exitCode, args.join(' ')).toBe(2);
    expect(r.stderr).toMatch(UNREADABLE);
  }
});

test('cannot read: a readable call the rules allow still passes', () => {
  const root = project();
  const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'npm test' } });
  expect(preToolUse(input, root).exitCode).toBe(0);
  expect(spawn([BIN, 'hook', 'claude-code', 'pre-tool-use'], input, root).exitCode).toBe(0);
  expect(spawn([HOOK], input, root).exitCode).toBe(0);
  // A tool the hook has no rules for is not its business.
  expect(preToolUse(JSON.stringify({ tool_name: 'Read', tool_input: {} }), root).exitCode).toBe(0);
});

/** A project whose change.yaml is a folder: reading it throws while the rules decide. */
function brokenProject(): string {
  const root = project(flow2Files('demo'));
  rmSync(join(root, 'openintend/changes/demo/change.yaml'));
  mkdirSync(join(root, 'openintend/changes/demo/change.yaml'));
  return root;
}

test('fails while deciding: the adapter, runHook and the binary refuse, saying the hook failed', () => {
  const root = brokenProject();
  const input = JSON.stringify({
    tool_name: 'Edit',
    tool_input: { file_path: join(root, 'openintend/changes/demo/intents/cap/intent.md'), old_string: 'a', new_string: 'b' },
  });
  const viaAdapter = preToolUse(input, root);
  expect(viaAdapter.exitCode).toBe(2);
  expect(viaAdapter.stderr).toMatch(/failed while checking this call/);
  expect(viaAdapter.stderr).toMatch(NOT_A_RULE);
  expect(runHook({ cwd: root, harness: 'claude-code', event: 'pre-tool-use', input, env: { CLAUDE_PROJECT_DIR: root } }).exitCode).toBe(2);
  const r = spawn([BIN, 'hook', 'claude-code', 'pre-tool-use'], input, root);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/failed while checking this call/);
});

test('fails while deciding: a hook script whose CLI cannot be loaded refuses', () => {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-broken-')));
  mkdirSync(join(copy, 'scripts'));
  mkdirSync(join(copy, 'dist', 'commands'), { recursive: true });
  copyFileSync(HOOK, join(copy, 'scripts', 'claude-hook.mjs'));
  writeFileSync(join(copy, 'dist', 'cli.js'), "throw new Error('broken build');\n");
  writeFileSync(join(copy, 'dist', 'commands', 'hook.js'), "throw new Error('broken build');\n");
  const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'npm test' } });
  for (const args of [[], ['hook', 'claude-code', 'pre-tool-use']]) {
    const r = spawn([join(copy, 'scripts', 'claude-hook.mjs'), ...args], input, copy);
    expect(r.exitCode, args.join(' ')).toBe(2);
    expect(r.stderr).toMatch(/failed while checking this call/);
    expect(r.stderr).toMatch(/broken build/);
  }
});

test('not built: input that is not JSON is refused', () => {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-unbuilt-')));
  mkdirSync(join(copy, 'scripts'));
  copyFileSync(HOOK, join(copy, 'scripts', 'claude-hook.mjs'));
  const r = spawn([join(copy, 'scripts', 'claude-hook.mjs')], 'not json {', copy);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(UNREADABLE);
  const ps = spawn(
    [join(copy, 'scripts', 'claude-hook.mjs')],
    JSON.stringify({ tool_name: 'PowerShell', tool_input: { command: 'openintend approve demo' } }),
    copy,
  );
  expect(ps.exitCode).toBe(2);
});
