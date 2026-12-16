# Design: review-check

## Shape

Two workflow files and one script, all in this repository only (the owner's answer to
question 1: nothing is added to `ivk hooks install`, `src/` or the package).

- `.github/workflows/review.yml` (name `Review`): the only workflow that holds a write
  right, `statuses: write`. It runs on events that always take the workflow from the base
  branch:
  - `pull_request_target` (`opened`, `reopened`, `synchronize`, `edited`, `labeled`,
    `unlabeled`, `ready_for_review`): a push, a new target, a label.
  - `issue_comment` (`created`, `edited`, `deleted`): a comment on a pull request. A
    comment on an issue is skipped.
  - `workflow_run` of the workflow `Review event` (`completed`): a review.
  Its one job checks out only `scripts/review-check.mjs` from the base branch (sparse, no
  credential kept), sets up Node and runs `node scripts/review-check.mjs`. It installs no
  package and checks out nothing of the pull request.
- `.github/workflows/review-event.yml` (name `Review event`): `pull_request_review`
  (`submitted`, `edited`, `dismissed`). GitHub runs this event with the pull request's own
  copy of the workflow, so this file holds no right (`permissions: {}`), names no secret
  and runs nothing but an `echo`. It exists only so that its completion starts `Review`
  from the base branch. A pull request that rewrites it gains nothing: it is in the zone
  `.github/workflows/**`, and `Review` reads the reviews itself.
- `scripts/review-check.mjs`: plain Node, no dependency. It exports the pure
  `decide(...)` and `verdictOf(...)` the tests call, and `run(...)`, which takes the event
  and an `api(method, path, body)` function, so tests run it against a fake GitHub.

## Which pull requests an event decides

- `pull_request_target`: `pull_request.number`.
- `issue_comment`: `issue.number` when `issue.pull_request` is set; otherwise nothing.
- `workflow_run`: the numbers in `workflow_run.pull_requests`; when that list is empty (a
  fork), the open pull requests whose head is `workflow_run.head_sha`.

For each, the script reads the pull request again from the API (head commit, labels,
head branch), all its reviews and all its comments (paged), decides, and sets the commit
status `review` on the head commit it read. A push in between gets its own run on
`synchronize`. Runs for one pull request queue one after the other (`concurrency`, not
cancelled), so the last event's run writes last.

## Reading a verdict

- **First line:** the first non-empty line of the body, with `*`, `_` and backticks
  removed and spaces trimmed.
- **Form** (the owner's answer to question 3): the first line starts, ignoring case,
  with `Verdict: approved` or `Verdict: changes requested`. Nothing else is a verdict.
- **Commit:** the first full 40-hex hash in the body. For a review, the commit GitHub
  records (`commit_id`); when the body names another hash, the verdict names no commit.
  A comment that names no hash names no commit.
- **Author:** counted only when `GET /repos/{repo}/collaborators/{login}/permission`
  says `admin`, `maintain` or `write`. Any other answer, or an error, means not counted.
  Answers are cached per run.
- **Order:** a review by `submitted_at`, a comment by `created_at`; an edited comment
  keeps its place and its new text counts. Dismissed and pending reviews are skipped.

## The decision

1. A pull request labelled `owner-step` whose head branch starts with `owner-step/`
   passes: `owner step: no review verdict needed` (the owner's answer to question 2).
2. Otherwise the latest counted verdict must say approved and name the head commit.
3. Doubt: after that approval, a counted review or comment whose first line contains
   `changes requested` (any form), at the head commit or naming none, fails the check.

A failure's description names the head (first 8 characters) and the latest verdict, for
example `no approval at 1a2b3c4d: latest verdict is changes requested at 9f8e7d6c`, or
`no review verdict yet for 1a2b3c4d`; its link points to that verdict. A failure to read
the pull request sets `error` with the reason and fails the job.

## Rights and speed

`permissions` at the workflow level are `contents: read`, `pull-requests: read`,
`statuses: write`; nothing else. The checkout keeps no credential, and the script gets
the token only through `GITHUB_TOKEN` for its API calls. With no install and a sparse
checkout, a run takes well under a minute; the job's timeout is 2 minutes.

## The owner's step

`docs/ci.md` gets a section "The review check": what it reads, the limit, and the one
step: add `review` as a required status check in the `Main` ruleset.

## Not covered by a test

The workflows only run on GitHub, and `pull_request_target`, `issue_comment` and
`workflow_run` run the base branch's copy, so this pull request cannot run them. The tests
read the workflow files and run the script against a fake API. The first real runs
happen after the merge.
