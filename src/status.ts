import { type GateStatus, isAcceptance } from './change/approvals.js';
import type { Gate2, Step2, VerifyRun } from './change/gates.js';
import type { Decision2, ReviewRecord, Step } from './change/load.js';

/** Whose a step is. Approvals and reviews are always the owner's. */
export type Who = 'implementer' | 'owner';

export interface Next {
  command: string;
  who: Who;
  then?: { command: string; who: Who };
  note?: string;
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
  /** The change's effective risk is `high`, so a review is asked. */
  reviewAsked: boolean;
  /** Every capability with an intent has a spec. */
  hasSpec: boolean;
  /** The changed outcomes and constraints the change's own spec does not cover, as `<capability>: <kind> "<name>"`. */
  uncovered: string[];
  lastRun: VerifyRun | null;
  /** The last run checked the merged intent and spec as they are now. */
  runCurrent: boolean;
  /** The latest review decision. */
  decision: Decision2 | undefined;
}

/** A run is newer than a decision when its number is higher, or, for a decision without one, its time is later. */
function newerThan(run: VerifyRun | null, decision: Decision2): boolean {
  if (!run) return false;
  return decision.run !== undefined ? run.n > decision.run : run.at > decision.at;
}

/** The single next step for a `flow: 2` change: the first rule of the plan's table that applies. */
export function nextStepVerified(input: VerifiedInput): Next {
  const { id, gates, decision, lastRun } = input;

  if (input.validationErrors > 0) return { command: 'openintend validate', who: 'implementer' };

  if (decision?.decision === 'reopen' && !gates.intent.open) {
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

  if (!input.hasSpec || input.uncovered.length > 0) {
    return {
      command: `write the spec for what the change alters, then openintend verify ${id}`,
      who: 'implementer',
      note:
        input.uncovered.length > 0
          ? `not covered by the change's own spec: ${input.uncovered.join('; ')}`
          : 'derive the spec and implement it first',
    };
  }

  if (decision?.decision === 'correct' && !newerThan(lastRun, decision)) {
    return withNote(
      { command: `correct the implementation, then openintend verify ${id}`, who: 'implementer' },
      decision.reason,
    );
  }

  if (!lastRun || !lastRun.ok || !input.runCurrent) return { command: `openintend verify ${id}`, who: 'implementer' };

  if (input.reviewAsked && !gates.review.open) return { command: `openintend review ${id}`, who: 'owner' };

  return { command: `openintend archive ${id}`, who: 'implementer' };
}
