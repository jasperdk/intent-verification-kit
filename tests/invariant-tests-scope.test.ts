// The constraint "Tests only" of invariant-tests: nothing outside the tests uses them.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

function files(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`],
  );
}

test('nothing outside the tests uses the invariant tests', () => {
  const users = ['src', 'bin', 'scripts']
    .flatMap(files)
    .filter((path) => /invariants\/|fast-check/.test(readFileSync(join(ROOT, path), 'utf8')));
  expect(users).toEqual([]);
});
