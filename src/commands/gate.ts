import { gateStatus } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { flowGates, FLOW2_STEPS, type Gate2, isStep2, type Step2, type VerifyRun } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Change, isStep, loadChange, type Step, STEPS } from '../change/load.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { readRuns } from '../verify/record.js';
import { agentNext, ownerNext } from '../hints.js';

export interface GateOptions {
  cwd: string;
  change: string;
  step: string;
  json?: boolean;
}

export function requireStep(step: string) {
  if (!isStep(step)) {
    throw new UsageError(`Unknown step "${step}": use ${STEPS.join(', ')}`, agentNext(`ask for one of the steps ${STEPS.join(', ')}`));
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
  const use = agentNext(`ask for one of the steps ${FLOW2_LIST}`);
  if (step === 'review') throw new UsageError(`"review" is now "accept": use ${FLOW2_LIST}`, use);
  if (isStep(step)) throw new UsageError(`"${step}" is not a step of this change: use ${FLOW2_LIST}`, use);
  throw new UsageError(`Unknown step "${step}": use ${FLOW2_LIST}`, use);
}

/** The verify runs recorded in a change's `verify.yaml`. */
export function recordedRuns(change: Change): VerifyRun[] {
  return readRuns(change.dir);
}

/** Who opens a closed gate of a `flow: 2` change, and with what. */
export function gateHint2(id: string, step: Step2, gates: Record<Step2, Gate2>): string {
  const verify = agentNext(`run openintend verify ${id} until it passes, then openintend archive ${id}`);
  const accept = (gate: Gate2) =>
    gate.open
      ? verify
      : gate.reason === 'intent closed'
        ? ownerNext(`openintend approve ${id}`)
        : gate.reason === 'answered fix'
          ? agentNext(`fix the work the acceptance names, and run openintend verify ${id} until it passes`)
          : ownerNext(`openintend accept ${id}, after a passing openintend verify ${id}`);
  if (step === 'intent' || !gates.intent.open) return ownerNext(`openintend approve ${id}`);
  return accept(gates.accept);
}

/** Who opens a closed gate of a change of the earlier workflow. */
export function gateHint(id: string, step: Step): string {
  if (step === 'fidelity') return ownerNext(`openintend fidelity ${id} --review, once the agent has filled fidelity.md`);
  return ownerNext(`openintend approve ${id}`);
}

function render(change: Change, step: string, gate: Gate2, json: boolean | undefined, hint: string): string {
  if (json) {
    const { open, ...rest } = gate;
    return JSON.stringify({ change: change.id, step, open, ...rest, ...(open ? {} : { hint }) }, null, 2);
  }
  if (!gate.open) return `${change.id} ${step}: closed (${gate.reason})\n${hint}`;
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
      const gates = flowGates(change, changeHashes(change), runs);
      const gate = gates[step];
      const hint = gateHint2(change.id, step, gates);
      return { exitCode: gate.open ? 0 : 1, stdout: render(change, opts.step, gate, opts.json, hint), stderr: '' };
    }

    const step = requireStep(opts.step);
    const status = gateStatus(change, changeDigests(change), step);

    const stdout = opts.json
      ? JSON.stringify(
          status.ok
            ? { change: change.id, step, open: true, by: status.approval.by, at: status.approval.at }
            : { change: change.id, step, open: false, reason: status.reason, hint: gateHint(change.id, step) },
          null,
          2,
        )
      : status.ok
        ? `${change.id} ${step}: open (approved by ${status.approval.by} at ${status.approval.at})`
        : `${change.id} ${step}: closed (${status.reason})\n${gateHint(change.id, step)}`;
    return { exitCode: status.ok ? 0 : 1, stdout, stderr: '' };
  });
}
