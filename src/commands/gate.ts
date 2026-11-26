import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { gateStatus } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { flowGates, FLOW2_STEPS, type Gate2, isStep2, type Step2, type VerifyRun } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Change, isStep, loadChange, STEPS } from '../change/load.js';
import { type CommandResult, readYaml, requireProjectRoot, usageGuard, UsageError } from '../project.js';

export interface GateOptions {
  cwd: string;
  change: string;
  step: string;
  json?: boolean;
}

export function requireStep(step: string) {
  if (!isStep(step)) {
    throw new UsageError(`Unknown step "${step}": use ${STEPS.join(', ')}`);
  }
  return step;
}

const FLOW2_LIST = `${FLOW2_STEPS.slice(0, -1).join(', ')} or ${FLOW2_STEPS.at(-1)}`;

/**
 * The gate a `flow: 2` change answers for a step name. `design` and `tasks` answer
 * as `intent`, so instructions written for the old flow still hold.
 */
export function requireStep2(step: string): Step2 {
  if (step === 'design' || step === 'tasks') return 'intent';
  if (isStep2(step)) return step;
  if (isStep(step)) throw new UsageError(`"${step}" is not a step of this change: use ${FLOW2_LIST}`);
  throw new UsageError(`Unknown step "${step}": use ${FLOW2_LIST}`);
}

/**
 * The verify runs recorded in a change's `verify.yaml`, a list under `runs:`.
 * Task 7 replaces this with `readRuns` from `src/verify/record.ts`.
 */
export function recordedRuns(change: Change): VerifyRun[] {
  const file = join(change.dir, 'verify.yaml');
  if (!existsSync(file)) return [];
  const label = `openintend/changes/${change.id}/verify.yaml`;
  const runs = readYaml(file, label).runs;
  if (runs === undefined || runs === null) return [];
  const isRun = (r: unknown) => {
    const run = r as Record<string, unknown> | null;
    return (
      run !== null &&
      typeof run === 'object' &&
      typeof run.n === 'number' &&
      typeof run.at === 'string' &&
      typeof run.ok === 'boolean' &&
      typeof run.intent === 'string' &&
      typeof run.spec === 'string'
    );
  };
  if (!Array.isArray(runs) || !runs.every(isRun)) {
    throw new UsageError(`Cannot read ${label}: runs: must be a list of verify runs`);
  }
  return runs as VerifyRun[];
}

function render(change: Change, step: string, gate: Gate2, json: boolean | undefined): string {
  if (json) {
    const { open, ...rest } = gate;
    return JSON.stringify({ change: change.id, step, open, ...rest }, null, 2);
  }
  if (!gate.open) return `${change.id} ${step}: closed (${gate.reason})`;
  return `${change.id} ${step}: open (${gate.note ?? `approved by ${gate.by} at ${gate.at}`})`;
}

/** Exit 0 if the step has a current approval, 1 if not. */
export function runGate(opts: GateOptions): CommandResult {
  return usageGuard(() => {
    let change: Change;
    try {
      change = loadChange(requireProjectRoot(opts.cwd), opts.change);
    } catch (cause) {
      // An unknown step is reported before a missing project or change, as before.
      requireStep(opts.step);
      throw cause;
    }

    if (change.flow === 2) {
      const step = requireStep2(opts.step);
      // Only the archive gate reads verify runs, so only it depends on verify.yaml.
      const runs = step === 'archive' ? recordedRuns(change) : [];
      const gate = flowGates(change, changeHashes(change), runs)[step];
      return { exitCode: gate.open ? 0 : 1, stdout: render(change, opts.step, gate, opts.json), stderr: '' };
    }

    const step = requireStep(opts.step);
    const status = gateStatus(change, changeDigests(change), step);

    const stdout = opts.json
      ? JSON.stringify(
          status.ok
            ? { change: change.id, step, open: true, by: status.approval.by, at: status.approval.at }
            : { change: change.id, step, open: false, reason: status.reason },
          null,
          2,
        )
      : status.ok
        ? `${change.id} ${step}: open (approved by ${status.approval.by} at ${status.approval.at})`
        : `${change.id} ${step}: closed (${status.reason})`;
    return { exitCode: status.ok ? 0 : 1, stdout, stderr: '' };
  });
}
