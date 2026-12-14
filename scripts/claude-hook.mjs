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
// One more case is its own (hook-stale-build, #323): a dist/ that is present but cannot
// be loaded, as after a merge that changed src/hooks/ or the adapter without a rebuild.
// The wrapper loads the hook's code itself first. If that throws, it lets exactly the
// build commands below through, so the agent can repair the hook, and refuses every
// other call with the load error and the command to run. The list is fixed here: no
// option, environment variable or file extends it.

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CLI = new URL('../dist/cli.js', import.meta.url);

const BUILD = 'Refused: Intent Verification Kit is not built in this worktree, so its hook cannot check this call. Run "npm ci && npm run build" first.';
const FAILED = 'This is the hook failing, not a rule being broken. Check the hook ("npm run build", "ivk hooks status") and say so.';
const SHELL_TOOLS = ['Bash', 'PowerShell'];
/** The only calls that pass while the hook's code cannot load: they rebuild it. */
const BUILD_COMMANDS = Object.freeze(['npm run build', 'npm ci', 'npm ci && npm run build']);

/** The hook input as an object, or null when it cannot be read. */
function readInput() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
  return typeof input === 'object' && input !== null && !Array.isArray(input) ? input : null;
}

function refuseUnreadable() {
  process.stderr.write(`Refused: Intent Verification Kit's hook could not read its input, so it cannot tell whether this call keeps the rules. ${FAILED}\n`);
  return 2;
}

/** The hook's code is present but throws when loaded: only the build passes. */
function stale(args, error) {
  const message = error instanceof Error ? error.message : String(error);
  const fix =
    `Intent Verification Kit's hook cannot load its own code (${message}). The build in dist/ is stale or broken, as after a merge that changed src/hooks/. ` +
    `Run "npm run build" (or "npm ci && npm run build"); only those commands pass until it loads. This is the hook failing, not a rule being broken.`;
  if (args[2] !== 'pre-tool-use') {
    // Stop and any other event: let the agent go, and tell it the fix.
    process.stderr.write(`${fix}\n`);
    return 0;
  }
  const input = readInput();
  if (input === null) return refuseUnreadable();
  const tool = input.tool_name;
  const toolInput = input.tool_input;
  if (typeof tool !== 'string' || typeof toolInput !== 'object' || toolInput === null || Array.isArray(toolInput)) return refuseUnreadable();
  if (SHELL_TOOLS.includes(tool)) {
    if (typeof toolInput.command !== 'string') return refuseUnreadable();
    if (BUILD_COMMANDS.includes(toolInput.command.trim())) return 0;
  }
  process.stderr.write(`Refused: ${fix}\n`);
  return 2;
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

/** Without a build: refuse what the hook would check. */
function unbuilt(args) {
  if (args[2] !== undefined && args[2] !== 'pre-tool-use') return 0;
  const input = readInput();
  if (input === null) return refuseUnreadable();
  const tool = input.tool_name;
  const toolInput = input.tool_input ?? {};
  if (SHELL_TOOLS.includes(tool) && typeof toolInput.command === 'string') {
    const owner = /\b(approve|accept|verdict|review|override|owner-step|core\.hookspath|--no-verify)\b/i;
    const config = /\.claude\/settings|(?:ivk|openintend)-guard\.yml|hooks\/pre-push/;
    if (owner.test(toolInput.command) || config.test(toolInput.command)) {
      process.stderr.write(`${BUILD}\n`);
      return 2;
    }
    return 0;
  }
  const file = toolInput.file_path ?? toolInput.notebook_path;
  if (typeof file === 'string' && /(^|\/)((?:ivk|openintend)\/|\.claude\/settings|\.github\/workflows\/(?:ivk|openintend)-guard\.yml|hooks\/pre-push)/.test(file.replace(/\\/g, '/'))) {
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

