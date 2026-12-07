import { join } from 'node:path';
import { expect, test } from 'vitest';
import { FLOW2_STEPS } from '../../src/change/gates.js';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runGate } from '../../src/commands/gate.js';
import { runLoop } from '../../src/commands/loop.js';
import { runVerify } from '../../src/commands/verify.js';
import { readEvents } from '../../src/loop/record.js';
import { loopState } from '../../src/loop/state.js';
import { loadChange } from '../../src/change/load.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const failingRunner: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });
const T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);
const NOW = new Date('2026-12-05T09:00:00.000Z');

/** A change with a budget of one round, approved; `high` with an unchecked row, so a review is asked, when asked. */
function approved(high: boolean): string {
  const root = project(
    flow2Files('x', { extra: 'loop:\n  max_rounds: 1\n', ...(high ? { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED } : {}) }),
  );
  approveIntentAs(root, 'x', 'test:reviewer', T(0));
  return root;
}

/** Spend the budget and record a block, and check that both hold. */
function stopLoop(root: string): void {
  expect(runLoop({ cwd: root, change: 'x', now: T(50) }).exitCode).toBe(1);
  expect(runBlock({ cwd: root, change: 'x', reason: 'O and A cannot both hold', item: 'A', now: T(51) }).exitCode).toBe(0);
  const state = loopState(loadChange(root, 'x'), readEvents(join(root, 'openintend/changes/x')));
  expect(state).toMatchObject({ budgetSpent: true, blocked: { reason: 'O and A cannot both hold', item: 'A' } });
  expect(runLoop({ cwd: root, change: 'x', now: T(52) }).stdout).toContain('stop (blocked)');
}

/** The exit code and the gate of every step, as `gate --json` prints them. */
function gates(root: string) {
  return FLOW2_STEPS.map((step) => {
    // An archived change is no longer open, and `gate` then prints no JSON: compare what it says.
    const r = runGate({ cwd: root, change: 'x', step, json: true });
    // The two copies are approved and verified at different instants; nothing else may differ.
    const timeless = (text: string) => text.replace(/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z/g, '<at>');
    return { step, exitCode: r.exitCode, stdout: timeless(r.stdout), stderr: timeless(r.stderr) };
  });
}

/** Take a change through `steps`, on a plain copy and on a blocked copy with a spent budget, comparing every exit code and gate. */
function compare(high: boolean, steps: Array<(root: string) => number>): void {
  const plain = approved(high);
  const stopped = approved(high);
  stopLoop(stopped);
  expect(gates(stopped)).toEqual(gates(plain));
  for (const step of steps) {
    expect(step(stopped)).toBe(step(plain));
    // After the archive the change is no longer open: gate answers both the same way.
    expect(gates(stopped)).toEqual(gates(plain));
  }
}

const verify = (runner: Runner) => (root: string) => runVerify({ cwd: root, change: 'x', runner }).exitCode;
const archive = (root: string) => runArchive({ cwd: root, change: 'x', now: NOW, runner: passingRunner }).exitCode;
const accept = (root: string) => {
  decideAs(root, 'x', 'accept-with-gaps', undefined, T(40));
  return 0;
};

test('a block and a spent budget change no gate, no verify and no archive', () => {
  compare(false, [verify(failingRunner), verify(passingRunner), archive]);
});

test('at high risk the review gate and the archive are the same too', () => {
  // The archive is refused without a review on both copies, and goes through after one.
  compare(true, [verify(passingRunner), archive, accept, archive]);
});

test('a blocked change with a spent budget archives', () => {
  const root = approved(false);
  stopLoop(root);
  expect(archive(root)).toBe(0);
  expect(runLoop({ cwd: root, change: 'x' }).stdout).toBe('x: stop (archived)');
});
