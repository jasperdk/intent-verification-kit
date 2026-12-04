import { spawnSync } from 'node:child_process';
import type { Tag } from './types.js';

const TAG = /^\[(outcome|constraint|regression):\s*(.+?)\s*\]/i;
const TAP_LINE = /^(not )?ok \d+ - (.*)$/;

/** The tag at the start of an acceptance test's name, or null. */
export function parseTag(name: string): { tag: Tag; item: string } | null {
  const m = TAG.exec(name);
  return m === null ? null : { tag: m[1].toLowerCase() as Tag, item: m[2] };
}

/**
 * Run a suite with the TAP reporter and read its top-level results. A suite that runs
 * past `timeoutMs` is stopped and reported as `timedOut` with no results.
 */
export function runTests(
  cwd: string,
  command: string,
  timeoutMs = 120_000,
): { results: { name: string; passed: boolean }[]; timedOut: boolean } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const full = `${command} --test-reporter=tap`;
  // `node ...` is started directly: killing a shell on timeout would leave node running.
  const tokens = full.split(/\s+/);
  const options = { cwd, env, encoding: 'utf8', timeout: timeoutMs, killSignal: 'SIGKILL' } as const;
  const run =
    tokens[0] === 'node'
      ? spawnSync(process.execPath, tokens.slice(1), options)
      : spawnSync(full, { ...options, shell: true });
  if ((run.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT') return { results: [], timedOut: true };
  const results: { name: string; passed: boolean }[] = [];
  for (const line of (run.stdout ?? '').split(/\r?\n/)) {
    const m = TAP_LINE.exec(line);
    if (m !== null) results.push({ name: m[2], passed: m[1] === undefined });
  }
  return { results, timedOut: false };
}
