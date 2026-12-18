import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The temporary folders the CLI makes for itself. They are made in one folder per process
 * and temporary folder, its root (`ivk-run-<random>`), which is removed as soon as no folder
 * in it is held, and when the process ends: at its exit, and by a watcher process
 * (`verify/cleanup.ts`) when it ends without one (a signal, also SIGKILL). The CLI adds no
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

function endRoot(parent: string): void {
  const root = roots.get(parent);
  if (root === undefined) return;
  roots.delete(parent);
  try {
    rmSync(root.path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch {
    // the watcher removes it when this process ends
  }
  root.watcher?.stdin?.end();
  if (roots.size === 0) process.off('exit', endAll);
}

function endAll(): void {
  for (const parent of [...roots.keys()]) endRoot(parent);
}

function rootIn(parent: string): string {
  const known = roots.get(parent);
  if (known !== undefined) return known.path;
  const path = realpathSync(mkdtempSync(join(parent, ROOT_PREFIX)));
  if (roots.size === 0) process.on('exit', endAll);
  roots.set(parent, { path, watcher: watch(path) });
  return path;
}

/** Make a temporary folder named with `prefix` in this process's root in the system's temporary folder; returns its real path. */
export function makeTemporaryFolder(prefix: string): string {
  return realpathSync(mkdtempSync(join(rootIn(tmpdir()), prefix)));
}

/** Remove a temporary folder `makeTemporaryFolder` made, and its root when nothing else is in it. */
export function removeTemporaryFolder(path: string): void {
  try {
    rmSync(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch {
    // left to the end of the root
  }
  for (const [parent, root] of roots) {
    if (!path.startsWith(`${root.path}/`) && !path.startsWith(`${root.path}\\`)) continue;
    let left: string[] = [];
    try {
      left = readdirSync(root.path);
    } catch {
      // gone already
    }
    if (left.length === 0) endRoot(parent);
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

/** The roots in use now: for tests. */
export function temporaryRoots(): string[] {
  return [...roots.values()].map((root) => root.path);
}
