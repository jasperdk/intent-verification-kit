import { flowGates, FLOW2_STEPS, type Gate2, isStep2, type Step2, type VerifyRun } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { withSourceRisk } from '../change/policy.js';
import { type Change, EarlierChangeError, loadChange } from '../change/load.js';
import { zonesIn } from '../guard/zones.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { readRuns } from '../verify/record.js';
import { agentNext, ownerNext } from '../hints.js';

export interface GateOptions {
  cwd: string;
  change: string;
  step: string;
  json?: boolean;
  /**
   * The project whose archives an edit may be carried from, instead of the default branch
   * (carried-edits): the guard names the base branch's checkout. Not a command-line option.
   */
  archives?: string;
  /**
   * The projects whose config gives the risk policy, instead of the default branch
   * (configurable-gates): the guard names the base branch's checkout and its tip. Not a command-line option.
   */
  policyFrom?: string[];
  /**
   * The project whose config counts as the checkout's when it is compared with the policy
   * source (configurable-gates): the guard names the base branch's checkout. Not a command-line option.
   */
  checkoutConfigFrom?: string;
  /**
   * Read a change folder that is a link by its path (linked-change-folders): the guard alone, so that the
   * findings behind a link stay. Not a command-line option: the command refuses such a folder.
   */
  throughLink?: boolean;
}

const STEP_LIST = `${FLOW2_STEPS.slice(0, -1).join(', ')} or ${FLOW2_STEPS.at(-1)}`;

/** The step as `gate` knows it; any other word is wrong usage. */
export function requireStep(step: string): Step2 {
  if (isStep2(step)) return step;
  throw new UsageError(`Unknown step "${step}": use ${STEP_LIST}`, agentNext(`ask for one of the steps ${STEP_LIST}`));
}

/** The verify runs recorded in a change's `verify.yaml`. */
export function recordedRuns(change: Change): VerifyRun[] {
  return readRuns(change.dir);
}

/** Who opens a closed gate, and with what. */
export function gateHint(id: string, step: Step2, gates: Record<Step2, Gate2>): string {
  const verify = agentNext(`run ivk verify ${id} until it passes, then ivk archive ${id}`);
  const accept = (gate: Gate2) =>
    gate.open
      ? verify
      : gate.reason === 'intent closed'
        ? ownerNext(`ivk approve ${id}`)
        : gate.reason === 'answered fix'
          ? agentNext(`fix the work the acceptance names, and run ivk verify ${id} until it passes`)
          : ownerNext(`ivk accept ${id}, after a passing ivk verify ${id}`);
  if (step === 'intent' || !gates.intent.open) return ownerNext(`ivk approve ${id}`);
  return accept(gates.accept);
}

/** The line of an `intent` gate the policy opened below `high` in a project with zones (gate-zone-raise). */
export const ZONE_LINE = 'a zone path needs a change of risk high (force_high in ivk/config.yaml): gate cannot see which paths a change touches, and the guard reports a pull request that touches a zone without one';

/**
 * Where the policy opened the `intent` gate of a change whose own risk is below `high`, in a
 * project with zones: the zone raise is the guard's, since `gate` cannot know the paths a change
 * will touch, so `gate` says what the guard asks. Null elsewhere.
 */
export function zoneLine(change: Change, step: Step2, gate: Gate2): string | null {
  if (step !== 'intent' || !gate.open || gate.policy === undefined || change.risk === 'high') return null;
  return zonesIn(change.root).patterns.length > 0 ? ZONE_LINE : null;
}

function render(change: Change, step: Step2, gate: Gate2, json: boolean | undefined, hint: string): string {
  const zones = zoneLine(change, step, gate);
  if (json) {
    const { open, ...rest } = gate;
    return JSON.stringify({ change: change.id, step, open, ...rest, ...(open ? {} : { hint }), ...(zones === null ? {} : { zones }) }, null, 2);
  }
  if (!gate.open) return `${change.id} ${step}: closed (${gate.reason})\n${hint}`;
  const line = `${change.id} ${step}: open (${gate.note ?? `approved by ${gate.by} at ${gate.at}`})`;
  return zones === null ? line : `${line}\nNote: ${zones}.`;
}

/** Exit 0 if the step is open, 1 if not. */
export function runGate(opts: GateOptions): CommandResult {
  return usageGuard(() => {
    let change: Change;
    try {
      change = loadChange(requireProjectRoot(opts.cwd), opts.change, { throughLink: opts.throughLink === true });
    } catch (cause) {
      // An unknown step is reported before a missing project or change, but not before a change of the earlier workflow.
      if (!(cause instanceof EarlierChangeError)) requireStep(opts.step);
      throw cause;
    }

    if (opts.archives !== undefined) change = { ...change, archives: opts.archives };
    if (opts.policyFrom !== undefined) change = { ...change, policyFrom: opts.policyFrom };
    if (opts.checkoutConfigFrom !== undefined) change = { ...change, checkoutConfigFrom: opts.checkoutConfigFrom };
    change = withSourceRisk(change);
    const step = requireStep(opts.step);
    // Only the archive gate reads verify runs, so only it depends on verify.yaml.
    const runs = step === 'archive' ? recordedRuns(change) : [];
    const gates = flowGates(change, changeHashes(change), runs);
    const gate = gates[step];
    return { exitCode: gate.open ? 0 : 1, stdout: render(change, step, gate, opts.json, gateHint(change.id, step, gates)), stderr: '' };
  });
}
