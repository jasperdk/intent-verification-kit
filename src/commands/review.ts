import { loadChange } from '../change/load.js';
import { type CommandResult, findProjectRoot } from '../project.js';

export interface ReviewOptions {
  cwd: string;
  change: string;
}

/** The one line that sends the old word to the new one. */
export function renamedLine(id: string): string {
  return `"openintend review" is now "openintend accept": run "openintend accept ${id}"`;
}

/**
 * The old name of `accept`. Records nothing, asks nothing and needs no terminal. On an
 * earlier-workflow change it says, as before, that its review is `fidelity --review`;
 * otherwise, the change an intent-driven one or not readable, it names `accept` (exit 2).
 */
export function runReview(opts: ReviewOptions): CommandResult {
  const root = findProjectRoot(opts.cwd);
  let flow: number | undefined;
  try {
    flow = root === null ? undefined : loadChange(root, opts.change).flow;
  } catch {
    flow = undefined;
  }
  if (flow !== undefined && flow !== 2) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `"${opts.change}" is not an intent-driven change: use "openintend fidelity ${opts.change} --review"`,
    };
  }
  return { exitCode: 2, stdout: '', stderr: renamedLine(opts.change) };
}
