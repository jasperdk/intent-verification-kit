import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { check, MATCHER, preToolUseEntry, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { REPO } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';

const tool = (root: string, tool_name: string, tool_input: Record<string, unknown>) => check({ tool_name, tool_input }, root);

test('PowerShell: a command is checked by the same rules as Bash', () => {
  const root = project();
  expect(tool(root, 'PowerShell', { command: 'ivk approve demo' })).toMatch(/Rule 1/);
  expect(tool(root, 'PowerShell', { command: 'npx ivk verdict demo; Write-Host done' })).toMatch(/Rule 1/);
  expect(tool(root, 'PowerShell', { command: 'gh pr edit 3 --add-label owner-step' })).toMatch(/owner-step/);
  expect(tool(root, 'PowerShell', { command: 'npm test' })).toBeNull();
});

/** The tools Claude Code offers, as far as the hook could care. */
const TOOLS = [
  'Bash',
  'PowerShell',
  'Monitor',
  'Edit',
  'Write',
  'MultiEdit',
  'NotebookEdit',
  'Read',
  'NotebookRead',
  'Glob',
  'Grep',
  'LS',
  'WebFetch',
  'WebSearch',
  'Task',
  'Agent',
  'TodoWrite',
  'BashOutput',
  'KillShell',
  'Skill',
  'SlashCommand',
  'ExitPlanMode',
];

const names = (matcher: unknown) => new Set(String(matcher).split('|'));

test('matcher: the tools the adapter refuses for are the tools every matcher names', () => {
  const root = project();
  // A call each kind of tool would be refused for: an owner command, an edit of the ledger.
  const refused = {
    command: 'ivk approve demo',
    file_path: join(root, 'ivk/ledger.jsonl'),
    notebook_path: join(root, 'ivk/ledger.jsonl'),
    content: 'x',
    old_string: '',
    new_string: 'x',
    edits: [{ old_string: '', new_string: 'x' }],
  };
  const checked = new Set(TOOLS.filter((name) => tool(root, name, refused) !== null));
  expect(checked).toEqual(new Set(['Bash', 'PowerShell', 'Monitor', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']));
  expect(names(MATCHER)).toEqual(checked);
  expect(names(preToolUseEntry('npx --no-install openintend').matcher)).toEqual(checked);

  // This repository's settings: the entry that runs Intent Verification Kit's tool-call hook names them all.
  const settings = JSON.parse(readFileSync(join(REPO, SETTINGS), 'utf8'));
  const ours = settings.hooks.PreToolUse.filter((entry: { hooks: Array<{ command: string }> }) =>
    entry.hooks.some((h) => / hook claude-code pre-tool-use$/.test(h.command)),
  );
  expect(ours).toHaveLength(1);
  expect(names(ours[0].matcher)).toEqual(checked);
});

const DIR = 'ivk/changes/demo';
const CHANGE = `${DIR}/change.yaml`;
const APPROVAL = 'approvals:\n  - seq: 1\n    step: intent\n    by: human\n    at: 2026-12-08T10:00:00.000Z\n    digest: abc\n';

test('change.yaml: approvals and reviews written by hand are refused, before any approval', () => {
  const root = project(flow2Files('demo'));
  const file = join(root, CHANGE);
  const text = readFileSync(file, 'utf8');
  const refusals = [
    tool(root, 'Edit', { file_path: file, old_string: 'risk: standard\n', new_string: `risk: standard\n${APPROVAL}` }),
    tool(root, 'MultiEdit', { file_path: file, edits: [{ old_string: 'flow: 2\n', new_string: 'flow: 2\napprovals: [ { seq: 1, step: intent } ]\n' }] }),
    tool(root, 'Write', { file_path: file, content: `${text}${APPROVAL}` }),
    tool(root, 'Write', { file_path: file, content: `${text}reviews:\n  - seq: 1\n    decision: accept\n` }),
    tool(root, 'Write', { file_path: join(root, 'ivk/changes/other/change.yaml'), content: `id: other\nflow: 2\n${APPROVAL}` }),
    tool(root, 'Write', { file_path: file, content: `${text}"approvals": [ {seq: 1} ` }),
    tool(root, 'NotebookEdit', { notebook_path: file, new_source: APPROVAL }),
  ];
  for (const [i, refusal] of refusals.entries()) {
    // The project has neither AGENTS.md nor CLAUDE.md: the refusal names no file that is not there (first-run).
    expect(refusal, `call ${i}`).toMatch(/Refused by Rule 1 in the rules that "ivk init" writes into AGENTS\.md/);
    expect(refusal, `call ${i}`).toMatch(/approvals or reviews/);
  }
  expect(tool(root, 'Edit', { file_path: file, old_string: 'risk: standard', new_string: 'risk: high' })).toBeNull();
  expect(tool(root, 'Write', { file_path: join(root, 'ivk/changes/new/change.yaml'), content: 'id: new\nflow: 2\n' })).toBeNull();
  expect(tool(root, 'Write', { file_path: join(root, 'ivk/changes/new/change.yaml'), content: 'id: new\napprovals: []\n' })).toBeNull();
});
