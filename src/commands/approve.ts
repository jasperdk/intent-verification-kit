import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { approvalBlocker, approvalTargets, gateStatus, recordApproval, Refusal } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { CAPABILITY_FILES, capabilitiesUnder, type Change, loadChange, type Step } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askName, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { requireStep } from './gate.js';

export interface ApproveOptions {
  cwd: string;
  change: string;
  /** Omit to approve what is next: the plan, or the archive once the work is accepted. */
  step?: string;
  terminal: Terminal;
  /** Looks up the name offered as the default answer; the CLI passes the git user name. */
  defaultName?: () => string | null;
  now?: Date;
}

/** What the reviewer is asked to have read before approving a step. */
function covered(change: Change, step: Step): string[] {
  const base = `openintend/changes/${change.id}`;
  switch (step) {
    case 'intent':
      return [
        `${base}/change.yaml (id "${change.id}", risk "${change.risk}")`,
        ...capabilitiesUnder(join(change.dir, 'intents')).flatMap((c) =>
          CAPABILITY_FILES.filter((name) => existsSync(join(change.dir, 'intents', ...c.split('/'), name))).map(
            (name) => `${base}/intents/${c}/${name}`,
          ),
        ),
      ];
    case 'design':
      return [`${base}/design.md`];
    case 'tasks':
      return [`${base}/tasks.md`];
    case 'fidelity':
      return [`${base}/fidelity.md, including the latest review`];
    case 'archive':
      return [
        'the approved fidelity report',
        ...capabilitiesUnder(join(change.dir, 'intents')).map(
          (c) => `openintend/intents/${c}/ as it is now (it will be created or replaced)`,
        ),
      ];
  }
}

function describe(steps: Step[]): string {
  if (steps.join() === 'intent,design,tasks') return 'the plan (intent, design, tasks)';
  return steps.length === 1 ? `the ${steps[0]} step` : `the ${steps.join(' and ')} steps`;
}

/**
 * Record a person's approval. Refuses without an interactive terminal before
 * doing anything else; there is no way around that check.
 */
export async function runApprove(opts: ApproveOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = (message: string): CommandResult => ({ exitCode: 1, stdout: '', stderr: message });
  try {
    if (!terminal.isTTY) throw new UsageError(`approve ${NEEDS_TERMINAL}`);

    const named = opts.step === undefined ? undefined : requireStep(opts.step);
    const root = requireProjectRoot(opts.cwd);
    const change = loadChange(root, opts.change);
    const digests = changeDigests(change);

    let steps: Step[];
    if (named) {
      steps = [named];
    } else {
      steps = approvalTargets(change, digests);
      if (steps.length === 0) {
        return gateStatus(change, digests, 'fidelity').ok
          ? {
              exitCode: 0,
              stdout: `${change.id}: nothing to approve; ready for "openintend archive ${change.id}"`,
              stderr: '',
            }
          : refuse(
              `${change.id}: nothing to approve yet; the plan is approved and the next step is "openintend fidelity ${change.id} --review"`,
            );
      }
    }

    const blocker = approvalBlocker(change, digests, steps[0]);
    if (blocker) return refuse(blocker);

    const what = describe(steps);
    terminal.write(`Approving ${what} of "${change.id}". This approval covers:\n`);
    for (const step of steps) for (const item of covered(change, step)) terminal.write(`  - ${item}\n`);

    const name = await askName(terminal, opts.defaultName?.() ?? null);
    if (name === null) return refuse('No approval recorded: the reviewer name is empty');

    // The archive of a high-risk change is the last point at which a mistake
    // can be stopped, so it keeps the typed change ID.
    const typedId = change.risk === 'high' && steps.includes('archive');
    const answer = await terminal.ask(
      typedId
        ? `Type the change ID (${change.id}) to approve as ${name}: `
        : `Approve ${what} of "${change.id}" as ${name}? [y/N]: `,
    );
    const confirmed = typedId
      ? answer?.trim() === change.id
      : ['y', 'yes'].includes(answer?.trim().toLowerCase() ?? '');
    if (!confirmed) return refuse('No approval recorded: not confirmed');

    const now = opts.now ?? new Date();
    const recorded = steps.map((step) => recordApproval(change, step, name, now));
    return {
      exitCode: 0,
      stdout: named
        ? `${change.id} ${named}: approved by ${recorded[0].by} at ${recorded[0].at}`
        : `${change.id}: approved ${steps.join(', ')} by ${name} at ${recorded[0].at}`,
      stderr: '',
    };
  } catch (cause) {
    if (cause instanceof UsageError) return { exitCode: 2, stdout: '', stderr: cause.message };
    if (cause instanceof Refusal) return refuse(cause.message);
    throw cause;
  } finally {
    terminal.close();
  }
}
