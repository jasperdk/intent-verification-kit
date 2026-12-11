# Changes to the tasks

Every change to a task, a prompt or a measure after the freeze is logged here, with
the date, what changed and why. A task that is fixed after a run is then run again in
every arm: a fix that only one arm saw would favour that arm. A change that was not
logged is not part of the results; the manifest of a results folder names the task-set
commit it ran on.

Task set frozen at: not yet set. The first results pull request fills this in with the
task-set commit its manifest records (`manifest.json`, the last commit that touched
`evals/tasks` or `evals/prompts`).

No task has changed after a run yet.

## 2026-12-07: the red rule (atdd-evals)

Added, before the freeze and before any run with them: `prompts/setting-red-rule.md`
(the instruction the setting `red-rule` adds to the `openintend` arm) and
`prompts/narrow-N8.md` (the narrow eval N8). No task and no existing prompt changed,
so no earlier run is affected. Runs per task of the setting are the owner's choice at
run time and are recorded in the results folder, not here.

## 2026-12-07: the discovery list in the spec instructions (scenario-discovery)

The `openintend` arm reads `openintend instructions spec` from this repository's CLI,
so a change to that text changes what the arm is told; it is logged here with its
effect on the tasks it is aimed at, whatever the effect is. No task and no prompt
changed.

What changed: `openintend instructions spec` now has the agent walk a fixed discovery
list for every criterion (boundaries, time, state, errors, quantities, identity and
permission, quality attributes), decide every finding on record (a scenario, an
`### Assumption:` or `openintend block`), write one scenario at each limit and one
just outside it, and describe observable outcomes; `validate` warns
(`then-names-code`) about a `THEN` line naming a source file or a function. Why: the
`silent-*` tasks measure what the request did not say, and the instructions did not
say where to look for that silence.

Measurement: the `openintend` arm on `silent-reminders`, `silent-reorder` and
`silent-rota`, runs 1-5, once at the commit before this change (without) and once at
the commit that merges it (with); then `posthoc` and `report` on each results folder.
Measures: false done, and N6 recorded and settled per planted gap.

Result: not measured yet. The owner starts both runs; the results and the two commits
replace this line.

## 2026-12-07: the self-review and verifier settings (verifier-evals)

Before any model run: the settings `self-review` and `verifier` of the `openintend` arm.
New prompts `review.md`, `reviewer.md`, `setting-self-review.md` and
`setting-verifier.md`; the arm's own prompt is unchanged. The results of the two
comparisons, `self-review` against `baseline` and `verifier` against `self-review`, go
here once run, positive, null or negative alike, with the note that the tasks are small
and show only large differences.

## 2026-12-10: the spec-skill setting (agent-skills)

Before any model run: the setting `spec-skill` of the `openintend` arm, which installs the
spec skill with `openintend skills install` and adds no instruction. No task and no prompt
changed, and the arm without the setting gets the same files, prompt and harness options
as before. The copy of the tool every arm runs now holds the package's `adapters/` too, and
`adapters` is part of the runner commit, so a results folder made before this change
cannot be resumed.

Measurement: the `openintend` arm without and with the setting, at one commit; false done,
rounds, tokens and the runs in which the skill was not taken up, and S1 to S3 as
[README.md](README.md#the-spec-skill) states them.

Result: not measured yet. The owner starts the runs; the result replaces this line,
whether positive, null or negative.

## 2026-12-10: the product's new name (product-name)

OpenIntend is now called Intent Verification Kit and its command is `ivk`. The prompts in
`prompts/` and the tool's own instructions, which the `openintend` arm reads, name both
by the new names. The arm keeps its name, and a workspace has the command under both
names. Nothing else in a prompt changed and no task did. It comes before the freeze; runs
made earlier used the old names.
