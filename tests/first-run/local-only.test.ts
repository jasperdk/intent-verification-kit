// first-run: hooks say when they work only here.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runHooksInstall, runHooksStatus } from '../../src/commands/hooks.js';
import { hookStates, installHooks, prePushPath, prePushText } from '../../src/hooks/installed.js';
import { words } from '../helpers/cli.js';
import { project } from '../helpers/project.js';

vi.setConfig({ testTimeout: 30_000 });

const NOTE = /ivk is only on this machine/;

test('hooks name a tool that is only on this machine', () => {
  const none = project();
  const lacking = project({ 'package.json': JSON.stringify({ name: 'app', devDependencies: { vitest: '^5' } }) });
  for (const root of [none, lacking]) {
    const install = runHooksInstall({ cwd: root });
    expect(install.exitCode).toBe(0);
    const status = runHooksStatus({ cwd: root });
    expect(status.exitCode).toBe(0);
    for (const out of [words(install.stdout + install.stderr), words(status.stdout + status.stderr)]) {
      expect(out).toMatch(NOTE);
      expect(out).toContain('teammate');
      expect(out).toContain('CI');
      expect(out).toContain('docs/hooks.md#install-the-cli-in-a-project');
    }
    expect(JSON.parse(runHooksStatus({ cwd: root, json: true }).stdout).localOnly).toBe(true);
  }
});

test('a project that brings the tool gets no note', () => {
  const root = project({ 'package.json': JSON.stringify({ name: 'app', devDependencies: { ivk: 'file:vendor/ivk-0.1.0.tgz' } }) });
  installHooks(root, {});
  const status = runHooksStatus({ cwd: root });
  expect(status.stdout + status.stderr).not.toMatch(NOTE);
  expect(JSON.parse(runHooksStatus({ cwd: root, json: true }).stdout).localOnly).toBe(false);
});

test('a hook that runs a removed command is out of date', () => {
  const root = project({ 'bin/ivk.js': '' });
  spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: root });
  const state = (id: string) => hookStates(root).find((h) => h.id === id)?.state;

  // A pre-push hook and agent hooks that run the CLI by its earlier name.
  writeFileSync(prePushPath(root)!, prePushText('node bin/openintend.js', 'origin/main'), { mode: 0o755 });
  installHooks(root, { command: 'node bin/openintend.js' });
  expect(state('git pre-push')).toBe('out of date');
  expect(state('claude-code pre-tool-use')).toBe('out of date');
  expect(state('claude-code stop')).toBe('out of date');

  // The same hooks with the present name are current.
  writeFileSync(prePushPath(root)!, prePushText('node bin/ivk.js', 'origin/main'), { mode: 0o755 });
  installHooks(root, { command: 'node bin/ivk.js' });
  expect(state('git pre-push')).toBe('current');
  expect(state('claude-code pre-tool-use')).toBe('current');
  expect(state('claude-code stop')).toBe('current');
});
