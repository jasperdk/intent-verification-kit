/**
 * The words of a tool-call hook that fails, shared by every adapter so that an agent
 * reads the same refusal whatever its harness. A hook that cannot read its input, or
 * fails while it decides, refuses the call: its failure is never why a call goes
 * through. Harness-neutral: an adapter names what it could not read.
 */
import { BUDGET_MS, isOutOfTime, MAX_INPUT } from './budget.js';

/** Where a refusal of the hook's own failure points: it is not a rule being broken. */
export const HOOK_FAILED =
  'This is the hook failing, not a rule being broken. Check the hook ("npm run build", "ivk hooks status") ' +
  'and say so; if the call is needed meanwhile, the owner makes it in their own shell or with "ivk override". ' +
  'Do not work around the hook.';

/** The refusal for input the hook cannot read; `what` says what is wrong with it. */
export function unreadable(what: string): string {
  return `Refused: Intent Verification Kit's hook could not read its input (${what}), so it cannot tell whether this call keeps the rules. ${HOOK_FAILED}`;
}

/**
 * The refusal of a call the hook ran out of time on (hook-shell-spellings): it is refused, never
 * let through and never judged in part.
 */
export function outOfTime(error: unknown): string {
  return (
    `Refused: Intent Verification Kit's hook ran out of time while checking this call (${error instanceof Error ? error.message : String(error)}), ` +
    `so it cannot tell whether the call keeps the rules. Every call shares one budget of ${BUDGET_MS / 1000} seconds, and a call ` +
    'that does not fit in it is refused. Split the command into smaller calls, or write long text to a file with an edit first.'
  );
}

/** The refusal of a hook input larger than the largest the hook reads: refused whole, never cut. */
export function tooLarge(bytes: number): string {
  return (
    `Refused: this call's hook input is too large (${bytes} bytes; the hook reads inputs up to ${MAX_INPUT} bytes, 1 MiB), ` +
    "so it is refused whole rather than judged in part. An edit's input counts too. Split the command, or the text an edit writes, into smaller calls."
  );
}

/** The refusal for a failure while the hook decides; running out of time has its own. */
export function failedWhileChecking(error: unknown): string {
  if (isOutOfTime(error)) return outOfTime(error);
  return (
    `Refused: Intent Verification Kit's hook failed while checking this call (${error instanceof Error ? error.message : String(error)}), ` +
    `so it cannot tell whether the call keeps the rules. ${HOOK_FAILED}`
  );
}
