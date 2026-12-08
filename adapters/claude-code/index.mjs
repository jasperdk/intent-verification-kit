// @ts-check
// The Claude Code adapter of OpenIntend's hooks.
//
// It ships in the package beside dist/, outside src/: everything that names Claude Code
// lives here, so the product under src/ stays the same whatever the harness. The CLI
// loads it by name for `openintend hook claude-code <event>` and for `openintend hooks
// install`/`status` (src/hooks/harness.ts describes what it provides). It translates
// Claude Code's hook input and output to the harness-neutral rules, and writes and reads
// its hooks in `.claude/settings.json`.
//
// PreToolUse: exit 2 blocks the call and shows stderr to the agent. Stop: exit 2 keeps
// the agent working and shows it stderr.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, resolve } from 'node:path';
import { checkCommand, checkWrite, isHookConfig } from '../../dist/hooks/rules.js';

export const name = 'claude-code';
export const SETTINGS = '.claude/settings.json';
export const LOCAL_SETTINGS = '.claude/settings.local.json';
export const MATCHER = 'Bash|Edit|Write|MultiEdit|NotebookEdit';
export const files = [SETTINGS, LOCAL_SETTINGS];
export const dirs = ['.claude'];

/** Claude Code reads the project's rules from CLAUDE.md; refusals name it. */
const RULES = { rules: 'CLAUDE.md' };
const PRE_TOOL_USE = 'claude-code pre-tool-use';
const STOP = 'claude-code stop';
const PRE_TOOL_USE_TAIL = 'hook claude-code pre-tool-use';
const STOP_TAIL = 'hook claude-code stop';

/** @typedef {Record<string, unknown>} Json */
/** @typedef {{ exitCode: 0 | 1 | 2, stdout: string, stderr: string }} CommandResult */

/** @param {unknown} value @returns {value is Json} */
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** @param {unknown} a @param {unknown} b */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// --- The hook input ---------------------------------------------------------------

/**
 * The text one replacement leaves; the text unchanged when the old text is not there
 * (the edit fails).
 * @param {string} text
 * @param {{ old_string?: unknown, new_string?: unknown, replace_all?: unknown }} edit
 */
function replace(text, edit) {
  const from = typeof edit.old_string === 'string' ? edit.old_string : '';
  const to = typeof edit.new_string === 'string' ? edit.new_string : '';
  if (from === '') return text === '' ? to : text;
  if (!text.includes(from)) return text;
  return edit.replace_all === true ? text.split(from).join(to) : text.replace(from, () => to);
}

/**
 * What an Edit, MultiEdit or Write call would leave in its file; undefined when it
 * cannot be told.
 * @param {string} tool @param {Json} args @param {string} abs
 * @returns {string | undefined}
 */
function after(tool, args, abs) {
  if (tool === 'Write') return typeof args.content === 'string' ? args.content : undefined;
  const now = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  if (tool === 'Edit') return replace(now, args);
  if (tool === 'MultiEdit' && Array.isArray(args.edits)) {
    return args.edits.reduce((text, edit) => replace(text, isObject(edit) ? edit : {}), now);
  }
  return undefined;
}

/**
 * Check one PreToolUse call against the rules.
 * @param {{ tool_name?: string, tool_input?: Json, cwd?: string }} input
 * @param {string} root the project folder
 * @returns {string | null} the refusal, or null to let the call through
 */
export function check(input, root) {
  const tool = input?.tool_name;
  const args = input?.tool_input ?? {};
  if (tool === 'Bash' && typeof args.command === 'string') return checkCommand(args.command, RULES);
  if (tool && ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const file = args.file_path ?? args.notebook_path;
    if (typeof file !== 'string') return null;
    const abs = isAbsolute(file) ? file : resolve(root, file);
    // Only a file that wires a hook is compared by what the call leaves in it.
    return checkWrite(root, file, isHookConfig(root, file) ? after(tool, args, abs) : undefined, RULES);
  }
  return null;
}

/** @param {string} text */
function parse(text) {
  try {
    const value = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

/** The project folder Claude Code means: its environment, the input's cwd, or the process's. */
/** @param {Json} input @param {NodeJS.ProcessEnv} env @param {string} cwd */
const projectDir = (input, env, cwd) => env.CLAUDE_PROJECT_DIR || (typeof input.cwd === 'string' ? input.cwd : '') || cwd;

/**
 * PreToolUse: exit 2 with the refusal, or 0. Input it cannot read lets the call through.
 * @param {string} text @param {NodeJS.ProcessEnv} env @param {string} cwd
 * @returns {CommandResult}
 */
function preToolUse(text, env, cwd) {
  const input = parse(text);
  if (input === null) return { exitCode: 0, stdout: '', stderr: '' };
  const refusal = check(input, projectDir(input, env, cwd));
  return refusal === null ? { exitCode: 0, stdout: '', stderr: '' } : { exitCode: 2, stdout: '', stderr: refusal };
}

/**
 * Stop: without OPENINTEND_CHANGE the agent may stop. Otherwise `openintend loop`
 * answers: its continue (exit 1) becomes exit 2 with its line, which keeps the agent
 * working; a stop, or no answer, lets it stop.
 * @param {string} text @param {NodeJS.ProcessEnv} env @param {string} cwd
 * @returns {CommandResult}
 */
function stop(text, env, cwd) {
  const change = env.OPENINTEND_CHANGE;
  if (!change) return { exitCode: 0, stdout: '', stderr: '' };
  // Loaded only here: a PreToolUse call runs before every tool call and needs none of it.
  /** @type {{ runLoop: (opts: { cwd: string, change: string }) => CommandResult }} */
  const { runLoop } = createRequire(import.meta.url)('../../dist/commands/loop.js');
  const r = runLoop({ cwd: projectDir(parse(text) ?? {}, env, cwd), change });
  if (r.exitCode === 1) return { exitCode: 2, stdout: '', stderr: r.stderr || r.stdout };
  return { exitCode: 0, stdout: r.stdout, stderr: r.exitCode === 2 ? r.stderr : '' };
}

export const events = { 'pre-tool-use': preToolUse, stop };

// --- The settings ----------------------------------------------------------------

/** The PreToolUse entry install writes. @param {string} prefix @returns {Json} */
export function preToolUseEntry(prefix) {
  return { matcher: MATCHER, hooks: [{ type: 'command', command: `${prefix} ${PRE_TOOL_USE_TAIL}`, timeout: 10 }] };
}

/** The Stop entry install writes. @param {string} prefix @returns {Json} */
export function stopEntry(prefix) {
  return { hooks: [{ type: 'command', command: `${prefix} ${STOP_TAIL}` }] };
}

/** @param {unknown} command @param {string} tail */
function prefixOf(command, tail) {
  if (typeof command !== 'string') return null;
  const text = command.trim();
  return text.endsWith(` ${tail}`) ? text.slice(0, -(tail.length + 1)) : null;
}

/** The settings as an object, or null when missing or not a JSON object. @param {string | null | undefined} text */
function parseSettings(text) {
  return text == null ? null : parse(text);
}

/**
 * OpenIntend's entry under an event: where it is, and its command prefix.
 * @param {Json | null} settings @param {'PreToolUse' | 'Stop'} event @param {string} tail
 */
function findEntry(settings, event, tail) {
  const hooks = settings?.hooks;
  const entries = isObject(hooks) ? hooks[event] : undefined;
  if (!Array.isArray(entries)) return null;
  for (const [index, entry] of entries.entries()) {
    const list = isObject(entry) ? entry.hooks : undefined;
    if (!Array.isArray(list)) continue;
    for (const hook of list) {
      const prefix = isObject(hook) ? prefixOf(hook.command, tail) : null;
      if (prefix !== null) return { index, entry, prefix };
    }
  }
  return null;
}

/** @param {Json | null} settings */
const disabled = (settings) => settings?.disableAllHooks === true;

/**
 * Its two hooks as the settings files hold them.
 * @param {Record<string, string | null>} texts
 */
export function seen(texts) {
  const settings = parseSettings(texts[SETTINGS]);
  const off = disabled(settings) || disabled(parseSettings(texts[LOCAL_SETTINGS]));
  /** @param {string} id @param {'PreToolUse' | 'Stop'} event @param {string} tail @param {(prefix: string) => Json} make */
  const one = (id, event, tail, make) => {
    const found = findEntry(settings, event, tail);
    const text = JSON.stringify({ entry: found?.entry ?? null, off });
    const prefix = found?.prefix ?? null;
    /** @type {'current' | 'out of date' | 'missing' | 'disabled'} */
    const state = found === null ? 'missing' : off ? 'disabled' : same(found.entry, make(found.prefix)) ? 'current' : 'out of date';
    return { id, file: SETTINGS, state, text, prefix };
  };
  return [one(PRE_TOOL_USE, 'PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry), one(STOP, 'Stop', STOP_TAIL, stopEntry)];
}

/**
 * Its two entries merged into `.claude/settings.json`: every key and entry it did not
 * write is kept in order; its own entry, when out of date, is replaced where it is.
 * @param {Record<string, string | null>} texts
 * @param {{ command?: string, defaultCommand: string }} opts
 */
export function install(texts, opts) {
  /** @type {Record<string, string>} */
  const writes = {};
  /** @type {Array<{ id: string, file: string, action: 'added' | 'updated' | 'unchanged', detail?: string }>} */
  const lines = [];
  /** @type {string[]} */
  const notes = [];
  /** @type {string[]} */
  const refused = [];
  const text = texts[SETTINGS] ?? null;
  const settings = text === null ? {} : parseSettings(text);
  if (settings === null) {
    refused.push(`${SETTINGS}: not a JSON object; left unchanged. Fix it, then run "openintend hooks install" again.`);
    return { writes, lines, notes, refused };
  }
  if (settings.hooks !== undefined && !isObject(settings.hooks)) {
    refused.push(`${SETTINGS}: "hooks" is not an object; left unchanged.`);
    return { writes, lines, notes, refused };
  }
  const hooks = isObject(settings.hooks) ? settings.hooks : {};
  let changed = false;
  /** @param {string} id @param {'PreToolUse' | 'Stop'} event @param {string} tail @param {(prefix: string) => Json} make */
  const place = (id, event, tail, make) => {
    const found = findEntry(settings, event, tail);
    const entry = make(opts.command ?? found?.prefix ?? opts.defaultCommand);
    if (found !== null && same(found.entry, entry)) {
      lines.push({ id, file: SETTINGS, action: 'unchanged' });
      return;
    }
    const list = Array.isArray(hooks[event]) ? [...hooks[event]] : [];
    if (found === null) list.push(entry);
    else list[found.index] = entry;
    hooks[event] = list;
    settings.hooks = hooks;
    changed = true;
    lines.push({ id, file: SETTINGS, action: found === null ? 'added' : 'updated', detail: JSON.stringify(entry) });
  };
  place(PRE_TOOL_USE, 'PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry);
  place(STOP, 'Stop', STOP_TAIL, stopEntry);
  if (seen(texts)[0].state === 'disabled') {
    notes.push(`${SETTINGS}: note: hooks are turned off by "disableAllHooks"; install does not change that setting`);
  }
  if (changed) writes[SETTINGS] = `${JSON.stringify(settings, null, 2)}\n`;
  return { writes, lines, notes, refused };
}
