import { type ChildProcess, spawn } from 'node:child_process';
import { lstatSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The temporary folders the CLI makes for itself. They are made in one folder per process
 * and temporary folder, its root (`ivk-run-<random>`). The root's folder stays, empty or
 * not, until the process ends, so no other process can make a folder at its path; one watcher
 * process (`verify/cleanup.ts`) per root, started once, removes it when the process ends
 * without doing so (a signal, also SIGKILL), and the process removes it at its exit. The CLI adds no
 * signal listener: a signal ends it as before, also while it waits for a check.
 */
const ROOT_PREFIX = 'ivk-run-';
/** `verify/cleanup.js`; `cleanup.ts` when the tests run the sources. */
const CLEANUP = fileURLToPath(new URL(`./verify/cleanup${extname(import.meta.url)}`, import.meta.url));

interface Root {
  path: string;
  watcher: ChildProcess | null;
}

/** The roots in use, by the temporary folder they are in. */
const roots = new Map<string, Root>();

function watch(path: string): ChildProcess | null {
  try {
    const watcher = spawn(process.execPath, [CLEANUP, path], { cwd: tmpdir(), detached: true, stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true });
    watcher.on('error', () => {});
    watcher.stdin?.on('error', () => {});
    watcher.unref();
    // Neither the watcher nor its pipe keeps this process running.
    (watcher.stdin as unknown as { unref?: () => void } | null)?.unref?.();
    return watcher;
  } catch {
    return null;
  }
}

/** How many watchers this process started: for tests. */
let started = 0;

/** At exit: remove every root and let its watcher go. */
function endAll(): void {
  for (const root of roots.values()) {
    try {
      rmSync(root.path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    } catch {
      // the watcher removes it when this process has ended
    }
    root.watcher?.stdin?.end();
  }
  roots.clear();
}

/** Whether `path` is a folder, not a link, of this user. */
function ownFolder(path: string): boolean {
  try {
    const stat = lstatSync(path);
    const uid = process.getuid?.();
    return stat.isDirectory() && (uid === undefined || stat.uid === uid);
  } catch {
    return false;
  }
}

/**
 * The root in `parent`: one path and one watcher for the life of the process. Its folder is
 * kept while the process runs, also when it is empty: a folder freed and made again at the
 * same path could meanwhile be another process's, which this process would remove at exit.
 * A synchronous command never lets a pipe close before it returns, so a watcher per folder
 * would leave one idle process per folder until the command ends.
 */
function rootIn(parent: string): string {
  const known = roots.get(parent);
  if (known !== undefined) {
    if (ownFolder(known.path)) return known.path;
    // Something removed the root's folder or put something else at its path: start a root of
    // its own. The old watcher stays until exit, and removes only a folder (cleanup.ts),
    // never a file or a link.
  }
  const path = realpathSync(mkdtempSync(join(parent, ROOT_PREFIX)));
  if (roots.size === 0) process.on('exit', endAll);
  started++;
  roots.set(parent, { path, watcher: watch(path) });
  return path;
}

/** Make a temporary folder named with `prefix` in this process's root in the system's temporary folder; returns its real path. */
export function makeTemporaryFolder(prefix: string): string {
  return realpathSync(mkdtempSync(join(rootIn(tmpdir()), prefix)));
}

/** Remove a temporary folder `makeTemporaryFolder` made; its root's folder stays until the process exits. */
export function removeTemporaryFolder(path: string): void {
  try {
    rmSync(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch {
    // left to the end of the root
  }
}

/** Run `body` with a temporary folder that is removed when it returns or throws. */
export function withTemporaryFolder<T>(prefix: string, body: (path: string) => T): T {
  const path = makeTemporaryFolder(prefix);
  try {
    return body(path);
  } finally {
    removeTemporaryFolder(path);
  }
}

/** The roots in use now, whether or not their folder exists at the moment, and how many watchers were started: for tests. */
export function temporaryRoots(): { paths: string[]; watchersStarted: number } {
  return { paths: [...roots.values()].map((root) => root.path), watchersStarted: started };
}
