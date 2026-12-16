import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { check as claudeCheck } from '../../adapters/claude-code/index.mjs';
import { codex } from './adapter.js';
import { BLOCK_BEGIN, BLOCK_END } from '../../src/process-rules.js';
import { installHooks } from '../../src/hooks/installed.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';

/** A project config that chooses both harnesses (harness-choice). */
export const BOTH = 'version: 1\ndefault_risk: standard\nharnesses:\n  - claude-code\n  - codex\n';
/** A project config that chooses Codex only. */
export const CODEX_ONLY = 'version: 1\ndefault_risk: standard\nharnesses:\n  - codex\n';

export const AGENTS = `# Agents\n\n${BLOCK_BEGIN}\nThe rules.\n${BLOCK_END}\n`;

/** A project choosing both harnesses, its AGENTS.md holding the rules block, with the hooks installed and change `demo` approved. */
export function approvedProject(config = BOTH): string {
  const root = project({ ...flow2Files('demo'), ...flow2Files('open'), 'AGENTS.md': AGENTS, 'src/a.ts': 'export const a = 1;\n' }, config);
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  return root;
}

export const read = (root: string, path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '');

const lines = (text: string) => (text === '' ? [] : text.replace(/\n$/, '').split('\n'));

/** A patch that adds a file. */
export const addPatch = (path: string, text: string) =>
  ['*** Begin Patch', `*** Add File: ${path}`, ...lines(text).map((l) => `+${l}`), '*** End Patch'].join('\n');

/** A patch that deletes a file. */
export const deletePatch = (path: string) => ['*** Begin Patch', `*** Delete File: ${path}`, '*** End Patch'].join('\n');

/** A patch that replaces a file's whole text in one hunk. */
export const updatePatch = (path: string, before: string, after: string) =>
  ['*** Begin Patch', `*** Update File: ${path}`, '@@', ...lines(before).map((l) => `-${l}`), ...lines(after).map((l) => `+${l}`), '*** End Patch'].join(
    '\n',
  );

/** Codex's answer to a shell command. */
export const codexBash = (root: string, command: string, cwd = root) =>
  codex.check({ hook_event_name: 'PreToolUse', cwd, tool_name: 'Bash', tool_input: { command } }, root);

/** Codex's answer to a patch. */
export const codexPatch = (root: string, patch: string, cwd = root) =>
  codex.check({ hook_event_name: 'PreToolUse', cwd, tool_name: 'apply_patch', tool_input: { command: patch } }, root);

/** The pre-tool-use event as the CLI runs it, in folder `cwd`, with this environment. */
export const codexEvent = (env: NodeJS.ProcessEnv, cwd: string, tool_name: string, command: string) =>
  codex.events['pre-tool-use'](JSON.stringify({ hook_event_name: 'PreToolUse', cwd, tool_name, tool_input: { command } }), env, cwd);

/** Claude Code's answer to a shell command. */
export const claudeBash = (root: string, command: string) => claudeCheck({ tool_name: 'Bash', tool_input: { command } }, root);

/** Claude Code's answer to writing a file with this text. */
export const claudeWrite = (root: string, path: string, content: string) =>
  claudeCheck({ tool_name: 'Write', tool_input: { file_path: join(root, path), content } }, root);

export function mkdir(root: string, path: string): string {
  mkdirSync(join(root, path), { recursive: true });
  return join(root, path);
}

export { write };
