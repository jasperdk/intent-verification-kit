// ci-cost: when a run of the suite ends, append the ten test files that took longest to the
// run's summary, where the run names a summary file (GitHub's GITHUB_STEP_SUMMARY). A file whose
// time grows is then seen in the run that shows it. A local run names no file and writes nothing.
import { appendFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';

export interface FileTime {
  /** The test file, by its path from the project's root. */
  file: string;
  ms: number;
}

/** The `n` files that took longest, longest first; files that took the same time by name. */
export function longest(files: FileTime[], n = 10): FileTime[] {
  return [...files].sort((a, b) => b.ms - a.ms || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0)).slice(0, n);
}

/** The summary's text for a run of these files, with a note on the machine; empty when no file ran. */
export function summaryOf(files: FileTime[], note = ''): string {
  if (files.length === 0) return '';
  const rows = longest(files).map((f) => `| \`${f.file}\` | ${(f.ms / 1000).toFixed(1)} |`);
  const total = files.reduce((sum, f) => sum + f.ms, 0);
  return [
    '',
    '### The ten test files that took longest',
    '',
    `Of ${files.length} test files, which took ${(total / 1000).toFixed(1)} s together (the tests and their hooks, summed over the workers).${note === '' ? '' : ` ${note}`}`,
    '',
    '| Test file | Seconds |',
    '|---|---|',
    ...rows,
    '',
  ].join('\n');
}

/** Append the summary where `env` names a summary file. Whether it was written; never throws. */
export function writeSummary(env: NodeJS.ProcessEnv, files: FileTime[]): boolean {
  const file = env.GITHUB_STEP_SUMMARY;
  const text = summaryOf(files, machine(env));
  if (file === undefined || file === '' || text === '') return false;
  try {
    appendFileSync(file, text);
    return true;
  } catch {
    return false;
  }
}

/** The cores the run had and the most workers it was allowed: what a change of the workers is measured against. */
export function machine(env: NodeJS.ProcessEnv, cores = availableParallelism()): string {
  const workers = env.VITEST_MAX_WORKERS === undefined || env.VITEST_MAX_WORKERS === '' ? "Vitest's default number of workers" : `at most ${env.VITEST_MAX_WORKERS} workers`;
  return `The machine has ${cores} cores and the run had ${workers}.`;
}

interface Module {
  relativeModuleId: string;
  diagnostic(): { duration: number };
}

interface Project {
  vitest: { state: { getTestModules(): Module[] } };
}

/**
 * Vitest's global setup (vitest.config.ts): nothing to set up, and when the run ends, the
 * summary. Not a reporter, so the run's reporters stay what tests/ci.test.ts pins.
 */
export default function setup(project: Project): () => void {
  return () => {
    try {
      const written = writeSummary(
        process.env,
        project.vitest.state.getTestModules().map((m) => ({ file: m.relativeModuleId, ms: m.diagnostic().duration })),
      );
      // Also in the run's log, which is read where the summary is not.
      if (written) console.log(machine(process.env));
    } catch {
      // The summary is a help to the reader of a run, never a reason for the run to fail.
    }
  };
}
