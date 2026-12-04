import { execSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

test('the evals code type-checks', () => {
  const run = () => execSync('npx tsc -p tsconfig.evals.json --noEmit', { cwd: REPO, stdio: 'pipe' });
  expect(run).not.toThrow();
}, 120_000);
