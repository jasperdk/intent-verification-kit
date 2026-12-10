import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';
import { REPO } from './helpers/build.js';

/** When set, the next write to a file descriptor writes half its text and throws. */
let failNext = false;
vi.mock('node:fs', async (original) => {
  const real = await original<typeof import('node:fs')>();
  return {
    ...real,
    writeFileSync: (target: fs.PathOrFileDescriptor, data: string, ...rest: unknown[]) => {
      if (failNext && typeof target === 'number') {
        failNext = false;
        real.writeFileSync(target, data.slice(0, data.length / 2));
        throw new Error('disk full');
      }
      return (real.writeFileSync as (...a: unknown[]) => void)(target, data, ...rest);
    },
  };
});

const { writeAtomic } = await import('../src/atomic.js');
const { appendRun } = await import('../src/verify/record.js');
const { appendEvent } = await import('../src/loop/record.js');
const { appendLine } = await import('../src/ledger.js');

afterEach(() => {
  failNext = false;
});

const RUN = { at: 'x', by: 'verify' as const, intent: 'i', spec: 's', checks: 1, passed: 1, failed: 0, unchecked: 0, ok: true };

test('writeAtomic replaces the whole file and leaves no temporary file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'openintend-atomic-'));
  const file = join(dir, 'verify.yaml');
  writeFileSync(file, 'old\n');
  writeAtomic(file, 'new\n');
  expect(readFileSync(file, 'utf8')).toBe('new\n');
  expect(readdirSync(dir)).toEqual(['verify.yaml']);
});

test('a write that fails half way leaves every record as it was, and no temporary file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'openintend-atomic-'));
  appendRun(dir, RUN);
  appendEvent(dir, { at: 'x', type: 'lift' });
  const ledger = join(dir, 'ledger.jsonl');
  writeFileSync(ledger, '{"v":2}\n');
  const before = Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
  for (const write of [
    () => appendRun(dir, RUN),
    () => appendEvent(dir, { at: 'x', type: 'lift' }),
    () => appendLine(ledger, { v: 3, type: 'verdict', id: 'c', date: '2026-12-09', verdict: 'met' } as never),
  ]) {
    failNext = true;
    expect(write).toThrow('disk full');
  }
  expect(Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]))).toEqual(before);
});

test('a process killed while writing leaves either the old record or the new one, never part of it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'openintend-atomic-'));
  const file = join(dir, 'verify.yaml');
  const old = 'runs: []\n';
  writeFileSync(file, old);
  const big = `runs:\n${'  - x\n'.repeat(4_000_000)}`;
  const script = `import(${JSON.stringify(join(REPO, 'dist/atomic.js'))}).then((m) => { process.send('go'); m.writeAtomic(${JSON.stringify(file)}, 'runs:\\n' + '  - x\\n'.repeat(4000000)); })`;
  const child = spawn(process.execPath, ['-e', script], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  await new Promise<void>((resolve) => child.once('message', () => resolve()));
  await new Promise((resolve) => setTimeout(resolve, 15));
  child.kill('SIGKILL');
  await new Promise((resolve) => child.once('exit', resolve));
  expect([old, big]).toContain(readFileSync(file, 'utf8'));
}, 30_000);

test('every record writer in src writes through writeAtomic', () => {
  for (const path of ['src/verify/record.ts', 'src/loop/record.ts', 'src/ledger.ts', 'src/change/load.ts']) {
    const text = readFileSync(join(REPO, path), 'utf8');
    expect(text, path).toContain('writeAtomic(');
    expect(text, path).not.toMatch(/\b(writeFileSync|appendFileSync)\(/);
  }
});

test('atomic writes use only Node: the runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  for (const m of readFileSync(join(REPO, 'src/atomic.ts'), 'utf8').matchAll(/from '([^']+)'/g)) expect(m[1]).toMatch(/^node:/);
});
