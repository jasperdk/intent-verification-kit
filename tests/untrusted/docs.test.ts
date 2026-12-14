// untrusted-pull-requests: the pages say what the guard and the hook now do, and promise no more.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

const page = (path: string) => readFileSync(join(REPO, path), 'utf8').replace(/\s+/g, ' ');

test("the hook's page promises what it reads and no more", () => {
  const hook = page('docs/commands/hook.md');
  expect(hook).not.toContain('by any route');
  for (const program of ['timeout', 'nice', 'script', 'eval', 'env -S']) expect(hook).toContain(`\`${program}`);
  expect(hook).toContain('other capitals');
  expect(hook).toContain('It does not follow scripts, aliases, variables, functions or settings');
});

test('the pages name the new findings and the settings', () => {
  const guard = page('docs/commands/guard.md');
  for (const words of ['the tip of the base branch', 'a link that leads out of the project', 'submodule', 'default_risk', 'replay_required', 'more than one name']) {
    expect(guard).toContain(words);
  }
  const hooks = page('docs/hooks.md');
  for (const words of ['required check', 'Require branches to be up to date', '`.github/workflows/**`', 'edited']) expect(hooks).toContain(words);
  expect(page('docs/ci.md')).toContain('edited');
  expect(page('docs/commands/approve.md')).toContain('‹U+');
  expect(page('docs/workflow.md')).toContain('submodule');
  expect(page('docs/old-project.md')).toContain('a folder named `ivk/` that holds no project');
});
