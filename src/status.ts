import type { RefusalRecord } from './archive/queue.js';
import type { Gate2, Step2, VerifyRun } from './change/gates.js';
import { answerOf, type Decision2 } from './change/load.js';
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
   * The step is the owner's because the loop is blocked, its budget is spent
   * with work left, or it made no progress with work left.
   */
  stop?: 'blocked' | 'budget' | 'no-progress';
  /**
   * The change is finished for the loop: queued for the archive job with nothing left before
   * it (loop-queued). Not an owner's step, so not a `stop`: `approve` reads `stop` alone.
   */
  finished?: 'queued';
}

/** A change queued for the archive job (archive-after-merge): the refusal the job recorded for the commit that queued it now, or null. */
export interface QueueState {
  refusal: RefusalRecord | null;
}

const withNote = (next: Next, note: string | undefined): Next =>
  note === undefined || note === '' ? next : { ...next, note };

/** What `status` has read about one open change. */
export interface VerifiedInput {
  id: string;
  validationErrors: number;
  /**
   * The `delta-item-moved` warnings of the change (archive-keeps-main-green): items its delta
   * names that an archive moved since it was created. Absent reads as none.
   */
  movedItems?: string[];
  /** The change changes nothing: no intent, spec, named capability or risk statement (first-run). */
  empty?: boolean;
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
  /** Queued for the archive job; absent or null when the change holds no queue record. */
  queue?: QueueState | null;
}

/** A run is newer than a decision when its number is higher, or, for a decision without one, its time is later. */
function newerThan(run: VerifyRun | null, decision: Decision2): boolean {
  if (!run) return false;
  return decision.run !== undefined ? run.n > decision.run : run.at > decision.at;
}

/**
 * The single next step for a change: the first rule of the plan's table that
 * applies, and then the budget. A spent budget hands the change to the owner only
 * while there is work left: when the step would be the implementer's, with no owner's
 * step after it, and is not the archive. A change whose latest run passed and is
 * current therefore goes on to the acceptance or the archive whatever the round count.
 * A loop that made no progress is handed to the owner under the same rule; the budget
 * comes first when both hold.
 *
 * A queued change takes the archive job's step in place of the archive: finished, and so no
 * work left. The one exception to "a passing change is never stopped for the budget" is a
 * queued change the job refused for its current queuing commit: its run may pass, but the
 * fix is work left, so a spent budget or no progress hands it to the owner, who grants
 * rounds by approving again. The queue is read inside `stepOf`, after a standing block and
 * a closed intent gate, and before the budget, so neither a queue nor a refusal outranks the owner.
 */
export function nextStepVerified(input: VerifiedInput): Next {
  const next = stepOf(input);
  const workLeft =
    next.who === 'implementer' && next.then === undefined && next.finished === undefined && next.command !== `ivk archive ${input.id}`;
  if (input.loop.budgetSpent && workLeft) return { command: `ivk approve ${input.id}`, who: 'owner', stop: 'budget' };
  if (input.noProgress && workLeft) {
    return {
      command: `ivk approve ${input.id}`,
      who: 'owner',
      stop: 'no-progress',
      note: `${describeNoProgress(input.noProgress)}. The agent may say why: ivk block ${input.id} --reason "<text>"`,
    };
  }
  return next;
}

/** The step of a change that changes nothing. */
export const EMPTY_STEP = 'write its intent (ivk instructions intent says how)';

function stepOf(input: VerifiedInput): Next {
  const { id, gates, decision, lastRun } = input;

  // A change that changes nothing needs its intent, not an approval (first-run).
  if (input.empty) return { command: `${EMPTY_STEP}, then ivk validate`, who: 'implementer' };
  if (input.validationErrors > 0) return { command: 'ivk validate', who: 'implementer' };
  // Its delta no longer applies: corrected to fit after the archive that moved the item, and approved again.
  if ((input.movedItems ?? []).length > 0) {
    return withNote(
      {
        command: `correct ivk/changes/${id}/intents/ to fit the canonical text an archive changed`,
        who: 'implementer',
        then: { command: `ivk approve ${id}`, who: 'owner' },
      },
      input.movedItems!.join('; '),
    );
  }

  if (decision && answerOf(decision.decision) === 'revise-intent' && !gates.intent.open) {
    return withNote(
      {
        command: 'revise the intent',
        who: 'implementer',
        then: { command: `ivk approve ${id}`, who: 'owner' },
      },
      decision.reason,
    );
  }

  if (!gates.intent.open) return { command: `ivk approve ${id}`, who: 'owner' };

  // A block is a signal, not a gate: with the intent gate closed, the approval that opens it also answers the block.
  if (input.loop.blocked) {
    return {
      command: `read the block, then ivk approve ${id} or ivk block ${id} --lift`,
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
      command: `write the spec for what the change alters, then ivk verify ${id}`,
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
      command: `${REPRODUCE}, then ivk verify ${id} --red`,
      who: 'implementer',
      note: `before writing product code; the change ${noReproduction(unreproduced)} (a correction that only removes needs none)`,
    };
  }

  // Red before green: the red run is the step before the product code.
  if (input.missingRed !== undefined && input.missingRed.length > 0) {
    return { command: `ivk verify ${id} --red`, who: 'implementer', note: redStepNote(input.missingRed) };
  }

  if (decision && answerOf(decision.decision) === 'fix' && !newerThan(lastRun, decision)) {
    return withNote(
      { command: `fix the implementation, then ivk verify ${id}`, who: 'implementer' },
      decision.reason,
    );
  }

  if (!lastRun || !lastRun.ok || !input.runCurrent) return { command: `ivk verify ${id}`, who: 'implementer' };

  // Before the acceptance: the agent's own step comes before a person is asked.
  if (input.replayOwed) return { command: `ivk verify ${id} --replay`, who: 'implementer', note: input.replayOwed };

  if (input.reviewAsked && !gates.accept.open) return { command: `ivk accept ${id}`, who: 'owner' };

  // A queued change is never sent to `ivk archive`: the job archives it, or refused it and the fix is next.
  if (input.queue) return queuedStep(id, input.queue);

  return { command: `ivk archive ${id}`, who: 'implementer' };
}

/** What `status` and `loop` name for a queued change where the archive would be next. */
function queuedStep(id: string, queue: QueueState): Next {
  // The archive waits for another open change (archive-keeps-main-green): that change's owner corrects it, nothing is left here.
  const waitsFor = queue.refusal?.waits_for;
  if (waitsFor !== undefined) {
    return {
      command: `nothing: the archive waits until ${waitsFor} is corrected (its owner's step); the next run of the archive job after that archives ${id} without its being queued again`,
      who: 'implementer',
      finished: 'queued',
    };
  }
  if (queue.refusal !== null) {
    return {
      command:
        `correct what the refusal names in a new pull request, run ivk verify ${id} until it passes, then ivk archive ${id} --queue ` +
        'there and merge it with a merge commit: the queuing moves the tool the job uses, and the refusal no longer applies',
      who: 'implementer',
    };
  }
  return { command: `nothing: the archive job archives ${id} after the merge that queued it`, who: 'implementer', finished: 'queued' };
}
