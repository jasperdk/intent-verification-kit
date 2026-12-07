import { adapter, adapters } from '../hooks/harness.js';
import type { CommandResult } from '../project.js';

export interface HookOptions {
  cwd: string;
  harness: string;
  event: string;
  /** The hook input, as the harness wrote it to standard input. */
  input: string;
  env?: NodeJS.ProcessEnv;
}

/**
 * `openintend hook <harness> <event>`: answer a harness's hook. The exit code is the
 * harness's own, as its adapter (the package's `adapters/<harness>/`) gives it. An
 * unknown harness or event is a usage error.
 */
export function runHook(opts: HookOptions): CommandResult {
  const harness = adapter(opts.harness);
  if (!harness) {
    return { exitCode: 2, stdout: '', stderr: `Unknown harness "${opts.harness}": use ${adapters().map((a) => a.name).join(', ')}` };
  }
  const handle = harness.events[opts.event];
  if (!handle) {
    return {
      exitCode: 2,
      stdout: '',
      stderr: `Unknown event "${opts.event}" for ${opts.harness}: use ${Object.keys(harness.events).join(' or ')}`,
    };
  }
  return handle(opts.input, opts.env ?? process.env, opts.cwd);
}
