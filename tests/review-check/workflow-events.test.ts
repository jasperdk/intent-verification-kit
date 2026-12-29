// The change review-trigger (#813): every workflow names only what GitHub Actions accepts. #801
// added a `commit_comment` trigger, which GitHub Actions does not offer, and GitHub rejected the
// review workflow on main. This test reads every workflow under .github/workflows/, and any file
// named in IVK_WORKFLOW_FILES (separated by the path delimiter), such as a workflow text proposed
// to the owner as a patch, and fails on a fault a static reading can find without a validator.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { REPO } from '../helpers/build.js';

// GitHub's lists, read on 28 December 2026 from the source of GitHub's documentation
// (github/docs, main):
// - events and activity types: "Events that trigger workflows",
//   content/actions/reference/workflows-and-actions/events-that-trigger-workflows.md, the table of
//   each `## <event>` section (null: GitHub lists no activity types for the event);
// - top-level keys: "Workflow syntax for GitHub Actions",
//   content/actions/reference/workflows-and-actions/workflow-syntax.md, its `## <key>` headings.
// Update them from those pages when GitHub adds an event, a type or a key.
const EVENTS: Record<string, readonly string[] | null> = {
  branch_protection_rule: ['created', 'edited', 'deleted'],
  check_run: ['created', 'rerequested', 'completed', 'requested_action'],
  check_suite: ['completed'],
  create: null,
  delete: null,
  deployment: null,
  deployment_status: null,
  discussion: ['created', 'edited', 'deleted', 'transferred', 'pinned', 'unpinned', 'labeled', 'unlabeled', 'locked', 'unlocked', 'category_changed', 'answered', 'unanswered'],
  discussion_comment: ['created', 'edited', 'deleted'],
  fork: null,
  gollum: null,
  image_version: null,
  issue_comment: ['created', 'edited', 'deleted'],
  issues: ['opened', 'edited', 'deleted', 'transferred', 'pinned', 'unpinned', 'closed', 'reopened', 'assigned', 'unassigned', 'labeled', 'unlabeled', 'locked', 'unlocked', 'milestoned', 'demilestoned', 'typed', 'untyped', 'field_added', 'field_removed', 'status_changed'],
  label: ['created', 'edited', 'deleted'],
  merge_group: ['checks_requested'],
  milestone: ['created', 'closed', 'opened', 'edited', 'deleted'],
  page_build: null,
  public: null,
  pull_request: ['assigned', 'unassigned', 'labeled', 'unlabeled', 'opened', 'edited', 'closed', 'reopened', 'synchronize', 'converted_to_draft', 'locked', 'unlocked', 'enqueued', 'dequeued', 'milestoned', 'demilestoned', 'ready_for_review', 'review_requested', 'review_request_removed', 'auto_merge_enabled', 'auto_merge_disabled'],
  pull_request_review: ['submitted', 'edited', 'dismissed'],
  pull_request_review_comment: ['created', 'edited', 'deleted'],
  pull_request_target: ['assigned', 'unassigned', 'labeled', 'unlabeled', 'opened', 'edited', 'closed', 'reopened', 'synchronize', 'converted_to_draft', 'ready_for_review', 'locked', 'unlocked', 'enqueued', 'dequeued', 'review_requested', 'review_request_removed', 'auto_merge_enabled', 'auto_merge_disabled'],
  push: null,
  registry_package: ['published', 'updated'],
  release: ['published', 'unpublished', 'created', 'edited', 'deleted', 'prereleased', 'released'],
  // The types of repository_dispatch are the sender's own (GitHub: "Custom").
  repository_dispatch: [],
  schedule: null,
  status: null,
  watch: ['started'],
  workflow_call: null,
  workflow_dispatch: null,
  workflow_run: ['completed', 'requested', 'in_progress'],
};
const TOP_LEVEL = new Set(['name', 'run-name', 'on', 'permissions', 'env', 'defaults', 'concurrency', 'cache-mode', 'jobs']);

/** What GitHub would reject, or a static reading finds wrong, in a workflow's text. */
function workflowProblems(text: string): string[] {
  let doc: unknown;
  try {
    doc = parse(text);
  } catch (cause) {
    return [`not valid YAML: ${(cause as Error).message.split('\n')[0]}`];
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) return ['not a mapping'];
  const workflow = doc as Record<string, unknown>;
  const problems: string[] = [];
  for (const key of Object.keys(workflow)) if (!TOP_LEVEL.has(key)) problems.push(`top-level key "${key}" is no key of GitHub's workflow syntax`);
  const on = workflow.on;
  const events: [string, unknown][] =
    typeof on === 'string' ? [[on, null]] : Array.isArray(on) ? on.map((e) => [String(e), null]) : on && typeof on === 'object' ? Object.entries(on) : [];
  if (events.length === 0) problems.push('no event under "on"');
  for (const [event, config] of events) {
    if (!Object.hasOwn(EVENTS, event)) {
      problems.push(`event "${event}" is no GitHub Actions workflow event`);
      continue;
    }
    const types = config && typeof config === 'object' ? (config as Record<string, unknown>).types : undefined;
    if (types === undefined) continue;
    const allowed = EVENTS[event];
    const given = Array.isArray(types) ? types.map(String) : [String(types)];
    if (allowed === null) problems.push(`event "${event}" takes no activity types`);
    else if (event !== 'repository_dispatch') for (const t of given) if (!allowed.includes(t)) problems.push(`"${t}" is no activity type of "${event}"`);
  }
  const jobs = workflow.jobs;
  if (!jobs || typeof jobs !== 'object' || Object.keys(jobs).length === 0) problems.push('no jobs');
  else {
    for (const [id, job] of Object.entries(jobs as Record<string, unknown>)) {
      const j = (job ?? {}) as Record<string, unknown>;
      if (j['runs-on'] === undefined && j.uses === undefined) problems.push(`job "${id}" has neither "runs-on" nor "uses"`);
    }
  }
  return problems;
}

const DIR = '.github/workflows';

test('every workflow names only events and activity types GitHub offers', () => {
  // The repository's workflows, and any proposed text named in IVK_WORKFLOW_FILES.
  const files = readdirSync(join(REPO, DIR))
    .filter((name) => /\.ya?ml$/.test(name))
    .map((name) => join(REPO, DIR, name));
  const extra = (process.env.IVK_WORKFLOW_FILES ?? '').split(delimiter).filter((p) => p !== '');
  for (const path of extra) expect(existsSync(path), path).toBe(true);
  expect(files.length).toBeGreaterThan(3);
  const found = [...files, ...extra].flatMap((path) => workflowProblems(readFileSync(path, 'utf8')).map((p) => `${path}: ${p}`));
  expect(found).toEqual([]);

  // The reading finds each fault it names.
  const ok = 'name: x\non:\n  pull_request_target:\n    types: [opened]\npermissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n';
  expect(workflowProblems(ok)).toEqual([]);
  expect(workflowProblems(ok.replace('permissions: {}\n', ''))).toEqual([]);
  expect(workflowProblems(ok.replace('  pull_request_target:\n    types: [opened]\n', '  commit_comment:\n    types: [created]\n'))).toEqual(['event "commit_comment" is no GitHub Actions workflow event']);
  expect(workflowProblems(ok.replace('types: [opened]', 'types: [opened, merged]'))).toEqual(['"merged" is no activity type of "pull_request_target"']);
  expect(workflowProblems(ok.replace('  pull_request_target:\n    types: [opened]\n', '  push:\n    types: [created]\n'))).toEqual(['event "push" takes no activity types']);
  expect(workflowProblems(`${ok}trigger: push\n`)).toEqual(['top-level key "trigger" is no key of GitHub\'s workflow syntax']);
  expect(workflowProblems(ok.replace('    runs-on: ubuntu-latest\n', ''))).toEqual(['job "a" has neither "runs-on" nor "uses"']);
  expect(workflowProblems('on: [push, commit_comment]\njobs:\n  a:\n    uses: ./.github/workflows/b.yml\n')).toEqual(['event "commit_comment" is no GitHub Actions workflow event']);
  expect(workflowProblems('on: push\njobs: {a: [}\n')[0]).toMatch(/^not valid YAML/);
});
