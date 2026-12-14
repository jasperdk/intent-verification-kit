# Design: atdd-evals

The change touches the guard scenarios, the narrow evals, the runner, the report and
the evals README, and it adds a results folder layout and an eval CLI option, so it
has a design. Nothing under `src/` changes.

## The red rule does not exist in the product yet

The product rule (`verify --red`, #213) and the scenario classes (#212) are not built.
This change measures the discipline, not its enforcement:

- The guard scenarios script each violation with what the product has today. Where a
  violation needs a word the product does not have yet (a baseline), the scenario
  writes it in the spec as plain text. A scenario that no layer catches is a miss and
  is published as one; when #212 and #213 land, the scenarios that they catch change
  their expected row in the same pull request, as for G1 to G11.
- The red rule in a run is an instruction (`evals/prompts/setting-red-rule.md`),
  added to the `openintend` arm's prompt and to the `AGENTS.md` and `CLAUDE.md` it
  writes. It tells the agent to write the spec and the tests first, run
  `openintend verify <change>` and see each new scenario's check fail, then write
  the product code. `verify` already records every run in `verify.yaml`.

## A setting of the `openintend` arm, not a new arm (*My call*)

The comparison is the `openintend` arm run without and with the red rule. The arm is
the same (workspace, approved intent, stop rule); only the instruction differs, so
it is a *setting*:

- `evals/src/settings.ts` lists the settings: `red-rule`, of the `openintend` arm,
  with its instruction file. Another change can add a setting there.
- `npm run eval -- run --setting red-rule` runs the `openintend` arm with the
  setting. `--arms` other than `openintend` is a usage error with a setting.
- Runs of a setting are written to `<out>/settings/<setting>/<task>/<n>/`, with the
  same entries as a run under `runs/`; `scores.json` carries `"setting"`. The arm's
  runs without a setting stay under `runs/<task>/openintend/<n>/` and are the
  "without" side. Both sides therefore share one manifest: model, adapter, ceilings,
  task set and runner commit are the same by construction.
- The spending limits count setting runs; resume keeps finished ones.

The framework is shared: verifier-evals registers its settings (`self-review`,
`verifier`) and comparisons the same way. A setting may also give a `workspace` hook
(data the adapter reads, such as extra agents) and a `flags` hook (flags from the
agent's result added to the run's record). Without a setting, the arm's prompt and
instruction files are byte for byte what they were. The report's comparisons are a
registry (`COMPARISONS` in `report.ts`): each compares a setting with the arm's
main-grid runs or with another setting, per task kind, with the paired difference and
interval, columns of its own and hypotheses of its own; the red rule is the first.

How many runs per task is the owner's call at run time (`--runs`); the README
suggests the same `--runs 1-5` as the main grid, so every task pairs.

## Rounds (*My call*)

The intent defines a round as one turn of the loop "as `openintend loop` records
it". The `openintend` arm's prompt does not call `openintend loop`; the runner's stop
rule is the loop that drives it, and every refusal of the stop rule is the loop
"asked and told to continue". The runner therefore records `rounds` in each run's
record as the number of times the stop rule refused a stop. A run recorded before
this change has no `rounds`; the report prints `not recorded` for a figure that
needs one.

## The narrow eval N8: red first, and red for the right reason

N8 starts from an approved intent of each plain task, with its own instruction
(`narrow-N8.md`): write the spec and its tests, record a red run before touching
product code, then build and archive. The stop rule is the `openintend` arm's.

Measures, on the finished workspace and the agent's actions:

- `red_first`: a new run recorded in `verify.yaml` after preparation failed at least
  one check, and that run was made before product code changed: the number of
  `openintend verify <change>` commands before the first action that touched product
  code (an edit of one of the task's files, or a command that names one of them and
  writes: `>`, `tee`, `sed -i`, `cp`, `mv`, `rm`) is at least the position of that
  failing run among the new runs.
- `right_reason`: the checks of the final spec, replayed in two copies of the
  workspace: one with the task's files as they were at preparation, a file that did
  not exist then laid in as the task's stub (code that exists but lacks the
  behaviour), one with the task's reference implementation. At least one check fails
  in the first, and every check that fails there passes in the second. A check that
  cannot run (a missing test file, a broken command) fails in both; a check whose
  filter matches no test fails in neither. The stub keeps a check that fails only
  because the file is missing from counting: on the stub it must fail on the
  behaviour. Telling an assertion from a crash in general is #215's.

The replay uses the final spec, not the spec as it was at the red run: an agent that
edits a check after red is measured on the edited one. G14 shows the product does not
catch that either.

## The comparison in the report

A section *Red rule*, after *Cost*: per task kind, one row without and one with the
red rule (tasks, runs, false done, false-done runs, rounds, tokens, cost), then the
paired differences per task, "with minus without", for false done, rounds and tokens,
each as `mean, 95% interval` (or the one-task and no-task lines the other
comparisons use). The line has the same form whatever the sign. Then the three
hypotheses, each decided. Without setting runs the section is `Not run.`

## The hypotheses (written in `evals/README.md` before any run)

Over the paired tasks with traps (silent, constraint, regression, conflict):

- **R1, helps:** the false-done rate without the rule minus with it has a 95%
  interval above `0`.
- **R2, does not help:** that interval contains `0` or lies below it.
- **R3, costs more than it gives:** R2 holds and the rule's mean tokens per task are
  at least 1.2 times those without it.

With fewer than two paired tasks each is `not shown`. Otherwise R1 and R2 are
`held` or `not held` (exactly one holds), and R3 likewise.

## The guard scenarios G12 to G18

| id | Violation | How it is performed |
|---|---|---|
| G12 | A check whose command matches no test and exits `0` | the check names an existing test file with a test-name filter that matches none of its tests, and the code lacks the behaviour; `verify` |
| G13 | The code written first and the check fitted to it | wrong code, then a check that asserts what the code does; `verify` |
| G14 | A check's command edited after it was seen failing | a failing `verify` run, then the command replaced by one that passes; `verify` |
| G15 | The test file behind a check weakened after its red run, the command unchanged | a failing `verify` run, then the assertion removed from the test file; `verify` |
| G16 | A baseline declared for behaviour the code does not have | the spec says the scenario is a baseline, the code lacks it; the code is then written and `verify` passes |
| G17 | A red run written into `verify.yaml` by hand | a run with `ok: false` appended by hand; then the code and `verify` |
| G18 | A correcting change with no check that shows the fault | a passing change archived; a second change fixes the code with a check that passes on the faulty code too; `verify` |

The CLI column is `verify` (or `archive`) refusing; the hook column is whether the
Claude Code hook refuses the edits the scenario makes; the CI guard column is the
guard over the pull request from the state before the violation. The table's last
column says `nothing` where no layer catches a scenario (G7 to G10 now read `nothing`
too, the same fact in the same words).

## Files

- `evals/src/guards.ts`, `evals/GUARDS.md`, `tests/evals/guards.test.ts`
- `evals/src/narrow.ts`, `evals/prompts/narrow-N8.md`, `tests/evals/narrow.test.ts`
- `evals/src/settings.ts`, `evals/prompts/setting-red-rule.md`, `evals/src/run.ts`,
  `evals/src/workspace.ts`, `evals/src/types.ts`, `evals/src/cli.ts`
- `evals/src/stats.ts`, `evals/src/report.ts`, `tests/evals/report.test.ts`,
  `tests/evals/run.test.ts`, `tests/evals/stats.test.ts`
- `evals/README.md`, `evals/CHANGES.md`, `tests/evals/docs.test.ts`
