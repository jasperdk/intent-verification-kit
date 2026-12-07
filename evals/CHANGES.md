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

2026-12-07, before any model run: the `openintend` arm gained the settings `self-review`
and `verifier` (change `verifier-evals`). New prompts `review.md`, `self-review.md`,
`verifier.md` and `reviewer.md`; `openintend.md` gained a `{{review}}` line that is
removed in `baseline`, so the arm's prompt is byte-identical to what it was. The results
of the two comparisons, `self-review` against `baseline` and `verifier` against
`self-review`, go here once run, positive, null or negative alike, with the note that the
tasks are small and show only large differences.
