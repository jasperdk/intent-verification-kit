import { tmpdir } from 'node:os';
import { expect, test } from 'vitest';
import { type CheckResult, howEnded, runChecks, type Runner, shellRunner, tailOf } from '../../src/verify/run.js';

// The only test that runs real commands (Review Focus 1).
test('shellRunner: pass, fail, timeout and large output', () => {
  const cwd = tmpdir();
  const pass = shellRunner('node -e "process.exit(0)"', cwd, 10_000);
  expect(pass).toMatchObject({ status: 'passed', exitCode: 0 });

  const fail = shellRunner('node -e "console.log(\'boom\'); process.exit(3)"', cwd, 10_000);
  expect(fail).toMatchObject({ status: 'failed', exitCode: 3 });
  expect(fail.tail).toContain('boom');

  const started = Date.now();
  const hung = shellRunner('node -e "setInterval(()=>{},1000)"', cwd, 300);
  expect(hung.status).toBe('timed out');
  expect(hung.exitCode).toBeNull();
  // Stopping the whole tree on Windows takes a second or two, more on a busy machine.
  expect(Date.now() - started).toBeLessThan(20_000);

  const loud = shellRunner('node -e "for (let i = 1; i <= 100000; i++) console.log(\'line \' + i)"', cwd, 30_000);
  expect(loud.status).toBe('passed');
  const lines = loud.tail.split('\n');
  expect(lines).toHaveLength(20);
  expect(lines.at(-1)).toBe('line 100000');
}, 30_000);

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it exists but is not ours to signal.
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

async function goneWithin(pid: number, ms: number): Promise<boolean> {
  const deadline = Date.now() + ms;
  while (isRunning(pid)) {
    if (Date.now() > deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return true;
}

// `&& echo done` keeps the shell waiting on a child of its own on every platform: a
// shell given one plain command may replace itself with it, which hides the leak.
const IDLE = 'node -e "console.log(process.pid); setInterval(()=>{},1000)" && echo done';

test('shellRunner: a check stopped at the time limit leaves no process running', async () => {
  const hung = shellRunner(IDLE, tmpdir(), 2_000);
  expect(hung.status).toBe('timed out');
  const pid = Number(hung.tail.trim());
  expect(pid).toBeGreaterThan(0);
  try {
    expect(await goneWithin(pid, 5_000)).toBe(true);
  } finally {
    if (isRunning(pid)) process.kill(pid, 'SIGKILL');
  }
}, 30_000);

test('shellRunner: a check stopped for printing too much leaves no process running', async () => {
  const flood =
    'node -e "console.log(process.pid); process.stdout.on(\'error\', () => {}); const s =\'x\'.repeat(65536); setInterval(() => process.stdout.write(s), 1)" && echo done';
  const started = Date.now();
  const loud = shellRunner(flood, tmpdir(), 60_000, 256 * 1024);
  expect(loud.status).toBe('timed out');
  expect(Date.now() - started).toBeLessThan(30_000);
  const pid = Number(loud.tail.split('\n')[0]);
  expect(pid).toBeGreaterThan(0);
  try {
    expect(await goneWithin(pid, 5_000)).toBe(true);
  } finally {
    if (isRunning(pid)) process.kill(pid, 'SIGKILL');
  }
}, 30_000);

test.skipIf(process.platform === 'win32')('shellRunner names the signal that ended a command, and gives no exit code', () => {
  const ended = shellRunner('kill -TERM $$', tmpdir(), 10_000);
  expect(ended).toMatchObject({ status: 'failed', exitCode: null, signal: 'SIGTERM' });
  expect(howEnded(ended, 10_000)).toBe('was ended by SIGTERM');
  expect(shellRunner('exit 3', tmpdir(), 10_000)).not.toHaveProperty('signal');
}, 30_000);

test('tailOf keeps the last 20 lines of stdout then stderr', () => {
  const out = Array.from({ length: 30 }, (_, i) => `o${i}`).join('\n') + '\n';
  expect(tailOf(out, 'e1\ne2\n').split('\n')).toEqual([...Array.from({ length: 18 }, (_, i) => `o${i + 12}`), 'e1', 'e2']);
  expect(tailOf('', '')).toBe('');
  expect(tailOf('a\r\nb\r\n', '')).toBe('a\nb');
});

test('runChecks runs each distinct command once, in first-seen order', () => {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    return { command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' };
  };
  const results = runChecks(['b', 'a', 'b', 'a', 'c'], '/x', 1000, runner);
  expect(calls).toEqual(['b', 'a', 'c']);
  expect([...results.keys()]).toEqual(['b', 'a', 'c']);
});
