/** A request the workflow does not allow right now: exit 1. `hint` says what to do next (see `src/hints.ts`). */
export class Refusal extends Error {
  readonly reason: string;
  readonly hint: string;
  constructor(reason: string, hint = '') {
    super(hint === '' ? reason : `${reason}\n${hint}`);
    this.reason = reason;
    this.hint = hint;
  }
}
