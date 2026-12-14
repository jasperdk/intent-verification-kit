import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runHooksInstall, runHooksStatus } from '../../src/commands/hooks.js';
import { MATCHER as CLAUDE_MATCHER, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { WORKFLOW } from '../../src/hooks/installed.js';
import { cli } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

const EXISTING = {
  permissions: { allow: ['Bash(ls)'] },
  hooks: {
    PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'my-own-hook' }] }],
  },
};

test('install: merges into existing settings and keeps what was there, in order', () => {
  const root = project({ [SETTINGS]: `${JSON.stringify(EXISTING, null, 2)}\n` });
  const r = runHooksInstall({ cwd: root });
  expect(r.exitCode).toBe(0);
  const settings = JSON.parse(read(root, SETTINGS));
  expect(Object.keys(settings)).toEqual(['permissions', 'hooks']);
  expect(settings.permissions).toEqual(EXISTING.permissions);
  expect(settings.hooks.PreToolUse[0]).toEqual(EXISTING.hooks.PreToolUse[0]);
  expect(settings.hooks.PreToolUse[1]).toEqual({
    matcher: CLAUDE_MATCHER,
    hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/.claude/ivk-hook.mjs" hook claude-code pre-tool-use', timeout: 10 }],
  });
  expect(settings.hooks.Stop).toEqual([
    { hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/.claude/ivk-hook.mjs" hook claude-code stop' }] },
  ]);
  expect(read(root, WORKFLOW)).toContain('npx --no-install ivk guard "origin/$BASE_REF"');
  expect(r.stdout).toContain(`${SETTINGS}: added claude-code pre-tool-use`);
  expect(r.stdout).toContain(`${SETTINGS}: added claude-code stop`);
  expect(r.stdout).toContain(`${WORKFLOW}: added ci guard workflow`);
});

test('install: run twice changes nothing', () => {
  const root = project();
  runHooksInstall({ cwd: root });
  const before = [read(root, SETTINGS), read(root, WORKFLOW)];
  const r = runHooksInstall({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect([read(root, SETTINGS), read(root, WORKFLOW)]).toEqual(before);
  // Every hook line says unchanged; the project does not bring ivk, so the note follows (first-run).
  for (const line of r.stdout.trim().split('\n').filter((l) => !l.startsWith('note: '))) expect(line).toMatch(/unchanged/);
});

test('install: keeps the command prefix it finds, and takes a new one when given', () => {
  const root = project();
  runHooksInstall({ cwd: root, command: 'node scripts/cli.js' });
  runHooksInstall({ cwd: root });
  expect(read(root, SETTINGS)).toContain('node scripts/cli.js hook claude-code stop');
  runHooksInstall({ cwd: root, command: 'ivk', ciCommand: 'npx ivk' });
  expect(read(root, SETTINGS)).toContain('"ivk hook claude-code stop"');
  expect(read(root, WORKFLOW)).toContain('npx ivk guard "origin/$BASE_REF"');
});

test('install: updates an out-of-date entry in place', () => {
  const root = project();
  runHooksInstall({ cwd: root });
  write(root, { [SETTINGS]: read(root, SETTINGS).replace(CLAUDE_MATCHER, 'Bash') });
  const r = runHooksInstall({ cwd: root });
  expect(r.stdout).toContain(`${SETTINGS}: updated claude-code pre-tool-use`);
  expect(JSON.parse(read(root, SETTINGS)).hooks.PreToolUse).toHaveLength(1);
  expect(read(root, SETTINGS)).toContain(CLAUDE_MATCHER);
});

test('install: settings that do not parse are named and left unchanged', () => {
  const root = project({ [SETTINGS]: '{ not json' });
  const r = runHooksInstall({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain(SETTINGS);
  expect(read(root, SETTINGS)).toBe('{ not json');
});

test('install: a workflow file at that path that is not OpenIntend\'s is left unchanged', () => {
  const root = project({ [WORKFLOW]: 'name: mine\n' });
  const r = runHooksInstall({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(read(root, WORKFLOW)).toBe('name: mine\n');
});

test('install: a dry run prints what it would write and writes nothing', () => {
  const root = project();
  const r = runHooksInstall({ cwd: root, dryRun: true });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain(`${SETTINGS}: would add claude-code pre-tool-use`);
  expect(existsSync(join(root, SETTINGS))).toBe(false);
  expect(existsSync(join(root, WORKFLOW))).toBe(false);
});

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

test('pre-push: written only when asked for, executable, running the guard', () => {
  const root = project();
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  const hook = join(root, git(root, 'rev-parse', '--git-path', 'hooks/pre-push'));
  runHooksInstall({ cwd: root });
  expect(existsSync(hook)).toBe(false);
  const r = runHooksInstall({ cwd: root, prePush: true, base: 'origin/main' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/pre-push: added git pre-push/);
  expect(statSync(hook).mode & 0o111).not.toBe(0);
  // It finds ivk in the project or on the path, never through npx (first-run).
  expect(readFileSync(hook, 'utf8')).toContain('exec "$ivk" guard origin/main');
  expect(readFileSync(hook, 'utf8')).not.toContain('npx');
});

test('pre-push: a pre-push hook that is not OpenIntend\'s is left unchanged', () => {
  const root = project();
  git(root, 'init', '--quiet');
  const hook = join(root, git(root, 'rev-parse', '--git-path', 'hooks/pre-push'));
  write(root, { [hook.slice(root.length + 1)]: '#!/bin/sh\nexit 0\n' });
  const r = runHooksInstall({ cwd: root, prePush: true });
  expect(r.exitCode).toBe(2);
  expect(readFileSync(hook, 'utf8')).toBe('#!/bin/sh\nexit 0\n');
});

test('status: after install every hook is current and it exits 0', () => {
  const root = project();
  runHooksInstall({ cwd: root });
  const r = runHooksStatus({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/claude-code pre-tool-use\s+.*current/);
  expect(r.stdout).toMatch(/git pre-push\s+.*not installed \(optional\)/);
  const json = JSON.parse(runHooksStatus({ cwd: root, json: true }).stdout);
  expect(json.hooks.map((h: { id: string }) => h.id)).toEqual([
    'claude-code pre-tool-use',
    'claude-code stop',
    'ci guard workflow',
    'git pre-push',
  ]);
});

test('status: missing hooks exit 1', () => {
  const root = project();
  const r = runHooksStatus({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/claude-code stop\s+.*missing/);
});

test('status and install through the built binary', () => {
  const root = project();
  expect(cli(root, ['hooks', 'status']).exitCode).toBe(1);
  expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
  expect(cli(root, ['hooks', 'status']).exitCode).toBe(0);
  const r = spawnSync('node', [join(import.meta.dirname, '../../bin/openintend.js'), 'hooks', 'nope'], { cwd: root });
  expect(r.status).not.toBe(0);
});
