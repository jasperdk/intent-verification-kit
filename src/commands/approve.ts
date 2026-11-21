import { join } from 'node:path';
import { approvalBlocker, recordApproval, Refusal } from '../change/approvals.js';
import { changeDigests } from '../change/digest.js';
import { capabilitiesUnder, type Change, loadChange, type Step } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { requireStep } from './gate.js';

export interface ApproveOptions {
  cwd: string;
  change: string;
  step: string;
  terminal: Terminal;
  now?: Date;
}

/** What the reviewer is asked to have read before approving a step. */
function covered(change: Change, step: Step): string[] {
  const base = `openintend/changes/${change.id}`;
  switch (step) {
    case 'intent':
      return [
        `${base}/change.yaml (id "${change.id}", risk "${change.risk}")`,
        ...capabilitiesUnder(join(change.dir, 'intents')).map((c) => `${base}/intents/${c}/intent.md`),
      ];
    case 'design':
      return [`${base}/design.md`, 'the approved intent'];
    case 'tasks':
      return [`${base}/tasks.md`, 'the approved design'];
    case 'fidelity':
      return [`${base}/fidelity.md, including the latest review`, 'the approved tasks'];
    case 'archive':
      return [
        'the approved fidelity report',
        ...capabilitiesUnder(join(change.dir, 'intents')).map(
          (c) => `openintend/intents/${c}/ as it is now (it will be created or replaced)`,
        ),
      ];
  }
}

/**
 * Record a person's approval of a step. Refuses without an interactive
 * terminal before doing anything else; there is no way around that check.
 */
export async function runApprove(opts: ApproveOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = (message: string): CommandResult => ({ exitCode: 1, stdout: '', stderr: message });
  try {
    if (!terminal.isTTY) throw new UsageError(`approve ${NEEDS_TERMINAL}`);

    const step = requireStep(opts.step);
    const change = loadChange(requireProjectRoot(opts.cwd), opts.change);

    const blocker = approvalBlocker(change, changeDigests(change), step);
    if (blocker) return refuse(blocker);

    terminal.write(`Approving the ${step} step of "${change.id}". This approval covers:\n`);
    for (const item of covered(change, step)) terminal.write(`  - ${item}\n`);

    const name = await terminal.ask('Your name: ');
    if (name === null || name.trim() === '') {
      return refuse('No approval recorded: the reviewer name is empty');
    }
    const typed = await terminal.ask(`Type the change ID (${change.id}) to approve: `);
    if (typed === null || typed.trim() !== change.id) {
      return refuse('No approval recorded: the change ID was not confirmed');
    }

    const approval = recordApproval(change, step, name, opts.now ?? new Date());
    return {
      exitCode: 0,
      stdout: `${change.id} ${step}: approved by ${approval.by} at ${approval.at}`,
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
