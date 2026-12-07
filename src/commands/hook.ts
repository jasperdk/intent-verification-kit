import { preToolUse, stop } from '../hooks/claude-code.js';
import type { CommandResult } from '../project.js';

export interface HookOptions {
  cwd: string;
  harness: string;
  event: string;
  /** The hook input, as the harness wrote it to standard input. */
  input: string;
  env?: NodeJS.ProcessEnv;
}

const ADAPTERS: Record<string, Record<string, (input: string, env: NodeJS.ProcessEnv, cwd: string) => CommandResult>> = {
  'claude-code': { 'pre-tool-use': preToolUse, stop },
};

/**
 * `openintend hook <harness> <event>`: answer a harness's hook. The exit code is the
 * harness's own (Claude Code: `2` blocks the call, or keeps the agent working). An
 * unknown harness or event is a usage error.
 */
export function runHook(opts: HookOptions): CommandResult {
  const adapter = ADAPTERS[opts.harness];
  if (!adapter) {
    return { exitCode: 2, stdout: '', stderr: `Unknown harness "${opts.harness}": use ${Object.keys(ADAPTERS).join(', ')}` };
  }
  const handle = adapter[opts.event];
  if (!handle) {
    return {
      exitCode: 2,
      stdout: '',
      stderr: `Unknown event "${opts.event}" for ${opts.harness}: use ${Object.keys(adapter).join(' or ')}`,
    };
  }
  return handle(opts.input, opts.env ?? process.env, opts.cwd);
}
