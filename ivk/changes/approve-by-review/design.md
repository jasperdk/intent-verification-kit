# Design: approve-by-review

An owner approves a change's intent by an approving pull request review whose first line is
`Approve intent: <change-id>`. After the merge, a workflow on the default branch records the
approval in the change's `change.yaml`. Everything is off unless `approve_by_review: true` is in
`ivk/config.yaml` on the default branch before the merge.

## The setting

`approve_by_review` is a top-level boolean in `ivk/config.yaml`. A missing key or `null` means
`false`. Any other value that is not a boolean is a `config-invalid-value` error on the key's
line (a `ConfigKey` with a `check`, as `verify.replay_required` has), so `validate` exits `1`.
The judge reads it, and `owners`, from the checkout of the merge's first parent. With the route
on and no owners that read, nothing is recorded.

The guard gets rule R2: when the setting's value (`false` when missing) differs between base
and head, that is an owner-step finding that only the owner's label turns into a notice, as for
`owners` (rule R). A value that does not read counts as a change. So an agent cannot turn the
route on in a pull request that passes the guard. Because the judge reads the setting from
before the merge, a pull request that turns the route on, or names its own reviewer in
`owners`, is never judged by its own text either.

This repository keeps the setting off. README and `docs/ci.md` say that it stays off until
agents have their own GitHub identity (#31).

## Modules

`src/review-approval/` holds the product code. It names no harness. It reuses `validateFiles`
and `intentFilesOf` from `src/commands/` to judge what `ivk approve` would refuse, and nothing
under `src/commands/` or `src/cli.ts` imports it, so no command reaches it.

- `reviews.ts` (pure): GitHub's facts as plain types (`PullFacts`, `ReviewFacts`).
  `mergedPull` picks the pull request to judge. `namedChange(body)` reads the first non-empty line, with markdown emphasis and code marks
  removed, as `Approve intent: <id>` (case-insensitive, an optional full stop at the end). Of the
  marks, `*` and backticks are removed anywhere, `_` only as a pair around the line or around the
  id: an id may hold underscores and is read as written.
  `countReviews(owners, reviews, mergedAt)` gives, for each login in `owners`
  (case-insensitive), the latest review submitted at or before the merge whose state is
  `APPROVED` or `CHANGES_REQUESTED`. `COMMENTED`, `DISMISSED` and `PENDING` reviews, and
  reviews from other logins, are left out. When any counted review asks for changes, or a review
  of that owner after the counted one was dismissed (review of #745: doubt records nothing),
  the result is a reason and nothing else. A counted approval whose text was edited at all (by any login,
  at any time) names nothing and gives a reason. The intent asks this of an edit by another
  login or after the merge; an edit by the owner's account names nothing too, because through
  that account an approval that named no change could be edited to name one (review of #745).
- `job.ts` also holds `routeSetting(root)` and `approvalState(root, id)`. `approvalState`
  gives what `ivk approve` records for the change as it is in that checkout: `digest`, `base`,
  and, for a change with a delta, `bound` and `bound_ids`. At the merge and in `applyPlan`, the
  change must also be approvable. `ivk approve` refuses a change that does not load or is not
  `flow: 2`, that changes nothing, whose intent files have validate errors, whose intent gate is
  already open, or that is approved already at that digest.
- `job.ts`: `judgeMerge(input)` and `applyPlan(root, plan)`, the two entry points the
  script imports from the pinned tool.
  - `judgeMerge` gets the checkouts of the first parent and of the merge, the paths the merge
    changed against its first parent, the pull requests GitHub lists for the merge commit,
    their reviews, and a lookup from a reviewed commit to a checkout of it. It returns a plan
    (one record per approved change) and log lines. The plan's records follow the criteria in
    the spec. Only a pull request whose `merged_at` is set, whose `merge_commit_sha` is the
    merge and whose base is the default branch is judged. More than one such pull request is
    doubt. A named change counts only when the changed paths include
    `ivk/changes/<id>/intents/`. Its state at the merge must be approvable and must equal its
    state at the commit of every counted review that names it. The record is taken from the
    latest of those reviews.
  - `applyPlan` loads each change again in the checkout it is given, computes its state and
    records an approval only when the state equals the plan's. It also checks that no approval
    with that digest is there already. The entry holds every key `ivk approve` writes
    (`seq`, `step: intent`, `by`, `at`, `digest`, `base`, and `bound`/`bound_ids` for a delta).
    `by` is the owner's login and `at` is the review's `submittedAt`. It adds `via: review`,
    `review_id`, `review_url` and `reviewed_commit`.
- `Approval` in `src/change/load.ts` gains those four optional keys. `personGate` in
  `src/change/gates.ts` gives an approval with `via: review` the note
  `approved by <login> by review <url> at <at>`, which `status` and `gate` print as they
  print any note. No hash reads the keys: the digest leaves `approvals:` out.

## The script: `scripts/review-approval.mjs`

It uses only Node's own modules. It imports the pinned tool's `dist/review-approval/job.js`
by absolute path and never imports anything from the checkout it judges. It has two
subcommands, one per job of the workflow. Both export a function the tests call in-process with
a fake GitHub (`api(method, path, body)`), as `scripts/review-check.mjs` does.

- `judge --sha <merge> --before <tip> --repo <owner/name> --branch <name> --tools <dir> --out <dir> [--build <cmd>]`
  runs without a write credential, with a read-only token.
  1. If `<sha>^1` is not `<before>`, the run records nothing and logs that the pull request was
     not merged onto the default branch's tip (a rebase merge, or a push of several commits).
  2. A plain text pre-check of `git show <before>:ivk/config.yaml` looks for a line
     `approve_by_review: true`. Without one, nothing is recorded and nothing is built. This
     check can only make the route look off when it is on (for example a flow mapping), and off
     records nothing.
  3. It adds a worktree of `<before>` under `<tools>`, builds it there (`npm ci && npm run build`
     by default) and imports its `job.js`. The worktree also serves as the first parent's
     checkout.
  4. It asks GitHub for the pull requests of `<sha>` (REST
     `GET /repos/{repo}/commits/{sha}/pulls`) and for the reviews of the one it judges (GraphQL:
     `databaseId`, `url`, `state`, `submittedAt`, `lastEditedAt`, `body`, `author`, `editor`,
     `commit`, paged). A failed request means nothing is recorded and the log says GitHub
     could not be asked.
  5. It fetches every reviewed commit it does not have (`git fetch origin <sha>`) and adds a
     worktree of each. A commit it cannot get makes that review's state unknown, which is
     doubt.
  6. It calls `judgeMerge` and writes `plan.json` to `<out>`: the merge, `before`, the records
     and the reasons. It sets the job outputs `records` (the count) and `plan_sha256`.
- `record --plan <dir> --plan-sha256 <hash> --tools <dir> [--build <cmd>] --branch <name> [--push]`
  runs with the deploy key. It checks the plan's hash and that `HEAD` is the plan's merge with
  first parent `before`. It builds the tool of `before` again and calls `applyPlan` on the
  checkout. It commits only the changed `change.yaml` files
  (`change: record approval by review of <ids>`) and pushes `HEAD:<branch>` without force. A
  refused push resets the checkout to the merge, says so and exits `1`: nothing is recorded,
  and the owner approves at a terminal (`ivk approve <id>`) or runs the workflow again.

Exit codes for both subcommands: `0` when it ran, whether or not it recorded anything. `1` when
a review named a change and nothing was recorded for it, or the push failed, so the run is red
and the owner sees why. `2` for wrong usage or a plan that is not the one `judge` made.

## The workflow: `.github/workflows/review-approval.yml`

It runs `on: push` to `main`, with `permissions: contents: read`. Only the job `record` is in
concurrency group `archive` (the archive job's), so the two never push at once and a run with
nothing to record never enters the group; `cancel-in-progress` is false.
The job `judge` has `contents: read` and `pull-requests: read`, checks out `github.sha` with
`persist-credentials: false` and full history, and runs the script taken from the first parent
(`git show "$BEFORE:scripts/review-approval.mjs"`). So the merged pull request's script never
runs, and the merge that adds the script records nothing. It uploads the plan. The job
`record` runs only when `records` is not `0`. It is the only job that names
`secrets.ARCHIVE_DEPLOY_KEY`. It checks out `github.sha` with it, downloads the plan and runs
the first parent's script with `record --push`. It starts no code of the merged pull request.

A run that GitHub cancels while it is pending (a newer push to the same group) records nothing.
The docs say to run it again or approve at a terminal.

## Protection

- `REVIEW_APPROVAL_FILES` (the workflow and the script) in `src/hooks/installed.ts` join
  `hookConfigFiles()`. The tool-call hook therefore refuses edits to them as it does for the
  archive job's files, and guard rule E1 fails a pull request that changes or removes them
  once they are on the base branch.
- `force_high` gets `scripts/review-approval.mjs` and `src/review-approval/**`. The workflow is
  under `.github/workflows/**` already.
- The hook (`src/hooks/shell.ts`, `rules.ts`) refuses, under Rule 1:
  - `gh pr review … --approve` / `-a`;
  - `gh api …/pulls/<n>/reviews` with `event=APPROVE` or an `--input` file;
    one body on standard input passes, `--input -` fed by one here-document with a quoted
    delimiter whose JSON says `event` once, as `COMMENT` or `REQUEST_CHANGES` (a review with
    inline comments can only be posted as JSON);
  - any simple command that names `review-approval.mjs`.

  `gh pr review --comment` and `--request-changes` pass.
- Any approval the script writes outside its workflow is a change of `approvals:`, which guard
  rule A already fails. A test checks that this still holds with the route on.

## What is not done here

There is no CLI command and no option. Accept, verdict and override are unchanged. Intents that
are already on the default branch are left to `ivk approve`. The run keeps no record when it
records nothing; its log says why.
