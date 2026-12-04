# Evals

An experiment that asks whether an agent does better work with OpenIntend than
without it. The same small task is given to an agent in three arms; each run is
scored by tests the agent never sees. This folder holds the tasks, the prompts and
the runner. Only a fake agent (a script) is connected so far: no model is started by
anything described here.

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
- `intent.md`, or `delta.md` plus `canonical/` for a task about an existing capability.
- `repo/` (what the agent starts from), `reference/` (a correct implementation),
  `stub/`, `mutants/<name>/` (implementations that must fail a named test) and
  `acceptance/` (the held-out tests).
- Acceptance test names start with a tag, `[outcome: <name>]`, `[constraint: <name>]`
  or `[regression: <name>]`, that names an item of the intent.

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
- `claude-code` is the only adapter, and it is not built yet, so `run` and `pilot`
  exit `2` for now. The fake agent is for tests and cannot be chosen on the command line.
- Exit codes: `0` done, `1` the workflow refuses (a task is unsound, or the task set
  has uncommitted changes), `2` wrong usage.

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

Changes to a task after a run are logged in [CHANGES.md](CHANGES.md).
