// untrusted-pull-requests, "Another target means another judgement": the guard workflow runs
// again when a pull request is pointed at another branch.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { hookStates, installHooks, WORKFLOW, workflowPrefix, workflowText } from '../../src/hooks/installed.js';
import { INTENT_OK, SPEC_OK, write } from '../helpers/project.js';
import { commit, git, judge, PREFIX, repository } from './fixture.js';

/** The events of the guard workflow's trigger. */
const types = (text: string) => /^ {4}types: \[(.*)\]$/m.exec(text)?.[1].split(', ') ?? [];

test('the guard workflow runs again on a new target', () => {
  const text = workflowText(PREFIX);
  expect(text).toMatch(/^on:\n {2}pull_request_target:\n/m);
  // GitHub sends a new target branch as an edit of the pull request.
  expect(types(text)).toEqual(['opened', 'edited', 'synchronize', 'reopened', 'labeled', 'unlabeled']);
});

test('the same commit fails against the default branch', () => {
  const root = repository({ 'ivk/intents/cap/intent.md': INTENT_OK, 'ivk/intents/cap/spec.md': SPEC_OK, 'ivk/intents/cap/capability.yaml': 'risk: standard\n' });
  git(root, 'switch', '-q', '-c', 'elsewhere');
  write(root, { 'ivk/intents/cap/intent.md': INTENT_OK.replace('Something is true', 'Something else') });
  commit(root, 'edit a canonical intent');
  git(root, 'branch', '-f', 'work');
  const there = judge(root, { base: 'elsewhere' });
  expect(there.out).toContain('Workflow guard: ok');
  const here = judge(root, { base: 'main' });
  expect(here.exitCode).toBe(1);
  expect(here.out).toMatch(/^error: ivk\/intents\/cap\/intent\.md: changed outside an archive/m);
});

test('the workflow from before is updated in place and passes the guard', () => {
  // The text of the version before this change: the same, without the trigger on an edit.
  const before = workflowText(PREFIX).replace('edited, ', '');
  expect(before).not.toBe(workflowText(PREFIX));
  const root = repository({}, undefined, { prepare: (r) => write(r, { [WORKFLOW]: before }) });
  expect(hookStates(root).find((h) => h.file === WORKFLOW)?.state).toBe('out of date');
  installHooks(root, {});
  const after = readFileSync(join(root, WORKFLOW), 'utf8');
  expect(after).toBe(workflowText(PREFIX));
  expect(workflowPrefix(after)).toBe(workflowPrefix(before));
  expect(hookStates(root).find((h) => h.file === WORKFLOW)?.state).toBe('current');
  commit(root, 'hooks install');
  const r = judge(root);
  expect(r.out).toContain('Workflow guard: ok');
  expect(r.exitCode).toBe(0);
});
