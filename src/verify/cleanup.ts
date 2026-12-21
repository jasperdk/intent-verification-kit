/**
 * Removes a replay's temporary checkout, or the temporary root of a process (`temp.ts`),
 * when the process that made it ends without doing so: `node cleanup.js <folder>`, started
 * by `checkoutAt` or `temp.ts` with a pipe to its stdin that closes when that process ends,
 * however it ends. While that process runs, it touches the folder every ten minutes, so the
 * sweep of a later run (`temp.ts`), which takes only what is older than a day, keeps it
 * however long the run takes: this process is not blocked while a check runs.
 *
 * Like `child.ts` it imports nothing from the project, so that Node can run it as it is,
 * from `dist/` and (in tests) from `src/`. Keep it free of syntax that needs compiling.
 */
import { existsSync, lstatSync, rmSync, utimesSync } from 'node:fs';
import { basename } from 'node:path';

const folder = process.argv[2] ?? '';
const ROUND_MS = 250;
/** A check that is being ended may still write: the folder must stay away this many rounds. */
const QUIET_ROUNDS = 4;

/** How often the folder is touched; `IVK_TEMP_TOUCH_MS` shortens it for the tests. */
const TOUCH_MS = Number(process.env.IVK_TEMP_TOUCH_MS) > 0 ? Number(process.env.IVK_TEMP_TOUCH_MS) : 10 * 60 * 1000;

// Ctrl-C reaches every process of the terminal; this one has its work after it.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => {});

/** Whether `path` is a folder itself, not a file or a link. */
function isFolder(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Whether `folder` is one this process may touch or remove: a replay's checkout or a process's root, and a folder. */
const ours = (): boolean => /^ivk-(replay|run)-/.test(basename(folder)) && isFolder(folder);

const touching = setInterval(() => {
  if (!ours()) return;
  try {
    const now = new Date();
    utimesSync(folder, now, now);
  } catch {
    // removed meanwhile
  }
}, TOUCH_MS);

let started = false;
function sweep(): void {
  if (started) return;
  started = true;
  clearInterval(touching);
  // Only a replay's checkout or a process's temporary root (`temp.ts`): never another folder.
  if (!ours()) process.exit(0);
  let quiet = 0;
  let rounds = 0;
  const round = (): void => {
    if (existsSync(folder)) {
      quiet = 0;
      try {
        rmSync(folder, { recursive: true, force: true });
      } catch {
        // something is still writing there: the next round tries again
      }
    } else quiet++;
    if (quiet >= QUIET_ROUNDS || ++rounds >= 120) process.exit(0);
    setTimeout(round, ROUND_MS);
  };
  round();
}

process.stdin.on('end', sweep);
process.stdin.on('close', sweep);
process.stdin.on('error', sweep);
process.stdin.resume();
