import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { check, MATCHER as CLAUDE_MATCHER, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { installHooks, WORKFLOW } from '../../src/hooks/installed.js';
import { project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

function installed(): string {
  const root = project();
  installHooks(root, {});
  return root;
}

const edit = (root: string, file: string, old_string: string, new_string: string) =>
  check({ tool_name: 'Edit', tool_input: { file_path: join(root, file), old_string, new_string } }, root);
const writeFile = (root: string, file: string, content: string) =>
  check({ tool_name: 'Write', tool_input: { file_path: join(root, file), content } }, root);
const bash = (root: string, command: string) => check({ tool_name: 'Bash', tool_input: { command } }, root);

test('settings: removing the PreToolUse entry is refused', () => {
  const root = installed();
  const settings = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'));
  delete settings.hooks.PreToolUse;
  expect(writeFile(root, SETTINGS, JSON.stringify(settings, null, 2))).toMatch(/claude-code pre-tool-use/);
});

test('settings: narrowing the matcher is refused', () => {
  const root = installed();
  expect(edit(root, SETTINGS, CLAUDE_MATCHER, 'Bash')).toMatch(/Intent Verification Kit's hooks/);
});

test('settings: turning hooks off is refused, in either settings file', () => {
  const root = installed();
  expect(edit(root, SETTINGS, '{', '{\n  "disableAllHooks": true,')).toMatch(/Intent Verification Kit's hooks/);
  expect(writeFile(root, '.claude/settings.local.json', '{"disableAllHooks": true}')).toMatch(/Intent Verification Kit's hooks/);
});

test('settings: swapping the hook command for a no-op is refused', () => {
  const root = installed();
  expect(edit(root, SETTINGS, 'node \\"$CLAUDE_PROJECT_DIR/.claude/ivk-hook.mjs\\" hook claude-code pre-tool-use', 'true hook claude-code pre-tool-use')).toMatch(
    /Intent Verification Kit's hooks/,
  );
});

test('settings: adding a permission passes', () => {
  const root = installed();
  expect(edit(root, SETTINGS, '{', '{\n  "permissions": { "allow": ["Bash(ls)"] },')).toBeNull();
  expect(writeFile(root, '.claude/settings.local.json', '{"permissions": {"allow": []}}')).toBeNull();
});

test('settings: an edit whose old text is not there changes nothing and passes', () => {
  const root = installed();
  expect(edit(root, SETTINGS, 'no such text', '')).toBeNull();
});

test('settings: a MultiEdit is checked on the file all its edits leave', () => {
  const root = installed();
  const r = check(
    {
      tool_name: 'MultiEdit',
      tool_input: {
        file_path: join(root, SETTINGS),
        edits: [
          { old_string: '{', new_string: '{\n  "env": {},' },
          { old_string: CLAUDE_MATCHER, new_string: 'Bash' },
        ],
      },
    },
    root,
  );
  expect(r).toMatch(/Intent Verification Kit's hooks/);
});

test('settings: editing the guard workflow by hand is refused', () => {
  const root = installed();
  expect(edit(root, WORKFLOW, 'npm ci', 'npm install')).toMatch(/ci guard workflow/);
});

test('settings: in a project without hooks, writing the settings passes', () => {
  const root = project();
  expect(writeFile(root, SETTINGS, '{"permissions": {}}')).toBeNull();
});

test.each([
  'rm .claude/settings.json',
  'rm -rf .claude',
  'echo {} > .claude/settings.json',
  'echo {} >.claude/settings.local.json',
  'cat x | tee .claude/settings.json',
  'mv .claude/settings.json /tmp/x',
  'cp /tmp/x .claude/settings.json',
  "sed -i '' 's/npm ci/npm i/' .github/workflows/openintend-guard.yml",
  'perl -pi -e s/a/b/ .github/workflows/openintend-guard.yml',
  'git rm .github/workflows/openintend-guard.yml',
  'git checkout HEAD~1 -- .claude/settings.json',
  'rm .git/hooks/pre-push',
  'git push --no-verify origin x',
  'git config core.hooksPath /dev/null',
  'git -c core.hooksPath=/dev/null push',
  'bash -c "rm .claude/settings.json"',
])('shell: %s is refused', (command) => {
  const root = installed();
  expect(bash(root, command)).toMatch(/[Rr]efused/);
});

test.each([
  'ivk hooks install',
  'npx ivk hooks install --pre-push',
  'cat .claude/settings.json',
  'cp .claude/settings.json /tmp/copy.json',
  'git push origin x',
  'git diff .github/workflows/openintend-guard.yml',
  'ls .claude',
])('shell: %s passes', (command) => {
  const root = installed();
  expect(bash(root, command)).toBeNull();
});

test('override: an agent cannot run the owner override', () => {
  const root = installed();
  expect(bash(root, 'ivk override demo intents/cap/intent.md --from x')).toMatch(/Rule 1/);
  expect(bash(root, 'node bin/openintend.js override demo change.yaml --from y')).toMatch(/Rule 1/);
});
