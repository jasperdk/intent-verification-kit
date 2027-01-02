import { execFileSync } from 'node:child_process';
import { project } from './project.js';

/** Run git in `root` with a fixed identity; its output. */
export function git(root: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/**
 * A project in a git repository: its files committed on `main`, which `origin/main` names
 * and `origin/HEAD` points at, as a clone's default branch. `remote: false` leaves both out.
 */
export function gitProject(files: Record<string, string>, config?: string, remote = true): string {
  const root = project(files, config);
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'base');
  if (remote) {
    git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    git(root, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
  }
  return root;
}
