import { type ChildProcess, spawn } from 'node:child_process';
import { type Dir, lstatSync, mkdirSync, mkdtempSync, opendirSync, readdirSync, realpathSync, rmdirSync, rmSync, unlinkSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The temporary folders the CLI makes for itself. They are made in one folder per process
 * and temporary folder, its root (`ivk-run-<random>`). The root's folder is removed as soon
 * as nothing in it is held and made again at the same path when it is needed; one watcher
 * process (`verify/cleanup.ts`) per root, started once, removes it when the process ends
 * without doing so (a signal, also SIGKILL), and the process removes it at its exit. The CLI adds no
 * signal listener: a signal ends it as before, also while it waits for a check.
 */
const ROOT_PREFIX = 'ivk-run-';

/**
 * ivk's own prefixes: every name it chooses in the system's temporary folder, at any depth,
 * begins with one, and the sweep takes only entries that do. Each is `ivk-` and a word. The
 * owner step's copy (`ivk-before-`) begins with none of them, so it is never swept; nor do
 * the test suite's folders (`ivk-test-run-`). Earlier versions made `ivk-guard-`, `ivk-bench-`
 * and `ivk-moved-` directly in the temporary folder: they stay here so their leftovers go.
 */
export const TEMP_PREFIXES = [
  ROOT_PREFIX,
  'ivk-replay-',
  'ivk-guard-',
  'ivk-bench-',
  'ivk-moved-',
  'ivk-owner-',
  'ivk-report-',
  'ivk-release-',
  'ivk-archive-',
  'ivk-eval-',
] as const;

/** An entry older than this is a leftover: a run that holds a folder touches it more often (`verify/cleanup.ts`). */
const SWEEP_AGE_MS = 24 * 60 * 60 * 1000;
/** A sweep looks at no more entries than this, and stops after this long: the rest is the next run's. */
const SWEEP_ENTRIES = 1_000;
const SWEEP_MS = 500;

export interface SweepOptions {
  /** The current user (default: `process.getuid()`; where the system has none, every entry counts as the user's). */
  uid?: number;
  /** The time to measure age from (default: now). */
  now?: number;
  maxEntries?: number;
  maxMs?: number;
}

export interface Swept {
  /** Entries of the temporary folder looked at. */
  looked: number;
  removed: string[];
  ms: number;
}

const OUT_OF_TIME = new Error('the sweep is out of time');

/** Remove `path` and everything in it, never following a link; throws when it cannot or the time is up. */
function removeEntry(path: string, deadline: number): void {
  if (Date.now() > deadline) throw OUT_OF_TIME;
  if (lstatSync(path).isDirectory()) {
    for (const name of readdirSync(path)) removeEntry(join(path, name), deadline);
    rmdirSync(path);
  } else unlinkSync(path);
}

/**
 * Remove ivk's own leftovers directly in `parent`: entries whose name begins with a prefix of
 * `TEMP_PREFIXES`, that are no link, are the current user's and were last modified (their own
 * time) more than a day ago. It looks at no more than 1,000 entries and stops after 500 ms;
 * what it cannot remove it leaves, with its time set back, so that a later sweep tries again.
 * It never throws and prints nothing.
 */
export function sweepTemporaryFolder(parent: string = tmpdir(), options: SweepOptions = {}): Swept {
  const start = Date.now();
  const deadline = start + (options.maxMs ?? SWEEP_MS);
  const maxEntries = options.maxEntries ?? SWEEP_ENTRIES;
  const now = options.now ?? start;
  const uid = options.uid ?? process.getuid?.();
  const removed: string[] = [];
  let looked = 0;
  let dir: Dir | undefined;
  try {
    dir = opendirSync(parent);
    while (looked < maxEntries && Date.now() <= deadline) {
      const entry = dir.readSync();
      if (entry === null) break;
      looked++;
      if (!TEMP_PREFIXES.some((prefix) => entry.name.startsWith(prefix))) continue;
      const path = join(parent, entry.name);
      let stat;
      try {
        stat = lstatSync(path);
      } catch {
        continue;
      }
      if (stat.isSymbolicLink() || (uid !== undefined && stat.uid !== uid) || now - stat.mtimeMs <= SWEEP_AGE_MS) continue;
      try {
        removeEntry(path, deadline);
        removed.push(path);
      } catch {
        // What is left keeps its age, for a later sweep.
        try {
          utimesSync(path, stat.atime, stat.mtime);
        } catch {
          // gone after all, or not ours to touch
        }
      }
    }
  } catch {
    // a temporary folder that cannot be read is left as it is
  } finally {
    try {
      dir?.closeSync();
    } catch {
      // already closed
    }
  }
  return { looked, removed, ms: Date.now() - start };
}

/** The temporary folders this process swept: each once, before it first makes a folder there. */
const swept = new Set<string>();

/** Sweep `parent` unless this process did already. Called just before a temporary folder is first made there. */
export function sweepBeforeCreating(parent: string = tmpdir()): void {
  if (swept.has(parent)) return;
  swept.add(parent);
  sweepTemporaryFolder(parent);
}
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
 * The root in `parent`: one path and one watcher for the life of the process. A root that
 * emptied was removed; it is made again at the same path, which its watcher still watches.
 * A synchronous command never lets a pipe close before it returns, so a watcher per root
 * made again would leave one idle process per folder until the command ends.
 */
function rootIn(parent: string): string {
  const known = roots.get(parent);
  if (known !== undefined) {
    try {
      mkdirSync(known.path, { mode: 0o700 });
      return known.path;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST' && ownFolder(known.path)) return known.path;
      // Something else took the path: start a root of its own. The old watcher stays until
      // exit, and removes only a folder (cleanup.ts), never a file or a link.
    }
  }
  sweepBeforeCreating(parent);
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

/** Remove a temporary folder `makeTemporaryFolder` made, and its root's folder when nothing else is in it. */
export function removeTemporaryFolder(path: string): void {
  try {
    rmSync(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch {
    // left to the end of the root
  }
  for (const root of roots.values()) {
    if (!path.startsWith(`${root.path}/`) && !path.startsWith(`${root.path}\\`)) continue;
    let left: string[] = [];
    try {
      left = readdirSync(root.path);
    } catch {
      // gone already
    }
    // The folder goes; its path and watcher stay for the next folder (`rootIn`).
    if (left.length === 0) {
      try {
        rmdirSync(root.path);
      } catch {
        // removed at exit
      }
    }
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
