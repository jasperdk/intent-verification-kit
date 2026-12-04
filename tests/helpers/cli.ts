import { spawnSync } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { recordApproval } from '../../src/change/approvals.js';
import { recordIntentApproval } from '../../src/change/gates.js';
import { loadChange, type Step } from '../../src/change/load.js';
import { createTerminal, type Terminal } from '../../src/prompt.js';
import { BIN } from './build.js';

/** Run the built binary with input that is not a terminal. */
export function cli(cwd: string, args: string[], input = '') {
  const r = spawnSync('node', [BIN, ...args], { cwd, input, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** A terminal backed by scripted answers, one per line. */
export function fakeTerminal(answers: string[], isTTY = true): Terminal & { output: () => string } {
  const input = new PassThrough();
  const output = new PassThrough();
  (input as unknown as { isTTY: boolean }).isTTY = isTTY;
  let written = '';
  output.on('data', (chunk) => (written += String(chunk)));
  input.end(answers.map((a) => `${a}\n`).join(''));
  return Object.assign(createTerminal(input, output), { output: () => written });
}

/** Test-only: approve steps through the internal function, as a labelled test reviewer. */
export function approveAs(root: string, id: string, steps: Step[], by = 'test:reviewer'): void {
  for (const step of steps) recordApproval(loadChange(root, id), step, by, new Date());
}

/** Test-only: approve the intent of a `flow: 2` change, as a labelled test reviewer. */
export function approveIntentAs(root: string, id: string, by = 'test:reviewer', now: Date = new Date()): void {
  recordIntentApproval(loadChange(root, id), by, now);
}
