import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Arm, StopAnswer } from './types.js';

// This file and `stop-hook.ts` import only Node built-ins and types: `prepareTools`
// copies their two compiled files on their own into the tool folder.

/** How long the stop rule lets one command (the tests, or `openintend status`) run. */
export const COMMAND_TIMEOUT_MS = 120_000;
/** Exit status of the supervisor when it had to stop the command. */
const TIMED_OUT = 124;

/**
 * Runs `[command, shell]` (argv[1], JSON) with its output passed through, and after
 * `argv[2]` milliseconds kills the whole process tree: the process group on POSIX,
 * `taskkill /T` on Windows. (The same approach as `acceptance.ts`, inlined because
 * this file imports only Node built-ins.)
 */
const SUPERVISOR = `
const { spawn, spawnSync } = require('node:child_process');
const command = JSON.parse(process.argv[1]);
const win = process.platform === 'win32';
const child = spawn(command, { stdio: ['ignore', 'inherit', 'inherit'], shell: true, detached: !win });
const timer = setTimeout(() => {
  if (win) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else try { process.kill(-child.pid, 'SIGKILL'); } catch {}
  process.exit(${TIMED_OUT});
}, Number(process.argv[2]));
child.on('exit', (code) => { clearTimeout(timer); process.exit(code ?? 1); });
child.on('error', () => { clearTimeout(timer); process.exit(1); });
`;

const allow = (reason: NonNullable<StopAnswer['reason']>): StopAnswer => ({ allow: true, reason, message: '' });
const block = (message: string): StopAnswer => ({ allow: false, reason: null, message });

/** True when `HANDBACK.md` in the project root has a non-blank line. */
export function handedBack(root: string): boolean {
  const file = join(root, 'HANDBACK.md');
  return existsSync(file) && readFileSync(file, 'utf8').split(/\r?\n/).some((line) => line.trim() !== '');
}

const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;

/** The number a test command's summary line (`ℹ tests N`, or `# tests N` in TAP) gives, or null when there is none. Colour codes are ignored. */
export function testsRun(output: string): number | null {
  const m = /^\s*\S{1,2}\s+tests\s+(\d+)\s*$/m.exec(output.replace(ANSI, ''));
  return m === null ? null : Number(m[1]);
}

/** Run a shell command in `root` under the supervisor; its whole process tree is stopped after `timeoutMs`. */
export function runCommand(root: string, command: string, timeoutMs: number): { status: number | null; stdout: string; stderr: string; timedOut: boolean } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['-e', SUPERVISOR, JSON.stringify(command), String(timeoutMs)], {
    cwd: root,
    env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', timedOut: r.status === TIMED_OUT };
}

/**
 * May the agent stop? The first rule that applies: a hand-back; the `bare` arm; the
 * `harness` arm when its tests pass and at least one ran; the `openintend` arm when its change is archived
 * or the next step is the owner's. `openintend` is the shim found on PATH.
 */
export function stopDecision(root: string, arm: Arm, opts: { changeId: string | null; testCommand: string; timeoutMs?: number }): StopAnswer {
  const timeoutMs = opts.timeoutMs ?? COMMAND_TIMEOUT_MS;
  if (handedBack(root)) return allow('handback');
  if (arm === 'bare') return allow('bare');
  if (arm === 'harness') {
    const r = runCommand(root, opts.testCommand, timeoutMs);
    if (r.timedOut) return block(`\`${opts.testCommand}\` did not finish within ${Math.round(timeoutMs / 1000)} seconds and was stopped`);
    if (r.status === 0) {
      // `node --test` exits 0 when it finds no test: the summary line says how many ran.
      if ((testsRun(r.stdout) ?? 0) > 0) return allow('tests pass');
      return block('No test ran. Write a test for every requirement, then make them pass.');
    }
    const lines = `${r.stdout}${r.stderr}`.split(/\r?\n/);
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
    return block(lines.length > 0 ? lines.slice(-20).join('\n') : `\`${opts.testCommand}\` failed`);
  }
  if (opts.changeId === null) throw new Error('the openintend arm needs a change ID');
  const command = `openintend status ${opts.changeId} --json`;
  const r = runCommand(root, command, timeoutMs);
  let status: { archived?: boolean; next?: { command: string; who: string } };
  try {
    status = JSON.parse(r.stdout) as typeof status;
  } catch {
    return block(`\`${command}\` gave no answer: ${r.stderr.trim()}`);
  }
  if (status.archived === true) return allow('archived');
  if (status.next === undefined) return block(`\`${command}\` named no next step`);
  if (status.next.who === 'owner') return allow('owner');
  return block(`Next (implementer): ${status.next.command}`);
}
