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
  // The list is exact, so one more dependency fails here. `ajv` is not the generated
  // tests': the library-and-schemas intent allows a JSON Schema validator for its test.
  const others = ['@types/node', 'ajv', 'typescript', 'vitest'];
  expect(Object.keys(pkg.devDependencies).sort()).toEqual([...others, 'fast-check'].sort());
});
