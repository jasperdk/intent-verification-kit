import { readSync } from 'node:fs';
import { adapter, adapters } from '../hooks/harness.js';
import { outOfTime, tooLarge } from '../hooks/answers.js';
import { endBudget, isOutOfTime, MAX_INPUT, startBudget } from '../hooks/budget.js';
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
 *
 * A tool-call hook call (`pre-tool-use`) has one budget (`hooks/budget.ts`, hook-shell-spellings):
 * running out of it is a refusal, and an input past the largest the hook reads is refused whole.
 */
export function runHook(opts: HookOptions): CommandResult {
  const toolCall = opts.event === 'pre-tool-use';
  if (toolCall) {
    const bytes = Buffer.byteLength(opts.input, 'utf8');
    if (bytes > MAX_INPUT) return usage(tooLarge(bytes), agentNext('split the command into smaller calls, or write long text to a file with an edit first'));
    startBudget();
  }
  try {
    return answer(opts);
  } catch (error) {
    if (isOutOfTime(error)) return usage(outOfTime(error), agentNext('split the command into smaller calls, or write long text to a file with an edit first'));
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
  } finally {
    if (toolCall) endBudget();
  }
}

/**
 * The hook input on stdin, read whole. One read of a pipe can end early (EAGAIN past the pipe's
 * buffer), which would leave a long call unread: it is read until its end, waiting while the
 * harness writes. No stdin, or a read that fails part-way, reads as empty, which the adapters
 * refuse as unreadable: an input is never judged in part.
 */
export function readHookInput(fd = 0): string {
  const chunks: Buffer[] = [];
  const chunk = Buffer.alloc(1 << 16);
  const pause = new Int32Array(new SharedArrayBuffer(4));
  for (;;) {
    let n: number;
    try {
      n = readSync(fd, chunk, 0, chunk.length, null);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'EAGAIN') {
        Atomics.wait(pause, 0, 0, 2);
        continue;
      }
      if (code === 'EOF') break;
      // Never part of an input: what cannot be read whole reads as none, which is refused.
      return '';
    }
    if (n === 0) break;
    chunks.push(Buffer.from(chunk.subarray(0, n)));
  }
  return Buffer.concat(chunks).toString('utf8');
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
