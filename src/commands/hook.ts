import { adapter, adapters } from '../hooks/harness.js';
import type { CommandResult } from '../project.js';
import { agentNext, usage } from '../hints.js';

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
    const names = adapters().map((a) => a.name).join(', ');
    return usage(`Unknown harness "${opts.harness}": use ${names}`, agentNext(`name one of the harnesses ${names}`));
  }
  const handle = harness.events[opts.event];
  if (!handle) {
    const events = Object.keys(harness.events).join(' or ');
    return usage(`Unknown event "${opts.event}" for ${opts.harness}: use ${events}`, agentNext(`name the event ${events}`));
  }
  return handle(opts.input, opts.env ?? process.env, opts.cwd);
}
