import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { agentNext } from '../hints.js';
import { OutOfTime, spend, timeLeft } from './budget.js';
import { adapters, chosenAdapters } from './harness.js';
import { EARLIER_WORKFLOW_ID, hookConfigFiles, ownedHookFile, WORKFLOW, WORKFLOW_ID, weakened, workflowPrefix, workflowText } from './installed.js';
import { EARLIER_WORKFLOW } from '../earlier-names.js';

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

/** git in the project folder, with the time left of the call as its timeout; null when it fails. */
function git(root: string, args: string[], input?: string): Buffer | null {
  spend('intact');
  const r = spawnSync('git', args, { cwd: root, input, timeout: timeLeft('intact'), maxBuffer: 1 << 28 });
  if (r.error && (r.error as NodeJS.ErrnoException).code === 'ETIMEDOUT') throw new OutOfTime('intact');
  return r.error || r.status !== 0 ? null : r.stdout;
}

const line = (b: Buffer | null) => (b === null ? null : b.toString('utf8').trim() || null);

/**
 * The commit compared with: the one HEAD shares with the default branch (`origin/HEAD`, as the
 * gates read it, else a local `main` or `master`); without one, HEAD; without HEAD, none.
 */
export function baseCommit(root: string): string | null {
  const shared = line(git(root, ['merge-base', 'HEAD', 'origin/HEAD']));
  if (shared !== null) return shared;
  const local = line(git(root, ['for-each-ref', '--count=1', '--format=%(refname)', 'refs/heads/main', 'refs/heads/master']));
  if (local !== null) {
    const fromLocal = line(git(root, ['merge-base', 'HEAD', local]));
    if (fromLocal !== null) return fromLocal;
  }
  return line(git(root, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}']));
}

/** A commit's tree does not change: its hook files are read once per process. */
const atCommit = new Map<string, Record<string, string | null>>();

/** The hook files of a commit, project-relative: the fixed ones and those an adapter owns in its tree. */
function filesAt(root: string, commit: string): Record<string, string | null> {
  const key = `${root}\0${commit}`;
  const known = atCommit.get(key);
  if (known !== undefined) return known;
  const listed = git(root, ['ls-tree', '-r', '-z', '--name-only', commit]);
  if (listed === null) throw new Error(`git could not list the files of ${commit.slice(0, 8)}`);
  const tracked = new Set(listed.toString('utf8').split('\0').filter((p) => p !== ''));
  const paths = [...new Set([...hookConfigFiles(), ...[...tracked].filter((p) => ownedHookFile(p))])];
  const files: Record<string, string | null> = Object.fromEntries(paths.map((p) => [p, null]));
  const wanted = paths.filter((p) => tracked.has(p));
  if (wanted.length > 0) {
    const out = git(root, ['cat-file', '--batch'], wanted.map((p) => `${commit}:./${p}\n`).join(''));
    if (out === null) throw new Error(`git could not read the hook files of ${commit.slice(0, 8)}`);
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

/** Whether a guard workflow text is what install writes, with or without the owners' read access. */
function currentWorkflow(text: string | null): boolean {
  const prefix = text === null ? null : workflowPrefix(text);
  return prefix !== null && [false, true].some((owners) => text === workflowText(prefix, { owners }));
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
  const found = weakened({ files: baseline, prePush: null }, { files: disk, prePush: null }).filter(
    (h) => h.id === WORKFLOW_ID || h.id === EARLIER_WORKFLOW_ID || names.some((name) => h.id.startsWith(`${name} `)),
  );
  const paths = Object.keys(disk);
  const files = new Set<string>();
  // The guard workflow moved from its earlier name to its present one, and current there, is a rename (as the guard reads it).
  const moved = disk[EARLIER_WORKFLOW] === null && currentWorkflow(disk[WORKFLOW] ?? null);
  for (const h of found.filter((f) => !(moved && f.id === EARLIER_WORKFLOW_ID))) {
    const changed = filesOf(h.id, paths).filter((p) => baseline[p] !== disk[p]);
    for (const p of changed.length > 0 ? changed : [h.file]) files.add(p);
  }
  const kept = found.filter((f) => !(moved && f.id === EARLIER_WORKFLOW_ID));
  return { hooks: [...new Set(kept.map((h) => h.id))], files: [...files].sort() };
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
