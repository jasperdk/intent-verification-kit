import { adapter, adapters } from '../hooks/harness.js';
import type { CommandResult } from '../project.js';
import { agentNext, ownerNext, usage } from '../hints.js';

export interface HookOptions {
  cwd: string;
  harness: string;
  event: string;
  /** The hook input, as the harness wrote it to standard input. */
  input: string;
  env?: NodeJS.ProcessEnv;
}

/**
 * `ivk hook <harness> <event>`: answer a harness's hook. The exit code is the
 * harness's own, as its adapter (the package's `adapters/<harness>/`) gives it. An
 * unknown harness or event is a usage error. An adapter that cannot be loaded, or a
 * handler that throws, is exit `2` too: the hook fails closed.
 */
export function runHook(opts: HookOptions): CommandResult {
  try {
    return answer(opts);
  } catch (error) {
    // A hook that cannot do its job refuses: exit 2, which harnesses read as a refusal.
    // Marked, so that the repository's hook script can let its recovery commands through.
    const message =
      `Refused: Intent Verification Kit's hook failed while checking this call (${error instanceof Error ? error.message : String(error)}), ` +
      'so it cannot tell whether the call keeps the rules. This is the hook failing, not a rule being broken: ' +
      'check the hook ("npm run build", "ivk hooks status") and say so.';
    return {
      ...usage(message, ownerNext('run npm run build in this worktree (or ivk hooks status to see what is wrong), so the hook loads again')),
      failedWhileDeciding: true,
    };
  }
}

function answer(opts: HookOptions): CommandResult {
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
