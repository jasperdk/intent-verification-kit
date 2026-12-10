import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { gitUserName } from '../src/git.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const temp = () => realpathSync(mkdtempSync(join(tmpdir(), 'openintend-git-')));
// Isolate from the machine's own git configuration.
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', HOME: temp() };

test('returns the configured name of a repository', () => {
  const dir = temp();
  execFileSync('git', ['init', '-q'], { cwd: dir, env });
  execFileSync('git', ['config', 'user.name', 'Ada Lovelace'], { cwd: dir, env });
  expect(gitUserName(dir, env)).toBe('Ada Lovelace');
});

test('returns null without a name, outside a repository, or for a blank name', () => {
  const repo = temp();
  execFileSync('git', ['init', '-q'], { cwd: repo, env });
  expect(gitUserName(repo, env)).toBeNull();
  expect(gitUserName(temp(), env)).toBeNull();
  execFileSync('git', ['config', 'user.name', '   '], { cwd: repo, env });
  expect(gitUserName(repo, env)).toBeNull();
});

test('returns null when git cannot be run', () => {
  expect(gitUserName(temp(), { PATH: '/nonexistent' })).toBeNull();
});
