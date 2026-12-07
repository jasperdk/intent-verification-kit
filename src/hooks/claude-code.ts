import { existsSync, readFileSync } from 'node:fs';
import { basename, isAbsolute, resolve } from 'node:path';
import { runLoop } from '../commands/loop.js';
import type { CommandResult } from '../project.js';
import { checkCommand, checkWrite } from './rules.js';

/**
 * The Claude Code adapter: translates a hook input to the harness-neutral rules and
 * the rules' answer to Claude Code's exit codes. `PreToolUse`: exit `2` blocks the
 * call and shows stderr to the agent. `Stop`: exit `2` keeps the agent working and
 * shows it stderr. Another harness gets its own adapter beside this one.
 */

export interface ClaudeInput {
  tool_name?: string;
  tool_input?: Record<string, unknown>;
  cwd?: string;
}

/** Claude Code reads the project's rules from CLAUDE.md; refusals name it. */
const RULES = { rules: 'CLAUDE.md' };

const HOOK_FILE_NAMES = ['settings.json', 'settings.local.json', 'openintend-guard.yml', 'pre-push'];

interface Replacement {
  old_string?: unknown;
  new_string?: unknown;
  replace_all?: unknown;
}

/** The text one replacement leaves; the text unchanged when the old text is not there (the edit fails). */
function replace(text: string, edit: Replacement): string {
  const from = typeof edit.old_string === 'string' ? edit.old_string : '';
  const to = typeof edit.new_string === 'string' ? edit.new_string : '';
  if (from === '') return text === '' ? to : text;
  if (!text.includes(from)) return text;
  return edit.replace_all === true ? text.split(from).join(to) : text.replace(from, () => to);
}

/** What an `Edit`, `MultiEdit` or `Write` call would leave in its file; undefined when it cannot be told. */
function after(tool: string, args: Record<string, unknown>, abs: string): string | undefined {
  if (tool === 'Write') return typeof args.content === 'string' ? args.content : undefined;
  const now = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  if (tool === 'Edit') return replace(now, args);
  if (tool === 'MultiEdit' && Array.isArray(args.edits)) {
    return (args.edits as Replacement[]).reduce((text, edit) => replace(text, edit ?? {}), now);
  }
  return undefined;
}

/**
 * Check one PreToolUse call.
 * @param root the project folder
 * @returns the refusal, or null to let the call through
 */
export function check(input: ClaudeInput, root: string): string | null {
  const tool = input?.tool_name;
  const args = input?.tool_input ?? {};
  if (tool === 'Bash' && typeof args.command === 'string') return checkCommand(args.command, RULES);
  if (tool && ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const file = args.file_path ?? args.notebook_path;
    if (typeof file !== 'string') return null;
    const abs = isAbsolute(file) ? file : resolve(root, file);
    // Only a file that can wire a hook is compared by what the call leaves in it.
    const hookFile = HOOK_FILE_NAMES.includes(basename(abs));
    return checkWrite(root, file, hookFile ? after(tool, args, abs) : undefined, RULES);
  }
  return null;
}

/** The project folder Claude Code means: its environment, the input's cwd, or the process's. */
function projectDir(input: ClaudeInput, env: NodeJS.ProcessEnv, cwd: string): string {
  return env.CLAUDE_PROJECT_DIR || input.cwd || cwd;
}

function parse(text: string): ClaudeInput | null {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null ? (value as ClaudeInput) : null;
  } catch {
    return null;
  }
}

/** `PreToolUse`: exit 2 with the refusal, or 0. Input it cannot read lets the call through. */
export function preToolUse(text: string, env: NodeJS.ProcessEnv, cwd: string): CommandResult {
  const input = parse(text);
  if (input === null) return { exitCode: 0, stdout: '', stderr: '' };
  const refusal = check(input, projectDir(input, env, cwd));
  return refusal === null ? { exitCode: 0, stdout: '', stderr: '' } : { exitCode: 2, stdout: '', stderr: refusal };
}

/**
 * `Stop`: without `OPENINTEND_CHANGE` the agent may stop. Otherwise `openintend loop`
 * answers: its continue (exit 1) becomes exit 2 with its line, which keeps the agent
 * working; a stop, or no answer, lets it stop.
 */
export function stop(text: string, env: NodeJS.ProcessEnv, cwd: string): CommandResult {
  const change = env.OPENINTEND_CHANGE;
  if (!change) return { exitCode: 0, stdout: '', stderr: '' };
  const input = parse(text) ?? {};
  const r = runLoop({ cwd: projectDir(input, env, cwd), change });
  if (r.exitCode === 1) return { exitCode: 2, stdout: '', stderr: r.stderr || r.stdout };
  return { exitCode: 0, stdout: r.stdout, stderr: r.exitCode === 2 ? r.stderr : '' };
}
