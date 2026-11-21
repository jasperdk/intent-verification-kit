import { gateStatus } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { isStep, loadChange, STEPS } from '../change/load.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';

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

/** Exit 0 if the step has a current approval, 1 if not. */
export function runGate(opts: GateOptions): CommandResult {
  return usageGuard(() => {
    const step = requireStep(opts.step);
    const change = loadChange(requireProjectRoot(opts.cwd), opts.change);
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
