import { chmodSync, lstatSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Every temporary folder of a test run lives in one folder, the run's root, which is
 * removed when the run ends. The global setup below makes the root and points the
 * temporary folder (`TMPDIR`, `TMP`, `TEMP`) at it, so every `mkdtemp(tmpdir())` of a
 * test, and of the CLI, git and the scripts a test starts, lands in it: no test has to
 * remember to remove what it made, also when it fails.
 */
export const RUN_PREFIX = 'ivk-test-run-';

/** The file in a run's root that names the process of that run, for a person who finds a root a killed run left. */
export const PID_FILE = '.ivk-test-run.pid';

/** Remove `path` and everything in it, also folders a test made read-only. */
export function removeTree(path: string): void {
  try {
    rmSync(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    return;
  } catch {
    // A folder without write permission keeps its entries: open every folder up, then try again.
  }
  const open = (dir: string): void => {
    try {
      chmodSync(dir, 0o700);
      for (const name of readdirSync(dir)) {
        const child = join(dir, name);
        if (lstatSync(child).isDirectory()) open(child);
      }
    } catch {
      // what cannot be opened is reported by the second try
    }
  };
  open(path);
  rmSync(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
}

const NAMES = ['TMPDIR', 'TMP', 'TEMP'] as const;

/**
 * The variables that name the temporary folder, as this process has them: for a test that
 * starts a process with an environment of its own, so that what the process makes lands in
 * the run's root too.
 */
export function temporaryFolder(): Record<string, string> {
  return Object.fromEntries(NAMES.flatMap((name) => (process.env[name] === undefined ? [] : [[name, process.env[name]!]])));
}

/**
 * Start a run in `parent`: make the run's root and point
 * the temporary folder of this process, and of every process it starts, at it. Returns
 * the root and the function that ends the run: it puts the temporary folder back and
 * removes the root. The root is also removed when the process exits before that.
 */
export function startRun(parent = tmpdir()): { root: string; end: () => void } {
  const root = mkdtempSync(join(parent, RUN_PREFIX));
  writeFileSync(join(root, PID_FILE), `${process.pid}\n`);
  const saved = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));
  for (const name of NAMES) process.env[name] = root;
  const remove = () => {
    try {
      removeTree(root);
    } catch {
      // left as it is: removeTree opened what it could
    }
  };
  process.once('exit', remove);
  const end = () => {
    for (const name of NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
    process.off('exit', remove);
    remove();
  };
  return { root, end };
}

/** Vitest global setup: the run's root, removed by the teardown it returns. */
export default function setup(): () => void {
  return startRun().end;
}
