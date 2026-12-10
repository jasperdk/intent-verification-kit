import { type GateStatus, isAcceptance } from './change/approvals.js';
import type { Gate2, Step2, VerifyRun } from './change/gates.js';
import { answerOf, type Decision2, type ReviewRecord, type Step } from './change/load.js';
import { describeNoProgress, type NoProgress } from './loop/progress.js';
import type { LoopState } from './loop/state.js';
import { type ItemRed, noReproduction, redStepNote, REPRODUCE } from './verify/red.js';

/** Whose a step is. Approvals and reviews are always the owner's. */
export type Who = 'implementer' | 'owner';

export interface Next {
  command: string;
  who: Who;
  then?: { command: string; who: Who };
  note?: string;
  /**
   * Flow 2: the step is the owner's because the loop is blocked, its budget is spent
   * with work left, or it made no progress with work left.
   */
  stop?: 'blocked' | 'budget' | 'no-progress';
}

export interface StatusReport {
  implementation: string;
  rows: number;
  notAddressed: number;
  completeness: number;
  correctness: number | null;
}

/** What `status` has read about one open change. */
export interface StatusInput {
  id: string;
  validationErrors: number;
  gates: Record<Step, GateStatus>;
  /** The latest review. */
  review: ReviewRecord | undefined;
  report: StatusReport | null;
}

const PLAN: readonly Step[] = ['intent', 'design', 'tasks'];

const withNote = (next: Next, note: string | undefined): Next =>
  note === undefined || note === '' ? next : { ...next, note };

/** The single next step for a change: the first rule of the design's table that applies. */
export function nextStep(input: StatusInput): Next {
  const { id, gates, review, report } = input;

  if (input.validationErrors > 0) return { command: 'openintend validate', who: 'implementer' };

  const reopened = PLAN.some((step) => {
    const gate = gates[step];
    return !gate.ok && gate.reason === 'superseded by reopen';
  });
  if (review?.decision === 'reopen' && reopened) {
    return withNote(
      {
        command: 'revise the intent',
        who: 'implementer',
        then: { command: `openintend approve ${id}`, who: 'owner' },
      },
      review.reason,
    );
  }

  if (PLAN.some((step) => !gates[step].ok)) return { command: `openintend approve ${id}`, who: 'owner' };

  if (report === null || report.notAddressed > 0) {
    return {
      command: `openintend fidelity ${id}`,
      who: 'implementer',
      note: 'implement the tasks, then fill the report',
    };
  }

  if (review?.decision === 'correct' && review.implementation === report.implementation) {
    return withNote(
      { command: 'correct the implementation and update the reference in fidelity.md', who: 'implementer' },
      review.reason,
    );
  }

  if (!isAcceptance(review?.decision)) return { command: `openintend fidelity ${id} --review`, who: 'owner' };
  if (!gates.fidelity.ok) return { command: `openintend approve ${id} fidelity`, who: 'owner' };
  if (!gates.archive.ok) return { command: `openintend approve ${id}`, who: 'owner' };
  return { command: `openintend archive ${id}`, who: 'implementer' };
}

/** What `status` has read about one open `flow: 2` change. */
export interface VerifiedInput {
  id: string;
  validationErrors: number;
  gates: Record<Step2, Gate2>;
  /** The change's effective risk is `high`, so an acceptance may be asked. */
  reviewAsked: boolean;
  /** Every capability with an intent has a spec. */
  hasSpec: boolean;
  /** The changed outcomes and constraints the change's own spec does not cover, as `<capability>: <kind> "<name>"`. */
  uncovered: string[];
  lastRun: VerifyRun | null;
  /** The last run checked the merged intent and spec as they are now. */
  runCurrent: boolean;
  /** The latest acceptance. */
  decision: Decision2 | undefined;
  /** Where the change's loop stands: its rounds, its budget and a standing block. */
  loop: LoopState;
  /** The loop made no progress: the same checks kept failing (`noProgress`); absent or null when it moves. */
  noProgress?: NoProgress | null;
  /** A change bound to red before green: its new items not seen red. Absent or empty for any other change. */
  missingRed?: ItemRed[];
  /** The archived changes a bound change corrects without a reproduction; absent or empty when none is owed. */
  unreproduced?: string[];
  /** Why `archive` waits for a replay (`replayOwed`); null or absent when it does not. */
  replayOwed?: string | null;
}

/** A run is newer than a decision when its number is higher, or, for a decision without one, its time is later. */
function newerThan(run: VerifyRun | null, decision: Decision2): boolean {
  if (!run) return false;
  return decision.run !== undefined ? run.n > decision.run : run.at > decision.at;
}

/**
 * The single next step for a `flow: 2` change: the first rule of the plan's table that
 * applies, and then the budget. A spent budget hands the change to the owner only
 * while there is work left: when the step would be the implementer's, with no owner's
 * step after it, and is not the archive. A change whose latest run passed and is
 * current therefore goes on to the acceptance or the archive whatever the round count.
 * A loop that made no progress is handed to the owner under the same rule; the budget
 * comes first when both hold.
 */
export function nextStepVerified(input: VerifiedInput): Next {
  const next = stepOf(input);
  const workLeft = next.who === 'implementer' && next.then === undefined && next.command !== `openintend archive ${input.id}`;
  if (input.loop.budgetSpent && workLeft) return { command: `openintend approve ${input.id}`, who: 'owner', stop: 'budget' };
  if (input.noProgress && workLeft) {
    return {
      command: `openintend approve ${input.id}`,
      who: 'owner',
      stop: 'no-progress',
      note: `${describeNoProgress(input.noProgress)}. The agent may say why: openintend block ${input.id} --reason "<text>"`,
    };
  }
  return next;
}

function stepOf(input: VerifiedInput): Next {
  const { id, gates, decision, lastRun } = input;

  if (input.validationErrors > 0) return { command: 'openintend validate', who: 'implementer' };

  if (decision && answerOf(decision.decision) === 'revise-intent' && !gates.intent.open) {
    return withNote(
      {
        command: 'revise the intent',
        who: 'implementer',
        then: { command: `openintend approve ${id}`, who: 'owner' },
      },
      decision.reason,
    );
  }

  if (!gates.intent.open) return { command: `openintend approve ${id}`, who: 'owner' };

  // A block is a signal, not a gate: with the intent gate closed, the approval that opens it also answers the block.
  if (input.loop.blocked) {
    return {
      command: `read the block, then openintend approve ${id} or openintend block ${id} --lift`,
      who: 'owner',
      stop: 'blocked',
      note: input.loop.blocked.reason,
    };
  }

  // A correcting change starts with the scenario that shows the fault, whatever else its spec needs.
  const unreproduced = input.unreproduced ?? [];
  if (!input.hasSpec || input.uncovered.length > 0) {
    const first =
      unreproduced.length > 0
        ? `before writing product code, start with the scenario that reproduces the fault in ${unreproduced.join(', ')}` +
          ' (a correction that only removes needs none); '
        : '';
    return {
      command: `write the spec for what the change alters, then openintend verify ${id}`,
      who: 'implementer',
      note:
        first +
        (input.uncovered.length > 0
          ? `not covered by the change's own spec: ${input.uncovered.join('; ')}`
          : 'derive the spec and implement it first'),
    };
  }

  if (unreproduced.length > 0) {
    return {
      command: `${REPRODUCE}, then openintend verify ${id} --red`,
      who: 'implementer',
      note: `before writing product code; the change ${noReproduction(unreproduced)} (a correction that only removes needs none)`,
    };
  }

  // Red before green: the red run is the step before the product code.
  if (input.missingRed !== undefined && input.missingRed.length > 0) {
    return { command: `openintend verify ${id} --red`, who: 'implementer', note: redStepNote(input.missingRed) };
  }

  if (decision && answerOf(decision.decision) === 'fix' && !newerThan(lastRun, decision)) {
    return withNote(
      { command: `fix the implementation, then openintend verify ${id}`, who: 'implementer' },
      decision.reason,
    );
  }

  if (!lastRun || !lastRun.ok || !input.runCurrent) return { command: `openintend verify ${id}`, who: 'implementer' };

  // Before the acceptance: the agent's own step comes before a person is asked.
  if (input.replayOwed) return { command: `openintend verify ${id} --replay`, who: 'implementer', note: input.replayOwed };

  if (input.reviewAsked && !gates.accept.open) return { command: `openintend accept ${id}`, who: 'owner' };

  return { command: `openintend archive ${id}`, who: 'implementer' };
}
