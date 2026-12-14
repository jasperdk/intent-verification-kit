// untrusted-pull-requests: repositories for the guard, as CI lays them out. Everything is a
// temporary project; nothing reaches a hosting service.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runGuard } from '../../src/commands/guard.js';
import { installHooks } from '../../src/hooks/installed.js';
import { project } from '../helpers/project.js';

export const PREFIX = 'npx --no-install ivk';
export const CONFIG = 'version: 1\ndefault_risk: standard\n';

export function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    'git',
    ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'protocol.file.allow=always', ...args],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
}

export function commit(cwd: string, message = 'commit'): void {
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-q', '--allow-empty', '-m', message);
}

/**
 * A repository whose `main` holds the project (and its hooks, unless `hooks` is false), and a
 * branch `work` checked out. `prepare` runs before `main` is committed: approvals go there.
 */
export function repository(
  files: Record<string, string> = {},
  config = CONFIG,
  { hooks = true, prepare = () => {} }: { hooks?: boolean; prepare?: (root: string) => void } = {},
): string {
  const root = project(files, config);
  if (hooks) installHooks(root, { command: PREFIX });
  git(root, 'init', '-q', '-b', 'main');
  prepare(root);
  commit(root, 'base');
  git(root, 'switch', '-q', '-c', 'work');
  return root;
}

export interface Judged {
  exitCode: number;
  out: string;
}

const envOf = (label: boolean, actions: boolean) => ({ ...process.env, GITHUB_ACTIONS: actions ? 'true' : '', GUARD_ALLOW_OWNER_STEP: label ? '1' : '0' });

/** The guard on the working tree of `root`, against `base` (default `main`). */
export function judge(root: string, { label = false, base = 'main', actions = false }: { label?: boolean; base?: string; actions?: boolean } = {}): Judged {
  const r = runGuard({ cwd: root, base, env: envOf(label, actions) });
  return { exitCode: r.exitCode, out: r.stdout + r.stderr };
}

/**
 * The guard as the guard workflow runs it: the judge is a clone of `main` in a folder named
 * `name`, and the pull request (branch `branch` of `origin`) is cloned into `.ivk-pr` inside it.
 */
export function inCi(origin: string, branch = 'work', { label = false, name = 'proj' }: { label?: boolean; name?: string } = {}): Judged {
  const work = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-ci-')));
  const judgeDir = join(work, name);
  git(work, 'clone', '-q', '-b', 'main', origin, judgeDir);
  git(judgeDir, 'clone', '-q', origin, '.ivk-pr');
  git(join(judgeDir, '.ivk-pr'), 'checkout', '-q', '--detach', `origin/${branch}`);
  const r = runGuard({ cwd: judgeDir, base: 'origin/main', head: '.ivk-pr', env: envOf(label, true) });
  return { exitCode: r.exitCode, out: r.stdout + r.stderr };
}

/** The relative target from `path` in the pull request's checkout to the same path in the judge's checkout. */
export const toJudge = (path: string) => `${'../'.repeat(path.split('/').length)}${path}`;
