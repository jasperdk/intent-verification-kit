#!/usr/bin/env node
// This repository's Claude Code hook: a thin wrapper over `ivk hook claude-code`.
//
// The rules live in the package (src/hooks/). This file runs the built CLI with its
// arguments, or with `hook claude-code pre-tool-use` when it is given none, so
// .claude/settings.json can call it as `node scripts/claude-hook.mjs hook claude-code
// <event>`. It exists for one reason the CLI cannot cover: a worktree that has not been
// built yet has no dist/. Then it fails closed for every call the hook would check (an
// owner command, the owner-step label, an edit under ivk/ or of the hook
// configuration) and lets the rest through, so `npm ci && npm run build` still runs.
// Like the hook itself it fails closed: input it cannot read, and a CLI that throws while
// it decides, refuse the call (exit 2) instead of letting it through.
//
// One more case is its own (hook-stale-build, #323; hook-recovery, #507): hook code that
// is present but cannot be loaded, as after a merge that changed src/hooks/ or left
// conflict markers in the adapter, or that loads and then fails while it decides. The
// wrapper loads the hook's code itself first. If that throws, or the hook says it failed
// while deciding, it lets exactly the recovery commands below through, so the agent can
// look, go back and rebuild, and refuses every other call with the error and the route.
// The list is fixed here: no option, environment variable or file extends it, and it is
// matched as whole commands, never as a pattern that could hide another one.

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = new URL('../dist/cli.js', import.meta.url);

const BUILD = 'Refused: Intent Verification Kit is not built in this worktree, so its hook cannot check this call. Run "npm ci && npm run build" first.';
const FAILED = 'This is the hook failing, not a rule being broken. Check the hook ("npm run build", "ivk hooks status") and say so.';
/** The adapter's SHELL_TOOLS: a test holds the two equal (claude-hook-hardening). */
const SHELL_TOOLS = ['Bash', 'PowerShell', 'Monitor'];
/**
 * The only calls that pass while the hook cannot load or run its rules: they look, go
 * back to the commit before a merge, or rebuild. None records a decision, changes the
 * hook configuration, or writes a protected path with anything but committed content.
 */
const RECOVERY = Object.freeze(['git status', 'git diff', 'git merge --abort', 'npm ci', 'npm run build', 'npm ci && npm run build']);
/** The one recovery command that takes paths; each path is plain and outside PROTECTED. */
const CHECKOUT = 'git checkout -- ';
/** Paths a restore may neither lie in nor contain, compared without case. */
const PROTECTED = Object.freeze(['ivk', '.claude', '.github', '.git', 'hooks/pre-push']);
/** How the refusal names the route back. */
const ROUTE =
  'Only these pass until the hook works again, each exactly as written: look with "git status" or "git diff"; ' +
  'go back with "git merge --abort", or "git checkout -- <path>" for plain paths outside ivk/, .claude/, .github/, .git/ and hooks/pre-push; ' +
  'rebuild with "npm ci", "npm run build" or "npm ci && npm run build".';

/** A relative path of plain characters that neither lies in nor contains a protected path. */
function plainPath(path) {
  if (!/^[A-Za-z0-9._/-]+$/.test(path) || path.startsWith('-') || path.startsWith('/')) return false;
  const parts = path.split('/').filter((part) => part !== '' && part !== '.');
  if (parts.length === 0 || parts.includes('..')) return false;
  const norm = parts.join('/').toLowerCase();
  return PROTECTED.every((p) => norm !== p && !norm.startsWith(`${p}/`) && !p.startsWith(`${norm}/`));
}

/** Whether a shell command is exactly one of the recovery commands. */
function isRecovery(command) {
  const c = command.trim();
  if (RECOVERY.includes(c)) return true;
  if (!c.startsWith(CHECKOUT)) return false;
  const paths = c.slice(CHECKOUT.length).split(' ');
  return paths.every(plainPath);
}

/** The shell command of a pre-tool-use input, '' for another tool, or null when unreadable. */
function commandOf(input) {
  const tool = input.tool_name;
  const toolInput = input.tool_input;
  if (typeof tool !== 'string' || typeof toolInput !== 'object' || toolInput === null || Array.isArray(toolInput)) return null;
  if (!SHELL_TOOLS.includes(tool)) return '';
  return typeof toolInput.command === 'string' ? toolInput.command : null;
}

/** The hook input as an object, or null when it cannot be read. */
function readInput(text) {
  let input;
  try {
    input = JSON.parse(text ?? readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
  return typeof input === 'object' && input !== null && !Array.isArray(input) ? input : null;
}

function refuseUnreadable() {
  process.stderr.write(`Refused: Intent Verification Kit's hook could not read its input, so it cannot tell whether this call keeps the rules. ${FAILED}\n`);
  return 2;
}

/**
 * The hook cannot do its job: only the recovery commands pass. A stop is let go with the
 * same text. `text` is the input when it has been read already.
 */
function recover(args, fix, text) {
  if (args[2] !== 'pre-tool-use') {
    // Stop and any other event: let the agent go, and tell it the fix.
    process.stderr.write(`${fix}\n`);
    return 0;
  }
  const input = readInput(text);
  if (input === null) return refuseUnreadable();
  const command = commandOf(input);
  if (command === null) return refuseUnreadable();
  if (command !== '' && isRecovery(command)) return 0;
  process.stderr.write(`${fix.startsWith('Refused: ') ? fix : `Refused: ${fix}`}\n`);
  return 2;
}

/** The hook's code is present but throws when loaded. */
function stale(args, error) {
  const message = error instanceof Error ? error.message : String(error);
  const fix =
    `Intent Verification Kit's hook cannot load its own code (${message}). The build in dist/ is stale or broken, as after a merge that changed src/hooks/ ` +
    `or left conflict markers in the adapter. ${ROUTE} This is the hook failing, not a rule being broken.`;
  return recover(args, fix);
}

/** The hook loaded and then failed while deciding: its refusal, with the route. */
function deciding(args, result, text) {
  return recover(args, `${result.stderr.trimEnd()}\n${ROUTE}`, text);
}

/** Load the hook command and the harness's adapter; throws when either cannot load. */
async function loadHook(harness) {
  const { runHook } = await import(new URL('../dist/commands/hook.js', import.meta.url).href);
  if (/^[a-z0-9][a-z0-9-]*$/.test(harness)) {
    const adapter = new URL(`../adapters/${harness}/index.mjs`, import.meta.url);
    if (existsSync(fileURLToPath(adapter))) await import(adapter.href);
  }
  return runHook;
}

/**
 * Paths the unbuilt hook protects, anywhere in a path and in any case: the project folder and
 * every harness's hook folder and files, the workflows, the archive job, the review-approval job
 * and the pre-push hook.
 */
const UNBUILT_PATHS =
  /(^|\/)((?:ivk|openintend)\/|\.(?:claude|codex|opencode|pi)\/|opencode\.jsonc?$|\.github\/workflows\/|scripts\/archive-job\.mjs|scripts\/review-approval\.mjs|hooks\/pre-push)/i;
/** What names a hook file or folder, or the end of one's path, in a shell command, in any case. */
const UNBUILT_HOOK_WORDS =
  /\.claude|\.codex|\.opencode|\.pi\b|opencode\.jsonc?|settings(?:\.local)?\.json|hooks\.json|config\.toml|ivk-hook|\.github|(?:ivk|openintend)-guard|archive(?:-job)?\.(?:yml|mjs)|pre-push|hookspath/i;
/** A `find` that removes or runs a program on what it finds: it can reach a hook file the hook cannot see named. */
const UNBUILT_FIND = { test: (command) => /(?:^|[\s;&|(])find\s/i.test(command) && /\s-(?:delete|exec|execdir|ok|okdir)\b/i.test(command) };

/**
 * An edit path read as Claude Code reads it (the adapter's claudePath, which needs the
 * build): trimmed, the home folder shorthand expanded, separators made forward slashes
 * and the path normalized. A protected path is matched anywhere in it, so the form of a
 * drive does not matter here.
 */
function editPath(file) {
  let path = file.trim();
  if (path === '~') path = homedir();
  else if (path.startsWith('~/') || path.startsWith('~\\')) path = `${homedir()}/${path.slice(2)}`;
  return posix.normalize(path.replace(/\\/g, '/'));
}

/** Without a build: refuse what the hook would check, erring toward refusal (claude-hook-hardening). */
function unbuilt(args) {
  if (args[2] !== undefined && args[2] !== 'pre-tool-use') return 0;
  const input = readInput();
  if (input === null) return refuseUnreadable();
  const tool = input.tool_name;
  const toolInput = input.tool_input ?? {};
  if (SHELL_TOOLS.includes(tool)) {
    if (typeof toolInput.command !== 'string') return toolInput.ws !== undefined ? 0 : refuseUnreadable();
    const command = toolInput.command;
    if (isRecovery(command)) return 0;
    const owner = /\b(approve|accept|verdict|review|override|owner-step|core\.hookspath|--no-verify)\b/i;
    // A pattern over a hidden folder could stand for a hook file's folder.
    const hiddenPattern = (text) => text.split(/\s+/).some((word) => /[*?[]/.test(word) && /(^|\/)\./.test(word.replace(/^['"(]+/, '')));
    const names = (text) => owner.test(text) || UNBUILT_HOOK_WORDS.test(text) || UNBUILT_FIND.test(text) || hiddenPattern(text);
    // The shell reads a word with quotes or an escape inside it as the plain word: match the
    // command as written and with quotes and backslashes taken out (stricter is allowed here).
    if (names(command) || names(command.replace(/['"\\]/g, ''))) {
      process.stderr.write(`${BUILD}\n`);
      return 2;
    }
    return 0;
  }
  const file = toolInput.file_path ?? toolInput.notebook_path;
  if (typeof file === 'string' && UNBUILT_PATHS.test(editPath(file))) {
    process.stderr.write(`${BUILD}\n`);
    return 2;
  }
  return 0;
}

async function main(argv) {
  const args = argv.length > 0 ? argv : ['hook', 'claude-code', 'pre-tool-use'];
  if (!existsSync(fileURLToPath(CLI))) return unbuilt(args);
  if (args[0] === 'hook' && args.length === 3) {
    // A hook runs before every tool call: load only the command it needs, not the whole CLI.
    // Loading it here, apart from deciding, tells a stale build from a hook that fails
    // while it decides; Node shares the module cache, so runHook loads nothing twice.
    let runHook;
    try {
      runHook = await loadHook(args[1]);
    } catch (error) {
      return stale(args, error);
    }
    let input = '';
    try {
      input = readFileSync(0, 'utf8');
    } catch {}
    const r = runHook({ cwd: process.cwd(), harness: args[1], event: args[2], input });
    if (r.failedWhileDeciding === true) return deciding(args, r, input);
    if (r.stdout) process.stdout.write(`${r.stdout}\n`);
    if (r.stderr) process.stderr.write(`${r.stderr}\n`);
    return r.exitCode;
  }
  const { buildProgram } = await import(CLI.href);
  await buildProgram().parseAsync(['node', 'ivk', ...args]);
  return process.exitCode ?? 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  try {
    process.exitCode = await main(argv);
  } catch (error) {
    const args = argv.length > 0 ? argv : ['hook', 'claude-code', 'pre-tool-use'];
    const message = error instanceof Error ? error.message : String(error);
    if (args[0] === 'hook' && args[2] === 'pre-tool-use') {
      process.stderr.write(`Refused: Intent Verification Kit's hook failed while checking this call (${message}). ${FAILED}\n`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`${message}\n`);
      process.exitCode = 1;
    }
  }
}

