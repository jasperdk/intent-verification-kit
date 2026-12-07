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

/**
 * A terminal backed by scripted answers, one per line. Without `screen` its output is
 * not a terminal, so prompts are wrapped at 80 columns. With `screen` the output is a
 * terminal of `columns`, resized to `resizeTo` once the first question has been asked.
 */
export function fakeTerminal(
  answers: string[],
  isTTY = true,
  screen?: { columns: number; resizeTo?: number },
): Terminal & { output: () => string } {
  const input = new PassThrough();
  const output = new PassThrough();
  (input as unknown as { isTTY: boolean }).isTTY = isTTY;
  if (screen) Object.assign(output, { isTTY: true, columns: screen.columns });
  let written = '';
  output.on('data', (chunk) => (written += String(chunk)));
  input.end(answers.map((a) => `${a}\n`).join(''));
  const terminal = createTerminal(input, output);
  if (screen?.resizeTo !== undefined) {
    const ask = terminal.ask.bind(terminal);
    terminal.ask = (question) => {
      (output as unknown as { columns: number }).columns = screen.resizeTo!;
      return ask(question);
    };
  }
  return Object.assign(terminal, { output: () => written });
}

/**
 * The text with every run of whitespace made one space: what a prompt says, whatever
 * its wrapping. A prompt is wrapped to the terminal (readable-approve), so a check of a
 * long sentence compares words, not lines.
 */
export const words = (text: string) => text.replace(/\s+/g, ' ');

/** Test-only: approve steps through the internal function, as a labelled test reviewer. */
export function approveAs(root: string, id: string, steps: Step[], by = 'test:reviewer'): void {
  for (const step of steps) recordApproval(loadChange(root, id), step, by, new Date());
}

/** Test-only: approve the intent of a `flow: 2` change, as a labelled test reviewer. */
export function approveIntentAs(root: string, id: string, by = 'test:reviewer', now: Date = new Date()): void {
  recordIntentApproval(loadChange(root, id), by, now);
}
