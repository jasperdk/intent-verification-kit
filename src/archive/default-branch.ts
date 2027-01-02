import { git } from '../change/history.js';
import { readDefaultBranch } from '../guard/base-ref.js';
import { agentNext } from '../hints.js';
import { UsageError } from '../project.js';

/** The default branch: its name as messages give it (`origin/main`) and its commit, which is what git is given. */
export interface DefaultBranch {
  name: string;
  commit: string;
}

/**
 * The default branch of the remote, as the local `origin/HEAD` names it, or null. Nothing is
 * fetched. It is read strictly (strict-base): a ref that git could read in its place is a
 * `UsageError`, never a read of that ref.
 */
export function defaultBranch(root: string): DefaultBranch | null {
  const read = readDefaultBranch((args) => git(root, args));
  if (read === null) return null;
  if (!read.ok) throw new UsageError(`The default branch cannot be read: ${read.problem}`, agentNext(read.fix));
  return { name: read.name, commit: read.commit };
}
