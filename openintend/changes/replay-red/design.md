# Design: replay-red

Not approved; the intent wins where the two differ. Written before the intent is
approved so the owner can see the approach; it changes as the work teaches.

## Approach

A red run gains two fields, `commit` and `clean`. Replay is one function in a new
`src/verify/replay.ts`: for each item seen red, take the red run that saw it red for
its present hash, group the items by that run's commit, and per commit build a
temporary tree (product code from the commit, test side from the present checkout),
run the optional setup command there, run the present checks of those items there,
and judge each item with the same rule a red run uses (`src/verify/red.ts`). The
result is appended to `verify.yaml` as `kind: replay` for an open change and printed.
CI calls the same function for every change the pull request carries a new red run for.

## The record

A red run, in a git repository:

```yaml
- n: 4
  kind: red
  commit: 1d959eb...   # git rev-parse HEAD when the run started
  clean: true          # git status --porcelain was empty when the run started
  ...                  # as today
```

Both fields are absent outside git and on older runs. Their absence exempts only a red
run already on the base branch; CI treats a new red run without them as `cannot
replay` (see The command). `verify.yaml` is excluded from
the cleanliness test only when it is the one file changed, since an earlier red run of
the same change wrote it.

A replay:

```yaml
- n: 7
  kind: replay
  at: ...
  by: verify
  intent: <hash>
  spec: <hash>
  checks: 3
  passed: 1
  failed: 2
  unchecked: 0
  ok: true             # every item: replayed and did what its class says, or not replayed
  results: [...]       # one CheckRecord per distinct command, as today
  items:
    - capability: replay
      kind: scenario
      criterion: ...
      name: ...
      class: new       # new | baseline
      hash: <itemHash>
      red_run: 4
      commit: 1d959eb...
      replay: passed   # passed | failed | not replayed | cannot replay
      reason: ...      # for failed, not replayed and cannot replay
```

`readRuns` (the green runs) leaves out `kind: replay` as it leaves out `kind: red`;
`runFault` checks the new fields; older files read as before.

## The temporary tree

- `mkdtemp` under the system temp directory; `git archive <commit> | tar -x` into it.
  No `git worktree add`, no checkout, no stash: nothing in the starting checkout's
  working tree, index, refs or worktree list changes.
- The test side is laid over it: every file of the present checkout (tracked or not,
  ignored files left out) that a `verify.test_paths` glob matches is copied in, and
  every file under the commit that a glob matches but the present checkout does not
  have is deleted. Globs use the matcher of `src/guard/zones.ts`.
- The change's spec is read from the present checkout; the tree needs no `openintend/`.
- `verify.replay_setup`, when set, runs in the tree first with `OPENINTEND_CHECKOUT`
  set to the starting checkout's root, under `verify.timeout_seconds`. A failing setup
  makes every item of that commit `cannot replay`, with the end of its output.
- The tree is removed in a `finally`, and by `SIGINT`/`SIGTERM` handlers installed for
  the duration of the replay. A check that times out is killed as `verify` kills one
  today, then the tree is removed.

## Which items, and how they are judged

- Items seen red for their present hash, per `red-before-green`. An item never seen
  red is not replayed (it already fails `verify` on a bound change).
- `cannot replay`: the red run has no `commit`, has `clean: false`, or its commit is
  not in the repository (`git cat-file -e <commit>^{commit}`). These fail the replay.
- `not replayed`: the item has a `REPLAY: none (<reason>)` line in the spec, beside
  its `CHECK` lines, in the shape of `CHECK: none (<reason>)`. `validate` requires the
  reason. These do not fail the replay. `REPLAY` lines are left out of `itemHash`, as
  `BASELINE` lines are, so adding one does not make a red stale.
- A new item `passed` when each of its checks is red by the red-run rule; when
  `red-for-the-right-reason` is built that rule leaves out errors, and replay gets that
  for free by calling it. A baseline `passed` when each of its checks passed.

## The command

- `openintend verify <change> --replay`: replays one open change, appends the replay,
  exits `0` or `1`. Writes no `fidelity.md`.
- `openintend verify --replay --since <ref>` (CI): replays every change, open or under
  `changes/archive/`, whose `verify.yaml` has a red run that is not in that file at
  `<ref>`, with or without a `commit`. A red run is on the base branch only when that
  file at `<ref>` (under the change's open or archived path) has a red run equal to it
  in every field; any other red run is new. A new red run without `commit`, or with
  `clean: false`, makes its items `cannot replay` and fails CI: a red run written by
  hand cannot slip past by leaving the fields out. Appends nothing. Exits `0` when
  there is nothing to replay.
- Exit `2`: no `verify.test_paths`; not a git repository; `--replay` with `--red`,
  `--list` or `--results`; `--replay` with neither a change nor `--since`.

## Config

```yaml
verify:
  test_paths: ["tests/**", "evals/tests/**"]
  replay_setup: 'ln -s "$OPENINTEND_CHECKOUT/node_modules" node_modules && npm run build'
  replay_required: false
```

Three new `ConfigKey` rows in `src/project.ts`, all `read`. `replay_required: true`
makes `gate <change> archive` and `archive` require a replay with `ok: true` whose
`spec` hash is the present one; off by default. This repository sets the first two
and leaves the third off. The exact globs are decided while building, from where this
repository's tests live.

## CI

`ci.yml`, job `verify`: `actions/checkout` with `fetch-depth: 0` so red commits are
present, and a step on pull requests only, after `verify --results`:
`node bin/openintend.js verify --replay --since "origin/${{ github.base_ref }}"`.
It stays out of `openintend-guard.yml`: that workflow runs as `pull_request_target`
and must never run the pull request's code.

A red commit must be reachable from the pull request: rebasing a branch after red
drops it, and the replay then says `cannot replay: commit <sha> not found`. The
README and `instructions loop` say to merge `main` after red, not rebase.

## Fidelity

The `Red` column gains the replay after the red run: `run 4, replayed`,
`run 4, replay failed`, `run 4, not replayed: <reason>`, `run 4, cannot replay`, or
`run 4` when no replay is recorded. No new column.

## Files

`src/verify/replay.ts` (new), `src/verify/record.ts`, `src/verify/red.ts`,
`src/commands/verify.ts`, `src/cli.ts`, `src/project.ts`, `src/intent/spec-file.ts`
(`REPLAY:` lines), `src/fidelity/` (report rows), `src/archive/` and
`src/change/gates.ts` (`replay_required`), `.github/workflows/ci.yml`,
`openintend/config.yaml`, `evals/GUARDS.md` and the guard tests for G15 and G17,
`README.md`, `docs/commands/verify.md`, `docs/file-formats.md`, `docs/ci.md`. Tests
under `tests/verify/` and `tests/commands/`.

## Dependencies

- `red-before-green`: built and archived.
- `red-for-the-right-reason`: being built; it touches `src/verify/red.ts` and
  `record.ts` too. Replay calls the red-run judge rather than copying it, so whichever
  lands first, the other merges `main` and needs no change of rule. Build this after it
  merges to avoid conflicts in those two files.

## Out of scope

As in the intent. Also: replaying a change from another branch than the present one,
and caching temporary trees between replays.
