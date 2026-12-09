# CI

CI (`.github/workflows/ci.yml`) runs on every pull request and on `main`, and runs
each test once. It sets `OPENINTEND_TEST_RESULTS` to a folder, and with it set every
vitest run writes a JSON report there (`vitest.config.ts`). After `npm ci` and
`npm run build` it runs `npm test -- --exclude 'tests/invariants/**'`, then
`validate`, then `node bin/openintend.js ledger --check` (see
[What the chain proves](file-formats.md#what-the-chain-proves)), then
`node bin/openintend.js verify --results "$OPENINTEND_TEST_RESULTS"`.
That last step runs the one canonical check that is not a test selection,
`node tests/invariants/support/budget.mjs`, which runs and times the invariant tests
the suite step left out, and answers every other canonical check from the reports.
It also runs when the tests failed, so a failed check is named with its capability.
With the variable set, the test `project: this repository verifies`, which runs the
whole `verify` from inside the suite, is skipped: the verify step answers it. Locally
nothing changes: `npm test` runs every test and `verify` runs every check.

What this saved, measured on GitHub's runners (the whole `verify` job):

- Before: 11 min 30 s (`npm test` 7 min 43 s, `verify` 3 min 40 s) ([run 47805192197](https://github.com/Simplicitdk/OpenIntend/actions/runs/47805192197))
- After: 4 min 16 s (`npm test` without the invariant tests 3 min 51 s, `verify --results` 17 s) ([run 47814675559](https://github.com/Simplicitdk/OpenIntend/actions/runs/47814675559))

On pull requests a second workflow, `.github/workflows/openintend-guard.yml` (written
by `openintend hooks install`), builds the base branch and runs its `node
bin/openintend.js guard "origin/$BASE_REF" --head .openintend-pr` (see
[`openintend guard`](commands/guard.md)), which fails a pull request that closes an
open gate, changes a change's approvals or reviews (acceptances, for a `flow: 2`
change), adds a verdict line to the ledger, removes or alters an event in the
[`loop.yaml`](file-formats.md#loopyaml) of an open change (appending events, as `openintend loop`
and `openintend block` do, passes), or edits the ledger, a canonical intent or
spec, or the archive other than through `openintend archive`. For a `flow: 2` change
only the `intent` gate counts: its spec, `design.md` and `tasks.md` may change. A pull
request that carries the owner's own approval, acceptance, review or verdict has the label
`owner-step`, which turns only the findings an owner step causes into notices. The guard
workflow runs on `pull_request_target`, from the base branch: the pull request is
judged by the base branch's guard and CLI build, not its own. The owner step that recorded it
adds the label when it opens the pull request; only the owner adds it otherwise.
