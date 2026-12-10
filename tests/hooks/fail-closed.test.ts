import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { events } from '../../adapters/claude-code/index.mjs';
import { runHook } from '../../src/commands/hook.js';
import { BIN, REPO } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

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

// hook-stale-build (#323): when the hook's own code cannot load, only the build passes.

const STALE = /cannot load its own code/;
const BUILDS = ['npm run build', 'npm ci', 'npm ci && npm run build', ' npm run build '];
const bash = (command: string, tool = 'Bash') => JSON.stringify({ tool_name: tool, tool_input: { command } });

/**
 * A copy of the hook script beside a copy of the real dist/ and node_modules, with the
 * given Claude Code adapter (or the real one when none is given).
 */
function hookCopy(adapterSource?: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-stale-')));
  mkdirSync(join(copy, 'scripts'));
  copyFileSync(HOOK, join(copy, 'scripts', 'claude-hook.mjs'));
  writeFileSync(join(copy, 'package.json'), '{ "type": "module" }\n');
  cpSync(join(REPO, 'dist'), join(copy, 'dist'), { recursive: true });
  symlinkSync(join(REPO, 'node_modules'), join(copy, 'node_modules'), 'dir');
  mkdirSync(join(copy, 'adapters', 'claude-code'), { recursive: true });
  if (adapterSource === undefined) copyFileSync(join(REPO, 'adapters', 'claude-code', 'index.mjs'), join(copy, 'adapters', 'claude-code', 'index.mjs'));
  else writeFileSync(join(copy, 'adapters', 'claude-code', 'index.mjs'), adapterSource);
  return copy;
}

/** The fault of #323: the merged adapter imports an export the stale dist/ lacks. */
const staleCopy = () =>
  hookCopy("import { checkCommand, noSuchExport } from '../../dist/hooks/rules.js';\nexport const name = 'claude-code';\nexport const events = {};\n");

const ask = (copy: string, input: string, args: string[] = []) => spawn([join(copy, 'scripts', 'claude-hook.mjs'), ...args], input, copy);

test('hook-stale-build: the build passes through Bash and PowerShell', () => {
  const copy = staleCopy();
  for (const tool of ['Bash', 'PowerShell']) {
    for (const command of BUILDS) {
      const r = ask(copy, bash(command, tool));
      expect(r.exitCode, `${tool}: ${command}`).toBe(0);
    }
  }
});

test('hook-stale-build: everything else is refused', () => {
  const copy = staleCopy();
  const calls = [
    bash('npm test'),
    bash('npm run build && openintend approve x'),
    bash('cd . && npm run build'),
    bash('npm run build > x'),
    bash('openintend approve x'),
    bash('npm test', 'PowerShell'),
    JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: join(copy, 'src', 'x.ts'), old_string: 'a', new_string: 'b' } }),
    JSON.stringify({ tool_name: 'Write', tool_input: { file_path: join(copy, 'README.md'), content: 'x' } }),
  ];
  for (const input of calls) {
    const r = ask(copy, input);
    expect(r.exitCode, input).toBe(2);
    expect(r.stderr, input).toMatch(STALE);
  }
});

test('hook-stale-build: a dist that throws on load lets only the build through', () => {
  const copy = hookCopy();
  writeFileSync(join(copy, 'dist', 'cli.js'), "throw new Error('broken build');\n");
  writeFileSync(join(copy, 'dist', 'commands', 'hook.js'), "throw new Error('broken build');\n");
  for (const args of [[], ['hook', 'claude-code', 'pre-tool-use']]) {
    const build = ask(copy, bash('npm run build'), args);
    expect(build.exitCode, args.join(' ')).toBe(0);
    const test = ask(copy, bash('npm test'), args);
    expect(test.exitCode, args.join(' ')).toBe(2);
    expect(test.stderr).toMatch(STALE);
    expect(test.stderr).toMatch(/broken build/);
  }
});

test('hook-stale-build: unreadable input is refused', () => {
  const copy = staleCopy();
  for (const input of ['not json {', '', JSON.stringify({ tool_name: 'Bash', tool_input: {} })]) {
    const r = ask(copy, input);
    expect(r.exitCode, input).toBe(2);
    expect(r.stderr).toMatch(UNREADABLE);
    expect(r.stderr).toMatch(NOT_A_RULE);
  }
});

test('hook-stale-build: a deciding failure refuses the build', () => {
  const copy = hookCopy(
    "export const name = 'claude-code';\nexport const files = [];\nexport const dirs = [];\n" +
      "export const events = { 'pre-tool-use': () => { throw new Error('deciding broke'); } };\n",
  );
  const r = ask(copy, bash('npm run build'));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/failed while checking this call/);
  expect(r.stderr).toMatch(/deciding broke/);
  expect(r.stderr).not.toMatch(STALE);
});

test('hook-stale-build: nothing widens the build commands', () => {
  const copy = staleCopy();
  writeFileSync(join(copy, 'build-commands'), 'npm test\n');
  writeFileSync(join(copy, '.openintend-build'), 'npm test\n');
  const env = {
    ...process.env,
    CLAUDE_PROJECT_DIR: copy,
    OPENINTEND_BUILD_COMMANDS: 'npm test',
    OPENINTEND_BUILD: 'npm test',
    npm_lifecycle_event: 'build',
  };
  const r = spawnSync('node', [join(copy, 'scripts', 'claude-hook.mjs')], { cwd: copy, input: bash('npm test'), env, encoding: 'utf8' });
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(STALE);
});

test('hook-stale-build: the message names the fix', () => {
  const copy = staleCopy();
  const r = ask(copy, bash('npm test'));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(STALE);
  expect(r.stderr).toMatch(/noSuchExport/);
  expect(r.stderr).toMatch(/stale or broken/);
  expect(r.stderr).toContain('"npm run build"');
  expect(r.stderr).toMatch(NOT_A_RULE);
});

test('hook-stale-build: stop lets the agent stop and prints the fix', () => {
  const copy = staleCopy();
  const r = ask(copy, JSON.stringify({ stop_hook_active: false }), ['hook', 'claude-code', 'stop']);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toMatch(STALE);
  expect(r.stderr).toContain('"npm run build"');
});
