import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { write } from './project.js';
import { temporaryFolder } from './temp-root.js';

// A project with a remote for the tests of owner steps: a bare repository, a clone of
// it, and a `gh` stub that records its arguments.

/** The programs the tests' PATH holds, besides the `gh` stub: nothing else, so a `gh` installed on the machine is never found. */
const TOOLS = Object.fromEntries(
  ['git', 'cat', 'tr'].map((tool) => [tool, execFileSync('sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).trim()]),
);
const GIT_CONFIG = fileURLToPath(new URL('gitconfig', import.meta.url));

/** The environment git and the `gh` stub run in: the tests' git config and no other, a fixed identity. */
export function environment(base: string, withGh = true): NodeJS.ProcessEnv {
  const bin = join(base, 'bin');
  mkdirSync(bin, { recursive: true });
  for (const [tool, path] of Object.entries(TOOLS)) if (!existsSync(join(bin, tool))) symlinkSync(path, join(bin, tool));
  if (withGh) {
    writeFileSync(
      join(bin, 'gh'),
      [
        '#!/bin/sh',
        // One line per call: newlines inside an argument (the body) are folded.
        'printf "%s" "$*" | tr "\\n" " " >> "$GH_LOG"; echo >> "$GH_LOG"',
        'case "$1 $2" in',
        '  "auth status") exit "${GH_AUTH_EXIT:-0}" ;;',
        '  "pr list") if [ -f "$GH_PRS" ]; then cat "$GH_PRS"; else echo "[]"; fi ;;',
        // GH_CREATE_EXIT makes "gh pr create" fail, after the push (owner-step-preflight).
        '  "pr create") if [ -n "$GH_CREATE_EXIT" ]; then echo "refused by the stub" >&2; exit "$GH_CREATE_EXIT"; fi; if [ -f "$GH_ON_CREATE" ]; then /bin/sh "$GH_ON_CREATE"; fi; echo "https://github.com/o/r/pull/7" ;;',
        // The repository has the label owner-step unless a test gives it another list.
        '  "label list") if [ -f "$GH_LABELS" ]; then cat "$GH_LABELS"; else echo \'[{"name":"owner-step"}]\'; fi ;;',
        '  "label create") exit "${GH_LABEL_CREATE_EXIT:-0}" ;;',
        'esac',
        '',
      ].join('\n'),
    );
    chmodSync(join(bin, 'gh'), 0o755);
  }
  return {
    ...temporaryFolder(),
    PATH: bin,
    HOME: base,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: GIT_CONFIG,
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.invalid',
    GH_LOG: join(base, 'gh.log'),
    GH_PRS: join(base, 'prs.json'),
    GH_ON_CREATE: join(base, 'on-create.sh'),
    GH_LABELS: join(base, 'labels.json'),
  };
}

export interface Repo {
  base: string;
  bare: string;
  clone: string;
  /** The project root inside the clone. */
  root: string;
  env: NodeJS.ProcessEnv;
  git: (cwd: string, ...args: string[]) => string;
  ghCalls: () => string[];
}

/**
 * A bare repository `remote.git` whose `main` holds the project files, and a clone of
 * it. `folder` puts the project in a subfolder of the repository.
 */
export function repo(files: Record<string, string>, options: { folder?: string; withGh?: boolean; remote?: boolean } = {}): Repo {
  const { folder = '', withGh = true, remote = true } = options;
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-publish-')));
  const env = environment(base, withGh);
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const bare = join(base, 'remote.git');
  const clone = join(base, 'clone');
  const seed = remote ? join(base, 'seed') : clone;
  mkdirSync(seed);
  git(seed, 'init', '-q', '-b', 'main');
  const prefixed = Object.fromEntries(
    Object.entries({ 'ivk/config.yaml': 'version: 1\ndefault_risk: standard\n', 'ivk/ledger.jsonl': '', ...files }).map(
      ([path, text]) => [folder ? `${folder}/${path}` : path, text],
    ),
  );
  write(seed, { 'README.md': 'a project\n', ...prefixed });
  git(seed, 'add', '-A');
  git(seed, 'commit', '-qm', 'start');
  if (remote) {
    git(base, 'init', '-q', '--bare', '-b', 'main', bare);
    git(seed, 'push', '-q', bare, 'main');
    git(base, 'clone', '-q', bare, clone);
  }
  return {
    base,
    bare,
    clone,
    root: folder ? join(clone, folder) : clone,
    env,
    git,
    ghCalls: () => (existsSync(join(base, 'gh.log')) ? readFileSync(join(base, 'gh.log'), 'utf8').trimEnd().split('\n') : []),
  };
}

/** Commit files in the clone and push them to `main`, as if merged there earlier. */
export function onMain(r: Repo, files: Record<string, string>, message = 'on main'): void {
  write(r.root, files);
  r.git(r.clone, 'add', '-A');
  r.git(r.clone, 'commit', '-qm', message);
  r.git(r.clone, 'push', '-q', 'origin', 'main');
}

/** Make a commit on `main` of the remote from a second clone; the first clone falls behind. */
export function advanceMain(r: Repo, files: Record<string, string>): void {
  const other = join(r.base, 'other');
  r.git(r.base, 'clone', '-q', r.bare, other);
  const root = r.root === r.clone ? other : join(other, r.root.slice(r.clone.length + 1));
  write(root, files);
  r.git(other, 'add', '-A');
  r.git(other, 'commit', '-qm', 'meanwhile');
  r.git(other, 'push', '-q', 'origin', 'main');
}

/** What the clone looks like to git: branch, HEAD, index and every file's status. */
export function checkoutState(r: Repo) {
  return {
    branch: r.git(r.clone, 'rev-parse', '--abbrev-ref', 'HEAD'),
    head: r.git(r.clone, 'rev-parse', 'HEAD'),
    staged: r.git(r.clone, 'diff', '--cached', '--name-only'),
    status: r.git(r.clone, 'status', '--porcelain', '--untracked-files=all'),
  };
}

/** The files changed by each commit on a branch of the remote, oldest first, beyond `main`. */
export function commitsOn(r: Repo, branch: string): string[][] {
  const log = r.git(r.bare, 'log', '--reverse', '--format=%x00%s', '--name-only', `main..${branch}`);
  return log
    .split('\0')
    .filter((part) => part.trim() !== '')
    .map((part) => part.trim().split('\n').slice(1).filter((line) => line !== ''));
}
export const subjectOf = (r: Repo, branch: string) => r.git(r.bare, 'log', '-1', '--format=%s', branch);
export const showOn = (r: Repo, branch: string, path: string) => r.git(r.bare, 'show', `${branch}:${path}`);
export const branchesOf = (r: Repo, cwd: string) => r.git(cwd, 'branch', '--list', 'owner-step/*', '--format=%(refname:short)');
