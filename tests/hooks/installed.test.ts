import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  CLAUDE_MATCHER,
  hookStates,
  installHooks,
  readHookFiles,
  SETTINGS,
  WORKFLOW,
  weakened,
  workflowText,
} from '../../src/hooks/installed.js';
import { project, write } from '../helpers/project.js';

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
  const settings = JSON.parse(installed.settings!);

  expect(weakened(none, installed)).toEqual([]);

  const removed = { ...installed, settings: JSON.stringify({ ...settings, hooks: { Stop: settings.hooks.Stop } }) };
  expect(weakened(installed, removed)).toEqual(['claude-code pre-tool-use']);

  const disabled = { ...installed, local: '{"disableAllHooks": true}' };
  expect(weakened(installed, disabled).sort()).toEqual(['claude-code pre-tool-use', 'claude-code stop']);

  const permissions = { ...installed, settings: JSON.stringify({ permissions: { allow: ['Bash(ls)'] }, ...settings }) };
  expect(weakened(installed, permissions)).toEqual([]);

  expect(weakened(installed, { ...installed, workflow: null })).toEqual(['ci guard workflow']);
  expect(weakened(installed, { ...installed, settings: 'not json' }).sort()).toEqual([
    'claude-code pre-tool-use',
    'claude-code stop',
  ]);
});
