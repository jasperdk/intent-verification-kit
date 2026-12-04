import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Arm, StopAnswer } from './types.js';

// This file and `stop-hook.ts` import only Node built-ins and types: `prepareTools`
// copies their two compiled files on their own into the tool folder.

const COMMAND_TIMEOUT_MS = 120_000;

const allow = (reason: NonNullable<StopAnswer['reason']>): StopAnswer => ({ allow: true, reason, message: '' });
const block = (message: string): StopAnswer => ({ allow: false, reason: null, message });

/** True when `HANDBACK.md` in the project root has a non-blank line. */
export function handedBack(root: string): boolean {
  const file = join(root, 'HANDBACK.md');
  return existsSync(file) && readFileSync(file, 'utf8').split(/\r?\n/).some((line) => line.trim() !== '');
}

function run(root: string, command: string): { status: number | null; stdout: string; stderr: string } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(command, { cwd: root, env, shell: true, encoding: 'utf8', timeout: COMMAND_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/**
 * May the agent stop? The first rule that applies: a hand-back; the `bare` arm; the
 * `harness` arm when its tests pass; the `openintend` arm when its change is archived
 * or the next step is the owner's. `openintend` is the shim found on PATH.
 */
export function stopDecision(root: string, arm: Arm, opts: { changeId: string | null; testCommand: string }): StopAnswer {
  if (handedBack(root)) return allow('handback');
  if (arm === 'bare') return allow('bare');
  if (arm === 'harness') {
    const r = run(root, opts.testCommand);
    if (r.status === 0) return allow('tests pass');
    const lines = `${r.stdout}${r.stderr}`.split(/\r?\n/);
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
    return block(lines.length > 0 ? lines.slice(-20).join('\n') : `\`${opts.testCommand}\` failed`);
  }
  if (opts.changeId === null) throw new Error('the openintend arm needs a change ID');
  const command = `openintend status ${opts.changeId} --json`;
  const r = run(root, command);
  let status: { archived?: boolean; next?: { command: string; who: string } };
  try {
    status = JSON.parse(r.stdout) as typeof status;
  } catch {
    return block(`\`${command}\` gave no answer: ${r.stderr.trim()}`);
  }
  if (status.archived === true) return allow('archived');
  if (status.next === undefined) return block(`\`${command}\` named no next step`);
  if (status.next.who === 'owner') return allow('owner');
  return block(`Next (implementer): ${status.next.command}`);
}
