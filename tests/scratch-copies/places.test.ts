// scratch-copies: which files are the project's hook files for the shell rule's scratch case.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { cli } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';

vi.setConfig({ testTimeout: 60_000 });

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

describe("the project's hook files", () => {
  test("process-hooks: the project's hook files include its git data and outside settings", async () => {
    const outer = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-sc-places-')));
    temp.push(outer);
    const root = project({ 'packages/app/.codex/hooks.json': '{}\n' }, 'version: 1\nharnesses: [claude-code, codex, opencode, pi]\n');
    temp.push(root);
    // The git data sits outside the project folder.
    const data = join(outer, 'data.git');
    const init = spawnSync('git', ['init', '-q', `--separate-git-dir=${data}`], { cwd: root, encoding: 'utf8' });
    expect(init.status, init.stderr).toBe(0);
    const r = cli(root, ['hooks', 'install', '--pre-push']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(existsSync(join(data, 'hooks/pre-push'))).toBe(true);
    const home = join(outer, 'home');
    mkdirSync(home);
    const config = join(outer, 'claude-config');
    write(config, { 'settings.json': '{}\n' });

    const { projectHookFiles } = (await import('../../src/hooks/scratch.js')) as { projectHookFiles: (root: string) => string[] };
    const listed = (env: Record<string, string | undefined>) => {
      const was = { HOME: process.env.HOME, CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR };
      const set = (all: Record<string, string | undefined>) => {
        for (const [key, value] of Object.entries(all)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
      };
      set(env);
      try {
        return projectHookFiles(root);
      } finally {
        set(was);
      }
    };

    const files = listed({ HOME: home, CLAUDE_CONFIG_DIR: undefined });
    // The settings the hook's environment places: the user's, under its home folder.
    expect(files).toContain(join(home, '.claude/settings.json'));
    // The pre-push hook git runs for the project, in its git data.
    expect(files).toContain(join(data, 'hooks/pre-push'));
    // The hook files in the project folder: each harness's, the guard workflow under either name, the archive job's.
    for (const path of [
      '.claude/settings.json',
      '.codex/hooks.json',
      '.codex/config.toml',
      '.github/workflows/ivk-guard.yml',
      '.github/workflows/openintend-guard.yml',
      '.github/workflows/archive.yml',
      'scripts/archive-job.mjs',
      // One an adapter owns in another folder of the project.
      'packages/app/.codex/hooks.json',
    ]) {
      expect(files, path).toContain(join(root, path));
    }
    // Every one is an absolute path.
    for (const file of files) expect(file.startsWith('/') || /^[A-Za-z]:/.test(file), file).toBe(true);
    // Another environment places the user settings elsewhere.
    const moved = listed({ HOME: home, CLAUDE_CONFIG_DIR: config });
    expect(moved).toContain(join(config, 'settings.json'));
    expect(moved).not.toContain(join(home, '.claude/settings.json'));
  });
});
