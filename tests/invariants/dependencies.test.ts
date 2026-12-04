import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const pkg = JSON.parse(readFileSync(fileURLToPath(new URL('../../package.json', import.meta.url)), 'utf8'));

// Constraint "No new runtime dependency" of the invariant-tests intent.
test('runtime dependencies are commander and yaml, and nothing else', () => {
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  expect(pkg.optionalDependencies).toBeUndefined();
  expect(pkg.peerDependencies).toBeUndefined();
});

test('the generated tests added one development dependency, fast-check', () => {
  expect(Object.keys(pkg.devDependencies).sort()).toEqual(['@types/node', 'fast-check', 'typescript', 'vitest']);
});
