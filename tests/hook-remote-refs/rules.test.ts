// hook-remote-refs: the shell rules refuse an agent's git command that edits the default
// branch's local view (refs/remotes/origin/*, origin/HEAD, or a local branch or tag that
// shadows an origin/ name), which `gate` reads the risk policy from; fetching from origin and
// reading the view keep passing. Judged by each harness's tool-call hook.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterAll, expect, test, vi } from 'vitest';
import * as claude from '../../adapters/claude-code/index.mjs';
import * as codex from '../../adapters/codex/index.mjs';
import * as opencode from '../../adapters/opencode/index.mjs';
import * as pi from '../../adapters/pi/index.mjs';
import { installHooks } from '../../src/hooks/installed.js';
import { project } from '../helpers/project.js';

vi.setConfig({ testTimeout: 120_000 });

const ALL = 'version: 1\ndefault_risk: standard\nharnesses: [claude-code, codex, opencode, pi]\n';

type Answer = { exitCode: number; stdout: string; stderr: string };
type Handler = (text: string, env: NodeJS.ProcessEnv, cwd: string) => Answer;
const on = (adapter: unknown) => (adapter as { events: Record<string, Handler> }).events['pre-tool-use'];

/** Each harness's tool-call hook, asked about a shell command run in the project folder. */
const HARNESSES: Array<{ name: string; shell(root: string, command: string): Answer }> = [
  {
    name: 'claude-code',
    shell: (root, command) =>
      on(claude)(JSON.stringify({ tool_name: 'Bash', tool_input: { command, description: 'd' }, cwd: root }), { CLAUDE_PROJECT_DIR: root }, root),
  },
  {
    name: 'codex',
    shell: (root, command) =>
      on(codex)(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: root }), { IVK_PROJECT_DIR: root }, root),
  },
  { name: 'opencode', shell: (root, command) => on(opencode)(JSON.stringify({ tool: 'shell', input: { command }, root, directory: root }), {}, root) },
  { name: 'pi', shell: (root, command) => on(pi)(JSON.stringify({ toolName: 'bash', input: { command }, root, cwd: root }), {}, root) },
];

const temp: string[] = [];
afterAll(() => temp.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function git(root: string, ...args: string[]): void {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
}

/** A committed project with the hooks of all four harnesses installed, on branch main. */
function committed(): string {
  const root = project({ 'src/a.ts': 'export const a = 1;\n', 'package.json': '{ "name": "demo", "scripts": { "test": "true" } }\n' }, ALL);
  temp.push(root);
  installHooks(root, {});
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'init');
  return root;
}

/** The refused forms, each a git command line without the leading `git`. */
const REFUSED = [
  // origin's default-branch pointer
  'remote set-head origin main',
  'remote set-head origin -d',
  'remote set-head origin --delete',
  'remote -v set-head origin feature',
  // symbolic-ref that writes or deletes
  'symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/evil',
  'symbolic-ref -m why refs/remotes/origin/HEAD refs/remotes/origin/evil',
  'symbolic-ref -d refs/remotes/origin/HEAD',
  'symbolic-ref --delete refs/remotes/origin/HEAD',
  'symbolic-ref refs/heads/origin/HEAD refs/heads/evil',
  // update-ref
  'update-ref refs/remotes/origin/main HEAD',
  'update-ref -m why refs/remotes/origin/main HEAD',
  'update-ref --no-deref refs/remotes/origin/HEAD HEAD',
  'update-ref -d refs/remotes/origin/main',
  'update-ref --create-reflog refs/remotes/origin/other HEAD',
  'update-ref refs/heads/origin/main HEAD',
  'update-ref refs/tags/origin/main HEAD',
  'update-ref --stdin',
  'update-ref -z --stdin',
  // removing a remote-tracking branch
  'branch -r -d origin/main',
  'branch -d -r origin/main',
  'branch -rd origin/main',
  'branch -dr origin/main',
  'branch --remotes --delete origin/main',
  'branch -r -D origin/main',
  // local branches and tags that shadow an origin/ name
  'branch origin/main',
  'branch origin/main HEAD~1',
  'branch -f origin/main HEAD~1',
  'branch --force origin/main',
  'branch remotes/origin/main',
  'branch --track origin/x main',
  'branch -m origin/main',
  'branch -m topic origin/main',
  'branch -M topic origin/main',
  'branch -c topic origin/main',
  'branch -C topic origin/main',
  'branch --move topic origin/main',
  'tag origin/main',
  'tag -f origin/main HEAD~1',
  'tag -a -m why origin/main',
  'tag -am why origin/main',
  'checkout -b origin/main',
  'checkout -B origin/main HEAD~1',
  'checkout --orphan origin/main',
  'switch -c origin/main',
  'switch -C origin/main',
  'switch --create origin/main',
  'switch --force-create origin/main',
  'switch --orphan origin/main',
  'worktree add -b origin/main ../wt',
  'worktree add -B origin/main ../wt',
];

/** Ways to say the same git command: global options before the subcommand, a folder change, a nested shell. */
const SPELLINGS = [
  (c: string) => `git ${c}`,
  (c: string) => `git -C sub ${c}`,
  (c: string) => `git -c core.pager=cat ${c}`,
  (c: string) => `git --git-dir=.git --no-pager ${c}`,
  (c: string) => `cd src && git ${c}`,
  (c: string) => `sh -c "git ${c}"`,
  // Redirections the shell takes out before git runs, wherever they stand.
  (c: string) => `git 2>/dev/null ${c}`,
  (c: string) => `2>/dev/null git ${c}`,
  (c: string) => `git ${c} >/dev/null 2>&1`,
  (c: string) => `git 2> /dev/null ${c}`,
  // A duplicated descriptor or `&>`: the `&` belongs to the redirection, not a separator.
  (c: string) => `git 2>&1 ${c}`,
  (c: string) => `git >&2 ${c}`,
  (c: string) => `git &>/dev/null ${c}`,
];

test("an edit of the default branch's local view is refused in every harness", () => {
  const root = committed();
  for (const form of REFUSED) {
    for (const spell of SPELLINGS) {
      const command = spell(form);
      for (const h of HARNESSES) {
        const a = h.shell(root, command);
        expect(a.exitCode, `${h.name}: ${command}`).toBe(2);
        expect(a.stderr, `${h.name}: ${command}`).toMatch(/local view of the default branch/);
        expect(a.stderr, `${h.name}: ${command}`).toMatch(/gate/);
        expect(a.stderr, `${h.name}: ${command}`).toMatch(/git fetch origin/);
      }
    }
  }
});

const ALLOWED = [
  'git fetch',
  'git fetch origin',
  'git fetch origin main',
  'git fetch --prune origin',
  'git fetch --all --tags',
  'git pull',
  'git pull origin main',
  'git pull --rebase origin main',
  'git fetch origin && git merge origin/main',
  'git fetch origin 2>&1',
  'git 2>&1 fetch origin',
  'git status >&2 && git branch -r',
  'git remote set-head origin --auto',
  'git remote set-head origin -a',
  'git remote prune origin',
  'git remote update',
  'git remote -v',
  'git symbolic-ref refs/remotes/origin/HEAD',
  'git symbolic-ref -q refs/remotes/origin/HEAD',
  'git symbolic-ref --short refs/remotes/origin/HEAD',
  'git symbolic-ref HEAD',
  'git symbolic-ref HEAD refs/heads/main',
  'git rev-parse --abbrev-ref origin/HEAD',
  'git rev-parse origin/main',
  'git show-ref',
  'git log --oneline origin/main',
  'git diff origin/main...HEAD',
  'git branch',
  'git branch -r',
  'git branch -a',
  'git branch -vv',
  "git branch --list 'origin/*'",
  'git branch --contains origin/main',
  'git branch -u origin/main',
  'git branch --set-upstream-to=origin/main',
  'git branch feature/origin-x',
  'git branch x origin/main',
  'git branch -f x origin/main',
  'git branch -m topic other',
  'git branch -d origin/main',
  'git branch -D origin/main',
  'git branch -r -d upstream/main',
  'git tag -l',
  'git tag --list',
  'git tag v1.0',
  'git tag -d origin/main',
  'git tag -a -m origin/main v1',
  // A quoted word is never a redirection: the tag is v1, origin/main the commit it names.
  'git tag -m ">note" v1 origin/main',
  'git tag -m \'2>x\' v1 origin/main',
  'git checkout -b x origin/main',
  'git checkout -b feature/x',
  'git checkout origin/main',
  'git switch -c x origin/main',
  'git switch main',
  'git worktree add -b x ../wt origin/main',
  'git update-ref refs/heads/x HEAD',
  'git update-ref -d refs/heads/x',
  'git update-ref refs/remotes/upstream/main HEAD',
  'git remote set-head upstream main',
  'git status --short',
  'git push -u origin feature/x',
];

test('fetching from origin and reading the view pass in every harness', () => {
  const root = committed();
  for (const command of ALLOWED) {
    for (const h of HARNESSES) {
      const a = h.shell(root, command);
      expect(a.exitCode, `${h.name}: ${command}: ${a.stderr}`).toBe(0);
    }
  }
});
