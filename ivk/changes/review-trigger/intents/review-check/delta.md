# Delta: review-check

## ADDED Outcomes

### Outcome: The review workflow is valid
GitHub accepts `.github/workflows/review.yml` again, and the `review` status is set on pull requests on every event it was set on before #801, with the named reviewers of `IVK_REVIEWERS` counted. The trigger `commit_comment`, which GitHub Actions does not offer (#813; checked against the source of GitHub's page "Events that trigger workflows" on 28 December 2026), is gone.

### Outcome: A commit comment's verdict counts at the next event
*The orchestrator's call, 28 December 2026, not the owner's words:* a named reviewer's verdict posted as a comment on a commit of the pull request counts at the pull request's next event that decides `review`, and whoever posts it causes that event at once by adding a plain marker label to the pull request (taking it off and adding it again when it is already there). The workflow already runs on a label change, so no event and no schedule is added. The label grants nothing: the check still counts only what a named reviewer wrote, and the label is never `owner-step`. Checked on 28 December 2026: the factory's identity added and removed a label on locked #801, and each change started a guard run; the guard reads only the labels `owner-step` and `ivk-request`, so it treats such a label as nothing. Each label change costs one run of the review workflow and one of the guard.

### Outcome: The documentation says when a commit comment counts
`docs/ci.md` says plainly that GitHub has no workflow event for a comment on a commit, that a verdict posted as one counts at the pull request's next push, label change, comment or review, and how the reviewer causes that event with the label.

### Outcome: A trigger GitHub does not offer fails a test
A test fails when any workflow under `.github/workflows/` names an event that is not one of GitHub Actions' workflow events, or an activity type GitHub does not list for that event. The list in the test names its source, GitHub's page "Events that trigger workflows", and the date it was read. *My call (recommended):* the same test also fails on a workflow that is not valid YAML, a top-level key GitHub does not read, or a job with neither `runs-on` nor `uses`; anything more needs a validator this project does not depend on.

## MODIFIED Outcomes

### Outcome: A named reviewer may post on the head commit
A named reviewer's comment on a commit of the pull request is read as a review is, so a verdict arrives while the factory keeps the pull request's conversation locked (the owner's decision, 26 December 2026). Only the comment's author as GitHub records it shows it is the reviewer's, and only the commit GitHub records it on gives its commit; a full hash in its text naming another commit makes it name none. Such comments are read on every commit GitHub lists for the pull request, at every event that decides `review`. Anyone else's commit comment is ignored.

### Outcome: The documentation says what the factory provides
`docs/ci.md` names what must hold outside this repository for a reviewer's verdict to
arrive, and that nothing here provides it: the reviewer acts under a GitHub identity of
its own, whose credential no worker holds; the owner names that identity; and, where the
pull request's conversation is locked, the reviewer posts its verdict as a comment on the
head commit, because GitHub refuses a review there from an account without write access,
and then adds the marker label to the pull request so the check reads it at once.

## MODIFIED Constraints

### Constraint: Nothing else changes
How a first line is read, how an owner-step pull request passes, which events decide the check (those before #801), that a lookup which fails counts for nothing, and what code the check runs all stay as they are. Who may give a verdict changes only by the named reviewers. A pull request with no merge of main since its latest verdict is decided as before.

### Constraint: The owner patches the check
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence `high` risk. The owner applies the build's changes to it and to the workflow; the agent writes the tests, the documentation and the patch, and writes no file under `.github/workflows/`. The workflow gets no new right.

## ADDED Constraints

### Constraint: Main stays green
The tests and documentation that require the invalid trigger change in the same pull request as the owner's patch, so `main` is green at every merge.
