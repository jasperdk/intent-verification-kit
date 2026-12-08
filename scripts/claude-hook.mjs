#!/usr/bin/env node
// This repository's Claude Code hook: a thin wrapper over `openintend hook claude-code`.
//
// The rules live in the package (src/hooks/). This file runs the built CLI with its
// arguments, or with `hook claude-code pre-tool-use` when it is given none, so
// .claude/settings.json can call it as `node scripts/claude-hook.mjs hook claude-code
// <event>`. It exists for one reason the CLI cannot cover: a worktree that has not been
// built yet has no dist/. Then it fails closed for every call the hook would check (an
// owner command, the owner-step label, an edit under openintend/ or of the hook
// configuration) and lets the rest through, so `npm ci && npm run build` still runs.
// Like the hook itself it fails closed: input it cannot read, and a CLI that fails to
// load or throws, refuse the call (exit 2) instead of letting it through.

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CLI = new URL('../dist/cli.js', import.meta.url);

const BUILD = 'Refused: OpenIntend is not built in this worktree, so its hook cannot check this call. Run "npm ci && npm run build" first.';
const FAILED = 'This is the hook failing, not a rule being broken. Check the hook ("npm run build", "openintend hooks status") and say so.';
const SHELL_TOOLS = ['Bash', 'PowerShell'];

/** Without a build: refuse what the hook would check. */
function unbuilt(args) {
  if (args[2] !== undefined && args[2] !== 'pre-tool-use') return 0;
  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    input = null;
  }
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    process.stderr.write(`Refused: OpenIntend's hook could not read its input, so it cannot tell whether this call keeps the rules. ${FAILED}\n`);
    return 2;
  }
  const tool = input.tool_name;
  const toolInput = input.tool_input ?? {};
  if (SHELL_TOOLS.includes(tool) && typeof toolInput.command === 'string') {
    const owner = /\b(approve|accept|verdict|review|override|owner-step|core\.hookspath|--no-verify)\b/i;
    const config = /\.claude\/settings|openintend-guard\.yml|hooks\/pre-push/;
    if (owner.test(toolInput.command) || config.test(toolInput.command)) {
      process.stderr.write(`${BUILD}\n`);
      return 2;
    }
    return 0;
  }
  const file = toolInput.file_path ?? toolInput.notebook_path;
  if (typeof file === 'string' && /(^|\/)(openintend\/|\.claude\/settings|\.github\/workflows\/openintend-guard\.yml|hooks\/pre-push)/.test(file.replace(/\\/g, '/'))) {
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
    const { runHook } = await import(new URL('../dist/commands/hook.js', import.meta.url).href);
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
  await buildProgram().parseAsync(['node', 'openintend', ...args]);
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
      process.stderr.write(`Refused: OpenIntend's hook failed while checking this call (${message}). ${FAILED}\n`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`${message}\n`);
      process.exitCode = 1;
    }
  }
}

