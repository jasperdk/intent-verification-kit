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

## The archive job

A closing pull request ends with
[`ivk archive <change> --queue`](commands/archive.md#queueing-the-archive---queue): it holds a
queue record, `ivk/changes/<change>/queued.yaml`, and no ledger line, canonical file or
archive. After the merge, `.github/workflows/archive.yml` archives every queued change on
`main`, one commit each (`archive: <change>`), in the order their queuing merges entered
`main`, and pushes them. Two closing pull requests therefore never conflict on the ledger,
the project README or a canonical file.

It runs no code of a merged pull request with write access:

- the job `queued` lists the queued changes with the shell;
- the job `results` runs `npm test` of the merged code with `IVK_TEST_RESULTS` set, without
  any credential, and uploads the reports;
- the job `archive` is the only one that names the credential. It checks out the pushed commit
  (the one the reports are of) with the deploy key and starts only
  `node scripts/archive-job.mjs`. When `main` has moved past that commit by the time it pushes,
  it pushes nothing and leaves every change queued: the run of the newer push, with reports of
  its own commit, archives them. For each queued change the script
  finds, with plain `git`, its **queuing commit**: the newest commit on `main`'s first-parent
  chain that added or changed its `queued.yaml`. It builds `ivk` from that commit's first
  parent (`main` just before the pull request landed) in a folder of its own, outside the
  checkout, and runs that build's `ivk archive <change> --results <reports> --no-run`, then its
  `ivk guard <commit before> --head <the archive commit>` and `ivk ledger --check`. A check the
  reports do not answer is refused, never run.

What it refuses stays queued, and the job fails naming why:

- a queuing commit that is **no merge commit** (a rebase or squash landing): its first parent
  could hold the pull request's own code. Merge pull requests that queue with a merge commit;
  the owner may restrict the ruleset to that merge method;
- a queued change with no queuing commit on the first-parent chain, or whose pinned build fails;
- what `archive` refuses (a named item another archive moved, a capability `main` published
  meanwhile, a closed gate), and an archive commit the guard or `ivk ledger --check` fails.

For a refusal of a known queuing commit the job commits `ivk/changes/<change>/refused.yaml`
(`archive: refused <change>`, [format](file-formats.md#queuedyaml-and-refusedyaml)) and still pushes
the other archives. `ivk status <change>` shows the reason and the agent's step: correct the
change in a new pull request that verifies and runs `--queue` again, which moves the pin. The
same refusal again commits and pushes nothing. A change whose only refusal is the owner's
missing acceptance (as `--queue` reads it) is left queued without a refusal and without
failing the job; the first run after `ivk accept` is on `main` archives it.

A pull request that changes or removes `archive.yml` or `scripts/archive-job.mjs` fails the
guard: the job runs them with the credential. Changing them is the owner's, outside the guard.

### Setting it up (the owner, once)

The job needs a credential that may push to `main` past the ruleset: a deploy key with write
access, kept as the secret `ARCHIVE_DEPLOY_KEY` and used only by the job `archive`. Until the
secret is there, the job fails on every push to `main` with
`The secret ARCHIVE_DEPLOY_KEY is missing`, and queued changes stay queued.

1. Create a key pair, without a passphrase, in a folder outside the repository:

   ```sh
   ssh-keygen -t ed25519 -N "" -C "ivk archive job" -f ivk-archive-key
   ```

2. Add the public key as a deploy key **with write access** (Settings, Deploy keys, Add
   deploy key, tick "Allow write access"), or:

   ```sh
   gh repo deploy-key add ivk-archive-key.pub --repo OWNER/REPO --title "ivk archive job" --allow-write
   ```

3. Add the private key as the Actions secret `ARCHIVE_DEPLOY_KEY` (Settings, Secrets and
   variables, Actions, New repository secret), or:

   ```sh
   gh secret set ARCHIVE_DEPLOY_KEY --repo OWNER/REPO < ivk-archive-key
   ```

4. Let the deploy key past the `main` ruleset: Settings, Rules, Rulesets, the ruleset of
   `main`, Bypass list, Add bypass, **Deploy keys**, mode **Always allow**, Save. Without it
   the push is refused, because the ruleset requires a pull request and checks.

5. Delete the two key files:

   ```sh
   rm ivk-archive-key ivk-archive-key.pub
   ```

To take the credential back, delete the deploy key and the secret; queued changes then stay
queued, and the closing pull request can archive itself with `ivk archive <change>` as before.

The deploy key is on the runner while the job builds each tool: `npm ci` (with its install
scripts) and `npm run build` of the commit before a queuing merge run in the job that holds
the key. That code is an earlier merge's, which the guard and a review passed, never the
queued pull request's; but whatever it runs can read the key.

A secret is readable by any workflow that runs on `main`. A pull request that adds a new
workflow naming `ARCHIVE_DEPLOY_KEY` is not a guard finding: review a new workflow with that in
mind.
