// Repositories for the change full-rename: a project under the old folder on `main`, and
// a branch that moves it. The guard runs as CI runs it, through the built CLI.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installHooks, workflowText } from '../../src/hooks/installed.js';
import { BIN } from '../helpers/build.js';
import { project, write } from '../helpers/project.js';

export const OLD = 'openintend';
export const NEW = 'ivk';
export const OLD_WORKFLOW = '.github/workflows/openintend-guard.yml';
export const NEW_WORKFLOW = '.github/workflows/ivk-guard.yml';

/** The guard workflow as the version after the move writes it, for a command prefix of today. */
export function movedWorkflowText(prefix: string): string {
  return workflowText(prefix.replace(/\bbin\/openintend\.js\b/, 'bin/ivk.js').replace(/\bopenintend$/, 'ivk')).replaceAll('.openintend-pr', '.ivk-pr');
}

export function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function commit(cwd: string, message = 'commit'): void {
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-q', '--allow-empty', '-m', message);
}

/**
 * The project as the version before the move has it: the folder under its old name and the
 * guard workflow under its old name and text. Built with this version, which writes the new
 * names, and then named back.
 */
export function asBefore(root: string): void {
  if (existsSync(join(root, NEW))) renameSync(join(root, NEW), join(root, OLD));
  if (existsSync(join(root, NEW_WORKFLOW))) {
    write(root, { [OLD_WORKFLOW]: readFileSync(join(root, NEW_WORKFLOW), 'utf8').replaceAll('.ivk-pr', '.openintend-pr') });
    rmSync(join(root, NEW_WORKFLOW));
  }
}

/**
 * A repository on `main` with the project under the old folder, its hooks installed, and a
 * branch `work` checked out. `prepare` runs on the project before it is named back and
 * committed: approvals and archives are made there.
 */
export function repository(files: Record<string, string> = {}, prefix = 'npx --no-install ivk', prepare: (root: string) => void = () => {}): string {
  const root = project(files);
  installHooks(root, { command: prefix });
  git(root, 'init', '-q', '-b', 'main');
  prepare(root);
  asBefore(root);
  commit(root, 'base');
  git(root, 'switch', '-q', '-c', 'work');
  return root;
}

/** Move the project folder and the guard workflow as the version after the move does. */
export function move(root: string, prefix = 'npx --no-install ivk'): void {
  git(root, 'mv', OLD, NEW);
  if (existsSync(join(root, OLD_WORKFLOW))) git(root, 'rm', '-q', OLD_WORKFLOW);
  write(root, { [NEW_WORKFLOW]: movedWorkflowText(prefix) });
}

/** The guard of this build, judging the checkout at `root` against `main`. */
export function judge(root: string, label = false) {
  const elsewhere = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-judge-')));
  const env = { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: label ? '1' : '' };
  const r = spawnSync('node', [BIN, 'guard', 'main', '--head', root], { cwd: elsewhere, env, encoding: 'utf8' });
  return { exitCode: r.status, out: r.stdout + r.stderr };
}
