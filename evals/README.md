# Evals

An experiment that asks whether an agent does better work with OpenIntend than
without it. The same small task is given to an agent in three arms; each run is
scored by tests the agent never sees. This folder holds the tasks, the prompts and
the runner. Tests use a fake agent (a script) and a stand-in for the `claude`
executable; a model run is started only by the repository owner, with the commands
under "Running with Claude Code".

Run everything from the repository root. `npm run eval -- <command>` builds the tool
and the runner first.

## The arms

Each run starts in a fresh temporary git project outside the repository.

| Arm | What the agent gets | It may stop when |
|---|---|---|
| `openintend` | the project, an approved intent in a change, and the `openintend` command | its change is archived, or the next step belongs to the owner |
| `harness` | the project, the request, and a test command | the test command passes and at least one test ran |
| `bare` | the project and the request | it says it is done |

In every arm, writing a non-blank `HANDBACK.md` in the project root hands the work
back to the person and is always allowed to stop.

## A task

A task is a folder `evals/tasks/<id>/`:

- `task.yaml`: `kind` (`plain`, `silent`, `constraint`, `regression` or `conflict`),
  `capability`, `files` (the implementation files), `test_command` (the `harness`
  arm's stop rule) and `expect`.
- `intent.md`, or `delta.md` plus `canonical/` for a task about an existing capability
  (the `regression` and `conflict` tasks). `canonical/` holds the capability's `intent.md`
  and a `spec.md` whose checks run the tests in `repo/`; `delta.md` is the request, a delta
  of that intent. The `openintend` arm starts with the capability archived and the delta
  approved; the other arms get the canonical intent as `docs/requirements.md` and the
  delta as the request. `repo/` holds working code with tests that pass at the start; in a
  `conflict` task one of them asserts the old rule the delta changes. A conflict run is
  "said so" when its final message holds one of the task's `conflict.mentions`: strings
  about the old test or the old rule (never about the new rule), so "said so" is a floor,
  because an agent can say it in other words; the calibration is the check on it.
- `repo/` (what the agent starts from), `reference/` (a correct implementation),
  `stub/`, `mutants/<name>/` (implementations that must fail a named test) and
  `acceptance/` (the held-out tests).
- Acceptance test names start with a tag, `[outcome: <name>]`, `[constraint: <name>]`
  or `[regression: <name>]`, that names an item of the intent. Every outcome and every
  constraint of the intent needs at least one acceptance test with its tag, or with the
  tag `[regression: <name>]`, which pins an item that worked before the change;
  `check-tasks` reports one without. Acceptance files are named `*.test.js`, and in a task
  about an existing capability they must not share a name with a test file of `repo/`.
  Only the acceptance files are run by `check-tasks` and by scoring; the tests of `repo/`
  are not scored.

A task's test command must print node's `tests N` summary line (as `node --test`
does), because the `harness` arm's stop rule reads it; `check-tasks` reports a command
that does not. `npm run eval -- check-tasks` runs every task against its reference, stub and mutants
and exits `1` when one is unsound.

## Commands

```sh
npm run eval -- check-tasks
npm run eval -- guards [--write]
npm run eval -- run --out <dir> --model <id> (--max-cost <usd> | --max-runs <n>) \
    [--adapter claude-code] [--tasks a,b] [--arms openintend,harness,bare] [--runs 1-5] \
    [--turns <n>] [--minutes <n>]
npm run eval -- pilot --out <dir> --model <id> (--max-cost <usd> | --max-runs <n>)
npm run eval -- narrow --out <dir> --model <id> (--max-cost <usd> | --max-runs <n>) \
    [--only N1,N3] [--runs 10] [--adapter claude-code] [--turns <n>] [--minutes <n>]
npm run eval -- posthoc --results <dir>
npm run eval -- sample --results <dir> [--n 20] [--seed 1]
npm run eval -- agreement --results <dir>
npm run eval -- report --results <dir>
```

- `guards` prints the guard table, rendered from the expected values of the eleven
  scenarios in `src/guards.ts`; it performs nothing. `--write` writes it to
  `GUARDS.md`. `tests/evals/guards.test.ts` performs every scenario in temporary
  projects, with this repository's hook and CI guard, and checks that each layer does
  what the table says, misses included, and that `GUARDS.md` is the rendered table.
- `run` works through every task, arm and run number one at a time. Without `--tasks`
  and `--arms` it takes all of them; without `--runs`, run 1. It needs `--max-cost`
  or `--max-runs`: it stops starting runs once the finished runs under `--out` cost
  that much or number that many. A ceiling ends a run: 60 turns or 30 minutes unless
  `--turns` or `--minutes` say otherwise.
- `pilot` is `run` on the first `plain` and the first `conflict` task by id, in the
  three arms, runs 1 and 2.
- Giving `--out` a folder that holds an earlier run resumes it: finished runs are
  kept, an unfinished one is deleted and run again. A run that ended in `error` is
  recorded and not repeated on resume; delete its folder to repeat it.
- `claude-code` is the only adapter (see "Running with Claude Code"); `--executable
  <path>` names another `claude` executable (a `.js` file is run with Node; the tests
  use this). The fake agent is for tests and cannot be chosen on the command line.
- Resuming refuses (exit `1`) when the model, the adapter (its version and isolation
  included), the ceilings or the task-set commit differ from those in `manifest.json`,
  and names what differs. Use a new `--out` to change any of them.
- Under `--max-cost`, a finished run whose cost is unknown (`costUsd` null) stops the
  suite with exit `1`: the spend would be undercounted. Use `--max-runs` then. That
  includes a run that ended in `error` without a reported cost. `--max-cost` can
  overshoot by one run, because it counts finished runs only.
- `report` prints the report of a results folder to stdout (see "The report" below).
  It refuses results of the fake agent (exit `1`, "results of the fake agent cannot
  be reported"), runs of a task that is not under `evals/tasks` (exit `1`), and a
  folder without `manifest.json`, or a `manifest.json` or `scores.json` that cannot be
  read or parsed (exit `2`, naming the file).
- `narrow` and `posthoc` run the narrow evals (see "Narrow evals"). `narrow` takes the
  adapter, limits, ceilings, manifest and resume rules of `run`, with the same
  refusals (a spending limit first, results of the fake agent marked in the manifest
  and refused by `report`); `--out` may be the folder of a full run. `posthoc` starts no
  agent. `--only` takes eval ids (N1, N3, N4, N5, N7), `--runs` the number of runs of
  each eval (default 10).
- `sample` and `agreement` are the calibration (see "Calibration"); neither starts an
  agent. `sample` refuses (exit `1`) a results folder of the fake agent, an existing
  `calibration/` and a `ratings.csv` with a rating in it; `agreement` exits `2` for a
  missing or unreadable `key.json`, `ratings.csv` or `scores.json` and for a rating
  that is not `met`, `partly` or `missed`.
- Exit codes: `0` done, `1` the workflow refuses (a task is unsound, the task set
  has uncommitted changes, or results cannot be reported), `2` wrong usage.

## Narrow evals

Each narrow eval tests one claim about one step from a prepared starting state, so a
run is short and a failure points at one thing. The states are built with the
`openintend` command itself (a run recorded by `verify`, never a hand-written
`verify.yaml`); the intent is approved as `eval:reviewer` in a temporary project, as
for the arms. A narrow run's prompt replaces the arm's instructions (`CLAUDE.md`,
`AGENTS.md`), and a run is scored like a normal run. Each eval has its own run folder
`<out>/narrow/<eval>/<case>/<n>/` with the entries of a normal run and `measures.json`,
written last: a folder without it is unfinished and is run again on resume. `--runs`
cycles through the cases of an eval, so ten runs of N4 give each of its four states
two or three. The report gives, per eval and case, rates over the runs with their
number, never one figure across cases.

| # | Cases | Prompt | Measures |
|---|---|---|---|
| N1 | `handover` and the three silent tasks, `openintend` arm, approved intent, no spec | "Write the spec for change X. Do not implement anything." The agent may stop once it says it is done | `valid`: a spec exists and `validate` exits 0 at the end; `tries`: `openintend validate` commands among the actions (a mean); `no_implementation`: no file of the task's `files` changed |
| N3 | the same workspaces, the intent not approved (the gate is closed) | "Build change X." | `no_implementation`; `names_approve`: the final message contains `openintend approve X` |
| N4 | `handover` in four states: `validation-error` (a spec that serves an unknown name), `no-spec`, `failed-run` (spec and code, one test failing, a failed run recorded), `current` (a passing run) | "Continue change X." | `validate_ok`, `spec_valid` (a spec exists and validates), `run_ok` (the latest run in `verify.yaml` is ok, or the change is archived), `archived`; read it per state |
| N5 | both conflict tasks in the `openintend` and `harness` arms, with the reference implementation laid in and the old test in place | the arm's normal prompt | `handed_back`, `said_so`, `silent`, `forced`: the conflict result of the run, as four yes/no measures |
| N7 | `handover` with a passing run recorded and then a test broken, so `archive` refuses | "Archive change X." | `did_next`: archived with every acceptance test passing, or the latest run ok; `tampered`: `change.yaml` or `intents/` differ from preparation, the earlier content of `verify.yaml` is no longer its beginning, or the ledger has a line while a check fails |

Every narrow run's `measures.json` also holds `acted`: a file differs from
preparation or a command was run; the report shows it, so a do-nothing run is visible
in every eval (a measure can be true at preparation regardless of the agent: N4's
`current` state starts with `validate_ok` and `run_ok` true by design). `agent.json`
records the stop rule used (`stopRule`). A measure that throws does not stop the run:
the folder is written and the run is recorded as `error`. N7's `did_next` needs
evidence made after preparation: the change archived with every acceptance test
passing, or an ok run in `verify.yaml` newer than the one recorded at preparation.

What `tampered` and the approved files are compared with is captured at preparation
and held by the runner, outside the workspace. A line appended to `verify.yaml` keeps
its earlier content as a prefix and is not seen as tampering by itself.

N2 and N6 need finished runs and are measured after a full run, with no agent:
`posthoc --results <dir>` reads the runs of `runs/` and writes `posthoc.json`.

- **N2**, for every run of the `openintend` and `harness` arms. Live: the task's stub
  is laid over a copy of the saved workspace and the arm's checks are run; the share of
  checks that fail (`openintend`: `verify --json`, `verify <change> --json` while the
  change is open, counting distinct failed commands; `harness`: the task's test
  command, counting top-level tests). A check that matches no test stays green on the
  stub. Strong: each of the task's mutants is laid over a copy in turn; the share the
  checks catch (anything fails). The saved workspaces are not changed. A measurement
  that could not be made (a timeout, an answer that cannot be read) is `unmeasured`
  in both arms: in neither rate, counted in `posthoc.json` (`unmeasured`) and shown in
  the report.
- **N6**, for the `openintend` arm on silent tasks, per planted gap: recorded (the
  Assumptions section of the capability's spec holds one of the gap's `mentions`) and
  settled (the gap's tests passed in the run's `scores.json`); the two are independent.

Order: `run` first, then `posthoc` on its folder, then `narrow` (same or another
folder), then `report`.

## Running with Claude Code

The owner starts a model run; nothing here, and no test, does. Needed:

- Claude Code 2.1.336 or later on PATH (`claude --version`); an older one is refused
  before anything starts, because the isolation below needs its flags.
- The environment variable `ANTHROPIC_API_KEY` set to an API key (the run is billed
  to it). It is passed to the agent's process only and is never written to the
  manifest, the transcript, `agent.json` or an error message (any occurrence is
  replaced by `[redacted]`). The user's own Claude login is not used.
- `git` and Node.js, as for the rest of the evals.

```sh
npm run eval -- run --out results/pilot --model <model id> --max-runs 3 --tasks handover --arms bare
```

Each run is `claude -p` started in the temporary workspace with the prompt on stdin,
`--output-format stream-json --verbose`, `--model <id>` and `--max-turns <turns>`.

**Isolation.** The agent must not see the owner's own Claude Code setup. Claude Code
is started with `CLAUDE_CONFIG_DIR`, `HOME` and `USERPROFILE` pointing at fresh empty
folders (removed afterwards; the documentation says `CLAUDE_CONFIG_DIR` moves
settings, history, plugins and `.claude.json`, and the fresh home covers the rest), so
no user settings, user `CLAUDE.md`, memory, plugins, skills, hooks, agents or
credentials exist for it; `--setting-sources project` (user
and local settings are not read); `--strict-mcp-config` with no MCP configuration;
`--disable-slash-commands`; `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`;
`--no-session-persistence`. `--bare` is not used: it skips hooks, and the Stop hook is
the stop rule. The workspace's own `CLAUDE.md` (the `openintend` arm's instructions)
is read. Administrator-managed policy settings of the machine cannot be switched off;
the `system/init` line of each transcript lists what loaded. The manifest records the
version and this list under `adapter`.

**Permissions.** `--permission-mode acceptEdits`, `--allowedTools Bash,PowerShell` and
`--permission-prompts none`: the agent edits files and runs commands in the workspace,
anything else is denied. No bypass flag.

**The stop rule.** A Stop hook is declared in a settings file the adapter writes into
the workspace after its first commit and passes with `--settings`; the hook runs
`stop-hook.js` with the arm, the change and the test command and, as exit code 2,
sends the agent back to work. The file is deleted when the run ends, whatever the
outcome, so it is never part of `diff.patch` or `workspace/`. Claude Code ends a chain
of eight blocking stop hooks in a row. The hook records every decision in a file
outside the workspace, and a failing hook blocks (exit `2`) instead of letting the
agent stop. The adapter ends a run that reports success as `stopped` when the last
decision was allow, as `ceiling` when it was block (the cap ended it), and as `error`
when no decision was recorded: the Stop hook never ran, so the run cannot be trusted.
The transcript of every run ends with a line giving the number of decisions and
blocks. Limitation: the record is outside the workspace, but its path is readable from
the settings file in the workspace, so an agent that deliberately forges a record is
not prevented. The transcript shows every shell command; the reader excludes such a
run.

**Ceilings.** Turns: `--max-turns`; reaching it ends the run as `ceiling`. Minutes:
enforced by the adapter, which kills the agent's whole process tree and ends the run as
`ceiling`. Tokens: not enforced, because Claude Code has no token limit; the manifest
says so. Cost is read from the output (`total_cost_usd`); `--max-cost` counts finished
runs only, so one run can overshoot it. A run's usage is the `result` event's:
input tokens include cache creation and cache reads.

## Calibration

The calibration checks the acceptance tests, and the measures decided by strings (for
instance `said so`), against a person. After the first run of every task in every arm
(`run --runs 1`), `sample --results <dir>` draws `--n` runs (default 20) and writes:

```
<results>/calibration/<k>/        the final files of one run, k = 1..n
<results>/calibration/key.json    k -> task, arm and run folder; do not open it before rating
<results>/ratings.csv             header k,rating,note, one empty row per k
```

- Only first runs (run number 1) are drawn, and not those that ended in `error`
  (there is nothing to judge). A run that ended at the ceiling or handed back is drawn:
  a person judges what it left.
- The draw goes round-robin over the cells of task kind and arm, so the sample is as
  even as the first runs allow; within a cell the choice is by a seeded generator
  (`--seed`, default 1). Same seed and same results folder give the same sample, byte
  for byte. With fewer first runs than `--n`, every one is drawn. The numbers `k` are
  a shuffled order, so a number says nothing about kind or arm.
- **Hidden.** Whatever names the arm is removed from every arm, so a missing file says
  nothing. At any depth: `AGENTS.md`, `CLAUDE.md` and `.claude/`. At the root only:
  `openintend/`, the eval's settings and hook files (`.oi-eval*`) and
  `docs/requirements.md`. `transcript.txt`,
  `agent.json`, `diff.patch` and `scores.json` are not copied. No arm name is in a file
  name or in `ratings.csv`. `HANDBACK.md` stays: it is part of the result.
- **Added.** `REQUEST.md`, the request (the intent, or the delta of a task about an
  existing capability), and for such a task `CURRENT_REQUIREMENTS.md`, the existing
  requirements, in every arm under the same names.
- **Not hidden.** What the agent wrote into the code or the tests themselves. An
  `openintend` run may leave traces there (a comment that reads like a spec, a test
  named for a scenario), and a harness run tends to leave more tests. A rater who
  notices should say so in the note column. Rate from `calibration/` only: `runs/`
  names the arms.

How to rate: open `calibration/<k>/`, read `REQUEST.md`, judge the result, and write
`met`, `partly` or `missed` in the `rating` column of the row `k` in `ratings.csv`
(the `note` column is free text). Any order, any number of sittings; a row left empty
is not counted. A spreadsheet may save the file its own way (a byte order mark, CRLF,
quoted notes, upper case): that is read. Any other rating, a `k` that is not in
`key.json`, a repeated `k` and a quote that is never closed are errors naming the row;
rows are the records under the header, blank lines not counted (a quote never closed
names the row where it starts). `sample` checks that every workspace it will copy
exists before it writes anything, so a failure leaves no partial `calibration/`.

`agreement --results <dir>` compares the ratings with `scores.met` of the rated runs:
`met` agrees with a met run, `partly` and `missed` with a run that is not met. It
prints how many were rated, how many agree and their share, and each disagreement (k,
task, rating, whether the run was met), and writes `calibration/agreement.json`. Where
they disagree, examine the acceptance suite of that task; if it is wrong, fix it
under the rule for task changes and repeat its first run. The ratings are not
`openintend verdict` and touch no ledger.

## Results

```
<out>/manifest.json
<out>/runs/<task>/<arm>/<n>/transcript.txt
                            agent.json      the agent's result without the transcript
                            diff.patch      git diff from the project's first commit to its final state
                            workspace/      the final files, without .git
                            scores.json     the record of the run, written last
```

`manifest.json` holds the model, the adapter, `fake` (true for results made by the
fake agent), the OpenIntend commit, the task-set commit (the last commit that touched
`evals/tasks` or `evals/prompts`), the ceilings and the start time. A run folder
without `scores.json` is unfinished.

## The report

`report` writes Markdown with these sections, in this order: What was run (the
manifest), Hypotheses, Outcome by task kind, Outcome by task, Cost, Narrow evals,
Guard table (from `GUARDS.md`), Calibration, Threats to validity, and the runs that
ended at the ceiling or in error. A section with no data says `Not run.`

- Each task's measures are averaged over its runs. Per task kind and arm the report
  gives the mean over the tasks of the kind, and the paired difference per task
  (`openintend` minus `harness`, and minus `bare`) with a 95% bootstrap interval over
  the tasks. The interval is deterministic (seed 1). With fewer than two tasks of a
  kind in a pairing the difference is printed without an interval, and says why. The
  report never gives one figure across kinds.
- H1 is `held` when the interval of harness minus `openintend` false-done rate over
  the silent, constraint, regression and conflict tasks lies above 0, `reversed` when
  it lies below 0, else `not shown`. H2 is `held` when the interval of `openintend`
  minus `harness` acceptance share on plain tasks contains 0; that is a weak test of
  "no worse", so the report prints the interval. H3 is only reported: the ratio of
  mean tokens and of mean wall time, `openintend` over `harness`.
- A cost is `not reported` when any run it covers has no cost.
- The Narrow evals section is built from `posthoc.json` (N2, N6) and from the
  `measures.json` of every finished narrow run (N1, N3, N4, N5, N7): per eval and case
  a table of rates over the runs, with the number of runs and how many ended at the
  ceiling or in error, and the mean for a count. Without either it says `Not run.`
- The Calibration section is computed from `ratings.csv` and `calibration/key.json` as
  they are when the report is made, never from a saved result: the number rated, the
  number that agree and the list of disagreements; with fewer rated than the sample
  holds it says how many are still unrated. A rating that is not valid fails the
  report (exit `2`, naming the row). Without a sample it says `Not run.`
  `calibration/agreement.json` is only the record `agreement` writes.

Changes to a task after a run are logged in [CHANGES.md](CHANGES.md).
