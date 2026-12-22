// hook-shell-spellings: commands the recorded base refused that a later change allows on
// purpose. The corpus property ("the base's refusals hold") leaves out a command one of these
// matches. Each entry names the change whose approved intent allows it; the test checks that the
// change exists, so an exception comes only with a change the owner approves. Empty until such
// a change is built: this change allows nothing the base refused.

export interface Exception {
  /** The change whose approved intent allows these commands (its folder under ivk/changes/ or the archive). */
  change: string;
  /** What is allowed, in a sentence. */
  why: string;
  /** Whether a command of the corpus is one of them. */
  matches(command: string): boolean;
}

export const EXCEPTIONS: Exception[] = [];
