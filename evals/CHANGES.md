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

2026-12-07, before any model run: the settings `self-review` and `verifier` of the
`openintend` arm (change `verifier-evals`). New prompts `review.md`, `reviewer.md`,
`setting-self-review.md` and `setting-verifier.md`; the arm's own prompt is unchanged.
The results of the two comparisons, `self-review` against `baseline` and `verifier`
against `self-review`, go here once run, positive, null or negative alike, with the note
that the tasks are small and show only large differences.
