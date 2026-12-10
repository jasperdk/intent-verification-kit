import { spawnSync } from 'node:child_process';

/** What the runner itself runs in a workspace while it prepares it: git, and the `openintend` shim. */

const GIT = ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false'];

export function git(cwd: string, args: string[]): void {
  const r = spawnSync('git', [...GIT, ...args], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in the workspace: ${r.stderr}`);
}

/** Run the `openintend` shim in the workspace, through a shell; throws unless it exits 0. */
export function openintend(cwd: string, env: Record<string, string>, args: string[]): void {
  const r = spawnSync(`openintend ${args.join(' ')}`, { cwd, env, shell: true, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`openintend ${args.join(' ')} exited ${r.status}: ${r.stdout}${r.stderr}`);
}
