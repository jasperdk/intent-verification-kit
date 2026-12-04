// Runs the generated tests once and holds them to their time budget:
//
//   node tests/invariants/support/budget.mjs
//
// It exits 1 when the run fails or takes longer than 120 seconds, 0 otherwise. The
// time is that of the whole command, the build before the tests included, with the
// default number of cases: INVARIANT_RUNS is for longer local runs and is not passed on.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIMIT_SECONDS = 120;
export const COMMAND = 'npx vitest run tests/invariants';

/** What a run that ended with a status after some seconds comes to: the exit code and the line to print. */
export function verdict({ status, seconds, limit = LIMIT_SECONDS }) {
  if (status === null) {
    return { exitCode: 1, line: `invariants: the run did not finish (no exit code) after ${seconds.toFixed(1)} s` };
  }
  if (status !== 0) return { exitCode: 1, line: `invariants: the run failed (exit ${status}) after ${seconds.toFixed(1)} s` };
  if (seconds > limit) {
    // Two decimals, so that a run just over the limit is not printed as the limit itself.
    return { exitCode: 1, line: `invariants: passed in ${seconds.toFixed(2)} s, over the limit of ${limit} s` };
  }
  return { exitCode: 0, line: `invariants: passed in ${seconds.toFixed(1)} s, limit ${limit} s` };
}

function main() {
  const repo = fileURLToPath(new URL('../../..', import.meta.url));
  const env = { ...process.env };
  delete env.INVARIANT_RUNS;

  const started = performance.now();
  // Through the shell, as a check command runs: `npx` is a script on Windows.
  const run = spawnSync(COMMAND, { cwd: repo, env, shell: true, stdio: 'inherit' });
  const seconds = (performance.now() - started) / 1000;

  if (run.error) console.error(`invariants: could not run "${COMMAND}": ${run.error.message}`);
  const { exitCode, line } = verdict({ status: run.status, seconds });
  (exitCode === 0 ? console.log : console.error)(line);
  process.exitCode = exitCode;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
