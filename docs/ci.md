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
nothing changes: `npm test` runs every test and `verify` runs every check. A pull request that
changes no code, an owner record or a draft, runs fewer of these steps: see
[The class of a run](#the-class-of-a-run).

The suite step also sets `VITEST_MAX_WORKERS: 2`. On `main` at `d23f75b8` the step took
9 min 52 s with one worker
([run 49245344470](https://github.com/jasperdk/intent-verification-kit/actions/runs/49245344470)).
The runner has four cores, which every run's summary names, but most tests start processes
of their own (`git`, the CLI) that use the other two: a run with four workers saved nothing
([run 51850721088](https://github.com/jasperdk/intent-verification-kit/actions/runs/51850721088),
25 December 2026).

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

## The class of a run

Not every pull request changes code. The first step of `verify` after `setup-node`,
`decide the class`, sorts each run into one of three classes, from the paths the pull request
changes against its merge base. A push to `main` is always code:

| Class | When | What `verify` runs |
|---|---|---|
| owner record | it only adds entries under `approvals:` or `reviews:` (acceptances) of an open change's `change.yaml`, or appends lines to `ivk/ledger.jsonl` | install, build, the pending hook reinstall, the tests that can read `ivk/`, `validate`, `ledger --check` |
| draft | every changed path is in the folder of an open change whose intent gate is closed on the base branch and in the pull request, and is none of its `queued.yaml`, `refused.yaml`, `verify.yaml`, `fidelity.md` and `loop.yaml` | the same |
| code | anything else: documentation, a workflow, a test, an edit of a change with an open intent gate, a queued change; and every push to `main` | every step |

An owner record or a draft skips the rest of the suite and `verify --results` (with the
invariant-tests budget check): such a run answers no canonical check, passes none and fails
none, and the base branch's answers stand. It changes no code, test, canonical file or change
with an open gate, so a full run would give the same answers, save that an added approval may
make a failing check pending. A gate opened by the risk policy counts as open.

**Who decides.** The class is decided by `scripts/ci-scope.mjs` and the `ivk` build of the
base branch (the judge), never by the pull request's copy: the step extracts the base branch's
tree with `git archive` into a folder of its own, installs and builds it there (a few seconds
with the npm cache), and runs that script in the pull request's checkout. It reads each intent
gate as the guard does, with the base branch's risk policy. A change whose folder is absent on
one side counts as closed there. When the paths or a gate cannot be read, the judge cannot be
built, or the script fails, the class is code and every step runs.

**A push to `main` runs everything.** Whatever it changes, a push to `main` is code, so every
commit on `main` is covered by a full run: its own, or that of a later push, whose tree holds
it. A run on `main` is never cancelled once it runs; GitHub may replace a run that is still
waiting with that of a newer push, and that newer run is full too. (Before `ci-main-full-run`, a
push was classed against the commit `main` pointed at before it, and the merge of an owner record
or a draft skipped the suite on `main`.) The script is a `force_high` zone, as the workflows are.

**What it says.** The step prints a notice and writes the job summary: the class, for code the
first path that made it code and why, and for the other two the skipped steps.

**The tests that can read `ivk/`** are chosen by one rule, `selectedTests` in the script,
not a list. It starts from the forms by which a test file reaches the repository's root: the
names `REPO` and `ROOT`, a call of `repoRoot()`, `process.cwd()`, the file's own folder
(`import.meta.dirname`, `__dirname`), a `new URL(..., import.meta.url)`, a path given to `node:fs`
as it is (read from the working folder: the root), and a program started without a `cwd`, which
runs at the root. It follows imports out of `tests/` into the modules
beside it (`evals/`, `scripts/`, `site/`); the product (`src/`, `adapters/`) takes its project
folder as an argument and is not followed. A test file is left out only when the rule shows that
it reads nothing under `ivk/`:

- every path it builds from one of those forms is written out in full, as
  `join(REPO, 'docs', 'ci.md')`, `` `${REPO}/docs` `` or `new URL('../docs/ci.md', import.meta.url)`,
  and lies inside the repository and outside `ivk/`; a name given such a path (`const DOCS =
  join(REPO, 'docs')`) is followed where it is used, also in a file that imports it;
- everything it takes from a module is shown the same way, each export on its own (a function
  of a helper that joins the root with a value can read anything; another function of the same
  helper that reads one page cannot), together with what the module runs when it is loaded.

Anything else selects the test: the root itself passed on or stored, a path joined from a
value (also a URL built from one), a path that leaves the repository, a program started without
a `cwd` or with one inside the repository (the CLI finds the root above it), or a module whose
export or loading can read `ivk/`, also one it passes on with `export { name }` or `export *`. The rule reads the files' text; comments that start a line
are left out, any other text counts. `reachingTests` in the script is the earlier rule (every
file that reaches the root), kept for comparison. The step passes the selection to the suite in
`IVK_CI_TESTS`, after the suite's own `--exclude`, which still leaves out the invariant tests;
for code the variable is empty and the command is the one above. A test in
`tests/ci-scope.test.ts` fails when a test file reaches the root in no form of the earlier rule,
such as by a relative path given to `node:fs` alone, so a new test cannot be left out unseen and a
test in this repository names the root.

**The required checks still report.** No workflow has a `paths` or `paths-ignore` filter and no
job's condition reads the class: `verify`, `replay` and `guard` start on every pull request and
report a result. Only steps inside `verify` are skipped, so a pull request that changes no code
is never left with a skipped required check.

The duration of `verify`, measured on GitHub's runners:

- Owner record, before: 7 min 8 s, 6 min 34 s of it the suite ([run 50240623787](https://github.com/jasperdk/intent-verification-kit/actions/runs/50240623787))
- Draft, before: 8 min 6 s, the first of three rounds ([run 50251522267](https://github.com/jasperdk/intent-verification-kit/actions/runs/50251522267))
- Owner record, after: 7 min 35 s on pull request #732, 7 min 18 s of it the test step, which ran 159 of the 171 files the rule selects (its `--exclude` leaves out the invariant tests), with `verify --results` skipped ([run 50918014145](https://github.com/jasperdk/intent-verification-kit/actions/runs/50918014145))
- Draft, after: 5 min 34 s on pull request #716, the first of its two completed rounds, with `verify --results` skipped ([run 50913261365](https://github.com/jasperdk/intent-verification-kit/actions/runs/50913261365))

The skip saves less than the "before" figures suggest. The last owner records before the
script, merged on 21 December, ran `verify` for 8 min 45 s and 7 min 39 s (#695 and #694,
[run 50847560435](https://github.com/jasperdk/intent-verification-kit/actions/runs/50847560435),
[run 50847518666](https://github.com/jasperdk/intent-verification-kit/actions/runs/50847518666)),
then 7 min 10 s, 9 min 39 s and 9 min 57 s (#697, #698 and #699,
[run 50869919647](https://github.com/jasperdk/intent-verification-kit/actions/runs/50869919647),
[run 50869851246](https://github.com/jasperdk/intent-verification-kit/actions/runs/50869851246),
[run 50869931531](https://github.com/jasperdk/intent-verification-kit/actions/runs/50869931531)).
In #695 and #694 that was a full suite of 308 test files in 7 min 43 s and 6 min 43 s, then
`verify --results` in about 50 s. The rule selects about half the files, but they include the slowest (the eval tests, the
archive job's and the replay tests), so the suite takes nearly as long and the saving is mainly
the skipped `verify --results`. It is smaller than the runners' spread: on `main` the merge of
#732 ran `verify` for 8 min 22 s as an owner record
([run 50919546827](https://github.com/jasperdk/intent-verification-kit/actions/runs/50919546827)),
against 6 min 38 s for #613's before the script. The draft's second round took 6 min 20 s
([run 50914721691](https://github.com/jasperdk/intent-verification-kit/actions/runs/50914721691)),
its merge 6 min 56 s on `main`
([run 50916021104](https://github.com/jasperdk/intent-verification-kit/actions/runs/50916021104)),
and the draft #730 7 min 33 s
([run 50905383712](https://github.com/jasperdk/intent-verification-kit/actions/runs/50905383712)).

### The narrow run, before and after

`ci-main-full-run` narrowed the selection from the tests that reach the repository's root to
those that can read `ivk/`. On the commit that built it the earlier rule reaches 179 test files
(167 outside `tests/invariants/`) and the new one selects 152 (141); the eval tests, the archive
job's tests and the tests that read documentation through a helper that takes any path stay
selected, since their reach cannot be bounded. The test files the suite ran and the duration of
`verify`, measured on GitHub's runners:

| Run | Test files | `verify` | Run |
|---|---|---|---|
| Owner record, before | 159 | 7 min 35 s | [run 50918014145](https://github.com/jasperdk/intent-verification-kit/actions/runs/50918014145) |
| Draft, before | 159 | 5 min 34 s | [run 50913261365](https://github.com/jasperdk/intent-verification-kit/actions/runs/50913261365) |
| Owner record, after | 141 | 9 min 49 s | [run 51715310985](https://github.com/jasperdk/intent-verification-kit/actions/runs/51715310985) |
| Draft, after | 141 | 7 min 59 s | [run 51715878638](https://github.com/jasperdk/intent-verification-kit/actions/runs/51715878638) |

The "before" rows are pull requests #732 and #716, the first rounds measured for
`ci-skips-unchanged-code`. The "after" rows are the first owner record and the first draft that
ran with the rule on `main`: #784, on 25 December, and #785, both on base commits that hold it.
Each ran 141 test files instead of 159, 18 fewer, but neither was faster: the owner record took
2 min 14 s longer and the draft 2 min 25 s longer than the "before" runs. The tests the rule
leaves out are short ones; the slow ones (the eval tests, the archive job's and the replay
tests) can read `ivk/` or cannot be bounded and still run, and the runners' spread is larger
than what the 18 files take.

## What the suite costs

Jobs that run the whole suite are where CI's minutes go: over 1000 workflow runs of 21 to 23
December 2026 they were 2762 of 3680 job minutes (each job counted in whole minutes, as GitHub
counts them), and in a code run of `verify` the test step is nearly all of the job. Installing
and building take seconds, so a cache would save nothing. The change `ci-cost` made the tests
that take longest take less, by not doing the same work twice: the commands, cases and
assertions of every changed test are those of before. It also made the CLI start faster, which
the suite starts as a process thousands of times: a start loads the code of the command it
runs and no other, so `ivk --version` went from about 0.7 s to 0.2 s on a busy machine.

Every run of the suite in CI names the ten test files that took longest in the step's summary,
with their seconds, the number of test files the run held, the cores of the machine and the
workers the run was allowed (`tests/helpers/longest-files.ts`, a global setup of
`vitest.config.ts`). A file whose time grows is then seen in the run that shows it. The run
of the invariant tests inside the verify step writes its own list. A local run names no
summary file and writes nothing.

| | Before | After |
|---|---|---|
| Job minutes of a code run, median | 13 | 13 |
| Test step, median | 682 s | 653 s |

Before: the last twenty code runs on `main` before the pull request's commit, the `verify` job of each: [run 51766891660](https://github.com/jasperdk/intent-verification-kit/actions/runs/51766891660), [run 51751773184](https://github.com/jasperdk/intent-verification-kit/actions/runs/51751773184), [run 51747996976](https://github.com/jasperdk/intent-verification-kit/actions/runs/51747996976), [run 51715489941](https://github.com/jasperdk/intent-verification-kit/actions/runs/51715489941), [run 51711973400](https://github.com/jasperdk/intent-verification-kit/actions/runs/51711973400), [run 51487004219](https://github.com/jasperdk/intent-verification-kit/actions/runs/51487004219), [run 51483017163](https://github.com/jasperdk/intent-verification-kit/actions/runs/51483017163), [run 51467867138](https://github.com/jasperdk/intent-verification-kit/actions/runs/51467867138), [run 51462082952](https://github.com/jasperdk/intent-verification-kit/actions/runs/51462082952), [run 51026585523](https://github.com/jasperdk/intent-verification-kit/actions/runs/51026585523), [run 51017778906](https://github.com/jasperdk/intent-verification-kit/actions/runs/51017778906), [run 51013636931](https://github.com/jasperdk/intent-verification-kit/actions/runs/51013636931), [run 51010878062](https://github.com/jasperdk/intent-verification-kit/actions/runs/51010878062), [run 51006296938](https://github.com/jasperdk/intent-verification-kit/actions/runs/51006296938), [run 50996981577](https://github.com/jasperdk/intent-verification-kit/actions/runs/50996981577), [run 50996897426](https://github.com/jasperdk/intent-verification-kit/actions/runs/50996897426), [run 50971433259](https://github.com/jasperdk/intent-verification-kit/actions/runs/50971433259), [run 50967115921](https://github.com/jasperdk/intent-verification-kit/actions/runs/50967115921), [run 50966506075](https://github.com/jasperdk/intent-verification-kit/actions/runs/50966506075), [run 50962989087](https://github.com/jasperdk/intent-verification-kit/actions/runs/50962989087).

The ten test files that took longest, before:

| Test file | Seconds |
|---|---|
| `tests/hooks/hook-shell-spellings.test.ts` | 143 |
| `tests/archive-after-merge/follow.test.ts` | 90 |
| `tests/archive/job.test.ts` | 71 |
| `tests/evals/narrow.test.ts` | 55 |
| `tests/verify/replay.test.ts` | 50 |
| `tests/evals/run.test.ts` | 46 |
| `tests/no-temp-leftovers.test.ts` | 40 |
| `tests/public-interfaces.test.ts` | 35 |
| `tests/evals/posthoc.test.ts` | 34 |
| `tests/build-identity.test.ts` | 32 |

The ten test files that took longest, after:

| Test file | Seconds |
|---|---|
| `tests/hooks/hook-shell-spellings.test.ts` | 91 |
| `tests/archive-after-merge/follow.test.ts` | 82 |
| `tests/archive/job.test.ts` | 62 |
| `tests/verify/replay.test.ts` | 50 |
| `tests/evals/narrow.test.ts` | 49 |
| `tests/no-temp-leftovers.test.ts` | 45 |
| `tests/evals/run.test.ts` | 44 |
| `tests/public-interfaces.test.ts` | 35 |
| `tests/evals/posthoc.test.ts` | 34 |
| `tests/build-identity.test.ts` | 33 |

These are of the run at `e076a33b` ([run 51862768892](https://github.com/jasperdk/intent-verification-kit/actions/runs/51862768892)), the first with every change
of `ci-cost`.

After: the pull request runs with the changed tests and two workers; each is a code run, and its time
runs from its start to the end of its last job:

| | Time | Run |
|---|---|---|
| Pull request run | 12 min 3 s | [run 51772438397](https://github.com/jasperdk/intent-verification-kit/actions/runs/51772438397) |
| Pull request run | 10 min 6 s | [run 51773986042](https://github.com/jasperdk/intent-verification-kit/actions/runs/51773986042) |
| Pull request run | 13 min 49 s | [run 51853431261](https://github.com/jasperdk/intent-verification-kit/actions/runs/51853431261) |
| Pull request run | 12 min 26 s | [run 51862768892](https://github.com/jasperdk/intent-verification-kit/actions/runs/51862768892) |
| Pull request run | 12 min 9 s | [run 51864737284](https://github.com/jasperdk/intent-verification-kit/actions/runs/51864737284) |

Their `verify` jobs took 12, 10, 14, 13 and 13 job minutes, and their test steps 640, 542, 753, 666
and 653 s. Runs of one commit differ by about three minutes, more than the change saved: the
hook's shell rules' test went from 143 s to about 90 s, and the CLI starts faster, but the median
job minutes stayed at 13. A run under ten minutes is not claimed here; it is the change
`ci-narrowed-runs`', which runs fewer tests in a pull request run.

**Workflow patch.** One patch was handed to the owner on [issue 776](https://github.com/jasperdk/intent-verification-kit/issues/776): `VITEST_MAX_WORKERS: 4` instead of `2`, because the runner has four cores. Its effect on job minutes, measured: none, as the one run with it took 12 job minutes ([run 51850721088](https://github.com/jasperdk/intent-verification-kit/actions/runs/51850721088)), within the spread of the runs with two; on wall time likewise (11 min 14 s). Its risk: the tests start processes of their own (`git`, the CLI) that compete for the same cores, and `archive.yml` must set the same number, which `tests/archive/workflow.test.ts` checks. The owner applied it to this pull request's branch and set it back to `2`; the pull request holds no workflow edit.

## A pending hook reinstall

This repository's own `.claude/settings.json` names every tool the Claude Code adapter
checks. A pull request that makes the adapter check a new tool cannot also reinstall the
settings (the guard judges that against the base branch), so the reinstall is a pull
request of its own after the merge. Until then the tool is listed in
`tests/hooks/pending-reinstall.json`, an array of `{ "tool": "<name>", "until": "YYYY-MM-DD" }`,
which is empty except between an adapter change and its reinstall.

- **The test.** `tests/hooks/coverage.test.ts` (the matcher test) takes the listed tools
  out of the settings comparison, and fails when a listed tool is one the settings already
  name or the adapter does not check, when a tool is listed more than once, when its `until`
  is not a calendar date (a day its month lacks, such as `2026-02-31`, is none) or is more than
  14 days ahead of the day the test runs, or when a checked tool the settings lack is not
  listed. A date that has passed fails no test.
- **The warning.** After the build, CI runs `node scripts/pending-reinstall.mjs`. For each
  entry whose date has passed it prints a `::warning::` annotation naming the tool and the
  date, and exits `0`; an entry whose `until` is not a date counts as overdue. `ivk hooks status`
  meanwhile reports the tool-call hook as out of date.
- **The overdue rule.** On a pull request the step runs with `--base "origin/$BASE_REF"`
  (see [The judge](#the-judge-of-a-pending-reinstall) below). It exits `1` when the base's list has an entry whose date has passed and the pull request
  changes a hook file, `adapters/claude-code/index.mjs` or the list, without leaving the list
  empty. A hook file is one the guard protects as a hook: the files `ivk hooks install`
  writes for each harness, the guard workflow (`.github/workflows/ivk-guard.yml`) and the
  archive job (`.github/workflows/archive.yml`, `scripts/archive-job.mjs`). Other pull requests pass, and so does the
  reinstall: `ivk hooks install` and an empty list. Changed paths come from
  `git diff --name-only <base>...HEAD`; exit `2` when the list cannot be read or git fails.
- **The renewal rule.** The same step exits `1` when the pull request's list gives a tool
  the base's list names with a date a later date than the base's. An `until` that is not a
  date counts as later. The base's earliest date for a tool binds whatever else the pull
  request changes, and there is no exception: a reinstall that needs longer stays overdue,
  which stops only hook work. Keeping the date, moving it earlier, emptying the list with
  the reinstall and listing a new tool within 14 days pass.
- **The listed rule.** The step exits `1` when the pull request's list drops a tool the
  base's list names while the pull request's `.claude/settings.json` does not name it in the
  tool-call hook entry (a `PreToolUse` entry whose command ends in
  ` hook claude-code pre-tool-use`; settings that cannot be read name no tool). A pending
  tool stays listed until the reinstall, also when the pull request makes the adapter stop
  checking it (the list test then fails on the entry): taking it off and listing it again
  later with a fresh date is closed.
- **The new-entry rule.** The step exits `1` when the pull request lists a tool the base's
  list gives no date with an `until` that is not a date or that is more than 14 days after
  the day of the run. With the renewal and listed rules, a pending reinstall is overdue at
  most 14 days after the tool was first listed.

### The judge of a pending reinstall

On a pull request the step runs the base branch's copy of `scripts/pending-reinstall.mjs`,
not the pull request's: the class step ([The class of a run](#the-class-of-a-run)) extracts
the base branch into `$RUNNER_TEMP/ivk-judge` and builds it, and the step runs
`node "$JUDGE/scripts/pending-reinstall.mjs" --base "origin/$BASE_REF"` with the pull
request's checkout as its working folder. The list, the settings and the changed paths come
from the pull request; the code that judges them is the base's. A pull request that edits
the script is judged as if it had not. When the judge's copy is missing (the class step could
not extract it), the step fails with an error annotation; it never falls back to the pull
request's own copy. On a push to `main` there is no base: the step only warns, with the
checkout's own copy.

What the judge does not cover: the step itself is in the pull request's own `ci.yml`, so a
pull request that edits that step could still weaken it. That shows in its diff, and only
the owner edits workflows. The guard, which runs from the base branch, is unchanged. Other
projects see no change: nothing of this is in `src/`.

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
and `ivk block` do, passes), adds, alters or removes a change's
[`refused.yaml`](file-formats.md#queuedyaml-and-refusedyaml), which only the archive job
writes (with or without the label; `ivk archive` moves it unchanged), or edits the ledger, a canonical intent or
spec, or the archive other than through `ivk archive`. Of an open
change's gates only `intent` counts: its spec, `design.md` and `tasks.md` may change. A pull
request that carries the owner's own approval, acceptance or verdict has the label
`owner-step`, which turns only the findings an owner step causes into notices. An owner's
`ivk override` may share its pull request with the change's spec edit (files under `specs/`,
`design.md` and `tasks.md`): the agent hands the edit over and the owner pushes it to the
override's branch, and the label covers the closed gate only when the override alone closes it
([details](commands/guard.md#exit-codes-and-the-owners-label)). The guard
workflow runs on `pull_request_target`, from the base branch: the pull request is
judged by the base branch's guard and CLI build, not its own. It also runs when a pull
request is `edited`, which is how GitHub reports a new target branch. A pull request from a fork is
fetched too, after the base branch's packages are installed, and moved outside the judge's
folder: it is read, never run (see [A pull request from a fork](hooks.md)). The owner step that recorded it
adds the label when it opens the pull request; only the owner adds it otherwise. A project
that names its owners (`owners` in `config.yaml`) has the guard check that: the label counts
only when GitHub says a named owner opened the pull request, added the label and made every
push after it ([Owners](commands/guard.md#owners-who-may-make-an-owner-step)). For that,
`ivk hooks install` writes the guard workflow with one more permission, `pull-requests: read`,
beside `contents: read`, and hands the job's token (`GH_TOKEN`) to the guard step only, which
runs after the pull request is read and moved out of the judge's folder. The job can still
write nothing. Where a class also requires a request (`risk.<class>.request: required`), the
workflow gets `issues: read` too, so the guard can ask who marked and changed a change's request
([Requests](commands/guard.md#requests-what-an-owner-asked-for)), and nothing more. Without
`owners` the workflow is as before. Run `ivk hooks install` again after
naming owners, in the same owner step or after it, but only where the base branch's kit
already knows the workflow with that access. A kit from before owners were added does not:
its guard reports the new workflow as changed (finding E, which the label `owner-step` does
not cover), as with any new workflow text ([Updating the workflow](hooks.md)). So where one
pull request updates the kit, `ivk hooks install` comes in a later one: update the kit and
merge, then run `ivk hooks install` and merge. The owners may be named in either. Named in
the first, they decide on the base branch while its workflow cannot yet ask GitHub, so the
label counts for no owner step until the second is merged; that one needs no label.

## The review check

This repository merges a pull request only once the latest review verdict on it says
approved at its head commit. The commit status `review` checks that. It is set by
`.github/workflows/review.yml` and `scripts/review-check.mjs`, which belong to this
repository only: `ivk hooks install` does not write them.

**What counts as a verdict.** A review verdict is a review or a comment on the pull request
whose first non-empty line holds exactly one verdict phrase, `Verdict: approved` or
`Verdict: changes requested`, at the start of the line or straight after a commit reference.
A commit reference is "Review of", "Re-review of", "Re-review at" or "Reviewed commit",
optionally the word "commit", a commit hash, optionally one remark in parentheses, then
optionally a full stop, colon or comma. Case does not matter, and bold, italic and code marks
are ignored. A verdict phrase with any other words before it is none: a quote, a negation or
a note that a verdict is still awaited never counts. Nor does an approval in code, even at the start of the line: in a code span, an
indented code block or a fence, also one that opens on the first line and closes on a later one.
A request for changes in code stays one. A first line with two verdict phrases,
the same or different, is no verdict, and so is one that holds `Verdict: approved` and also
says "changes requested". A line says "changes requested" when it holds "change requested",
"changes requested" or "requesting changes", in any case and spacing (also none, as in
GitHub's `CHANGES_REQUESTED` once its underscore is taken out), with the two words also
joined by hyphens or dashes (any run of spaces, hyphens and dashes, mixed or not; every
Unicode dash punctuation character counts as a dash), or when its verdict phrase is followed
by a question mark. The verdict phrase reads the two words joined the same way:
`Verdict: changes-requested` is a request for changes, at the start of the line or after a
commit reference, and so is `Changes—requested: fix the tests` posted after the approval.
A first line that starts with `Verdict: changes
requested` is always a request for changes, and a request for changes after a commit reference
stays one when the rest of its line mentions changes requested without a space (as GitHub's
term does) or joined by hyphens or dashes: only a mention with a space, or a second phrase with
one, makes it no verdict. So an approval's first line never mentions a request for changes in
any form, not an earlier round's ("round 1 was changes-requested") and not a negated one: put
that on a later line. A verdict phrase only on a later line is none, and
nothing else is a verdict. It counts only from an account that GitHub says has write, maintain
or admin permission, or from a named reviewer (see **A named reviewer** below). A review names the commit GitHub records for it. If the first full commit
hash in its text is another commit, it names no commit. A comment names the first full commit
hash in its text. A short hash names no commit and contradicts none. Start the first line with
the verdict, as in this review posted at `34e2e32dc7f622aca48be340668381e13693c126`, an
approval of that commit:

```text
**Verdict: approved.** Reviewed commit 34e2e32dc7f622aca48be340668381e13693c126 against base 88faefb8.
```

A review at the head that begins `Re-review at 1c67f66f. **Verdict: approved.**` is an approval
too, while `Verdict: approved, no changes requested` is no verdict. Reading a verdict after a
commit reference can turn a missed approval into a pass, never a request for changes. A
request for changes in other words ("please fix the tests first") is not recognised.

**When it passes.** `review` passes when the latest verdict says approved and names the head
commit. It fails in these cases, and its description names the head and the latest verdict:

- there is no verdict;
- the approval is at another commit;
- the latest verdict asks for changes;
- after the approval, a review or comment at the head (or naming no commit) says "changes
  requested" in its first line, in any form.

A pull request labelled `owner-step` on a branch whose name starts with `owner-step/`, as an
owner step opens it, passes without a verdict.

**A named reviewer.** The owner may name reviewers in the repository variable `IVK_REVIEWERS`
(Settings, Secrets and variables, Actions, Variables), set by an administrator: GitHub logins
separated by commas or white space, such as `proofworks-reviewer[bot]`, compared without case
(change reviewer-verdict). A value with any part that is no login names nobody, and the log says
which part. No file, label, comment or pull request names a reviewer, and with no reviewer named
the check decides every pull request as it did before.

A named reviewer's verdict counts in every rule of this section as one from an account with write
access does, also when GitHub gives it no write access, as for an app. It counts for nothing where
that reviewer opened the pull request, is the author or committer of one of its commits as GitHub
links them to a login, or where the pull request's commits cannot all be read (a failed call, or
more than the 250 GitHub lists). A named reviewer that also has write access is judged the same
way on its own work. An account with write access that is not named counts as before, whoever
wrote the code.

A named reviewer may also post its verdict as a comment on a commit of the pull request. It is
read as a review is: its commit is the one GitHub records the comment on, and none when the first
full hash in its text names another. The check reads the comments on every commit GitHub lists
for the pull request, so such a verdict carries as a review does. A comment on a commit by anyone
else, also by an account with write access, counts for nothing.

GitHub has no workflow event for a comment on a commit (change review-trigger, #813), so posting,
editing or deleting one starts no run. Such a verdict counts at the pull request's next push, label
change, comment or review, whichever comes first. The reviewer causes that event at once by adding
a marker label to the pull request, for instance `review-posted`, or by taking it off and adding it
again when it is already there (adding a label that is on the pull request starts no event). Any
label works, but never `owner-step`: the label grants nothing, since the check counts only what a
named reviewer wrote, and the guard reads no label but `owner-step` and `ivk-request`. Each label
change costs one run of this check and one of the guard.

When a named reviewer's text decides the check, the description ends `by reviewer <login>`, as
in `approved at 1c67f66f by reviewer proofworks-reviewer[bot]`. The log gives the named reviewers
and, for each login whose text was read, whether it counted by write access, as a named reviewer,
or not, and why.

**What the factory provides.** For a reviewer's verdict to reach the check without the owner
posting it, three things must hold, and nothing in this repository provides them:

- the reviewer acts under a GitHub identity of its own, separate from the workers', whose
  credential no worker holds;
- the owner names that identity in the repository variable `IVK_REVIEWERS`;
- where the factory locks a pull request's conversation, the reviewer posts its verdict as a
  comment on the head commit: GitHub refuses a review on a locked conversation from an account
  without write access, and a comment on a commit is not part of that conversation. It then adds
  the marker label to the pull request, which needs the right to label pull requests, so the
  check reads the comment at once.

**When a verdict carries.** A verdict carries over a clean merge of `main` and nothing else
(change verdict-carries-merge). When the latest verdict names a commit R that is not the head,
it counts at the head, in every rule above, only when all of these hold:

- the pull request's base branch is the default branch;
- R is in the head's history;
- every commit since R that is not on the default branch is a merge with two parents, in
  either order: R or the merge before it, and a commit of the default branch (reachable from
  this repository's default branch when the check runs, never a fork's own `main`; another
  branch's commit counts once it has landed there);
- in each merge, no file changed on both sides since the merge base of its parents, even
  where git merges it without a conflict, and every path has the pull request side's content
  where that side changed it and the default branch's elsewhere. Every path counts, added and
  deleted ones too; a rename changes both paths, and a change of the mode alone is a change;
- in each merge, no zone (the `force_high` patterns of `ivk/config.yaml` on the default branch
  when the check runs, never the pull request's) holds both a file the pull request changed and
  a file `main` changed. A change of `main` to the check itself carries only when the pull
  request touches none of its zone.

The default branch's side may be any commit reachable from `main`, also an earlier commit of
another branch that was merged into it: an accepted limit, since that content is already in
`main`'s history and CI judges the head. So a rebase never carries, a squash never carries, and a merge of `main` pushed with a fix needs
a new verdict, as does a merge where a conflict was resolved by hand. A request for changes
carries exactly as an approval does: merging `main` never turns it into a pass. Only commits,
their parents and their files decide; no commit message, author, branch name or pull request
text does. A carry that cannot be decided is none: a failed or cut-short answer from GitHub, a
zone list that cannot be read, or more than 20 commits since R (counted among those not on the
default branch; `main`'s commits a merge brings in do not count). Near that bound the carry's reads run one
after another and can take longer than a minute, and the job stops after two. A cut-off run on a
new head sets no status, so the merge stays blocked. A cut-off run that decides the same head
again, after a comment, review or label, sets no status either, so the head keeps the status an
earlier run gave it, which may be a pass. That is an accepted limit until the check marks its
status pending when it starts. A carried approval's
description says so, as in `approved at 1c67f66f, carried to 9d0f0b8e over 2 merges of main`, and
the log names every full hash. A verdict that does not carry gets the usual failure followed by
`not carried:` and the first reason. A carried approval means someone read the pull request's own
changes, not those changes together with `main`'s new code: CI, not a reviewer, judged the code
with `main`, since every other check runs again at the new head and none reads the carry.

**When it is decided.** It is decided again on a push, a new target, a label change and a
posted, edited or deleted comment (`pull_request_target`, `issue_comment`). It is also decided
after every posted, edited or dismissed review. GitHub runs `pull_request_review` with the pull
request's own copy of a workflow, so a review only starts
`.github/workflows/review-event.yml`. That workflow holds no right and only prints a line. Its
end starts `review.yml` from the base branch (`workflow_run`). For a fork, whose run lists no
pull request, the open pull request with that head commit is decided. The result is always set
on the head commit the pull request has when it is read.

**What runs.** Every event takes `review.yml` from the base branch. Its one job checks out only
the base branch's script, keeps no credential, installs nothing and runs
`node scripts/review-check.mjs` with the job's token and the variable `IVK_REVIEWERS`. The
script reads the pull request, its reviews, its comments and its authors' permissions through
GitHub's API, and, when a reviewer is named, the pull request's commits and their comments. It never reads a
file of the pull request. The job's rights are `contents: read`, `pull-requests: read` and
`statuses: write`, and it stops after two minutes. The script is a zone in `ivk/config.yaml`,
and so are the workflows.

**The limit.** The check reads who posted a text, never who held the credential. Anyone holding
a token of an account with write access, or a named reviewer's, can post `Verdict: approved`, and
a token that may write statuses can set the status. A green `review` shows that an approval text
exists at the head by an account with write access or by a named reviewer that did not write the
pull request, not that anyone read the code. It is a proof of review only as far as the factory
keeps those credentials from the workers, which this repository cannot check; where an agent
holds such a token, `review` stops an accidental merge, not a deliberate one. A reviewer's verdict
decides `review` and nothing else: merging, the `owner-step` label and every owner step stay the
owner's.

**The owner's step, once:** add `review` as a required status check in the `Main` ruleset
(Settings, Rules, Rulesets, `Main`, "Require status checks to pass", add `review`). Until then
the status is shown on every pull request but does not hold back a merge. For a reviewer's
verdict to count without write access, the owner also sets the repository variable
`IVK_REVIEWERS` (see **A named reviewer** above).

## The archive job

A closing pull request ends with
[`ivk archive <change> --queue`](commands/archive.md#queueing-the-archive---queue): it holds a
queue record, `ivk/changes/<change>/queued.yaml`, and no ledger line, canonical file or
archive. After the merge, `.github/workflows/archive.yml` archives every queued change on
`main`, one commit each (`archive: <change>`), in the order their queuing merges entered
`main`, and pushes them. Two closing pull requests therefore never conflict on the ledger,
the project README or a canonical file.

It runs no code of a merged pull request with write access, and it pushes no archive commit
on which `ivk validate` reports an error or a canonical check fails
(archive-keeps-main-green). An **attempt** is five jobs, and a run holds up to four attempts
(below) and a last job, `report`:

- `queued` checks out `main` as it is when the job starts, the attempt's **tip**, and lists the
  queued changes there with the shell. Every other job of the attempt works on that tip, not on
  the commit whose push started the run;
- `results`, without any credential, builds the merged code and runs
  `node scripts/archive-job.mjs retest` on the tip: CI's test command
  (`npm test -- --exclude 'tests/invariants/**'`) with `IVK_TEST_RESULTS` set, then that commit's own `node bin/ivk.js validate --json` and
  `node bin/ivk.js verify --results <reports> --json`, as `main`'s CI runs them. It uploads the
  reports and the **verdict** (`verdict.json`);
- `prepare`, without any credential, runs `node scripts/archive-job.mjs prepare`. For each
  queued change it finds, with plain `git`, its **queuing commit**: the newest commit on
  `main`'s first-parent chain that added or changed its `queued.yaml`. It builds `ivk` from that
  commit's first parent (`main` just before the pull request landed) in a folder of its own,
  and runs that build's `ivk archive <change> --results <reports> --no-run`, then its
  `ivk guard <commit before> --head <the archive commit>` and `ivk ledger --check`. A check the
  reports do not answer is refused, never run. It also runs that build's `ivk validate` before
  and after each archive (see waiting, below). It judges the tip only on a verdict of the tip
  itself, never on one of another commit. It chains the archive commits on the tip, pushes nothing, and hands them on as a git bundle with a plan (`plan.json`); the
  commits, the last commit and the plan's hash are job outputs, which no other job can change;
- `retest`, without any credential, one runner per archive commit (a matrix), runs
  `node scripts/archive-job.mjs retest` on that commit: the same tests, `validate` and `verify`
  as `results`, on what the archive made canonical, and uploads its verdict;
- `archive` is the only job of the attempt that names the credential. It checks out the tip with
  the deploy key and starts only `node scripts/archive-job.mjs push`. That checks that `plan.json`
  has the hash `prepare` gave and that the bundle's commits are the plan's, on the tip
  (else it pushes nothing and exits `2`); runs the guard and `ivk ledger --check` of each pinned
  build on each archive commit again; reads each commit's verdict, and pushes the archive
  commits up to the first one that is not **sound** (a `validate` error, a failing canonical
  check, or no verdict), then the refusal records, as a fast-forward, never forced. It starts no
  test and no command a check names. When `main` has moved past the tip by the time it pushes,
  it pushes nothing and the run follows `main` (below).

**A run follows a moving `main`** (archive-follows-main). When `main` has moved past the tip
the attempt tested by the time `archive` pushes, or `git push` is rejected as not a
fast-forward because a merge came in the last moment, the job pushes nothing (no archive
commit, no refusal record) and the next attempt of the same run starts on `main`'s new tip. It
makes the archive commits again there for every change still queued, each with its own pin and
in queuing order, and tests the new tip and each new archive commit again, as `results` and
`retest` do: no verdict of another commit is used, also when the new tip's tree equals the old
one's. Then it pushes the sound ones. The output names each tip it followed. When a followed tip
is not sound before any archive, the run archives nothing on it, follows no further and fails
naming that tip and what fails on it.

An attempt that has nothing to push (only changes that wait for the owner's acceptance, or only
failures of the job's own environment) does not follow: the run ends as it would have on its
tip, and the pending run of the newer push starts on the new tip and finds the same queue.

The run follows `main` up to three times after its first attempt: the workflow holds four
attempts as fixed jobs (the follows' jobs end in `_2`, `_3` and `_4`), because a workflow cannot
loop. An attempt is two test runs one after the other (`results`, then `retest`), some 20 to 30
minutes here, so a run that follows three times and then gives up has taken about 1.5 to 2
hours. When `main` has moved again after the third follow, the run **gives up**: it pushes
nothing, records no refusal and leaves every change queued, and it fails. Its output and step
summary say that it gave up on a moving default branch, name each tip it tested and the tip
`main` moved to, and list the changes queued there in archive order, each with its queuing
commit and the date of that merge. The next run on `main` starts over.

**The order.** Queued changes are archived in the order their queuing merges entered `main`,
oldest first, in every attempt and every run: a change queued by a move the run follows comes
after the changes already in the run, and a run that gives up, fails or is interrupted moves no
change back in line, so the next run starts with the change queued longest. This is an order,
not a promise that the queue drains: a busy branch can still hold the queue. While merges come
faster than one attempt, every run gives up, nothing is archived, and the failed runs are the
only signal.

**A newer push's run.** Runs are one at a time and a run under way is never cancelled by a
newer push (`concurrency: archive`, `cancel-in-progress: false`). GitHub keeps one pending run
and replaces it with the run of a newer push; the replaced run's changes stay queued, and the
run that replaces it starts on `main`'s tip when it starts, so it finds them. The run of a push
that an earlier run followed and pushed on starts on the tip after that push, so it archives no
change twice.

**Every failed run names a cause.** Every non-zero exit of `scripts/archive-job.mjs` prints its
cause and writes it to the step summary: each failing check by its test selection, each
`validate` error, each refusal, why it gave up, and an error of the script itself. A verdict
that marks a commit not sound but names no failing check and no `validate` error (no test
report, or one it cannot read) is reported as such, naming the commit and the job and step whose
output holds the reason. The last job, `report`, runs whatever happened before and names each
job that failed (a timeout is a failure), was cancelled, or was skipped because a job it needs
did not succeed, with its result. A job skipped by its own condition (nothing queued, no move)
is not named.

**A left-out archive.** The archive commits after the first one that is not sound were made on
top of it, so they are not pushed either. The push starts the workflow again (a push with a
deploy key starts workflows), and that run archives the later changes again on what was pushed,
with their own pins, and tests them again: one change never holds up the others. A change
whose archive commit was left out (a failing check, a `validate` error, or a guard or ledger
finding on it) is not archived or tested again until it is queued again.

**The job's own environment refuses no change** (archive-job-environment). When the job pushes,
it builds each pinned `ivk` again on its own runner and runs its guard and `ivk ledger --check`
again. Some failures there are not the change's:

- the pinned build does not build;
- a check could not start, or a signal stopped it;
- a check stops without a result (an exit code other than `0` or `1`, or a crash) on the
  archive commit and on its parent alike.

For these, the change is handled as it is when its verdict is missing. It stays queued, the job
records no refusal and does not mark it left out, and the run fails naming what did not run.
The next run archives it again without a new `--queue`. `ivk status <change>` shows it queued
for the archive job and names no step for the implementer. The reason is only in the failed
run's output. A failure that persists fails every run on `main`, and acting on it is the
owner's step, since the job is the owner's.

A check that stops without a result on the archive commit but runs to a result on its parent
(the guard compares the parent with itself) is the commit's: a refusal that names the
implementer's step. So is a finding of either check. `prepare` draws the same line.

**An interrupted run leaves nothing half-done.** SIGINT or SIGTERM ends
`scripts/archive-job.mjs` at once, with a non-zero exit, and it starts no push after the
signal. A watcher the script starts undoes what the run left open: the worktree of an archive
commit and its temporary folder, and a plan or verdict file not yet whole (they are written
whole or not at all). It also puts back the archive commits and refusal records not yet
pushed, so no refusal record is left uncommitted in the checkout. The next run starts as if
the interrupted one had not run. A push already under way is git's to finish or abandon.

**It tests as CI does.** `results` and `retest` run the tests as CI's `verify` job does in a
run of code. That covers the checkout's whole history, the Node version, the test command with
its arguments, and the environment of the test step and its job, as `retest` starts the tests.
`tests/archive/workflow.test.ts` compares the two workflows both ways. A condition on one side
only fails it, and so does a job it does not place as test-running or as named. The results
path is set on both sides and may differ.

**A failing test that is no canonical check** stops no archive: the job pushes no commit on
which `validate` reports an error or a canonical check fails, and judges the archive commits on
those two alone. A test that no canonical check selects can still fail on `main` after an
archive; `main`'s CI shows it.

**A red default branch.** When a canonical check fails, or `validate` reports an error, on the
pushed commit before any archive, the job archives nothing, records no refusal and fails naming
the check as one that fails on `main` before any archive. The changes stay queued; the first run
after `main` is corrected archives them.

**An archive that breaks another open change.** When the pinned build's `validate` reports an
error in another open change on the archive commit that it does not report before the archive,
the archive **waits**: the change stays queued, the job records `refused.yaml` with `waits_for`
naming that change and the error, and fails naming both. `ivk status` of both changes says so
(the other change's owner corrects it), and the first run after the correction is on `main`
archives the change without its being queued again. The exception is an error on a named item
of the other change that the archive moved: no correction can come first, so `validate`
reports it as the warning `delta-item-moved` ([validate](commands/validate.md)) and the archive
goes ahead; the other change's intent gate closes as before. The guard gives a notice of either
kind in the queuing pull request ([guard](commands/guard.md)).

What it refuses stays queued, and the job fails naming why:

- a queuing commit that is **no merge commit** (a rebase or squash landing): its first parent
  could hold the pull request's own code. Merge pull requests that queue with a merge commit;
  the owner may restrict the ruleset to that merge method;
- a queued change with no queuing commit on the first-parent chain, or whose pinned build fails
  (no refusal record: see the job's own environment, above);
- what `archive` refuses (a named item another archive moved, a capability `main` published
  meanwhile, a closed gate), and an archive commit on which the guard or `ivk ledger --check`
  reports a finding, or stops without a result while it runs to one on the commit's parent;
- an archive commit that is not sound: the refusal names each failing check (its test
  selection) or `validate` error, and the implementer's step;
- an archive that waits for another open change (above).

For a refusal of a known queuing commit the job commits `ivk/changes/<change>/refused.yaml`
(`archive: refused <change>`, [format](file-formats.md#queuedyaml-and-refusedyaml)) and still pushes
the other archives. `ivk status <change>` shows the reason and the agent's step: correct the
change in a new pull request that verifies and runs `--queue` again, which moves the pin. The
record is the archive job's: the guard fails a pull request that adds, alters or removes it
([U](commands/guard.md)), so the re-queue leaves it as it is. The
same refusal again commits and pushes nothing. A change whose only refusal is the owner's
missing acceptance (as `--queue` reads it) is left queued without a refusal and without
failing the job; the first run after `ivk accept` is on `main` archives it.

**Job time.** One more full test run per archive commit, on runners of their own, so about one
test run of wall time (some 8 minutes here) whatever the number of archives, in each attempt; a
follow costs one more attempt (above). A left-out archive
costs one more run for the changes queued after it. An archive that waits for another change
costs no test run.

A pull request that changes or removes `archive.yml` or `scripts/archive-job.mjs` fails the
guard: the job runs them with the credential. Changing them is the owner's, outside the guard,
with one route for the script.

**An owner's review for the script.** With `owner_file_review: true` and `owners` in `ivk/config.yaml` on the base branch, a pull request that changes `scripts/archive-job.mjs` passes the guard when an owner gives an approving review of the pull request at its head commit: the same review a merge needs, with no special text, and no ruleset bypass. It passes only when a worker login (one not in `owners`) opened the pull request and made every push to it, the script is the only file it changes, the base branch did not change the script since the branch started, and the default branch has an active rule that requires a branch to be up to date before it merges. A push after the review, an owner's request for changes, a dismissed later review or an approval edited by another login keeps the finding, and so does anything GitHub does not tell. The guard names the review, its commit and the file in a notice. The proof is the owner's review on GitHub, never a commit's author, a label or a file, and the pull request still needs its review verdict. `.github/workflows/archive.yml` is never on the route, and a pull request an owner opened or pushed to never takes it: for those the owner still commits the change by hand and merges past the failing guard with a ruleset bypass. The route rests on the workers having a GitHub identity of their own and never holding an owner's token: it proves nothing where an agent acts through an owner's account. It is off by default, and turning it on or off is an owner step. With it on, `ivk hooks install` adds the job `rejudge` to the guard workflow: when a review is given, edited or dismissed (through the review relay `Review event`), it re-runs the pull request's guard run for the reviewed commit, with no right but to re-run workflows.

### Approver records

A change whose intent or accept gate rests on an [approver record](#an-approvers-reviews) is archived only when GitHub
shows the review the record names: the same review id, from the same account id, still approving, at the commit the
record names, and with the same digest worked out again at that commit. `ivk archive` asks with `gh`, as the guard does,
and refuses when the answer differs or cannot be had (`its intent gate rests on an approver record, and …`). For that the
jobs that prepare an archive need `pull-requests: read` beside `contents: read` and the job's token as `GH_TOKEN` on the
prepare step, so that `ivk archive` can hold an approver record against the review GitHub shows. That is an edit of
`.github/workflows/archive.yml`, which only the owner makes; until it is there, the archive job refuses every change
that rests on an approver record and archives the others as before. A project that names no approver needs nothing.

### Setting it up (the owner, once)

The job needs a credential that may push to `main` past the ruleset: a deploy key with write
access, kept as the secret `ARCHIVE_DEPLOY_KEY` and used only by the job `archive`. Until the
secret is there, the job fails on every push to `main` that has a queued change with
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

## The review-approval job

`.github/workflows/review-approval.yml` lets an owner approve an intent from the GitHub web or
mobile app instead of running `ivk approve` at a terminal (approve-by-review). It is **off by
default**. It does anything only where `ivk/config.yaml` on `main`, before the merge, sets
`approve_by_review: true` and names `owners`.

**How an owner approves.** Give the pull request that adds or changes the change's files under
`ivk/changes/<change>/intents/` an approving review. Its first line must be
`Approve intent: <change-id>`. After the merge, the job records the approval in the change's
`change.yaml` on `main`, with the same `digest`, `base` and bound items that `ivk approve`
records. It adds `via: review`, `review_id`, `review_url` and `reviewed_commit`, and
`ivk status` shows `approved by <login> by review <link>`. An approving review without that
line records nothing. So does a review of a pull request that does not show the change's
`intents/`.

**What must hold.** If any of the following fails, nothing is recorded and the run's log says
why:

- The pull request is the one GitHub reports as merged into `main` at the commit the push left,
  and that commit's first parent is `main`'s tip before the push. A rebase merge does not
  qualify; a merge commit or a squash merge does. After a squash merge the reviewed commits are
  not in `main`'s history, and the judge fetches them without a credential: on a private
  repository whose head branch is deleted at the merge it cannot get them, so nothing is recorded.
  Use a merge commit there, or approve at a terminal.
- For each login in `owners`, the review that counts is that owner's latest review before the
  merge that approves or asks for changes. Comment reviews and dismissed reviews are left out.
  If any owner's counted review asks for changes, nothing is recorded. If a review of that owner
  after the counted one was dismissed, nothing is recorded either: a dismissal is someone's act
  on the owner's later decision, and doubt records nothing. The owner then gives a new review.
- A review whose text was edited at all, by any login and at any time, names nothing: through
  the owner's account an approval that named no change could otherwise be edited to name one.
  Give a new approving review instead.
- At the commit of every counted review that names the change, the change's approved files and
  the canonical intents it amends are the same as at the merge. A push after the review, or a
  change on `main` to a capability the change amends, records nothing.
- `ivk approve` would approve the change at the merge. A change already approved at that digest
  gets no second approval.
- GitHub can be asked, and every reviewed commit can be fetched.

**It cannot be turned by the pull request it judges.** The setting, `owners`, the script and
the tool all come from the merge's first parent. Both jobs run
`git show "$BEFORE:scripts/review-approval.mjs"`, and the script imports ivk built from that
commit. So a pull request that turns the route on, or adds its reviewer to `owners`, is judged
by the settings before it, and the merge that adds the job records nothing. Three more checks
keep it that way:

- The guard fails a pull request that changes `approve_by_review`. Only the owner's label
  `owner-step` turns that finding into a notice.
- The guard fails a pull request that changes or removes the workflow or the script, as it does
  for the archive job's files. Both are also in `force_high` here.
- The tool-call hook refuses an agent's approving review given with `gh pr review` or `gh api`
  (REST or GraphQL), defining or importing a `gh` alias, and starting the script with
  `node <path>`. A comment review, such as a review verdict, passes, also posted as JSON from a
  quoted here-document ([the hooks](hooks.md) give the exact form). It does not cover an
  approving review given other than through `gh`, arguments that reach `gh` from standard input,
  or other ways of starting the script: named limits
  ([#761](https://github.com/jasperdk/intent-verification-kit/issues/761)); the guard still fails
  any approval written in a pull request. See [the hooks](hooks.md).

The job `judge` holds a read-only token (`contents: read`, `pull-requests: read`) and writes a
plan. The job `record` is the only one that names `ARCHIVE_DEPLOY_KEY`. It checks the plan's
hash, builds the same tool, records, commits only the `change.yaml` files and pushes without
force. A refused push, for example because `main` moved first, records nothing, and the run
fails saying so. Only the job `record` is in the archive job's concurrency group, so the two
never push at once, and a run with nothing to record (every run while the route is off) never
enters the group and cannot displace a waiting Archive run. What remains: GitHub keeps one
waiting entry per group and replaces it with a newer one. When a `record` job and an Archive run
wait together, the one that queued first is cancelled. A cancelled Archive run leaves its
changes queued for the next archive run, which a later push to `main` starts. A cancelled
`record` job records nothing and shows as cancelled. Running it again helps only while `main` has not moved: a re-run commits on top
of the same merge and pushes without force, so once `main` has a later commit it can never push.
Then the owner approves at a terminal with `ivk approve`.

**What an approval by review proves.** It proves that a login named in `owners` gave it at that
commit. It also covers the change's `change.yaml` and `contexts/` that the diff may not show,
so read them too. Where agents act through an owner's account, it proves no more than the label
`owner-step`, and only the tool-call hook stands in the way of an agent that approves in the
owner's name. Before you turn it on, give your agents their own GitHub identity, so that only an
owner can give the review. GitHub refuses an approving review from a pull request's author, so
where the owner's account opens the pull requests, as agents acting through it do, the owner
cannot approve them at all and the route cannot be used until the agents have their own
identity.

**Setting it up (the owner).**

1. Set up the archive job's deploy key ([above](#setting-it-up-the-owner-once)). The record job
   uses the same secret.
2. Give the agents their own GitHub identity, outside `owners`.
3. In an owner step, set `approve_by_review: true` and `owners` in `ivk/config.yaml`.

This repository keeps the route off until its agents have their own GitHub identity
([#31](https://github.com/jasperdk/intent-verification-kit/issues/31)).

### An approver's reviews

The same job records the answers of an approver that is not a person (ai-approver): an app's account the owner names
under `approvers` in `ivk/config.yaml`. It is **off by default**, and independent of `approve_by_review`. It does anything
only where the config on `main`, before the merge, names both `owners` and `approvers` and hands a step to the approver:
`risk.<class>.intent: approver` for the intent approval of changes at that class, `risk.<class>.accept_by: approver` for
an acceptance that class asks for.

**How the approver answers.** With a review of the pull request:

| Review | First line | What is recorded after the merge |
|---|---|---|
| approving | `Approve intent: <change-id>` | the intent approval, where the pull request adds or changes that change's `intents/`, bound to the approval digest at the reviewed commit |
| approving | `Accept change: <change-id>` | the acceptance, on the pull request that holds the change's passing verify run (its closing pull request), bound to that run and the accepted state |
| asking for changes | `Refuse intent: <change-id>`, `Refuse acceptance: <change-id>`, or none | a refusal of that step, with the review's text as the reason; without such a line, of the intent of every change whose `intents/` the pull request shows |

The record is an entry under `approver:` in the change's `change.yaml` ([the format](file-formats.md#changeyaml)), never
an entry under `approvals:` or `reviews:`: no record says a person answered. `ivk status` and `ivk gate` show
`approved by approver <login> by review <link>`, the archive's ledger line carries the record as its `approver` fact, and
`ivk ledger` counts such changes apart.

**Only the approver's latest review before the merge counts**, as for an owner: a later review of its own replaces an
earlier one, a review given after the merge counts for nothing, an edited review names nothing, and a dismissed one
blocks. The files the answer was given on must be the files the merge has: for the intent, the approved files at the
reviewed commit; for an acceptance, the verify run and the accepted state.

**Who counts as the approver.** A login named under `approvers` on `main` before the merge, matched by the account id
GitHub gives for it, and only when all of this holds:

- GitHub reports the account as an app's (`Bot`), and it is not the account the repository's workflows act as.
- The login is not under `owners` too.
- The account opened no pull request, pushed to no branch and authored no commit GitHub attributes to it, in the whole
  repository: an approver that built anything is no approver. A commit that only carries the approver's name or address
  counts against it, which fails safe.
- An earlier record of the login in an open change holds the same account id.

When GitHub cannot be asked, gives a list cut short, or does not say what kind of account it is, nothing is recorded and
the run fails saying what it could not find out.

**What the approver never decides.** A step stays a person's, whatever the policy, for a change with a risk statement, a
risk below `default_risk`, a person's `revise-intent` answer or (for an acceptance) a person's `fix`, a pull request that
changes a `force_high` zone path for a change below `high`, and an intent that is already on `main` without the pull
request showing it. The guard adds [the protected paths](commands/guard.md#an-approvers-answers).

**A refusal goes to the owner.** A review that asks for changes is recorded as `answer: refused` with its text as the
reason: when its pull request is merged, or, for a pull request closed without a merge, at the job's next run on `main`
for a change `main` holds. From then on `ivk status`, `ivk gate` and `ivk loop` give the reason and name the owner's
command (`ivk approve <change>` or `ivk accept <change>`), `ivk loop` exits `0`, and the overview of `ivk status` and
`ivk ledger` list the refusals. No later yes of an approver is recorded for that step while GitHub shows an approver's
refusal, or an owner's review asking for changes, of it on any pull request, open, closed, merged or dismissed: only a
person's `ivk approve` or `ivk accept` opens the gate. A refusal that names the step (`Refuse intent: <change-id>`)
counts on a pull request that does not touch the change's folder too, and a refusal on record stays whatever GitHub
shows later: the job never writes a yes over it.

**What an approver record proves.** An approver record proves which account reviewed, at which commit and on which text, and that the account did nothing else in the repository: it opened no pull request, pushed to no branch and authored no commit GitHub attributes to it.
It does not prove who holds the approver's credentials, nor that the approver judged at all, nor that it treated the intent text the builder wrote as data and not as instructions.
Its approving review may count toward the hosting service's required reviews, so give the approver a role whose reviews do not.
An ask that never reached a pull request is not seen by it.
Where builders push as an owner's account, the record does not prove who named the approver or turned the setting on.
Any person-approved change a pull request builds covers a protected path or a zone for the whole pull request, not only for its own files.
Keep the approver's credentials where no event a builder controls reaches them: in the service that runs the approver, never as a secret a workflow of the repository can read.

**Setting it up (the owner).**

1. Create a GitHub App for the approver, give it read access to contents and write access to pull requests (to review),
   and install it on the repository. Run it outside the repository's workflows.
2. Set up the archive job's deploy key ([above](#setting-it-up-the-owner-once)); the record job uses the same secret.
   Give the archive job's prepare jobs `pull-requests: read` and `GH_TOKEN` ([Approver records](#approver-records)).
3. In an owner step, name `owners` and `approvers` in `ivk/config.yaml` and set `intent: approver` or
   `accept_by: approver` at the classes you hand over. The guard reports that pull request as a weaker policy and a
   change of the names; a named owner's label `owner-step` covers both.

A project whose `scripts/review-approval.mjs` is older than this route records nothing for an approver: `ivk hooks
install` does not rewrite that script, and the owner updates it. This repository names no approver until its agents have
their own GitHub identity ([#31](https://github.com/jasperdk/intent-verification-kit/issues/31)).
