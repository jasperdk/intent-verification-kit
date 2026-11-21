import { type GateStatus, isAcceptance } from './change/approvals.js';
import type { ReviewRecord, Step } from './change/load.js';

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
