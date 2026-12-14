# Design: reuse-verify-run

## Approach

A verify run records one more value, `state`: a hash of every file a check could read.
`archive` compares it with the files as they are. Equal, and the latest run passed on
the current intent and spec: it publishes on that run and runs nothing. Anything else:
it runs the checks as before.

## Modules

- `src/verify/state.ts` (new): `checkedState(root, id)`. Walks the project root in
  sorted order and hashes each file's path and content. Skips `.git` and
  `node_modules` at any depth and, in the change's own folder, `change.yaml`,
  `verify.yaml`, `fidelity.md`, `loop.yaml` and `reviews/`. A link is hashed as its
  target path and not followed. Returns `null` when a file cannot be read.
- `src/verify/record.ts`: `VerifyRun.state?`, and `recordPublished(changeDir, n)`, which
  writes `published: <n>` beside `runs:`.
- `src/verify/verify.ts`: `verifyChange` takes the state before the first command and
  again after the last, and records it only when both are equal and not `null`.
- `src/archive/verified.ts`: `archiveVerified(change, now, runner, fresh)`. After the
  read-only refusals, `reusableRun` returns the latest run when it passed with at least
  one check, on the current hashes, with a `state` equal to `checkedState` now. With
  one, `verifyChange` is skipped. The second pass of the read-only checks and the
  fingerprint comparison stay for both paths. On success it calls `recordPublished`
  before the folder moves, and the ledger event gets `run` and `run_by`.
- `src/ledger.ts`: `ArchiveEvent3.run?` and `run_by?`, written last by `formatLine`,
  after `corrects`, so every existing line keeps its bytes.
- `src/commands/archive.ts`, `src/cli.ts`: `--fresh`; the output line and `--json`
  (`run`, `reused`) say which path was taken.

## The invariant tests

`tests/invariants/support/model.ts` gets a counter for edits to `design.md`,
`tasks.md` and `progress.md`, a `reusable` rule and an `archive` that publishes on the
last run when it is reusable. `support/steps.ts` checks, for every archive, that a run
was recorded exactly when the model says archive ran the checks, and has two more
starts: archived on the last run although a check would fail, and archived after an
edit on the checks archive ran. `INVARIANTS.md` and the `invariant-tests` spec (a spec
delta in this change) say the same.

## Out of scope

Reuse by `verify`. A cache per check command. Using git to list the files: the tool
does not need a repository, and a hash of the files on disk also sees what git ignores.
