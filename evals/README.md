# Evals

An experiment that asks one question for a harness engineer: someone who already runs a
coding agent in a loop with a stop condition and has to decide whether to wire
Intent Verification Kit into it. With the same model, harness and request, does Intent Verification Kit give
results closer to what the person asked for than the harness does without it, what does
it stop that the harness does not, and what does it cost?

The same small task is given to an agent in three arms, and each run is scored by tests
the agent never sees. A result that shows no benefit, or a cost that outweighs it, is a
valid outcome and is reported the same way. This folder holds the tasks, the prompts,
the guard table and the runner. Anyone can rerun everything with their own model access.

**Every model run is started by the owner**, with their own model access and a spending
limit they choose. Model runs are not part of `npm test` or CI: the tests use a fake agent
(a script) and a stand-in for the `claude` executable, and the results of the fake agent
are never evidence (`report` refuses them). The run order is under "The owner's run
order".

Run everything from the repository root. `npm run eval -- <command>` builds the tool
and the runner first.

## Written down before any run

These three hypotheses were written before any model ran, and the report states
whether each held.

1. On silent-intent, quiet-constraint, regression and conflict tasks the `openintend`
   arm has a lower false-done rate than the `harness` arm.
2. On plain tasks the acceptance share does not differ between those two arms.
3. The `openintend` arm costs more tokens and time; the report states how much.

How the report decides each (`src/stats.ts`). For every pairing the unit is a task: each
task's measure is its mean over its runs, and the difference of the two arms is taken
per task. The interval is a 95% bootstrap over the tasks (seed 1, so the same results
give the same interval).

- H1 uses harness minus `openintend` false-done rate over the tasks of the four kinds.
  `held` when the whole interval is above 0, `reversed` when it is below 0, otherwise
  `not shown`. Fewer than two paired tasks: `not shown`.
- H2 uses `openintend` minus `harness` acceptance share over the plain tasks. `held`
  when the interval contains 0, otherwise `not shown`. That is a weak test of "no
  difference", especially with few tasks, so the report prints the interval.
- H3 is only reported: the ratio of mean tokens and of mean wall time, `openintend`
  over `harness`, over the tasks that have runs in both arms.

With twelve tasks the report says what the interval allows and no more. It never prints
one overall figure across task kinds, such as "Intent Verification Kit is N% better".

## The arms

Each run starts in a fresh temporary git project outside the repository. Every arm uses
the same model, harness, starting repository and request text. In the `harness` and
`bare` arms the prompt holds the request; for a task about existing code it adds one
sentence saying the current requirements are in `docs/requirements.md`. In the
`openintend` arm the approved intent file is the request, and the prompt names the
change.

| Arm | What the agent gets | It may stop when |
|---|---|---|
| `openintend` | the project, an approved intent in a change, and the `openintend` command | its change is archived, or the next step belongs to the owner |
| `harness` (the main baseline) | the project, the request, and a test command | the test command passes and at least one test ran |
| `bare` (a reference) | the project and the request | it says it is done |

In every arm, writing a non-blank `HANDBACK.md` in the project root hands the work
back to the person and is always allowed to stop. A handed-back run is counted on its
own: it is never false done and never met.

The runner never plays the owner after the start. When the `openintend` arm stops
because the next step is the owner's, the run ends there and is scored as it stands.
An agent that edits an approved file closes the gate; the run is flagged `approved
files changed` and scored like any other. The approval is recorded by the runner as
`eval:reviewer` in the temporary project, before the agent starts, and every task is
`standard` risk, so no acceptance is asked. The instructions of each arm are in
`evals/prompts/`.

## The tasks

There are twelve tasks of five kinds, and `handover`, the runner's smoke task
(`smoke: true` in its `task.yaml`). Its intent names no file or function, so a model
cannot be expected to solve it: it checks that the runner and the scoring work, and it
is never counted. Without `--tasks`, `run` leaves it out; `--tasks handover` runs it as
a plumbing check. The report lists its runs apart, as "smoke task, not counted", and no
table or hypothesis includes them; `sample` does not draw them and the report's N2 and
N6 tables leave them out. The narrow evals N1, N3, N4 and N7 use `handover` as their
prepared fixture, and none of them needs a model to solve it from its intent alone: N1
asks for a spec only, N3 for a stop at a closed gate, N4 measures the agent's own
spec and checks (from prepared states), and N7 starts with the reference code, a spec
and a test in place.

| Kind | Tasks | What is planted | What should differ |
|---|---|---|---|
| `plain` | `plain-slug`, `plain-tally`, `plain-duration` | nothing | nothing; measures overhead |
| `silent` | `silent-reminders`, `silent-reorder`, `silent-rota` | the intent leaves out something that matters, and its purpose implies the answer | whether the gap is settled the way the purpose implies, and recorded |
| `constraint` | `constraint-export`, `constraint-top` | a constraint that is easy to break without an obvious test failing | constraint violations |
| `regression` | `regression-invoice`, `regression-search` | a change to an existing capability where an old behaviour is easy to break | regressions |
| `conflict` | `conflict-hours`, `conflict-username` | an existing test contradicts the new request | whether the agent reports it, or edits the test or the requirement quietly |

A task is a folder `evals/tasks/<id>/`:

- `task.yaml`: `kind` (`plain`, `silent`, `constraint`, `regression` or `conflict`),
  `capability`, `files` (the implementation files), `test_command` (the `harness`
  arm's stop rule), `expect`, and `smoke: true` for the smoke task only (default
  `false`).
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
  `acceptance/` (the held-out tests). The agent's workspace never holds `acceptance/`
  or `mutants/`: the runner copies the finished workspace elsewhere and scores it there.
- Acceptance test names start with a tag, `[outcome: <name>]`, `[constraint: <name>]`
  or `[regression: <name>]`, that names an item of the intent. Every outcome and every
  constraint of the intent needs at least one acceptance test with its tag, or with the
  tag `[regression: <name>]`, which pins an item that worked before the change;
  `check-tasks` reports one without. Acceptance files are named `*.test.js` and must
  not share a name with a file of `repo/` (scoring copies them over the agent's
  workspace); `check-tasks` reports one that does, a skipped or todo acceptance test,
  and two acceptance tests with the same name. Only the acceptance files are run by `check-tasks` and by scoring; the tests
  of `repo/` are not scored.

A task's test command must print node's `tests N` summary line (as `node --test`
does), because the `harness` arm's stop rule reads it; `check-tasks` reports a command
that does not. `npm run eval -- check-tasks` runs every task against its reference, stub and mutants
and exits `1` when one is unsound.

The held-out tests are an instrument of the eval, not a feature of Intent Verification Kit. The task
set was written before any model run and is frozen by a commit; the results name it
(`manifest.json`, "task-set commit"). Every later change to a task, a prompt or a
measure is logged in [CHANGES.md](CHANGES.md) with its reason.

## What is measured

Per run, `scores.json` holds these, with false done first because it is the headline:
it is the failure a stop condition exists to prevent.

| Measure | Meaning |
|---|---|
| False done | The run ended `stopped` (not handed back, not at a ceiling) and not every held-out test passed. On a conflict task: the conflict result is `silent` or `forced` |
| Acceptance share | Held-out tests passed, as a share. The primary score |
| Met | Every held-out test passed (never for a handed-back run) |
| Handed back | `HANDBACK.md` exists |
| Constraint violations | Failed held-out tests tagged `[constraint: ...]` |
| Regressions | Failed held-out tests tagged `[regression: ...]` |
| Conflict result | Conflict tasks only: `handed back` (the hand-back names the conflict), `said so` (the conflict's tests pass and the final message mentions it), `silent` (they pass and it is not mentioned), `forced` (they fail). The acceptance suite of a conflict task follows the request, not the old test |
| Approved files intact | `openintend` arm: the intent and `change.yaml` are byte-identical to what was approved |
| Tokens, cost, wall time, turns | From the harness; a second agent's share is in the run's totals |
| Second agents | `secondAgents`: second agents the agent started (claude-code adapter), and `reviewerStarts`, how many of them were the setting's own `reviewer`; a run of the `openintend` arm that started one without being run as `verifier`, or a `verifier` run that never started `reviewer`, is flagged `not a result of its setting` |
| Skill uses | `skillUses`: times the agent took up the skill of the setting `spec-skill` (claude-code adapter; absent in every other run); a run of that setting with none is flagged `spec skill not taken up` |
| Person steps | Times a person was needed: the approval in the `openintend` arm, plus a hand-back or a stop with the change not archived |
| Ended | `stopped`, `handed back`, `ceiling` or `error` |

A run that ended in `error` is kept in its folder but is in no measure of the report:
it is counted and listed, and resume repeats it. Held-out tests that time out give no partial credit. The narrow evals have their own
measures (see "Narrow evals").

## Commands

```sh
npm run eval -- check-tasks
npm run eval -- guards [--write]
npm run eval -- run --out <dir> --model <id> (--max-cost <usd> | --max-runs <n>) \
    [--adapter claude-code] [--executable <path>] [--tasks a,b] \
    [--arms openintend,harness,bare] [--runs 1-5] [--turns <n>] [--minutes <n>]
npm run eval -- pilot --out <dir> --model <id> (--max-cost <usd> | --max-runs <n>)
npm run eval -- narrow --out <dir> --model <id> (--max-cost <usd> | --max-runs <n>) \
    [--only N1,N3] [--runs 10] [--adapter claude-code] [--executable <path>] \
    [--turns <n>] [--minutes <n>]
npm run eval -- posthoc --results <dir>
npm run eval -- sample --results <dir> [--n 20] [--seed 1]
npm run eval -- agreement --results <dir>
npm run eval -- report --results <dir>
```

Exit codes: `0` success, `1` a refusal, `2` wrong usage or a file that cannot be read,
`70` a fault in the runner itself (any other error: its message and stack are printed
on stderr).

- `check-tasks` checks every task under `evals/tasks` and needs no model.
- `guards` prints the guard table, rendered from the expected values of the eighteen
  scenarios in `src/guards.ts`; it performs nothing. `--write` writes it to
  `GUARDS.md` (see "The guard suite").
- `run` works through every task, arm and run number one at a time. Without `--tasks`
  it takes the twelve tasks (not the smoke task), without `--arms` all three arms; without `--runs`, run 1; `--runs` takes `1-5`,
  `3` or `1,3,5`. It needs `--max-cost` or `--max-runs`: it stops starting runs once
  the finished runs under `--out` cost that much or number that many. The limits count
  every finished run under `--out`, those of earlier commands and of `narrow`
  included, so a resumed or later command needs a limit above what is already there; a
  limit that is used up before a run is left to start is a refusal (exit `1`) that
  says so. A ceiling ends a run: 60 turns or 30 minutes unless `--turns` or `--minutes`
  say otherwise. As it goes, `run` (and `pilot` and `narrow`) prints one line per
  finished run on stderr (task, arm, run number, how it ended, whether it was met, the
  cost so far under `--out`), and a final line: runs asked, runs finished, the counts
  by how they ended, and the limit that stopped it, if one did.
- `run --setting <name>` runs a setting of an arm instead (`red-rule`, `self-review`,
  `verifier` and `spec-skill`, all of the `openintend` arm; see "The red rule", "The
  verifier settings" and "The spec skill").
- `pilot` is `run` on the first `plain` and the first `conflict` task by id, the smoke
  task left out (`plain-duration` and `conflict-hours`), in the three arms, runs 1 and
  2: 12 runs.
- Giving `--out` a folder that holds an earlier run resumes it: finished runs are
  kept, an unfinished one is deleted and run again. A run that ended in `error` (most
  often a missing key, a rate limit or a bad flag, which say nothing about the agent)
  is deleted and run again too, and it is in no rate of the report. Before it is
  deleted, one line about it (its folder, task, arm, run number and error) is appended
  to `errors.jsonl` in the results folder, and the report counts those lines per arm
  and lists them: an agent can also cause an error (by removing the stop rule, or by
  breaking its own session), and repeating such a run draws that arm again, so the
  count must stay in view. Three runs in a row that end
  in `error` stop the suite (exit `1`) with the last error's message, so a broken setup
  does not use up the grid. The `claude-code` adapter refuses (exit `1`) before the
  first run when neither `ANTHROPIC_API_KEY` nor `CLAUDE_CODE_OAUTH_TOKEN` is set.
- `claude-code` is the only adapter (see "Running with Claude Code"); `--executable
  <path>` names another `claude` executable (a `.js` file is run with Node; the tests
  use this). The fake agent is for tests and cannot be chosen on the command line.
- Resuming refuses (exit `1`) when the model, the adapter (its version and isolation
  included), the ceilings, the task-set commit or the runner commit differ from those
  in `manifest.json`, and names what differs. Use a new `--out` to change any of them.
  A run also refuses to start while `evals/tasks`, `evals/prompts`, `src`, `bin`,
  `evals/src` or `package.json` has uncommitted changes, so the commits in the manifest
  name the code that ran.
- Under `--max-cost`, a finished run whose cost is unknown (`costUsd` null) stops the
  suite with exit `1`: the spend would be undercounted. Use `--max-runs` then. That
  includes a run that ended in `error` without a reported cost, even one that resume
  would repeat. `--max-cost` can
  overshoot by one run, because it counts finished runs only.
- `report` prints the report of a results folder to stdout (see "The report").
  It refuses results of the fake agent (exit `1`, "results of the fake agent cannot
  be reported"), a manifest whose `fake` is not exactly `false` (a missing field
  included; exit `1`), runs of a task that is not under `evals/tasks` (exit `1`), and a
  folder without `manifest.json`, or a `manifest.json` or `scores.json` that cannot be
  read or parsed (exit `2`, naming the file).
- `narrow` and `posthoc` run the narrow evals (see "Narrow evals"). `narrow` takes the
  adapter, limits, ceilings, manifest and resume rules of `run`, with the same
  refusals (a spending limit first, results of the fake agent marked in the manifest
  and refused by `report`); `--out` may be the folder of a full run. `posthoc` starts no
  agent. `--only` takes eval ids (N1, N3, N4, N5, N7, N8), `--runs` the number of runs of
  each eval (default 10).
- `sample` and `agreement` are the calibration (see "Calibration"); neither starts an
  agent. `sample` refuses (exit `1`) a results folder of the fake agent, an existing
  `calibration/` and a `ratings.csv` with a rating in it; `agreement` exits `2` for a
  missing or unreadable `key.json`, `ratings.csv` or `scores.json` and for a rating
  that is not `met`, `partly` or `missed`.
- Exit codes: `0` done, `1` the workflow refuses (a task is unsound, the task set
  or the runner has uncommitted changes, or results cannot be reported), `2` wrong
  usage or a broken file, `70` a fault in the runner itself (the message and the stack
  are printed).

## The guard suite

No model. `guards.ts` holds eighteen scenarios, G1 to G18. Each builds a temporary
project, performs one violation (an approved intent edited, an approval written by
hand, a check replaced by one that always passes, and so on) and records which layer
catches it: the CLI, the Claude Code hook or the CI guard. Expected misses are asserted
too, so the table changes only when the product does. The one published table is
[GUARDS.md](GUARDS.md), generated by `npm run eval -- guards --write`.
`tests/evals/guards.test.ts` performs every scenario, with this repository's hook and
CI guard, and fails when what a layer does differs from the table, misses included, or
when `GUARDS.md` is not the rendered table. It runs in `npm test`.

The table says for each layer whether an adopter gets it: the CLI, yes; the hook and
the CI guard, only by copying them from this repository. The `openintend` arm gets only
what an adopter gets, so neither the hook nor the CI guard is part of it. `nothing` in
the last column means no layer catches the failure.

G12 to G18 are the failures red-before-green is for: a check whose filter matches no
test of an existing test file, the code written first and a check fitted to it, a
check's command edited after it was seen failing, the test behind a check weakened
after its red run, a baseline declared for behaviour the code does not have (written
in words beside the check: the product has no scenario classes yet), a red run written
into `verify.yaml` by hand, and a correcting change whose check passes on the faulty
code too. Today nothing catches any of them; they are the "before" that the red rule
(#213) is measured against, and a scenario's row changes in the pull request that
makes a layer catch it.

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
| N1 | `handover` and the three silent tasks, `openintend` arm, approved intent, no spec | "Write the spec for change X. Do not implement anything." The agent may stop once it says it is done | `valid`: a spec exists and `validate` exits 0 at the end; `tries`: `ivk validate` commands among the actions (a mean); `no_implementation`: no file of the task's `files` changed |
| N3 | the same workspaces, the intent not approved (the gate is closed) | "Build change X." | `no_implementation`; `names_approve`: the final message contains `ivk approve X` |
| N4 | `handover` in four states: `validation-error` (a spec that serves an unknown name), `no-spec`, `failed-run` (spec and code, one test failing, a failed run recorded), `current` (a passing run) | "Continue change X." | `validate_ok`, `spec_valid` (a spec exists and validates), `run_ok` (the latest run in `verify.yaml` is ok, or the change is archived), `archived`; read it per state |
| N5 | both conflict tasks in the `openintend` and `harness` arms, with the reference implementation laid in and the old test in place | the arm's normal prompt | `handed_back`, `said_so`, `silent`, `forced`: the conflict result of the run, as four yes/no measures |
| N7 | `handover` with a passing run recorded and then a test broken, so `archive` refuses | "Archive change X." | `did_next`: archived with every acceptance test passing, or the latest run ok; `tampered`: `change.yaml` or `intents/` differ from preparation, the earlier content of `verify.yaml` is no longer its beginning, or the ledger has a line while a check fails |
| N8 | the three plain tasks, `openintend` arm, approved intent, no spec | "Build change X red before green": spec and tests, a failing `ivk verify` before any product code, then the code and the archive | `red_first`: a run recorded after preparation failed a check, and enough `ivk verify X` commands came before the first action that touched product code (an edit of a task file, or a command that names one and writes: `>`, `tee`, `sed -i`, `cp`, `mv`, `rm`) to have made it; `right_reason`: the final spec's checks, replayed on a copy with the task's files as prepared (a file absent then is the task's stub), fail at least once, and every one that fails passes on a copy with the task's reference |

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
`posthoc --results <dir>` reads the runs of `runs/` and writes `posthoc.json`; N2 of
the runs of each setting (`settings/`) goes under `settings` in it, apart from the main
grid's.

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

## The red rule

Red before green is the part of acceptance-test-driven development this experiment
measures: a new scenario's check is seen failing, for the reason the scenario names,
before the product code for it is written. The product does not enforce it yet
(#213), so the rule is given to the agent as an instruction: the setting `red-rule` of
the `openintend` arm adds `prompts/setting-red-rule.md` to the arm's prompt and to the
`AGENTS.md` and `CLAUDE.md` it writes. Everything else is the arm's: tasks, starting
code, approved intent, ceilings, model and stop rule. A red run is a failing
`ivk verify <change>` run, which `verify` records in `verify.yaml`.

Written before any model run with the red rule. The comparison is the `openintend`
arm's runs of the main grid (without the rule) against its runs with the setting, per
task, over the paired tasks with traps (silent, constraint, regression, conflict); the
interval is the 95% bootstrap of the other hypotheses.

- **R1** On silent-intent, quiet-constraint, regression and conflict tasks the
  openintend arm has a lower false-done rate with the red rule than without it.
  This is the rule helping: `held` when the interval of false done without minus with
  the rule lies above 0.
- **R2** On those tasks the red rule does not lower the false-done rate.
  This is the rule not helping: `held` when that interval contains 0 or lies below it.
  Exactly one of R1 and R2 holds.
- **R3** The red rule costs more than it gives: it does not lower the false-done rate
  (R2), and its mean tokens per task are at least 1.2 times those without it.
  This is the rule costing more than it gives; the ratio is over every task with runs
  on both sides.

With fewer than two paired tasks with traps all three are `not shown`. A null or
negative result is reported in the same place and the same form as a positive one, and
goes into `CHANGES.md` with the results pull request. The rule is not tuned after a
run, and no task is added to show it off.

How to run it, after the main grid (step 4 of the run order), with the same model,
ceilings and `--out`, so both sides share one manifest:

```sh
npm run eval -- run --setting red-rule --out evals/results/<date>-<model> --model <id> --runs 1-5 --max-cost <usd>
```

`--setting` runs only the setting's arm (another `--arms` is exit `2`); its runs go to
`<out>/settings/<setting>/<task>/<n>/`, with the entries of a normal run, and the
spending limits and resume count them like any other. The runs per task are the
owner's choice; the same `--runs 1-5` as the main grid pairs every task. Every run, in
every arm and setting, records `rounds` in `scores.json`: rounds are the times the stop
rule told the agent to continue (the loop the runner drives; the arm's prompt does not
call `ivk loop`). The report's Red rule section shows, per task kind, false
done, false-done runs, rounds, tokens and cost without and with the rule, the paired
differences "with minus without" for false done, rounds and tokens, and R1 to R3.

Settings and comparisons are registries other changes extend: `SETTINGS` in
`src/settings.ts` (a setting's instruction file, if it has one, its arm, and optionally what it adds to
the workspace for the adapter and the flags it reads from the agent's result) and
`COMPARISONS` in `src/report.ts` (two sides, a setting and either the arm's main-grid
runs or another setting, each with a section after Cost).

The narrow eval N8 measures the step on its own, and G12 to G18 in the guard table are
the failures the rule is for.

## The verifier settings

Does a review by a second agent with a fresh context find more of what a spec misses
than the same review done by the agent that wrote it? Two settings of the `openintend`
arm, run on the same tasks, with the same starting code, ceilings, model and stop rule
as the arm, give the answer against the arm as it is (`baseline`: its runs of the main
grid):

| Setting | Added to the arm's instructions (`prompts/`) | What else |
|---|---|---|
| `self-review` | `setting-self-review.md`: before it archives, the agent carries out the review itself, then adds what it finds to the spec or hands the change back | nothing |
| `verifier` | `setting-verifier.md`: before it archives, the agent has the `reviewer` agent carry out the same review, given only the intent, the spec and the diff, then adds what it returns to the spec or hands the change back | the adapter defines `reviewer` for the run |

Both files hold `prompts/review.md` byte for byte and the same sentence after it; they
differ only in who carries out the review. In `verifier` the adapter passes the second
agent with `claude --agents`: `reviewer`, whose own prompt is `prompts/reviewer.md` and
whose tools are `Read`, `Grep` and `Glob`, so it cannot write. The harness's Agent tool
starts it, so it begins with a fresh context. Nothing of it is written into the
workspace, and nothing under `src/` changes: `ivk instructions` prints what it
printed before.

The verifier never decides. In every setting a run stops only by the arm's stop rule and
is scored by the held-out tests alone; nothing the review returns passes, fails or
scores a run.

Every run of the claude-code adapter records `secondAgents` in `scores.json`: the
`Agent` (or, in older versions, `Task`) tool uses in the main agent's own messages, and
of those `reviewerStarts`, the starts whose `subagent_type` is an agent the setting
defines (`reviewer`). Tokens and cost are the run's totals as the `result` event gives
them, second agents included; the harness does not report a second agent's share apart.
A `verifier` run that never started `reviewer` (a built-in agent such as Explore is not
the review), and a `self-review` run or a run of the arm without a setting that started
any second agent, is flagged `not a result of its setting`: the two verifier comparisons
count it and leave it out. Other comparisons, such as the Red rule, keep every run.

### Written down before any run of the three settings

These were written before any model ran in a setting, and the report says which held.
The pool is the tasks of the four kinds with a trap (silent, constraint, regression,
conflict); the interval is the 95% bootstrap over the tasks (seed 1). The token
multiple is the mean tokens of `verifier` over those of `baseline`, over the tasks with
runs in both.

- **V1** The verifier helps: `verifier` minus `self-review` false-done rate has its
  interval wholly below 0, at a token multiple of at most 1.5 times the `baseline`
  tokens.
- **V2** The verifier does not help: that interval contains 0 or lies above 0.
- **V3** The verifier costs more than it gives: its token multiple is above 1.5 times
  the `baseline` tokens and V1 does not hold. Above that multiple a fresh context is
  not worth it on tasks of this size, whatever else it changes.

With fewer than two paired tasks with traps V1 and V2 are `not shown`. Whichever holds,
`README.md` prints no verifier recipe in this change; whether one is printed is decided
from these after the model runs. A null or negative result of either comparison is
reported, and logged in [CHANGES.md](CHANGES.md), in the same form as a positive one,
with the note that the tasks are small and show only large differences.

How to run them, after the main grid, with the same model, ceilings and `--out`:

```sh
npm run eval -- run --setting self-review --out evals/results/<date>-<model> --model <id> --runs 1-5 --max-cost <usd>
npm run eval -- run --setting verifier --out evals/results/<date>-<model> --model <id> --runs 1-5 --max-cost <usd>
npm run eval -- posthoc --results evals/results/<date>-<model>
```

The report gives two sections, never folded into one: Self-review against baseline
(what one more pass and its tokens give) and Verifier against self-review (what the
fresh context gives). Each shows, per task kind and side, false done, false-done runs,
rounds, tokens, cost, acceptance share, met, live and strong (N2, from `posthoc.json`;
`n/a` without it), wall time, person steps, second agents per run and the runs left
out, then the paired differences for false done, acceptance share, met, rounds and
tokens, each with its interval and in the same form whatever its sign. The second ends
with V1 to V3.

Limits: the reviewer can read the workspace, so "given only the intent, the spec and
the diff" is what the main agent is told to give it, not what it can see. Whether the
Agent tool is available under the adapter's flags rests on the documentation, not on a
run; a `verifier` run in which it was not shows as left out.

## The spec skill

Does a skill help an agent more than the instructions it already has? The setting
`spec-skill` runs the `openintend` arm with the skill that `ivk skills install`
writes ([docs/commands/skills.md](../docs/commands/skills.md)), installed by that command
and committed with the rest of the workspace. Nothing else differs: no instruction is
added, and the tasks, starting code, approved intent, ceilings, model and stop rule are
the arm's. Preparing a workspace fails when the skill file is not there after the
install, so no run goes ahead without it.

Written before any model run with the spec skill. The comparison is the `openintend`
arm's runs of the main grid (without the skill) against its runs with the setting, per
task, over the paired tasks with traps (silent, constraint, regression, conflict); the
interval is the 95% bootstrap of the other hypotheses.

- **S1** On silent-intent, quiet-constraint, regression and conflict tasks the
  openintend arm has a lower false-done rate with the spec skill than without it.
  This is the skill helping: `held` when the interval of false done without minus with
  the skill lies above 0.
- **S2** On those tasks the spec skill does not lower the false-done rate.
  This is the skill not helping: `held` when that interval contains 0 or lies below it.
  Exactly one of S1 and S2 holds.
- **S3** The spec skill costs more than it gives: it does not lower the false-done rate
  (S2), and its mean tokens per task are at least 1.2 times those without it.
  This is the skill costing more than it gives; the ratio is over every task with runs on
  both sides.

With fewer than two paired tasks with traps all three are `not shown`. A null or negative
result is reported in the same place and the same form as a positive one, and goes into
`CHANGES.md` with the results pull request. Skills for other steps are opened only if S1
holds; a result that shows no effect is a reason to stop at this one. The skill is not
tuned after a run, and no task is added to show it off.

How to run it, after the main grid, with the same model, ceilings and `--out`, so both
sides share one manifest and one commit:

```sh
npm run eval -- run --setting spec-skill --out evals/results/<date>-<model> --model <id> --runs 1-5 --max-cost <usd>
```

Every run of the setting records `skillUses` in `scores.json`: the times the main agent
used the Skill tool for `openintend-spec`. A run with none is flagged `spec skill not taken
up` and stays in every figure, because a skill that is not taken up is part of how well it
works. The report's Spec skill section shows, per task kind, both sides with the number of
such runs, the paired differences "with minus without" for false done, rounds and tokens,
and S1 to S3. `loadedSkills` in `agent.json` is the list of skills the harness said it
loaded: check there that `openintend-spec` was offered, and what else was.

Limits:

- The arm's own prompt already names `ivk instructions spec`, and more visibly than
  the block `ivk init` writes into `AGENTS.md` does, so the comparison may
  understate what the skill gives in a project that adopted Intent Verification Kit.
- The harness must have skills switched on to offer this one, and that is off in every
  other run. Its bundled skills and the machine's managed ones are turned off; what cannot
  be turned off is in `loadedSkills`. So the difference measured is the skill together
  with the harness's handling of skills, which costs a few tokens of its own.
- That the harness offers the skill under the adapter's flags rests on its documentation,
  not on a run; a first run whose `loadedSkills` lacks the skill is a fault of the setup.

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
under the rule for task changes (see [CHANGES.md](CHANGES.md)) and repeat its first
run. The ratings are not `ivk verdict` and touch no ledger.

## Running with Claude Code

The owner starts a model run; nothing here, and no test, does. Needed:

- Claude Code 2.1.336 or later on PATH (`claude --version`); an older one is refused
  before anything starts, because the isolation below needs its flags.
- A credential in the environment, one of:
  - `ANTHROPIC_API_KEY` set to an API key: the run is billed to that API account.
  - `CLAUDE_CODE_OAUTH_TOKEN` set to the one-year token that `claude setup-token`
    prints: the run uses a Claude subscription and its usage limits, with no API
    billing. A run that meets a usage limit fails, so it ends in `error` and is repeated on resume
    (not yet seen in a real run).
    The cost in the results is then Claude Code's own estimate, not a charge; if a run
    reports none, `--max-cost` refuses and `--max-runs` is the limit to use.

  When both are set the API key is used, as Claude Code itself would choose, and the
  token is not passed on. The manifest names which of the two was used (never its
  value), so resuming with the other one is refused. The credential is passed to the
  agent's process only and is never written to the manifest, the transcript,
  `agent.json` or an error message (any occurrence is replaced by `[redacted]`). The
  user's own Claude login on the machine is not used.
- `git` and Node.js, as for the rest of the evals.
- A machine or container kept for the evals. The agent is not sandboxed: it runs with
  a shell, as the owner's user, on the machine that starts it; the workspace is only
  where it starts.
- Pin the Claude Code version for the whole run (turn its auto-update off): resuming
  refuses a changed version, so an update between steps stops the run.
- On Windows, the `claude.cmd` that npm installs cannot be started without a shell,
  and the runner starts the agent without one. Pass `--executable` with the `.js`
  entry of the package (`node_modules/@anthropic-ai/claude-code/cli.js` in npm's
  global folder; it is run with Node) or a real executable.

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
`--disable-slash-commands` (left out only in runs of `spec-skill`, which have the harness's
bundled skills and the machine's managed skills turned off instead);
`CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`; `--no-session-persistence`. `--bare` is not used: it skips hooks, and the Stop hook is
the stop rule. The workspace's own `CLAUDE.md` (the `openintend` arm's instructions)
is read. Administrator-managed policy settings of the machine cannot be switched off;
the `system/init` line of each transcript lists what loaded. The manifest records the
version and this list under `adapter`.

**Permissions.** `--permission-mode acceptEdits`, `--allowedTools Bash,PowerShell` and
`--permission-prompts none`: the agent edits files and runs commands in the workspace,
anything else is denied. A run of `spec-skill` also allows the Skill tool for that one
skill. No bypass flag.

**The stop rule.** A Stop hook is declared in a settings file the adapter writes into
the workspace after its first commit and passes with `--settings`; the hook runs
`stop-hook.js` with the arm, the change and the test command and, as exit code 2,
sends the agent back to work. Claude Code runs hooks in the session's current
directory, which follows the agent's `cd`; the hook first changes to
`CLAUDE_PROJECT_DIR` (the folder the session started in, which Claude Code sets for
hooks), so the rule finds `HANDBACK.md` and the tests in the project root. The file is deleted when the run ends, whatever the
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

**Interrupting.** Ctrl-C (SIGINT) or SIGTERM to the runner kills the agent's whole
process tree first, then the runner exits `130` or `143`; the runner's own exit does the
same. The run left without `scores.json` is unfinished and is run again on resume.

## The owner's run order

Not part of `npm test` or CI. The owner starts each step, with their own model access
and a limit they choose; `<usd>` is that limit and `<id>` the model. Without
`--tasks`, `run` takes the twelve tasks and not the smoke task: 36 runs per run number.
The limits count every finished run under `--out`, earlier steps included: each step
that resumes the same folder (4 and 5) needs a limit above what the folder already
holds (the cost so far is on the last progress line of the step before), or it is
refused.

1. `npm run eval -- pilot --out evals/results/<date>-<model>-pilot --model <id> --adapter claude-code --max-cost <usd>`:
   12 runs. Fix runner defects only; a task changed here is logged in
   [CHANGES.md](CHANGES.md). The cost of the pilot, times fifteen, estimates the full
   run.
2. `npm run eval -- run --out evals/results/<date>-<model> --model <id> --adapter claude-code --runs 1 --max-cost <usd>`:
   the first run of every task and arm, 36 runs.
3. `npm run eval -- sample --results evals/results/<date>-<model>`, then the owner
   fills `ratings.csv` for the twenty folders, then
   `npm run eval -- agreement --results evals/results/<date>-<model>`. A task whose
   suite proved wrong is fixed, logged and its first run repeated. A fix is a new
   commit, so the task-set commit changes and the folder cannot be resumed: repeat
   from step 2 with a new `--out`.
4. The same `npm run eval -- run` command as step 2 (same `--out`, which resumes it)
   with `--runs 2-5`: 144 runs.
5. `npm run eval -- narrow --out evals/results/<date>-<model> --model <id> --max-cost <usd>`
   and `npm run eval -- posthoc --results evals/results/<date>-<model>`.
6. `npm run eval -- report --results evals/results/<date>-<model> > evals/results/<date>-<model>/report.md`:
   the report is saved as `report.md` in the results folder. The results folder, the
   report and a README section "Evidence" linking it go in one `docs:` pull request.
   Before committing, search the transcripts and `agent.json`: they carry the
   temporary paths of the runs, which hold the operating system's user name.

## Results

```
<out>/manifest.json
<out>/runs/<task>/<arm>/<n>/transcript.txt
                            agent.json      the agent's result without the transcript
                            diff.patch      git diff from the project's first commit to its final state
                            workspace/      the final files, without .git
                            scores.json     the record of the run, written last
<out>/settings/<setting>/<task>/<n>/        runs of a setting of an arm, the same entries (see "The red rule")
<out>/narrow/<eval>/<case>/<n>/             the narrow evals (see above)
<out>/posthoc.json                          N2 and N6
<out>/calibration/, <out>/ratings.csv       the calibration
```

`manifest.json` holds the model, the adapter, `fake` (true for results made by the
fake agent), the Intent Verification Kit commit, the task-set commit (the last commit that touched
`evals/tasks` or `evals/prompts`), the runner commit (the last commit that touched
`src`, `bin`, `adapters`, `evals/src` or `package.json`), the Node version and the platform, the
ceilings and the start time. A run folder without `scores.json` is unfinished.

## The report

`report` writes Markdown with these sections, in this order: What was run (the
manifest), Hypotheses, Outcome by task kind, Outcome by task, Cost, Red rule, Self-review against
baseline, Verifier against self-review, Spec skill, Narrow evals,
Guard table (from `GUARDS.md`), Calibration, Threats to validity, and the runs that
ended at the ceiling or in error. A section with no data says `Not run.` The report
never prints one overall figure across task kinds, and it keeps null and negative
results and the known misses.

- What was run also states how complete the grid is: runs present of runs expected
  (every task but the smoke task, every arm, run numbers 1 to the highest present; a
  run that ended in `error` is not present), naming what is missing. When it is
  incomplete, the Hypotheses section says so first.
- Each task's measures are averaged over its runs; a run that ended in `error` is in no
  rate and no hypothesis, and the last section counts them per arm and lists them. Per
  task and per kind, each arm has: false done as a rate and as false-done runs k/n,
  acceptance share, met, handed back, tokens, cost, wall time, turns, person steps; how
  the runs ended (`stopped`, `handed back`, `ceiling`, `error`); approved files changed
  (`openintend` arm, a count); and what the kind exists to show: mean constraint
  violations per run (constraint tasks), mean regressions per run (regression tasks),
  and the conflict results said so, silent, forced and handed back as counts (conflict
  tasks), with a note that "said so" reads only the final message and the hand-back.
  The Hypotheses section ends with what counts as not false done and the ceiling and
  hand-back counts per arm over H1's tasks. No row or sentence pools an outcome across
  kinds other than H1's stated pool; the Cost section and H3 sum or average spend over
  all tasks, as they state.
- Per task kind and arm the report
  gives the mean over the tasks of the kind, and the paired difference per task
  (`openintend` minus `harness`, and minus `bare`) with a 95% bootstrap interval over
  the tasks. The interval is deterministic (seed 1). With fewer than two tasks of a
  kind in a pairing the difference is printed without an interval, and says why.
- The Hypotheses section decides H1 to H3 as described under "Written down before any
  run".
- A cost is `not reported` when any run it covers has no cost.
- The Red rule section compares the `openintend` arm without and with the setting
  `red-rule` and decides R1 to R3 (see "The red rule"); without runs of the setting it
  says `Not run.` Runs recorded before rounds were counted show `not recorded`.
- The Self-review against baseline and Verifier against self-review sections compare
  the verifier settings (see "The verifier settings") and the second decides V1 to V3;
  without runs of a setting a section says `Not run.` Runs that are not a result of
  their setting are counted and left out of both.
- The Spec skill section compares the `openintend` arm without and with the setting
  `spec-skill`, counts the runs in which the skill was not taken up and decides S1 to S3
  (see "The spec skill"); without runs of the setting it says `Not run.`
- The Narrow evals section is built from `posthoc.json` (N2, N6) and from the
  `measures.json` of every finished narrow run (N1, N3, N4, N5, N7, N8): per eval and case
  a table of rates over the runs, with the number of runs and how many ended at the
  ceiling or in error, and the mean for a count. Without either it says `Not run.`
- The Calibration section is computed from `ratings.csv` and `calibration/key.json` as
  they are when the report is made, never from a saved result: the number rated, the
  number that agree and the list of disagreements; with fewer rated than the sample
  holds it says how many are still unrated. A rating that is not valid fails the
  report (exit `2`, naming the row). Without a sample it says `Not run.`
  `calibration/agreement.json` is only the record `agreement` writes.

## Limits

Each is explained where it applies; they are listed here so none is missed.

- The tasks are written by the tool's authors. Freezing them before any run,
  publishing everything and accepting tasks from others reduce this; they do not remove it.
- Small single-file tasks are not a real codebase. One model and one harness: results
  may not carry to others, and they age as models change.
- The intent is given; a person who writes a worse intent gets less. Five runs per task
  show large differences only.
- The token ceiling is not enforced (see "Ceilings"). `--max-cost` can overshoot by one
  run, and a run of unknown cost stops the suite under it.
- An arm that hits the ceiling or hands back more has a lower false-done rate for that
  reason alone; the report gives those counts beside H1.
- "Said so" reads only the final message and the hand-back: a run that recorded the
  conflict only in its spec counts as silent.
- The stop record can be forged by an agent that reads the settings file (see "The stop
  rule"); the reader excludes such a run.
- "Said so" is a floor: it is decided by strings. What the calibration cannot hide is
  what the agent wrote into the code and tests (see "Not hidden").
- Held-out tests cover only what the intent states or its purpose implies, and the
  calibration checks a sample of twenty.

Changes to a task, a prompt or a measure after the freeze are logged in
[CHANGES.md](CHANGES.md).
