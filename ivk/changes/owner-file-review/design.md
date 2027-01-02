# Design: owner-file-review

## Context

Rule E1 of the guard fails every pull request that changes `.github/workflows/archive.yml` or
`scripts/archive-job.mjs`; the label `owner-step` never covers it. This change adds one route, for
`scripts/archive-job.mjs` only: an owner's approving review of the pull request at its head commit
lets it through. Everything about the route is judged by the base branch's guard, from what
GitHub says, with read access.

## Decisions

### The setting: `owner_file_review`

A boolean in `ivk/config.yaml`, off when missing or without a value, read by
`ownerFileReviewOf` in `src/project.ts` (like `approve_by_review`), listed in the known keys so
`validate` reports a value that is not `true` or `false` (`config-invalid-value`). The guard reads
it from the commit the branch started from and from the base branch's tip: the route is on only
where both say `true` and both name owners. A pull request that changes the value is finding R3
(`fileRouteFindings` in `src/guard/owners.ts`), an owner step: only a named owner's label covers it.

### The judgement: `src/guard/owner-file.ts`

`judgeOwnerFile` is pure. It takes what the guard saw in git and what GitHub says, and returns
either a pass (a notice) or the reason the finding stays. It goes through, in this order, and the
first that fails is the reason:

1. the route is on, on both sides, and owners are named (read with `namesInEffect`);
2. the pull request changes the route file and does not remove it;
3. no other path of the repository differs from the merge base (`git diff --name-only
   --no-renames` of the merge base against `HEAD` and against the working tree, and the untracked
   files): "nothing rides along";
4. the base branch's tip holds the route file as the merge base does;
5. GitHub could be asked (`Not knowing fails`): otherwise the reason GitHub gives;
6. the commit checked out is the pull request's head in the run's event, and GitHub records a
   push of it;
7. a worker login opened the pull request and made every push to its branch: no login in
   `owners` did either;
8. the pull request's base is the default branch and GitHub reports an active rule on it that
   requires a branch to be up to date before it merges (`strict_required_status_checks_policy`);
9. the owners' counted reviews (`countedReviews`, shared with approve-by-review): none asks
   for changes, none was followed by a dismissed review of the same owner, and at least one
   approves at the head commit and was never edited by another login.

GitHub is asked only when 1 to 4 hold, so a pull request that does not take the route costs no
question.

### Reading reviews once: `countedReviews`

`countReviews` of approve-by-review is split: `countedReviews(owners, reviews, until, when)`
gives each owner's latest review that approves or asks for changes, submitted no later than
`until`, or the reason nothing counts (a time that does not read, no owner's review, a later
dismissed review, a request for changes). `countReviews` calls it with the merge time and keeps
its texts; the guard calls it with the time of the run.

### What GitHub is asked: `askOwnerFile` in `src/guard/github.ts`

From the run's event (`pull_request_target`): the number, the author, the head commit and branch,
the base branch and the repository's default branch. With `gh`, in the judge's folder, with the
run's read-only token: the pushes (the activity, as `askGitHub`), the reviews (one GraphQL
question: author, state, commit, submitted and edited time, editor; more than 100 is not known),
and the rules of the base branch (`repos/<repo>/rules/branches/<branch>`, readable with read
access, unlike the branch protection). A fork's pull request is not known, as for the label.

### The guard

`guard()` takes the judgement as an option (`ownerFile`). In E1, the route file with a pass
becomes a notice that names the review, its commit and the file; otherwise its finding names the
file and the head commit and gives the reason. The finding for `.github/workflows/archive.yml`
says the route does not cover it. E1 stays out of `ownerStep`, so the label never covers either.
`runGuard` makes the judgement only when the route file changed and the route is on, and hands
it in; every other finding is judged as before.

### Judged again on a review: the guard workflow

A review does not start `pull_request_target`, and a run of another event does not report on the
pull request's head commit. So the guard workflow `ivk hooks install` writes, where owners are
named and `owner_file_review` is on, also runs on `workflow_run` of the review relay
(`Review event`, as the `review` check is run again), and a second job, `rejudge`, with only
`actions: write`, re-runs the latest `pull_request_target` run of the workflow for the reviewed
commit (`gh run rerun`), after waiting for one in progress. The re-run is the same check on the
same commit, from the same definition and tool of the base branch; it asks GitHub again and so
sees the review. It runs no code of the pull request. Where the setting is off the workflow is
as before, so this repository's workflow stays current until the owner turns the route on and
runs `ivk hooks install`: that edit is the owner's.

## Not done here

- The tool-call hook still refuses an agent's edit of `scripts/archive-job.mjs`
  (separate `process-hooks` change).
- The job's tests follow in the next pull request (intent: *My call*).
- `.github/workflows/archive.yml` is never on the route.

## Deviations

- *My call:* the re-run on a review re-runs the pull request's own guard run through a job with
  `actions: write`; the intent asks for the guard to run again but does not say how. A run of the
  `workflow_run` event itself would report on the default branch's commit, not the pull request.
