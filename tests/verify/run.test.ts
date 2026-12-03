import { tmpdir } from 'node:os';
import { expect, test } from 'vitest';
import { type CheckResult, runChecks, type Runner, shellRunner, tailOf } from '../../src/verify/run.js';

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
  expect(Date.now() - started).toBeLessThan(5_000);

  const loud = shellRunner('node -e "for (let i = 1; i <= 100000; i++) console.log(\'line \' + i)"', cwd, 30_000);
  expect(loud.status).toBe('passed');
  const lines = loud.tail.split('\n');
  expect(lines).toHaveLength(20);
  expect(lines.at(-1)).toBe('line 100000');
});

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
