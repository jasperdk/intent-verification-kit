// @ts-check
// The Codex adapter of Intent Verification Kit's hooks.
//
// It ships in the package beside dist/, outside src/: everything that names Codex lives
// here, so the product under src/ stays the same whatever the harness. It translates
// Codex's hook input and output to the harness-neutral rules, and writes and reads its
// hooks in `.codex/hooks.json`; it holds no rule.
//
// Written against Codex CLI 0.177 (its hooks and skills pages, read 2026-12-15).
// PreToolUse: exit 2 blocks the call and gives stderr to the agent. A shell command is
// `Bash` (unified exec too) and a file edit is `apply_patch`; both carry their text in
// `tool_input.command`. Codex lets a call run when a hook fails any other way, so this
// hook fails closed where it can: input it cannot read, or a failure while it decides, is
// exit 2 too. Stop: exit 2 keeps the agent working, with stderr as its next prompt; plain
// stdout on exit 0 is invalid for Stop, so the hook prints none.
//
// Codex names no project folder. The entries `hooks install` writes find it themselves (a
// POSIX `sh -c` wrapper walks up to the nearest folder that holds `ivk/` and
// `.codex/hooks.json`) and hand it to the hook in IVK_PROJECT_DIR; whenever they cannot find
// it or start the hook they exit 2, so "not found" is never "allowed". The hook judges every
// path against that folder and refuses without it.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, join, resolve } from 'node:path';
import { checkCommand, checkWrite, needsText } from '../../dist/hooks/rules.js';
import { commandWords, SHELLS, simpleCommands } from '../../dist/hooks/shell.js';
import { failedWhileChecking, HOOK_FAILED, unreadable } from '../../dist/hooks/answers.js';
import { heldStop, holdOf } from '../../dist/hooks/intact.js';
import { PROJECT_FOLDER } from '../../dist/project.js';
import { BLOCK_BEGIN_MARK } from '../../dist/process-rules.js';
import { agentsSkill } from '../agents-skill.mjs';
import { EARLIER_LAUNCHER_COMMAND, LAUNCHER, LAUNCHER_FILE } from './launcher.mjs';
import { applyHunks, parsePatch, shellPatch } from './patch.mjs';
import { readHooks } from './toml.mjs';

export { LAUNCHER_FILE };
export const name = 'codex';
/** Where Codex reads a project's hooks. */
export const HOOKS = '.codex/hooks.json';
/** Codex's project settings, whose `[features] hooks = false` turns hooks off. Read, never written. */
export const CONFIG = '.codex/config.toml';
export const SHELL_TOOL = 'Bash';
export const PATCH_TOOL = 'apply_patch';
/** The PreToolUse matcher, a regular expression on the tool name: every tool the hook has rules for, and only those. */
export const MATCHER = `^(${SHELL_TOOL}|${PATCH_TOOL})$`;
/** Seconds. Codex lets a call run when its hook times out, so the limit is generous. */
export const TIMEOUT = 30;
export const files = [HOOKS, CONFIG, LAUNCHER_FILE];
export const dirs = ['.codex'];

const CONFIG_PATH = /(?:^|\/)\.codex\/config\.toml$/i;
const BELOW_PATH = /(?:^|\/)\.codex\/(?:hooks\.json|ivk-hook\.mjs)$/i;
/**
 * The files Codex reads in any folder of the project that can turn its hooks off or wire
 * hooks of their own: Codex reads the `.codex/` folder of each folder between the project and
 * the folder a session starts in. The hooks and the guard read and protect them wherever they are.
 * @param {string} path a project path
 */
export const owns = (path) => CONFIG_PATH.test(path) || BELOW_PATH.test(path);

const PRE_TOOL_USE = 'codex pre-tool-use';
const STOP = 'codex stop';
const PRE_TOOL_USE_TAIL = 'hook codex pre-tool-use';
const STOP_TAIL = 'hook codex stop';

/** What install says whenever a hook Codex runs changes: Codex skips it until it is trusted. */
export const TRUST_NOTE =
  `${HOOKS}: note: Codex skips a new or changed hook until you trust it. Start Codex in this project, ` +
  'run /hooks, and review and trust "codex pre-tool-use" and "codex stop"; until then only the pre-push hook and ' +
  'the CI guard check a Codex agent.';

/** What `hooks status` adds for Codex. */
export const statusNotes = [
  `${HOOKS}: note: hooks status cannot see whether Codex trusts these hooks; Codex skips one nobody trusted. ` +
    'Check with /hooks in Codex.',
];

/** @typedef {Record<string, unknown>} Json */
/** @typedef {{ exitCode: 0 | 1 | 2, stdout: string, stderr: string }} CommandResult */

/** @param {unknown} value @returns {value is Json} */
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** @param {unknown} a @param {unknown} b */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** @param {string | null | undefined} text @returns {Json | null} */
function parse(text) {
  if (text == null) return null;
  try {
    const value = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

// --- Skills -----------------------------------------------------------------------

/**
 * Codex reads project skills from `.agents/skills/<name>/SKILL.md`, shared with other
 * harnesses that read the same folder.
 * @param {{ name: string, description: string, body: string }} skill @param {string} mark
 */
export function skillFile(skill, mark) {
  return agentsSkill(skill, mark);
}

// --- The hook input ---------------------------------------------------------------

/**
 * Why a folder handed to the hook is not its project folder, or null when it is: an absolute
 * folder that holds the project folder `ivk/` and a `.codex/hooks.json` with Intent
 * Verification Kit's entries.
 * @param {string | undefined} root
 * @returns {string | null}
 */
function notTheProject(root) {
  if (root === undefined || root === '') return 'it was handed no project folder in IVK_PROJECT_DIR';
  if (!isAbsolute(root)) return `the project folder it was handed, ${root}, is not an absolute path`;
  const folder = join(root, PROJECT_FOLDER);
  if (!existsSync(folder) || !statSync(folder).isDirectory()) return `the folder it was handed, ${root}, holds no ${PROJECT_FOLDER}/ folder`;
  const hooksFile = parse(existsSync(join(root, HOOKS)) && statSync(join(root, HOOKS)).isFile() ? readFileSync(join(root, HOOKS), 'utf8') : null);
  if (findEntry(hooksFile, 'PreToolUse', PRE_TOOL_USE_TAIL) === null) {
    return `the folder it was handed, ${root}, holds no Intent Verification Kit entries in ${HOOKS}`;
  }
  return null;
}

/** Whether a handed folder is a project folder to compare hook files in: absolute, with its ivk/ folder. @param {string | undefined} root */
function aProject(root) {
  if (root === undefined || root === '' || !isAbsolute(root)) return false;
  const folder = join(root, PROJECT_FOLDER);
  return existsSync(folder) && statSync(folder).isDirectory();
}

/** The refusal of a hook without its project folder. @param {string} why */
const NO_PROJECT = (why) =>
  `Refused: Intent Verification Kit's Codex hook cannot use its project folder (${why}), so it cannot tell whether ` +
  `this call keeps the rules. Run "ivk hooks install" in the project: its Codex entries find the folder and hand it to the hook. ${HOOK_FAILED}`;

/**
 * The file a refusal names for the numbered rules: AGENTS.md, which Codex reads, when it
 * holds the block `ivk init` writes; else the block itself.
 * @param {string} root
 */
function rulesOf(root) {
  let text = null;
  try {
    text = readFileSync(resolve(root, 'AGENTS.md'), 'utf8');
  } catch {}
  return { rules: text?.includes(BLOCK_BEGIN_MARK) ? 'AGENTS.md' : 'the rules that "ivk init" writes into AGENTS.md' };
}

/** A file's text now: empty when there is none. @param {string} abs */
function textOf(abs) {
  return existsSync(abs) && statSync(abs).isFile() ? readFileSync(abs, 'utf8') : '';
}

/** A file's text that cannot be told: a hunk of the patch did not fit it. */
const UNKNOWN = Symbol('unknown');

/**
 * Check a patch: every file it touches, with the text it leaves where the rules need it.
 * Codex applies a patch's operations in order, each on what the earlier ones left, so the
 * patch is played through in order: what it has written so far is read before the disk.
 * @param {string} patch @param {string} cwd the session's folder, which the patch's paths are relative to
 * @param {string} root @param {{ rules: string }} rules
 * @returns {string | null}
 */
function checkPatch(patch, cwd, root, rules) {
  const parsed = parsePatch(patch);
  if ('error' in parsed) return unreadable(`the patch cannot be read: ${parsed.error}`);
  const at = (/** @type {string} */ path) => (isAbsolute(path) ? resolve(path) : resolve(cwd, path));
  /** What the patch has left in each file so far: text, null when removed, UNKNOWN when it cannot be told. */
  /** @type {Map<string, string | null | typeof UNKNOWN>} */
  const written = new Map();
  const now = (/** @type {string} */ abs) => (written.has(abs) ? written.get(abs) : textOf(abs));
  /** The text a write leaves, as the rules take it: undefined where they do not need it. */
  const leaves = (/** @type {string} */ abs, /** @type {string | typeof UNKNOWN} */ text) =>
    needsText(root, abs) && text !== UNKNOWN ? text : undefined;
  for (const file of parsed.files) {
    const abs = at(file.path);
    if (file.op === 'add') {
      const text = file.text === null ? UNKNOWN : file.text;
      if (text === UNKNOWN && needsText(root, abs)) return unreadable(`what the patch adds as ${file.path} cannot be told`);
      const refusal = checkWrite(root, abs, leaves(abs, text), rules);
      if (refusal) return refusal;
      written.set(abs, text);
      continue;
    }
    if (file.op === 'delete') {
      const refusal = checkWrite(root, abs, null, rules);
      if (refusal) return refusal;
      written.set(abs, null);
      continue;
    }
    const target = file.moveTo === null ? abs : at(file.moveTo);
    const before = now(abs);
    const applied = before === UNKNOWN ? null : applyHunks(before ?? '', file.hunks);
    /** @type {string | typeof UNKNOWN} */
    const after = applied === null ? UNKNOWN : applied;
    if (after === UNKNOWN && (needsText(root, abs) || needsText(root, target))) {
      return unreadable(`the patch does not fit ${file.path}, so what it leaves there cannot be told`);
    }
    if (file.moveTo !== null) {
      const from = checkWrite(root, abs, null, rules);
      if (from) return from;
      written.set(abs, null);
    }
    const refusal = checkWrite(root, target, leaves(target, after), rules);
    if (refusal) return refusal;
    written.set(target, after);
  }
  return null;
}

/**
 * Check one PreToolUse call against the rules. Input it cannot read for a tool it has
 * rules for is refused, and so is a call without its project folder. Every path is judged
 * against the project folder; the call's `cwd` only resolves a patch's relative paths.
 * @param {{ tool_name?: unknown, tool_input?: unknown, cwd?: unknown, [key: string]: unknown }} input
 * With `intact`, the hook files are compared with the commit the branch shares with the
 * default branch first (hook-shell-spellings): while one reads weaker, only restoring and
 * reading pass.
 * @param {string | undefined} root the project folder the installed entry found (IVK_PROJECT_DIR)
 * @param {{ intact?: boolean }} [opts]
 * @returns {string | null} the refusal, or null to let the call through
 */
export function check(input, root, opts = {}) {
  const tool = input?.tool_name;
  if (typeof tool !== 'string' || tool === '') return unreadable('it names no tool');
  if (tool !== SHELL_TOOL && tool !== PATCH_TOOL) return null;
  const args = input.tool_input;
  if (!isObject(args)) return unreadable(`the ${tool} call has no input`);
  if (typeof args.command !== 'string') return unreadable(`the ${tool} call has no command`);
  // A weakened hook file, .codex/hooks.json among them, holds the call before the folder's entries are looked for.
  const held = opts.intact && aProject(root) ? holdOf(root) : null;
  const why = notTheProject(root);
  if (held === null && (why !== null || root === undefined)) return NO_PROJECT(why ?? 'none');
  if (root === undefined) return NO_PROJECT('none');
  const cwd = typeof input.cwd === 'string' && input.cwd !== '' && isAbsolute(input.cwd) ? input.cwd : root;
  const rules = { ...rulesOf(root), held };
  if (tool === PATCH_TOOL) return checkPatch(args.command, cwd, root, rules);
  // Codex's patch tool run from the shell is judged as the patch it is, or refused where it cannot be.
  const viaShell = shellPatch(args.command, { commands: simpleCommands, program: commandWords, shells: SHELLS });
  if (viaShell !== null) return 'error' in viaShell ? unreadable(viaShell.error) : checkPatch(viaShell.patch, cwd, root, rules);
  // The folder the call starts in words a refusal only (scratch-copies); the rules decide without it.
  const startsIn = typeof input.cwd === 'string' && isAbsolute(input.cwd) ? input.cwd : undefined;
  return checkCommand(args.command, { ...rules, root, startsIn });
}

/**
 * PreToolUse: exit 2 with the refusal, or 0. Input it cannot read, a missing project folder,
 * and a failure while it decides, are refused: the hook's failure is never why a call goes through.
 * @param {string} text @param {NodeJS.ProcessEnv} env
 * @returns {CommandResult}
 */
function preToolUse(text, env) {
  const input = parse(text);
  if (input === null) return { exitCode: 2, stdout: '', stderr: unreadable('it is not a JSON object') };
  let refusal;
  try {
    refusal = check(input, env.IVK_PROJECT_DIR, { intact: true });
  } catch (error) {
    refusal = failedWhileChecking(error);
  }
  return refusal === null ? { exitCode: 0, stdout: '', stderr: '' } : { exitCode: 2, stdout: '', stderr: refusal };
}

/**
 * Stop: while a hook file reads weaker than in the shared commit, the agent keeps working
 * (exit 2) until it is restored. Otherwise, without IVK_CHANGE the agent may stop; with it `ivk loop` answers for the project
 * folder the entry handed over: its continue (exit 1) becomes exit 2 with its line, which
 * Codex gives the agent as its next prompt; a stop, no answer, or no project folder lets it
 * stop, with nothing on stdout.
 * @param {string} _text @param {NodeJS.ProcessEnv} env
 * @returns {CommandResult}
 */
function stop(_text, env) {
  const change = env.IVK_CHANGE;
  const root = env.IVK_PROJECT_DIR;
  // While a hook file reads weaker the agent keeps working, with or without a change (hook-shell-spellings).
  const held = aProject(root) ? holdOf(/** @type {string} */ (root)) : null;
  if (held !== null) return { exitCode: 2, stdout: '', stderr: heldStop(held) };
  if (!change) return { exitCode: 0, stdout: '', stderr: '' };
  const why = notTheProject(root);
  if (why !== null || root === undefined) {
    return {
      exitCode: 0,
      stdout: '',
      stderr: `Intent Verification Kit's Codex stop hook cannot use its project folder (${why ?? 'none'}), so the agent may stop. Run "ivk hooks install" in the project.`,
    };
  }
  // Loaded only here: a PreToolUse call runs before every tool call and needs none of it.
  /** @type {{ runLoop: (opts: { cwd: string, change: string }) => CommandResult }} */
  const { runLoop } = createRequire(import.meta.url)('../../dist/commands/loop.js');
  const r = runLoop({ cwd: root, change });
  if (r.exitCode === 1) return { exitCode: 2, stdout: '', stderr: r.stderr || r.stdout };
  return { exitCode: 0, stdout: '', stderr: r.exitCode === 2 ? r.stderr : '' };
}

export const events = { 'pre-tool-use': preToolUse, stop };

// --- The hooks file ---------------------------------------------------------------

/** What the entry runs by default: the project's launcher, in the folder the entry found. */
const LAUNCHER_RUN = 'node "$d/.codex/ivk-hook.mjs"';

/** What an entry says when it cannot find the project folder or start the hook. Plain words only: it stands in double quotes in a shell script. */
const ENTRY_FAILED =
  'Refused: the Codex hook of Intent Verification Kit cannot find its project folder or cannot start, so it cannot check this call: ' +
  'the hook is failing, not a rule. Run ivk hooks install in the project, and check the hook with ivk hooks status.';
const STOP_FAILED =
  'The Codex stop hook of Intent Verification Kit cannot find its project folder or cannot start, so the agent may stop. ' +
  'Run ivk hooks install in the project.';

/** A text in single quotes for the shell. @param {string} text */
const quoted = (text) => `'${text.replaceAll("'", "'\\''")}'`;

/**
 * The script an entry runs with `sh -c`, POSIX only and with no program but the one it starts:
 * walk up from the folder Codex runs it in to the nearest folder that holds `ivk/` and
 * `.codex/hooks.json`, hand it to the hook in IVK_PROJECT_DIR, and run the launcher (or the
 * `--command` prefix) with the hook's words. The pre-tool-use entry exits 2 whenever it finds
 * no folder or launcher, or the hook ends with any code but 0 or 2; the stop entry exits 0
 * then, and keeps 2 (the agent keeps working).
 * @param {string | null} command the `--command` prefix, or null for the launcher
 * @param {boolean} pre whether it is the pre-tool-use entry
 */
function entryScript(command, pre) {
  const [code, message] = pre ? ['2', ENTRY_FAILED] : ['0', STOP_FAILED];
  const failed = `{ echo "${message}" >&2; exit ${code}; }`;
  const walk =
    `d=$PWD; while [ ! -d "$d/${PROJECT_FOLDER}" ] || [ ! -f "$d/${HOOKS}" ]; do ` +
    `if [ -z "$d" ] || [ "$d" = / ]; then ${failed}; fi; d=\${d%/*}; [ -n "$d" ] || d=/; done; `;
  const launcher = command === null ? `[ -f "$d/${LAUNCHER_FILE}" ] || ${failed}; ` : '';
  const run = `IVK_PROJECT_DIR="$d" ${command ?? LAUNCHER_RUN} "$@"; s=$?; `;
  const end = pre
    ? `[ "$s" = 0 ] || [ "$s" = 2 ] || ${failed}; exit "$s"`
    : `[ "$s" = 2 ] && exit 2; [ "$s" = 0 ] || echo "${message}" >&2; exit 0`;
  return walk + launcher + run + end;
}

/** An entry's command before the hook's last words: the wrapper, with `ivk` as the script's `$0`. @param {string | null} command @param {boolean} pre */
const wrapper = (command, pre) => `sh -c ${quoted(entryScript(command, pre))} ivk`;

/**
 * What an installed entry's command before the hook's words is: the wrapper of this version
 * (`command` null for the launcher), or an earlier form (a plain prefix).
 * @param {string} prefix @param {boolean} pre
 * @returns {{ wrapped: true, command: string | null } | { wrapped: false }}
 */
function formOf(prefix, pre) {
  if (prefix === wrapper(null, pre)) return { wrapped: true, command: null };
  const [head, tail] = wrapper('\u0000', pre).split('\u0000');
  if (prefix.startsWith(head) && prefix.endsWith(tail) && prefix.length > head.length + tail.length) {
    const command = prefix.slice(head.length, prefix.length - tail.length).replaceAll("'\\''", "'");
    if (wrapper(command, pre) === prefix) return { wrapped: true, command };
  }
  return { wrapped: false };
}

/**
 * How an entry runs the CLI, as `hooks status` and the guard compare it: the launcher or the
 * `--command` prefix inside the wrapper. An earlier form keeps its own prefix, and what install
 * writes in its place is its upgrade.
 * @param {string} prefix @param {boolean} pre
 * @returns {{ prefix: string, command: string | null, earlier: boolean, upgrade?: string }}
 */
function runsBy(prefix, pre) {
  const form = formOf(prefix, pre);
  if (form.wrapped) return { prefix: form.command ?? LAUNCHER_RUN, command: form.command, earlier: false };
  const command = prefix === EARLIER_LAUNCHER_COMMAND ? null : prefix;
  return { prefix, command, earlier: true, upgrade: command ?? LAUNCHER_RUN };
}

/** The PreToolUse entry install writes. @param {string | null} command the `--command` prefix, or null for the launcher @returns {Json} */
export function preToolUseEntry(command) {
  return { matcher: MATCHER, hooks: [{ type: 'command', command: `${wrapper(command, true)} ${PRE_TOOL_USE_TAIL}`, timeout: TIMEOUT }] };
}

/** The Stop entry install writes. @param {string | null} command @returns {Json} */
export function stopEntry(command) {
  return { hooks: [{ type: 'command', command: `${wrapper(command, false)} ${STOP_TAIL}`, timeout: TIMEOUT }] };
}

/** @param {unknown} command @param {string} tail */
function prefixOf(command, tail) {
  if (typeof command !== 'string') return null;
  const text = command.trim();
  return text.endsWith(` ${tail}`) ? text.slice(0, -(tail.length + 1)) : null;
}

/**
 * Intent Verification Kit's entry under an event: where it is, and its command prefix.
 * @param {Json | null} hooksFile @param {'PreToolUse' | 'Stop'} event @param {string} tail
 */
function findEntry(hooksFile, event, tail) {
  const hooks = hooksFile?.hooks;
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

/** @typedef {{ id: string, event: 'PreToolUse' | 'Stop', tail: string, pre: boolean, make: (command: string | null) => Json }} Hook */
/** @type {Hook[]} */
const HOOK_LIST = [
  { id: PRE_TOOL_USE, event: 'PreToolUse', tail: PRE_TOOL_USE_TAIL, pre: true, make: preToolUseEntry },
  { id: STOP, event: 'Stop', tail: STOP_TAIL, pre: false, make: stopEntry },
];

/**
 * How the project's Codex settings files read: whether any `config.toml` (the project's, or one
 * in a subfolder, which Codex reads for a session started there) turns hooks off or cannot be
 * read, and the hooks files and launchers below the project folder.
 * @param {Record<string, string | null>} texts
 */
function settingsOf(texts) {
  /** @type {'on' | 'off' | 'unreadable'} */
  let off = 'on';
  /** @type {string[]} */
  const unread = [];
  /** @type {Record<string, string>} */
  const below = {};
  for (const [path, text] of Object.entries(texts)) {
    if (text == null) continue;
    if (CONFIG_PATH.test(path)) {
      const reading = readHooks(text);
      if (reading === 'unreadable') unread.push(path);
      if (reading === 'unreadable' || (reading === 'off' && off === 'on')) off = reading;
    } else if (BELOW_PATH.test(path) && path !== HOOKS && path !== LAUNCHER_FILE) below[path] = text;
  }
  /** @type {string[]} */
  const notes = [];
  if (unread.length > 0) {
    notes.push(
      `${unread.join(', ')}: Intent Verification Kit cannot read this text exactly as Codex does, so it counts as turning the ` +
        'Codex hooks off. Write it in a plain form, a "[features]" table with one key on each line and plain strings, and it can be read.',
    );
  }
  if (Object.keys(below).length > 0) {
    notes.push(
      `${Object.keys(below).join(', ')}: a Codex hooks file or launcher below the project folder. Intent Verification Kit's hooks ` +
        'are installed only at the project folder, and one below it could move it, so it counts as weakening them.',
    );
  }
  return { off, below, note: notes.length > 0 ? notes.join(' ') : undefined };
}

/**
 * Its two hooks as the files hold them. Whether a `config.toml` turns hooks off, and any hooks
 * file or launcher below the project folder, are part of each hook's text and state, so turning
 * them off, or adding such a file, reads as weakening them.
 * @param {Record<string, string | null>} texts
 */
export function seen(texts) {
  const hooksFile = parse(texts[HOOKS]);
  const settings = settingsOf(texts);
  return HOOK_LIST.map(({ id, event, tail, pre, make }) => {
    const found = findEntry(hooksFile, event, tail);
    const runs = found === null ? null : runsBy(found.prefix, pre);
    // Through the launcher, the hook is the entry and the launcher's text together.
    const launcher = runs !== null && runs.command === null ? (texts[LAUNCHER_FILE] ?? null) : undefined;
    const text = JSON.stringify({
      entry: found?.entry ?? null,
      off: settings.off,
      ...(launcher === undefined ? {} : { launcher }),
      ...(Object.keys(settings.below).length === 0 ? {} : { below: settings.below }),
    });
    const fits =
      found !== null && runs !== null && !runs.earlier && same(found.entry, make(runs.command)) && (launcher === undefined || launcher === LAUNCHER);
    const weak = settings.off !== 'on' || Object.keys(settings.below).length > 0;
    /** @type {'current' | 'out of date' | 'missing' | 'disabled'} */
    const state = found === null ? 'missing' : weak ? 'disabled' : fits ? 'current' : 'out of date';
    return {
      id,
      file: HOOKS,
      state,
      text,
      prefix: runs?.prefix ?? null,
      ...(runs?.upgrade === undefined ? {} : { upgrade: runs.upgrade }),
      ...(found !== null && settings.note !== undefined ? { note: settings.note } : {}),
    };
  });
}

/**
 * Its two entries merged into `.codex/hooks.json`: every key and entry it did not write
 * is kept in order; its own entry, when out of date or of an earlier form, is replaced where
 * it is, keeping a `--command` prefix it ran.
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
  const text = texts[HOOKS] ?? null;
  const hooksFile = text === null ? {} : parse(text);
  if (hooksFile === null) {
    refused.push(`${HOOKS}: not a JSON object; left unchanged. Fix it, then run "ivk hooks install" again.`);
    return { writes, lines, notes, refused };
  }
  if (hooksFile.hooks !== undefined && !isObject(hooksFile.hooks)) {
    refused.push(`${HOOKS}: "hooks" is not an object; left unchanged.`);
    return { writes, lines, notes, refused };
  }
  const hooks = isObject(hooksFile.hooks) ? hooksFile.hooks : {};
  let changed = false;
  let usesLauncher = false;
  for (const { id, event, tail, pre, make } of HOOK_LIST) {
    const found = findEntry(hooksFile, event, tail);
    const command = opts.command ?? (found === null ? null : runsBy(found.prefix, pre).command);
    if (command === null) usesLauncher = true;
    const entry = make(command);
    if (found !== null && same(found.entry, entry)) {
      lines.push({ id, file: HOOKS, action: 'unchanged' });
      continue;
    }
    const list = Array.isArray(hooks[event]) ? [...hooks[event]] : [];
    if (found === null) list.push(entry);
    else list[found.index] = entry;
    hooks[event] = list;
    hooksFile.hooks = hooks;
    changed = true;
    lines.push({ id, file: HOOKS, action: found === null ? 'added' : 'updated', detail: `runs ${command ?? LAUNCHER_FILE} in the project folder the entry finds` });
  }
  // The launcher the entries run, written whenever one of them uses it.
  if (usesLauncher && texts[LAUNCHER_FILE] !== LAUNCHER) {
    writes[LAUNCHER_FILE] = LAUNCHER;
    lines.push({ id: 'codex launcher', file: LAUNCHER_FILE, action: texts[LAUNCHER_FILE] == null ? 'added' : 'updated' });
  }
  if (changed) writes[HOOKS] = `${JSON.stringify(hooksFile, null, 2)}\n`;
  if (Object.keys(writes).length > 0) notes.push(TRUST_NOTE);
  const settings = settingsOf(texts);
  if (settings.off === 'off') notes.push(`${CONFIG}: note: hooks are turned off by "[features] hooks = false"; install does not change that setting`);
  if (settings.note !== undefined) notes.push(`note: ${settings.note} Install does not change these files.`);
  return { writes, lines, notes, refused };
}
