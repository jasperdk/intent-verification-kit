import { spawnSync } from 'node:child_process';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ChildReport } from './child.js';

/**
 * How one check command ended. A check passes on exit code 0; `no tests` is a test
 * selection of a `flow: 2` change that exited 0 having run no test, and does not pass.
 */
export type CheckStatus = 'passed' | 'failed' | 'timed out' | 'no tests';

export interface CheckResult {
  command: string;
  status: CheckStatus;
  /** `null` when the command was stopped, ended by a signal or never started. */
  exitCode: number | null;
  /** The signal that ended the command, when one did (a crash, for example). Never recorded, nor in `--json`. */
  signal?: string;
  durationMs: number;
  /** The last lines of what it printed: stdout, then stderr. Never recorded. */
  tail: string;
  /** For a test selection of a `flow: 2` change, how many tests it ran; `null` or absent: not known. */
  tests?: number | null;
  /**
   * For a test selection of a `flow: 2` change, what its report says, read by a red
   * run only; `null` when the report could not be read; absent for every other check.
   * Never recorded.
   */
  report?: SelectionReport | null;
}

/** What a test selection's report says: tests that ran (passed or failed), tests that failed, and the first file that failed to load. */
export interface SelectionReport {
  ran: number;
  failed: number;
  /** `<file>: <first line of its message>`; `null` when every file loaded. */
  loadFailure: string | null;
}

export type Runner = (command: string, cwd: string, timeoutMs: number) => CheckResult;

const TAIL_LINES = 20;
const MAX_BUFFER = 16 * 1024 * 1024;

/** The last 20 lines of stdout followed by stderr, without trailing blank lines. */
export function tailOf(stdout: string, stderr: string): string {
  const lines = [stdout, stderr]
    .map((text) => text.replace(/\r\n/g, '\n').replace(/\n+$/, ''))
    .filter((text) => text !== '')
    .join('\n')
    .split('\n');
  return lines.slice(-TAIL_LINES).join('\n');
}

/** How a command that did not exit `0` ended, for a message; `timeoutMs` is the limit it ran under. */
export function howEnded(result: CheckResult, timeoutMs: number): string {
  if (result.status === 'timed out') return `timed out after ${timeoutMs / 1000}s`;
  if (result.signal !== undefined) return `was ended by ${result.signal}`;
  return result.exitCode === null ? 'could not start' : `exited ${result.exitCode}`;
}

/** The same for a command that was not stopped, as a short note in brackets: its exit code, or why it has none. */
export function exitNote(result: CheckResult): string {
  if (result.signal !== undefined) return `it was ended by ${result.signal}`;
  return result.exitCode === null ? 'it did not start' : `exit ${result.exitCode}`;
}

/** Output shown under a message: each line four spaces in. */
export const indentTail = (text: string): string => text.split('\n').map((line) => `    ${line}`).join('\n');

/** `child.js` beside this file; `child.ts` when the tests run the sources. */
const CHILD = fileURLToPath(new URL(`./child${extname(import.meta.url)}`, import.meta.url));
/** How long the watching process gets, past the time limit, to stop the command and report. */
const GRACE_MS = 30_000;

function readReport(stdout: string): ChildReport | undefined {
  try {
    const report = JSON.parse(stdout) as ChildReport;
    return typeof report === 'object' && report !== null && typeof report.outcome === 'string' ? report : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Run a command through the shell. It is `timed out` when it was stopped at the time
 * limit or printed more than `maxBytes` (16 MiB) on stdout or stderr. A command that
 * is stopped is stopped together with every process it started: a second process
 * (`child.ts`) watches it, because `spawnSync` alone would end only the shell.
 * With `input` the command reads it on stdin.
 */
export const shellRunner = (
  command: string,
  cwd: string,
  timeoutMs: number,
  maxBytes: number = MAX_BUFFER,
  /** Text the command reads on stdin (an event command's payload); without it stdin is empty. */
  input?: string,
): CheckResult => {
  const started = performance.now();
  const args = [CHILD, command, String(timeoutMs), String(maxBytes), ...(input === undefined ? [] : ['stdin'])];
  const r = spawnSync(process.execPath, args, {
    cwd,
    ...(input === undefined ? {} : { input }),
    timeout: timeoutMs + GRACE_MS,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
    windowsHide: true,
  });
  const durationMs = Math.round(performance.now() - started);
  const report = readReport(r.stdout ?? '');
  if (report === undefined) {
    // The watching process itself did not finish: say why, as a failed check.
    const code = (r.error as NodeJS.ErrnoException | undefined)?.code;
    const why = r.error?.message ?? `the check runner ended without a result (exit ${r.status})`;
    const status = code === 'ETIMEDOUT' ? 'timed out' : 'failed';
    return { command, status, exitCode: null, durationMs, tail: tailOf(r.stderr ?? '', why) };
  }
  const tail = tailOf(report.stdout, report.stderr);
  if (report.outcome === 'stopped') return { command, status: 'timed out', exitCode: null, durationMs, tail };
  if (report.outcome === 'not started') {
    return { command, status: 'failed', exitCode: null, durationMs, tail: tailOf(tail, report.message ?? '') };
  }
  return {
    command,
    status: report.exitCode === 0 ? 'passed' : 'failed',
    exitCode: report.exitCode,
    ...(report.signal === undefined ? {} : { signal: report.signal }),
    durationMs,
    tail,
  };
};

/** Run each distinct command once, in first-seen order, one at a time. */
export function runChecks(commands: string[], cwd: string, timeoutMs: number, runner: Runner): Map<string, CheckResult> {
  const results = new Map<string, CheckResult>();
  for (const command of commands) {
    if (!results.has(command)) results.set(command, runner(command, cwd, timeoutMs));
  }
  return results;
}
