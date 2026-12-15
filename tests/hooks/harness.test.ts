import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { adapter, adapters } from '../../src/hooks/harness.js';
import { hookConfigDirs, hookConfigFiles } from '../../src/hooks/installed.js';

const REPO = join(import.meta.dirname, '..', '..');

test('adapter: the package ships the Claude Code adapter outside src/, and the CLI finds it by name', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  expect(pkg.files).toContain('adapters');
  const packed = spawnSync('npm', ['pack', '--dry-run', '--json'], { cwd: REPO, encoding: 'utf8' });
  const paths = (JSON.parse(packed.stdout)[0].files as Array<{ path: string }>).map((f) => f.path);
  expect(paths).toContain('adapters/claude-code/index.mjs');
  expect(paths).toEqual(expect.arrayContaining(['adapters/codex/index.mjs', 'adapters/pi/index.mjs', 'adapters/agents-skill.mjs']));
  expect(paths.some((p) => p.startsWith('src/'))).toBe(false);

  expect(adapters().map((a) => a.name)).toEqual(['claude-code', 'codex', 'opencode', 'pi']);
  const claude = adapter('claude-code');
  expect(Object.keys(claude!.events).sort()).toEqual(['pre-tool-use', 'stop']);
  expect(adapter('no-such-harness')).toBeNull();
}, 30_000);

test('adapter: its settings files and folder are among the files the hooks protect', () => {
  expect(hookConfigFiles()).toEqual(expect.arrayContaining(['.claude/settings.json', '.claude/settings.local.json']));
  expect(hookConfigDirs()).toContain('.claude');
});
