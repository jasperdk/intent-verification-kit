import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { LOCAL_SETTINGS, MATCHER as CLAUDE_MATCHER, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { hookStates, type HookFiles, installHooks, readHookFiles, WORKFLOW, weakened, workflowText } from '../../src/hooks/installed.js';
import { project, write } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const stateOf = (root: string) => Object.fromEntries(hookStates(root).map((h) => [h.id, h.state]));

test('state: a project without hooks has them missing', () => {
  const root = project();
  expect(stateOf(root)).toMatchObject({
    'claude-code pre-tool-use': 'missing',
    'claude-code stop': 'missing',
    'ci guard workflow': 'missing',
    'git pre-push': 'missing',
  });
});

test('state: after install every hook in the project is current', () => {
  const root = project();
  installHooks(root, {});
  expect(stateOf(root)).toMatchObject({
    'claude-code pre-tool-use': 'current',
    'claude-code stop': 'current',
    'ci guard workflow': 'current',
  });
});

test('state: a narrowed matcher is out of date', () => {
  const root = project();
  installHooks(root, {});
  const path = join(root, SETTINGS);
  writeFileSync(path, readFileSync(path, 'utf8').replace(CLAUDE_MATCHER, 'Bash'));
  expect(stateOf(root)['claude-code pre-tool-use']).toBe('out of date');
  expect(stateOf(root)['claude-code stop']).toBe('current');
});

test('state: disableAllHooks in the local settings disables both Claude Code hooks', () => {
  const root = project();
  installHooks(root, {});
  write(root, { '.claude/settings.local.json': '{ "disableAllHooks": true }\n' });
  expect(stateOf(root)['claude-code pre-tool-use']).toBe('disabled');
  expect(stateOf(root)['claude-code stop']).toBe('disabled');
});

test('state: an edited workflow is out of date, and one with another prefix is current', () => {
  const root = project();
  write(root, { [WORKFLOW]: workflowText('node bin/openintend.js') });
  expect(stateOf(root)['ci guard workflow']).toBe('current');
  write(root, { [WORKFLOW]: workflowText('node bin/openintend.js').replace('npm ci', 'npm install') });
  expect(stateOf(root)['ci guard workflow']).toBe('out of date');
});

test('weakened: removing, narrowing or disabling weakens; adding and other edits do not', () => {
  const root = project();
  const none = readHookFiles(root);
  installHooks(root, {});
  const installed = readHookFiles(root);
  const settings = JSON.parse(installed.files[SETTINGS]!);
  const withFile = (path: string, text: string | null): HookFiles => ({ ...installed, files: { ...installed.files, [path]: text } });
  const ids = (before: HookFiles, after: HookFiles) => weakened(before, after).map((h) => h.id).sort();

  expect(ids(none, installed)).toEqual([]);

  const removed = withFile(SETTINGS, JSON.stringify({ ...settings, hooks: { Stop: settings.hooks.Stop } }));
  expect(ids(installed, removed)).toEqual(['claude-code pre-tool-use']);

  const disabled = withFile(LOCAL_SETTINGS, '{"disableAllHooks": true}');
  expect(ids(installed, disabled)).toEqual(['claude-code pre-tool-use', 'claude-code stop']);

  const permissions = withFile(SETTINGS, JSON.stringify({ permissions: { allow: ['Bash(ls)'] }, ...settings }));
  expect(ids(installed, permissions)).toEqual([]);

  expect(ids(installed, withFile(WORKFLOW, null))).toEqual(['ci guard workflow']);
  expect(ids(installed, withFile(SETTINGS, 'not json'))).toEqual([
    'claude-code pre-tool-use',
    'claude-code stop',
  ]);
});

test('weakened: changing only the command prefix weakens, even though the hook still reads as current', () => {
  const root = project();
  installHooks(root, {});
  const installed = readHookFiles(root);
  const withFile = (path: string, text: string | null): HookFiles => ({ ...installed, files: { ...installed.files, [path]: text } });
  const ids = (after: HookFiles) => weakened(installed, after).map((h) => h.id).sort();

  const settings = installed.files[SETTINGS]!.replace(
    'npx --no-install openintend hook claude-code pre-tool-use',
    'true hook claude-code pre-tool-use',
  );
  expect(ids(withFile(SETTINGS, settings))).toEqual(['claude-code pre-tool-use']);

  const workflow = installed.files[WORKFLOW]!.replace('npx --no-install openintend guard', 'echo guard');
  expect(ids(withFile(WORKFLOW, workflow))).toEqual(['ci guard workflow']);
});

test('weakened: an out-of-date hook updated to current with the same prefix does not weaken', () => {
  const root = project();
  installHooks(root, {});
  const current = readHookFiles(root);
  const stale = { ...current, files: { ...current.files, [SETTINGS]: current.files[SETTINGS]!.replace(CLAUDE_MATCHER, 'Bash') } };
  expect(weakened(stale, current)).toEqual([]);
});

// The guard that judges a pull request is the base branch's: it must know the wording the
// change product-name gives the workflow before the pull request that writes it.
test('weakened: the guard workflow in its wording after the rename does not weaken, any other edit of it does', () => {
  const root = project();
  installHooks(root, {});
  const installed = readHookFiles(root);
  const before = installed.files[WORKFLOW]!;
  const ids = (text: string) => weakened(installed, { ...installed, files: { ...installed.files, [WORKFLOW]: text } }).map((h) => h.id);

  const renamed = before
    .replace(
      '# Written by "openintend hooks install": the OpenIntend guard fails a pull request that\n',
      '# Written by "ivk hooks install": the Intent Verification Kit guard fails a pull request that\n',
    )
    .replace('# branch. Update it with "openintend hooks install", not by hand.\n', '# branch. Update it with "ivk hooks install", not by hand.\n')
    .replace('      - name: OpenIntend guard\n', '      - name: Intent Verification Kit guard\n');
  expect(renamed.split('\n').filter((line, i) => line !== before.split('\n')[i])).toHaveLength(3);
  expect(ids(renamed)).toEqual([]);

  // Only that exact text, and only with the command prefix it had.
  for (const edited of [
    renamed.replace('npx --no-install openintend guard', 'npx --no-install ivk guard'),
    renamed.replace('npx --no-install openintend guard', 'echo guard'),
    renamed.replace('pull_request_target:', 'pull_request:'),
    renamed.replace(' not by hand.', ' or by hand.'),
    before.replace('OpenIntend guard fails', 'Intent Verification Kit guard fails'),
  ]) {
    expect(ids(edited)).toEqual(['ci guard workflow']);
  }
});
