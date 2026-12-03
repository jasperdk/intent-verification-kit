import { spawnSync } from 'node:child_process';

/**
 * How one check command ended. A check passes on exit code 0 (the approved design);
 * a later status such as `no tests` would be added to this union.
 */
export type CheckStatus = 'passed' | 'failed' | 'timed out';

export interface CheckResult {
  command: string;
  status: CheckStatus;
  /** `null` when the command was stopped or never started. */
  exitCode: number | null;
  durationMs: number;
  /** The last lines of what it printed: stdout, then stderr. */
  tail: string;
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

/**
 * Run a command through the shell. It is `timed out` when it was stopped at the time
 * limit or printed more than the 16 MiB buffer holds.
 */
export const shellRunner: Runner = (command, cwd, timeoutMs) => {
  const started = performance.now();
  const r = spawnSync(command, { shell: true, cwd, timeout: timeoutMs, encoding: 'utf8', maxBuffer: MAX_BUFFER });
  const durationMs = Math.round(performance.now() - started);
  const code = (r.error as NodeJS.ErrnoException | undefined)?.code;
  const tail = tailOf(r.stdout ?? '', r.stderr ?? '');
  if (code === 'ETIMEDOUT' || code === 'ENOBUFS') {
    return { command, status: 'timed out', exitCode: null, durationMs, tail };
  }
  if (r.error) {
    return { command, status: 'failed', exitCode: null, durationMs, tail: tailOf(tail, r.error.message) };
  }
  return { command, status: r.status === 0 ? 'passed' : 'failed', exitCode: r.status, durationMs, tail };
};

/** Run each distinct command once, in first-seen order, one at a time. */
export function runChecks(commands: string[], cwd: string, timeoutMs: number, runner: Runner): Map<string, CheckResult> {
  const results = new Map<string, CheckResult>();
  for (const command of commands) {
    if (!results.has(command)) results.set(command, runner(command, cwd, timeoutMs));
  }
  return results;
}
