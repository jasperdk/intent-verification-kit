# CI

CI (`.github/workflows/ci.yml`) runs on every pull request and on `main`, and runs
each test once. It sets `IVK_TEST_RESULTS` to a folder, and with it set every
vitest run writes a JSON report there (`vitest.config.ts`). After `npm ci` and
`npm run build` it runs `npm test -- --exclude 'tests/invariants/**'`, then
`validate`, then `node bin/ivk.js ledger --check` (see
[What the chain proves](file-formats.md#what-the-chain-proves)), then
`node bin/ivk.js verify --results "$IVK_TEST_RESULTS"`.
That last step runs the one canonical check that is not a test selection,
`node tests/invariants/support/budget.mjs`, which runs and times the invariant tests
the suite step left out, and answers every other canonical check from the reports.
It also runs when the tests failed, so a failed check is named with its capability.
With the variable set, the test `project: this repository verifies`, which runs the
whole `verify` from inside the suite, is skipped: the verify step answers it. Locally
nothing changes: `npm test` runs every test and `verify` runs every check.

The suite step also sets `VITEST_MAX_WORKERS: 2`. The runner has two cores, and
Vitest's default of one worker fewer than the cores would run the test files one after
another; with two workers the same tests run on both cores. On `main` at `d23f75b8` the
step took 9 min 52 s with one worker
([run 49245344470](https://github.com/jasperdk/intent-verification-kit/actions/runs/49245344470)).

What this saved, measured on GitHub's runners (the whole `verify` job). The two runs are from the
repository before it moved and exist only there:

- Before: 11 min 30 s (`npm test` 7 min 43 s, `verify` 3 min 40 s) ([run 47805192197](https://github.com/Simplicitdk/OpenIntend/actions/runs/47805192197))
- After: 4 min 16 s (`npm test` without the invariant tests 3 min 51 s, `verify --results` 17 s) ([run 47814675559](https://github.com/Simplicitdk/OpenIntend/actions/runs/47814675559))

On pull requests the job `replay` of the same workflow runs
`node bin/ivk.js verify --replay --since "origin/$BASE_REF"`
([replay](commands/verify.md#replay-a-red-run---replay)): the present checks of every change
with a red run the pull request adds, run on the code at the commit that red run names.
It fetches the whole history, because the red commits are on the branch. It runs tests a
second time, on other code than the first job does. It is in this workflow and not in the guard's because it runs the
pull request's code. This repository's test side is `tests/**`, and its setup command
links the installed packages one by one, so that the build stamps its tests keep in
`node_modules/.cache` stay those of the checkout.

## Replay in your own CI

Set `verify.test_paths` (and `verify.replay_setup`, when the checks need installed packages or a
build), then add a job like this one to a workflow that runs on `pull_request`, never on
`pull_request_target`:

```yaml
replay:
  if: github.event_name == 'pull_request'
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
      with:
        fetch-depth: 0          # the red commits are in the history
    - run: npm ci               # whatever your checks need
    - run: npx ivk verify --replay --since "origin/$BASE_REF"
      env:
        BASE_REF: ${{ github.base_ref }}
```

<!-- not-on-npm -->
`ivk` is not on npm yet, so `npx ivk` works in CI only when the project
[installs it from a packed file](hooks.md#install-the-cli-in-a-project).

## The release

On `main`, after the job `verify` passed, the job `release` of the same workflow makes a
GitHub release when `package.json` names a version that has no tag `v<version>` yet. A
merge that leaves the version as it is releases nothing, so a release is made by the pull
request that raises `version` (and adds the version to [Release notes](release-notes.md)).
The release is tagged `v<version>` at the merged commit and holds three files:

| File | What it is |
|---|---|
| `ivk-<version>.tgz` | The npm package, as `npm pack` makes it: `npm install --save-dev <file or its address>` installs the CLI |
| `ivk-site-<version>.tar.gz` | The landing page: the committed files of `site/public/`, at the top of the archive |
| `SHA256SUMS` | The SHA-256 sum of both; `sha256sum --check SHA256SUMS` in the folder of the downloads checks them |

Before it packs, the job runs `node scripts/prepublish.mjs`, the
[release check](development.md#releasing) that builds `dist/` from scratch and runs the
packed CLI in a new project; `node scripts/release-assets.mjs <folder>` then writes the
three files, and runs locally too. The release text is GitHub's list of the merged pull
requests since the last release, under a link to the release notes. The job publishes
nothing to npm and does not deploy the page: `npm publish` and `npx wrangler deploy` stay
the owner's steps. It is the only job with `contents: write`; it runs on `main` only, so
never on a pull request's code.

## The guard workflow

On pull requests a second workflow, `.github/workflows/ivk-guard.yml` (written
by `ivk hooks install`), builds the base branch and runs its `node
bin/ivk.js guard "origin/$BASE_REF" --head "$RUNNER_TEMP/ivk-pr"` (see
[`ivk guard`](commands/guard.md)), which fails a pull request that closes an
open gate, changes a change's approvals or acceptances, archives what those do not cover, adds a verdict line to the ledger, removes or alters an event in the
[`loop.yaml`](file-formats.md#loopyaml) of an open change (appending events, as `ivk loop`
and `ivk block` do, passes), or edits the ledger, a canonical intent or
spec, or the archive other than through `ivk archive`. Of an open
change's gates only `intent` counts: its spec, `design.md` and `tasks.md` may change. A pull
request that carries the owner's own approval, acceptance or verdict has the label
`owner-step`, which turns only the findings an owner step causes into notices. The guard
workflow runs on `pull_request_target`, from the base branch: the pull request is
judged by the base branch's guard and CLI build, not its own. It also runs when a pull
request is `edited`, which is how GitHub reports a new target branch. A pull request from a fork is
fetched too, after the base branch's packages are installed, and moved outside the judge's
folder: it is read, never run (see [A pull request from a fork](hooks.md)). The owner step that recorded it
adds the label when it opens the pull request; only the owner adds it otherwise.
