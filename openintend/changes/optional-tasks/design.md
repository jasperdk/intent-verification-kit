# Design: optional-tasks

## Approach

Nothing in `src/` reads `tasks.md` for a `flow: 2` change, and a missing `progress.md`
was already read as empty. So the task list is made optional by removing the three
places that presented it as required, not by adding anything:

1. `new` stops writing `tasks.md` and `progress.md`.
2. `status` of a `flow: 2` change stops counting tasks when there is no `progress.md`.
3. The explanations (`instructions tasks`, the README, `CLAUDE.md`, the walkthrough)
   say the task list is optional and when to write one.

`scripts/task-issues.mjs` already refused a change without a `tasks.md`; it gets a
message that says so.

## Files

| File | Change |
|---|---|
| `src/commands/new.ts` | The file list no longer has `tasks.md` and `progress.md`. |
| `src/templates.ts` | `progressTemplate` is removed (`new` was its only user). The `tasks` template and guidance say the file is optional, when to write it, that `new` does not, and what a progress line looks like. |
| `src/commands/status.ts` | `readProgress` returns `null` when `progress.md` does not exist. For `flow: 2` the `Tasks done:` line is left out and `--json` has `progress: null`. For a change without `flow: 2` a missing file is still an empty list. |
| `src/cli.ts` | The description of `new`. |
| `scripts/task-issues.mjs` | A missing change folder and a missing `tasks.md` are two messages; both exit `2` before any `gh` call. |
| `README.md`, `CLAUDE.md`, `examples/handover/README.md` | Tasks as a choice. |
| `tests/task-planning.test.ts` | New: a change without a task list from `new` to `archive` at standard and at high risk, a change with one, and the documentation. |
| `tests/commands/{new,status,instructions}.test.ts`, `tests/task-issues.test.ts` | The changed behaviour. |

No file under `src/change/`, `src/verify/`, `src/archive/` or `src/fidelity/` changes:
gates, digests, approvals, verify runs and the ledger are computed as before.

## Decisions

- **`progress` in `--json` is `null`, not absent and not `[]`.** The key set stays the
  same for every `flow: 2` change, like `run` and `decision`, and `null` is different
  from "split into tasks, none done".
- **A `progress.md` without task lines still shows `Tasks done: 0`.** The file's
  existence is what says the change has tasks.
- **Governed changes always show the count.** Their task list is approved and part of
  the plan, and the intent requires their commands to stay exactly as they were.
- **No `new --tasks`.** One way to get a task list: the agent writes it from the
  template `instructions tasks` prints.
- **`task-issues.mjs` keeps exit code `2`** for a change without a task list.

## Out of scope

- `design.md` stays a file `new` writes.
- The `tasks.md` and `progress.md` of the changes already open in this repository.
- The intent of the open change `deltas-and-authoring`, whose `change-authoring`
  capability says `new` creates `tasks.md` and `progress.md`. After this change that
  sentence is no longer true of the tool; it is an approved file of that change and is
  for its owner to revise there.
- `evals/src/guards.ts` writes a `tasks.md` into its own fixture change; it does not
  depend on `new` and is left alone.
