import { expect, test } from 'vitest';
// @ts-expect-error plain JavaScript, run by Claude Code without a build
import { check } from '../scripts/claude-hook.mjs';
import {
  AGENT_COMMANDS,
  APPROVED_FILES,
  BLOCK_BEGIN,
  BLOCK_END,
  commandsNamed,
  instructionsBlock,
  NEVER_EDITED,
  OWNER_COMMANDS,
} from '../src/agent-instructions.js';
import { buildProgram } from '../src/cli.js';
import { ARTEFACTS, instructionsFor } from '../src/templates.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, project } from './helpers/project.js';

const block = instructionsBlock();
/** The block as one line of text, so a phrase is found across a line break. */
const flat = block.replace(/\s+/g, ' ');

test('the block states the process rules and the gate check', () => {
  expect(flat).toMatch(/Never record an approval, an acceptance or a verdict/);
  expect(flat).toMatch(/Never edit the approved files of an open change/);
  for (const file of APPROVED_FILES) expect(block).toContain(file);
  expect(flat).toMatch(/Check the gate before implementing/);
  expect(block).toContain('`openintend gate <change> intent`');
  expect(flat).toMatch(/must exit `0`/);
  expect(flat).toMatch(/Never edit by hand/);
  for (const { path } of NEVER_EDITED) expect(block).toContain(`\`${path}\``);
  expect(NEVER_EDITED.map((entry) => entry.path)).toEqual([
    'openintend/ledger.jsonl',
    'openintend/intents/**',
    'openintend/changes/archive/**',
    'openintend/changes/<id>/loop.yaml',
  ]);
});

test("the block names the agent's commands, the owner's commands and the instructions command", () => {
  expect(AGENT_COMMANDS.map((entry) => entry.command)).toEqual(
    expect.arrayContaining(['gate', 'validate', 'verify', 'loop', 'block', 'archive']),
  );
  for (const { usage } of AGENT_COMMANDS) expect(block).toContain(`\`${usage}\``);
  expect(OWNER_COMMANDS.map((entry) => entry.command)).toEqual(['approve', 'accept', 'verdict']);
  for (const { usage } of OWNER_COMMANDS) expect(block).toContain(`\`${usage}\``);
  expect(flat).toMatch(/are the owner's/);
  expect(block).toContain('`openintend instructions <artefact>`');
  for (const artefact of ARTEFACTS) expect(block).toContain(`\`${artefact}\``);
});

test('the block names no person and nothing specific to this repository', () => {
  for (const word of ['CLAUDE.md', 'Simplicitdk', 'Jasper', 'scripts/', 'bin/openintend', 'npm ', 'owner-step', 'claude', 'Claude']) {
    expect(block).not.toContain(word);
  }
  // Every path it names is under openintend/ or is AGENTS.md.
  const paths = [...block.matchAll(/`([^` ]+\/[^` ]*)`/g)].map((m) => m[1]);
  expect(paths.filter((path) => !path.startsWith('openintend/') && !/^(intents|specs)\//.test(path))).toEqual([]);
});

test("the block is marked as OpenIntend's and says what checks the rules", () => {
  const lines = block.split('\n');
  expect(lines[0]).toBe(BLOCK_BEGIN);
  expect(lines.at(-1)).toBe(BLOCK_END);
  expect(BLOCK_BEGIN).toMatch(/OPENINTEND/);
  expect(lines.filter((line) => line === BLOCK_BEGIN || line === BLOCK_END)).toHaveLength(2);
  expect(lines[1]).toBe('## OpenIntend');
  expect(flat).toMatch(/written by `openintend init`/);
  expect(flat).toMatch(/bind only an agent that cooperates/);
  expect(flat).toMatch(/hooks and the CI guard/);
});

test('every command the block names is a command of the CLI', () => {
  const registered = buildProgram().commands.map((command) => command.name());
  const named = commandsNamed(block);
  expect(named.length).toBeGreaterThan(8);
  expect(named.filter((name) => !registered.includes(name))).toEqual([]);
  // The lookup finds a command that does not exist, so the line above can fail.
  expect(commandsNamed(`${block}\nRun \`openintend frobnicate <change>\`.`).filter((name) => !registered.includes(name))).toEqual([
    'frobnicate',
  ]);
  expect(commandsNamed('run "openintend loop <change>" and openintend verify')).toEqual(['loop', 'verify']);
});

test('the block holds the loop rules and artefacts that instructions prints', () => {
  const loop = instructionsFor('loop');
  for (const rule of loop.rules) expect(block).toContain(rule);
  expect(block).toContain(ARTEFACTS.map((artefact) => `\`${artefact}\``).join(', '));
});

test('the hook refuses every owner command and every protected path the block names', () => {
  const root = project(flow2Files('demo'));
  approveIntentAs(root, 'demo');
  for (const { usage } of OWNER_COMMANDS) {
    const command = usage.replace('<change>', 'demo');
    expect(check({ tool_name: 'Bash', tool_input: { command } }, root), command).toMatch(/^Refused by Rule 1/);
  }
  const concrete = (path: string) => `${root}/${path.replace('<id>', 'demo').replace('**', 'cap/intent.md')}`;
  for (const { path } of NEVER_EDITED) {
    expect(check({ tool_name: 'Edit', tool_input: { file_path: concrete(path) } }, root), path).toMatch(/^Refused by Rule 4/);
  }
  for (const path of APPROVED_FILES) {
    expect(check({ tool_name: 'Write', tool_input: { file_path: concrete(path) } }, root), path).toMatch(/^Refused by Rule 2/);
  }
  // What the block leaves to the agent passes.
  expect(check({ tool_name: 'Write', tool_input: { file_path: `${root}/openintend/changes/demo/specs/cap/spec.md` } }, root)).toBeNull();
  for (const { usage } of AGENT_COMMANDS) {
    expect(check({ tool_name: 'Bash', tool_input: { command: usage.replace('<change>', 'demo') } }, root), usage).toBeNull();
  }
});
