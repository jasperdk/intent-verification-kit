import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

const words = (file: string) => readFileSync(join(REPO, file), 'utf8').replace(/\s+/g, ' ');

test.each(['README.md', 'CLAUDE.md'])('%s says what binds', (file) => {
  const text = words(file);
  // The guard is judged from the base branch.
  expect(text).toMatch(/pull_request_target/);
  expect(text).toMatch(/from the base branch/);
  // The label covers only what an owner step causes.
  expect(text).toMatch(/only the findings an owner step causes/);
  // The hook fails closed, covers PowerShell and hand-written approvals.
  expect(text).toMatch(/fails closed/);
  expect(text).toMatch(/PowerShell/);
  expect(text).toMatch(/approvals:` or `reviews:` .*whether or not the change has an approval/);
  // The hook warns early; the guard binds, and only as a required check.
  expect(text).toMatch(/early warning/);
  expect(text).toMatch(/the check that binds/);
  expect(text).toMatch(/required check/);
});

test('README.md no longer describes the old soft spots', () => {
  const text = words('README.md');
  expect(text).not.toContain('Input it cannot read lets the call through');
  expect(text).not.toContain('The guard runs the code of the branch it checks');
  expect(text).not.toContain('the findings are notices and it exits `0`');
  expect(text).toContain('--head <dir>');
});

test.each(['README.md', 'CLAUDE.md'])('hook-stale-build: %s describes the build exception', (file) => {
  const text = words(file);
  expect(text).toMatch(/cannot load its own code/);
  expect(text).toContain('`npm run build`');
  expect(text).toContain('`npm ci`');
  expect(text).toContain('`npm ci && npm run build`');
});
