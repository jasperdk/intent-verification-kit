# Design: no-temp-leftovers

## Approach

Most of the ground is on `main` already (#625): `src/temp.ts` gives each process one root
in the system temp folder (`ivk-run-<random>`), with one detached watcher
(`src/verify/cleanup.ts`) per root. The process removes the root at exit; the watcher
removes it when the process ends some other way. Every command outside the guard makes its
folders there. This change adds:

1. **The guard's three files** (`src/commands/guard.ts`, `src/guard/approved.ts`,
   `src/guard/move.ts`) move onto `makeTemporaryFolder`/`removeTemporaryFolder`. The guard
   also removes what it made when the tip worktree fails after the base worktree was added,
   and `copyForJudging` removes its folder when the copy throws. Taken from the patch of
   openintend-249, merged by hand where `guard.ts` moved on.
2. **One list of prefixes**, `TEMP_PREFIXES` in `src/temp.ts`: `ivk-run-`, `ivk-replay-`,
   `ivk-guard-`, `ivk-bench-`, `ivk-moved-`, `ivk-owner-`, `ivk-report-`, `ivk-release-`,
   `ivk-archive-`, `ivk-eval-`. Each is `ivk-` and a word. Every name ivk chooses under the
   temp folder starts with one, also names inside the root, so a name never depends on
   where it is made. Names from earlier versions are in it (`ivk-guard-`, `ivk-bench-`,
   `ivk-moved-` were made directly in the temp folder), so the sweep takes their leftovers.
   `ivk-before-` is not in it and starts with none of them. Nor are the test suite's
   `ivk-test-run-`, a test's `ivk-head-` or `ivk-tempdir-`.
3. **The sweep**, `sweepTemporaryFolder` in `src/temp.ts`. It runs once per temp folder
   and process, just before the first root (or a replay's tree) is made there. So it
   runs only in a process that creates a temporary folder, before it creates one. Hooks and
   read commands make none, so they never sweep. It reads the temp folder one entry at a
   time (`opendirSync`). It looks at no more than 1,000 entries and stops after 500 ms.
   An entry is removed only when all of these hold:
   - it is directly in the temp folder;
   - its name starts with a prefix from the list;
   - `lstat` says it is not a link;
   - its owner is the current user (where `process.getuid` is missing, as on Windows, the
     user's own temp folder counts as theirs);
   - its own modification time is more than 24 hours old.

   Removal walks the entry with `lstat` and never follows a link: a link inside is
   unlinked, not entered. The walk checks the deadline between entries. When it runs out
   of time, or something cannot be removed, the entry's modification time is set back to
   what it was. Removing part of it changed that time, and setting it back keeps the entry
   old for the next sweep. Every error is caught and nothing is printed, so the exit code,
   the output and the error output stay as they are.
4. **Keeping a long run's folder fresh.** The watcher (`cleanup.ts`) sets the modification
   time of the folder it watches every 10 minutes while its process runs (the spec allows
   an hour). The watcher is its own process, so this works while the CLI is blocked in a
   check (`spawnSync`). That covers the root, and a replay's tree, which has its own
   watcher. The interval can be shortened for the tests with `IVK_TEMP_TOUCH_MS`, an
   internal setting `docs/development.md` names. The CLI adds no timer.
5. **Signals stay the watcher's** (see the decision below). SIGINT and SIGTERM end the
   CLI at once, as before, also while it waits in a check. The watcher sees its pipe close
   and removes the root or tree within moments of the end, and the process's exit code is
   the signal's. The tests wait for the folder to empty after the end (`leftAfter`).
6. **The scripts.** `scripts/prepublish.mjs` makes its `ivk-release-` folder with
   `makeTemporaryFolder` from the repository's built `dist/temp.js`. It imports that file
   after its build step, so it never runs a `dist/` it did not just build. That gives the
   script the sweep and the watcher. Its exit and signal removal stay as they are.
   `scripts/archive-job.mjs` is owner-only (the guard's rule E), so this change does not
   touch it. Its fix, the patch below, goes in the pull request description for the owner
   to apply. The job's ivk children (guard, archive, ledger) sweep and clean up through
   `temp.ts` once the job's pinned tool has this change.
7. **The eval runner.** Every `oi-eval-` name becomes `ivk-eval-`. When `removeWorkspace`
   gives up (EBUSY, EPERM, ENOTEMPTY after retries), `runIn` prints
   `Kept the eval workspace <path>: it could not be removed; a later run's sweep removes it.`
   to error output and no longer calls `removeTemporaryFolder` on it. The workspace stays
   for the sweep, and the run is still recorded. For the test, `RunOptions` takes an
   optional `removeWith`, the remover `removeWorkspace` uses. The CLI never sets it.

## Files

- `src/temp.ts`: `TEMP_PREFIXES`, `sweepTemporaryFolder`, sweep-once in `rootIn`, the touch
  interval passed to the watcher.
- `src/verify/cleanup.ts`: the periodic touch. It accepts every prefix of a root or a tree
  it watches (`ivk-run-`, `ivk-replay-`), as before.
- `src/verify/tree.ts`: sweeps before it makes its tree.
- `src/commands/guard.ts`, `src/guard/approved.ts`, `src/guard/move.ts`: onto `temp.ts`.
- `src/owner-step.ts`: `ivk-owner-step-` stays (it starts with `ivk-owner-`); `ivk-before-` is unchanged.
- `scripts/prepublish.mjs`: `makeTemporaryFolder` from `dist/temp.js`.
- `evals/src/*`: the rename; `run.ts` names a kept workspace.
- `tests/no-temp-leftovers.test.ts`: one test per scenario of the spec.
- `README.md`, `docs/development.md`, `docs/commands/verify.md` (and the pages the
  documentation test reads): the promise, the one folder left on purpose, the limits and
  the sweep.

## Out of scope

- `scripts/archive-job.mjs` and `.github/workflows/`: owner-only (see the patch in the
  pull request). Without that patch the job still leaves an empty `ivk-archive-commit-`
  folder per run. On a CI runner the temp folder is thrown away with the runner, and any
  later ivk run on the same machine sweeps the folder after a day.
- What a project's own checks or an eval's agent leave in the temp folder (the intent's
  *My call*).
- The test suite's folders (`tests/helpers/temp-root.ts`), which are the repository's
  convention.
- Sweeping beyond the first 1,000 entries of a temp folder that holds more: a later run
  reaches them only as earlier ones are removed.

### Decision: Signals are the watcher's
Applies to: project
Chosen: The CLI adds no SIGINT or SIGTERM listener for its temporary folders. The detached watcher of the process's root (and of a replay's tree) removes them when its pipe closes, and it also keeps them fresh for the sweep.
Reason: While a check or git runs through `spawnSync`, no listener of the CLI runs. A listener would either do nothing or keep the CLI alive until the check ends, and SIGKILL reaches no listener at all. A separate process is the one place that can act on every way out.
Rejected: A signal listener that removes the folders and raises the signal again. It ends the CLI only after the check returns, and it does nothing on SIGKILL. A timer in the CLI to touch a long run's folder, which does not fire during a check either.
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"`
