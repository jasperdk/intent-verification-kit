import { spawnSync } from 'node:child_process';
import { existsSync, readSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adapter, adapters, type HarnessAdapter } from '../hooks/harness.js';
import { outOfTime, tooLarge } from '../hooks/answers.js';
import { endBudget, isOutOfTime, MAX_INPUT, startBudget } from '../hooks/budget.js';
import { listsIvk, packageOf } from '../hooks/package.js';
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
    if (bytes > MAX_INPUT) return usage(tooLarge(bytes), agentNext('split the command, or the text an edit writes, into smaller calls'));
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
  return handOver(opts, harness) ?? handle(opts.input, opts.env ?? process.env, opts.cwd);
}

/** This package's folder: `dist/commands/` is two below it. */
const OWN = fileURLToPath(new URL('../../', import.meta.url));

const real = (path: string) => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};

/**
 * The repository's ivk judges every call (machine-hooks). Where the project folder's
 * package.json lists ivk among its packages, a call is answered by the version the project
 * installed: missing, the adapter refuses it (but for what installs it); another version,
 * the call goes to that version's CLI. Null: this CLI answers.
 */
function handOver(opts: HookOptions, harness: HarnessAdapter): CommandResult | null {
  const env = opts.env ?? process.env;
  const root = harness.projectRoot?.(opts.input, env, opts.cwd) ?? opts.cwd;
  if (!listsIvk(root)) return null;
  const folder = join(root, 'node_modules', 'ivk');
  const theirs = packageOf(join(folder, 'package.json'));
  if (theirs === null) {
    const message =
      "the project lists ivk among its packages but they are not installed, so the hook of Intent Verification Kit cannot check this call with the project's version: " +
      'the hook is failing, not a rule. Run "npm ci".';
    return harness.withoutCli?.(opts.event, opts.input, message) ?? usage(`Refused: ${message}`, agentNext('run npm ci'));
  }
  const ours = packageOf(join(OWN, 'package.json'));
  // The plain versions are compared: a build suffix (`+<commit>` of a packed kit) is the same version.
  const plain = (version: unknown) => (typeof version === 'string' ? version.replace(/\+.*$/, '') : version);
  if (real(folder) === real(OWN) || plain(theirs.version) === plain(ours?.version)) return null;
  const bin = typeof theirs.bin === 'string' ? theirs.bin : typeof theirs.bin === 'object' && theirs.bin !== null ? (theirs.bin as Record<string, unknown>).ivk : undefined;
  if (typeof bin !== 'string' || !existsSync(join(folder, bin))) {
    const message = `the project's ivk ${String(theirs.version)} names no CLI to run, so the hook cannot check this call with it: the hook is failing, not a rule. Run "npm ci".`;
    return harness.withoutCli?.(opts.event, opts.input, message) ?? usage(`Refused: ${message}`, agentNext('run npm ci'));
  }
  const r = spawnSync(process.execPath, [join(folder, bin), 'hook', opts.harness, opts.event], { cwd: opts.cwd, env, input: opts.input, encoding: 'utf8' });
  // A CLI that cannot be started or is ended by a signal refuses, as the hook fails closed.
  // Exit 1 or a signal is not an answer: a call is refused, and at the end of a session the agent may end it.
  const code = r.status === 0 || r.status === 2 ? r.status : opts.event === 'stop' ? 0 : 2;
  return { exitCode: code, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}


