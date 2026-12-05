import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { upToDate } from './build.js';

const root = mkdtempSync(join(tmpdir(), 'oi-build-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const at = (path: string, seconds: number): void => utimesSync(join(root, path), seconds, seconds);
function file(path: string, seconds: number): void {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), '');
  at(path, seconds);
}

test('a build is up to date only while its stamp is newer than every input', () => {
  file('src/a.ts', 1000);
  file('src/deep/b.ts', 1000);
  file('tsconfig.json', 1000);
  at('src/deep', 1000);
  at('src', 1000);
  const inputs = ['src', 'tsconfig.json'];

  // No stamp: never built.
  expect(upToDate(root, inputs, 'out/.built')).toBe(false);
  file('out/.built', 2000);
  expect(upToDate(root, inputs, 'out/.built')).toBe(true);

  // An edited file, however deep.
  at('src/deep/b.ts', 3000);
  expect(upToDate(root, inputs, 'out/.built')).toBe(false);
  at('src/deep/b.ts', 1000);
  expect(upToDate(root, inputs, 'out/.built')).toBe(true);

  // A file added or removed shows as its folder's time.
  at('src/deep', 3000);
  expect(upToDate(root, inputs, 'out/.built')).toBe(false);
  at('src/deep', 1000);

  // An input that is a file, and one that does not exist.
  at('tsconfig.json', 3000);
  expect(upToDate(root, inputs, 'out/.built')).toBe(false);
  at('tsconfig.json', 1000);
  expect(upToDate(root, [...inputs, 'missing.json'], 'out/.built')).toBe(false);
});
