/**
 * Runs one check command for `shellRunner`, as a process of its own:
 * `node child.js <command> <timeoutMs> <maxBytes>`.
 *
 * `spawnSync` with a `timeout` ends only the shell it started, so the program the
 * shell started kept running after the time limit. This process watches the command
 * instead and, at the time limit or past the output limit, ends the shell together
 * with everything it started. It prints one JSON line, a `ChildReport`, and exits.
 *
 * It imports nothing from the project so that Node can run it as it is, from `dist/`
 * and (in tests) from `src/`. Keep it free of syntax that needs compiling.
 */
import { spawn, spawnSync } from 'node:child_process';

export interface ChildReport {
  /** `stopped`: ended here, at the time limit or past the output limit. */
  outcome: 'exited' | 'stopped' | 'not started';
  exitCode: number | null;
  stdout: string;
  stderr: string;
  /** Why the command could not be started. */
  message?: string;
}

/** As many trailing lines as the report keeps of each stream. */
const KEEP_LINES = 20;

const [command = '', timeoutArg = '', maxBytesArg = ''] = process.argv.slice(2);
const timeoutMs = Number(timeoutArg);
const maxBytes = Number(maxBytesArg);

// Its own process group on POSIX, so the whole group can be signalled. On Windows
// `taskkill /T` walks the tree from the shell, which must still be running.
const child = spawn(command, {
  shell: true,
  detached: process.platform !== 'win32',
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});

function killTree(): void {
  if (child.pid === undefined) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  } else {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
}

const chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] };
const sizes = { stdout: 0, stderr: 0 };
let reported = false;

function lastLines(parts: Buffer[]): string {
  const text = Buffer.concat(parts).toString('utf8').replace(/\r\n/g, '\n').replace(/\n+$/, '');
  return text.split('\n').slice(-KEEP_LINES).join('\n');
}

function report(outcome: ChildReport['outcome'], exitCode: number | null, message?: string): void {
  if (reported) return;
  reported = true;
  clearTimeout(timer);
  const body: ChildReport = { outcome, exitCode, stdout: lastLines(chunks.stdout), stderr: lastLines(chunks.stderr), message };
  // Exit once the report is written; do not wait for a pipe some other process may hold open.
  process.stdout.write(`${JSON.stringify(body)}\n`, () => process.exit(0));
}

function stop(): void {
  if (reported) return;
  killTree();
  report('stopped', null);
}

const timer = setTimeout(stop, timeoutMs);

for (const name of ['stdout', 'stderr'] as const) {
  child[name].on('data', (chunk: Buffer) => {
    if (reported) return;
    sizes[name] += chunk.length;
    if (sizes[name] > maxBytes) stop();
    else chunks[name].push(chunk);
  });
}

child.on('error', (error) => report('not started', null, error.message));
child.on('close', (code) => report('exited', code));

// A detached group does not get the terminal's Ctrl-C; pass the ending on.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => {
    killTree();
    process.exit(1);
  });
}
