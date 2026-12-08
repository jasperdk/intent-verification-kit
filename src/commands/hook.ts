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
 * unknown harness or event is a usage error. An adapter that cannot be loaded, or a
 * handler that throws, is exit `2` too: the hook fails closed.
 */
export function runHook(opts: HookOptions): CommandResult {
  try {
    return answer(opts);
  } catch (error) {
    // A hook that cannot do its job refuses: exit 2, which harnesses read as a refusal.
    return {
      exitCode: 2,
      stdout: '',
      stderr:
        `Refused: OpenIntend's hook failed while checking this call (${error instanceof Error ? error.message : String(error)}), ` +
        'so it cannot tell whether the call keeps the rules. This is the hook failing, not a rule being broken: ' +
        'check the hook ("npm run build", "openintend hooks status") and say so.',
    };
  }
}

function answer(opts: HookOptions): CommandResult {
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
