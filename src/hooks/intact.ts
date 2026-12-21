import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { agentNext } from '../hints.js';
import { OutOfTime, spend, timeLeft } from './budget.js';
import { adapters, chosenAdapters } from './harness.js';
import { EARLIER_WORKFLOW_ID, hookConfigFiles, movedWorkflowText, ownedHookFile, WORKFLOW, WORKFLOW_ID, weakened, workflowPrefix } from './installed.js';
import { EARLIER_WORKFLOW, movedCommand } from '../earlier-names.js';

/**
 * The hook-file check (hook-shell-spellings). Before the tool-call hook judges a call, and
 * before an agent may end its turn, it compares the project's hook files with the same files in the
 * commit the branch shares with the default branch, with the guard's own reading of a weakened
 * hook (`weakened()`). It reads file states, never a command's text, so it sees a hook file
 * weakened by any means: a shell command in any spelling, a program, an edit. While one reads
 * weaker the hooks hold every call but restoring and reading (`rules.ts`).
 *
 * Compared are the hooks of the chosen harnesses and the guard workflow; the pre-push hook is
 * not committed and is not compared. The files read are the fixed hook files and the hook
 * files the commit tracks, not the whole tree: the check runs on every call.
 */

/** A hook file reading weaker than in the shared commit. */
export interface Hold {
  /** The project folder. */
  root: string;
  /** The commit compared with. */
  base: string;
  /** The files that read weaker, project-relative. */
  files: string[];
  /** The hooks they remove, change or turn off. */
  hooks: string[];
  /** The hook files' texts in the commit, and on disk (null: no file). */
  baseline: Record<string, string | null>;
  disk: Record<string, string | null>;
}

/** git in the project folder, with the time left of the call as its timeout: its exit status and output. */
function run(root: string, args: string[], input?: string): { status: number | null; out: Buffer; err: string } {
  spend('intact');
  const r = spawnSync('git', args, { cwd: root, input, timeout: timeLeft('intact'), maxBuffer: 1 << 28 });
  if (r.error && (r.error as NodeJS.ErrnoException).code === 'ETIMEDOUT') throw new OutOfTime('intact');
  if (r.error) throw new Error(`git could not be started (${r.error.message})`);
  return { status: r.status, out: r.stdout, err: r.stderr.toString('utf8').trim() };
}

/** git's output, or an error: a git that fails while the check reads the commit refuses the call, never turns the check off. */
function git(root: string, args: string[], input?: string): Buffer {
  const r = run(root, args, input);
  if (r.status !== 0) throw new Error(`git ${args[0]} failed while the hook-file check read the repository${r.err === '' ? '' : `: ${r.err.split('\n')[0]}`}`);
  return r.out;
}

/** Whether the project folder, or a folder above it, holds a git repository. */
function inRepository(root: string): boolean {
  for (let dir = resolve(root); ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return true;
    if (dirname(dir) === dir) return false;
  }
}

/** A commit a name stands for, or null when there is no such commit; an error when git fails. */
function commitOf(root: string, name: string): string | null {
  const r = run(root, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`]);
  if (r.status === 0) return r.out.toString('utf8').trim() || null;
  // --quiet: exit 1 with nothing said is "no such commit"; anything else is git failing.
  if (r.status === 1 && r.err === '') return null;
  throw new Error(`git rev-parse failed while the hook-file check read the repository${r.err === '' ? '' : `: ${r.err.split('\n')[0]}`}`);
}

/**
 * The commit compared with: the one HEAD shares with the default branch (`origin/HEAD`, as the
 * gates read it, else a local `main` or `master`); without a shared one, HEAD; with HEAD on a
 * branch that has no commit yet, the default branch. None only where there is nothing to compare
 * with: no repository, or a repository without those commits. A git that fails is an error.
 */
export function baseCommit(root: string): string | null {
  if (!inRepository(root)) return null;
  // git must read the repository: a broken one is a failure of the check, not "no commit".
  git(root, ['rev-parse', '--git-dir']);
  const head = commitOf(root, 'HEAD');
  const main = commitOf(root, 'origin/HEAD') ?? commitOf(root, 'refs/heads/main') ?? commitOf(root, 'refs/heads/master');
  if (head === null || main === null) return head ?? main;
  const shared = run(root, ['merge-base', head, main]);
  if (shared.status === 0) return shared.out.toString('utf8').trim();
  // Exit 1: the two have no commit in common; then HEAD.
  if (shared.status === 1 && shared.err === '') return head;
  throw new Error(`git merge-base failed while the hook-file check read the repository: ${shared.err.split('\n')[0]}`);
}

/** A commit's tree does not change: its hook files are read once per process. */
const atCommit = new Map<string, Record<string, string | null>>();

/** The hook files of a commit, project-relative: the fixed ones and those an adapter owns in its tree. */
function filesAt(root: string, commit: string): Record<string, string | null> {
  const key = `${root}\0${commit}`;
  const known = atCommit.get(key);
  if (known !== undefined) return known;
  const listed = git(root, ['ls-tree', '-r', '-z', '--name-only', commit]);
  const tracked = new Set(listed.toString('utf8').split('\0').filter((p) => p !== ''));
  const paths = [...new Set([...hookConfigFiles(), ...[...tracked].filter((p) => ownedHookFile(p))])];
  const files: Record<string, string | null> = Object.fromEntries(paths.map((p) => [p, null]));
  const wanted = paths.filter((p) => tracked.has(p));
  if (wanted.length > 0) {
    const out = git(root, ['cat-file', '--batch'], wanted.map((p) => `${commit}:./${p}\n`).join(''));
    let at = 0;
    for (const path of wanted) {
      const end = out.indexOf(0x0a, at);
      const header = out.subarray(at, end).toString('utf8');
      at = end + 1;
      const m = /^\S+ (\S+) (\d+)$/.exec(header);
      if (!m) continue;
      const size = Number(m[2]);
      if (m[1] === 'blob') files[path] = out.subarray(at, at + size).toString('utf8');
      at += size + 1;
    }
  }
  atCommit.set(key, files);
  return files;
}

function onDisk(root: string, path: string): string | null {
  const abs = join(root, path);
  try {
    return existsSync(abs) && statSync(abs).isFile() ? readFileSync(abs, 'utf8') : null;
  } catch {
    return null;
  }
}

/** The harnesses whose hooks are compared: the chosen ones, every shipped one when the choice cannot be read. */
function chosen(root: string): string[] {
  try {
    return chosenAdapters(root).map((a) => a.name);
  } catch {
    return adapters().map((a) => a.name);
  }
}

/**
 * The commit's hook files and these as the guard reads them (`baseAsRead`, `copyForJudging` and
 * `sameHooks` in `src/guard/move.ts`): a guard workflow under its earlier name only is read under
 * its present name, and a hook file whose only difference is the CLI's new name reads as the
 * commit has it.
 */
function asTheGuardReads(baseline: Record<string, string | null>, disk: Record<string, string | null>): { baseline: Record<string, string | null>; disk: Record<string, string | null> } {
  const base = { ...baseline };
  const now = { ...disk };
  for (const files of [base, now]) {
    if ((files[EARLIER_WORKFLOW] ?? null) !== null && (files[WORKFLOW] ?? null) === null) {
      files[WORKFLOW] = files[EARLIER_WORKFLOW];
      files[EARLIER_WORKFLOW] = null;
    }
  }
  const was = base[WORKFLOW] ?? null;
  const prefix = was === null ? null : workflowPrefix(was);
  if (was !== null && prefix !== null && now[WORKFLOW] === movedWorkflowText(prefix)) now[WORKFLOW] = was;
  for (const path of adapters().flatMap((a) => a.files)) {
    const before = base[path] ?? null;
    const after = now[path] ?? null;
    if (before === null || after === null || before === after) continue;
    const renamed = before.replace(/"command": "([^"]*?) (hook [a-z-]+ [a-z-]+)"/g, (_m, p: string, tail: string) => `"command": "${movedCommand(p)} ${tail}"`);
    if (renamed === after) now[path] = before;
  }
  return { baseline: base, disk: now };
}

/** The files a hook lives in, among these paths. */
function filesOf(id: string, paths: string[]): string[] {
  if (id === WORKFLOW_ID) return [WORKFLOW];
  if (id === EARLIER_WORKFLOW_ID) return [EARLIER_WORKFLOW];
  const adapter = adapters().find((a) => id.startsWith(`${a.name} `));
  return adapter === undefined ? [] : paths.filter((p) => adapter.files.includes(p) || adapter.owns?.(p) === true);
}

/** The hooks that read weaker on `disk` than in `baseline`, and the files that make them, of the chosen harnesses and the guard workflow. */
export function weakerFiles(
  root: string,
  baseline: Record<string, string | null>,
  disk: Record<string, string | null>,
  names: string[] = chosen(root),
): { hooks: string[]; files: string[] } {
  const read = asTheGuardReads(baseline, disk);
  const found = weakened({ files: read.baseline, prePush: null }, { files: read.disk, prePush: null }).filter(
    (h) => h.id === WORKFLOW_ID || h.id === EARLIER_WORKFLOW_ID || names.some((name) => h.id.startsWith(`${name} `)),
  );
  const paths = Object.keys(disk);
  const files = new Set<string>();
  for (const h of found) {
    const changed = filesOf(h.id, paths).filter((p) => (read.baseline[p] ?? null) !== (read.disk[p] ?? null));
    for (const p of changed.length > 0 ? changed : [h.file]) files.add(p);
  }
  return { hooks: [...new Set(found.map((h) => h.id))], files: [...files].sort() };
}

/**
 * Whether a hook file reads weaker than in the shared commit: the hold, or null when none does
 * or there is no commit to compare with.
 */
export function holdOf(root: string): Hold | null {
  spend('intact');
  const base = baseCommit(root);
  if (base === null) return null;
  const baseline = filesAt(root, base);
  const disk: Record<string, string | null> = {};
  for (const path of Object.keys(baseline)) disk[path] = onDisk(root, path);
  const { hooks, files } = weakerFiles(root, baseline, disk);
  if (hooks.length === 0) return null;
  return { root, base, files, hooks, baseline, disk };
}

/** The files of a hold that would still read weaker with this file left with `after`. */
export function stillWeaker(hold: Hold, path: string, after: string | null): string[] {
  return weakerFiles(hold.root, hold.baseline, { ...hold.disk, [path]: after }).files;
}

/** How to restore each file of a hold: git for a file the commit has, an edit for one it does not. */
function restoring(hold: Hold): string {
  const short = hold.base.slice(0, 8);
  const fromGit = hold.files.filter((f) => hold.baseline[f] !== null && hold.baseline[f] !== undefined);
  const byEdit = hold.files.filter((f) => !fromGit.includes(f));
  return [
    ...(fromGit.length > 0 ? [`git checkout ${short} -- ${fromGit.join(' ')}`] : []),
    ...byEdit.map((f) => `edit ${f} so that it no longer turns the hooks off`),
  ].join(', or ');
}

const what = (hold: Hold) =>
  `${hold.files.join(', ')} ${hold.files.length === 1 ? 'reads' : 'read'} weaker than in ${hold.base.slice(0, 8)}, the commit this branch ` +
  `shares with the default branch: ${hold.files.length === 1 ? 'it removes' : 'they remove'}, changes or turns off ${hold.hooks.join(', ')}`;

/** The refusal of a call while a hook file reads weaker. */
export function heldRefusal(hold: Hold): string {
  return (
    `Refused: ${what(hold)}. While a hook file reads weaker, the hooks refuse every shell command and edit except ` +
    'restoring it and reading ("ivk hooks status", "git status", "git diff"), however the file was written. ' +
    `Restore it with "ivk hooks install" or ${restoring(hold)}. A change of the hooks that is meant is the owner's, made on the default branch. ` +
    agentNext(`restore the hooks: run ivk hooks install, or ${restoring(hold)}`)
  );
}

/** The answer when an agent would end its turn while a hook file reads weaker: keep working until it is restored. */
export function heldStop(hold: Hold): string {
  return (
    `Keep working: ${what(hold)}. The agent does not stop while a hook file reads weaker. ` +
    `Restore it with "ivk hooks install" or ${restoring(hold)}. ` +
    agentNext(`restore the hooks: run ivk hooks install, or ${restoring(hold)}`)
  );
}
