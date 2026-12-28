# Design: reviewer-verdict

## Approach

`scripts/review-check.mjs` keeps deciding `review` from the latest counted verdict. Today a
text is counted when its author has write access. This change adds a second way to count:
the author is a *named reviewer* for this pull request. It also adds one more place a verdict
is read: a named reviewer's comment on a commit of the pull request. When no reviewer is
named, the script makes exactly the calls it makes today and decides as it does today.

The script stays one file with no dependency. The owner applies the script's change and the
workflow's (constraint "The owner patches the check"). The agent writes the tests, the
documentation and both patches, and writes no file under `.github/workflows/`.

## The names

The workflow hands the repository variable `IVK_REVIEWERS` to the script:

```yaml
env:
  GITHUB_TOKEN: ${{ github.token }}
  IVK_REVIEWERS: ${{ vars.IVK_REVIEWERS }}
```

An unset variable is an empty string. The value is a list of GitHub logins, separated by
commas, white space or both, such as `proofworks-reviewer[bot]` or
`alice, proofworks-reviewer[bot]`. A login is a GitHub user name (letters, digits and single
hyphens, not at either end) with an optional `[bot]` suffix. Logins are compared without case,
as GitHub compares them. When any part of the value is no login, the value names nobody and the
log says which part did not read. `reviewersOf(text)` (exported) returns
`{ names, problem }`.

Only the workflow, from the base branch, reads the variable. No file of the repository, label,
comment or text of a pull request names a reviewer. A variable is set by an administrator in
GitHub's settings and is not visible to a pull request's code. The check runs none of that code
anyway.

## Who counts, per pull request

For each login whose text the check read, one role:

| The login | Role |
|---|---|
| a named reviewer, not excluded | counted as a named reviewer |
| a named reviewer, excluded | not counted, with the reason |
| not named, with write access | counted by write access (as today) |
| anyone else | not counted |

A named reviewer is *excluded* on a pull request when any of these holds:

- GitHub gives it as the pull request's author (`user.login`);
- GitHub gives it as the `author.login` or `committer.login` of a commit in
  `GET /pulls/{n}/commits`;
- the commits cannot all be read: a failed call, or fewer commits listed than the pull
  request's `commits` count (GitHub lists at most 250).

The commits are read only when a reviewer is named. A named reviewer that also has write access
is excluded all the same on its own work (assumption "A named reviewer is judged as one"). An
account with write access that is not named is judged as today, whoever wrote the code.

## Commit comments

When at least one named reviewer counts for the pull request, the check reads
`GET /commits/{sha}/comments` for every commit of `GET /pulls/{n}/commits`, which lists the
commits reachable from the head and not from the base branch. The reviewed commit and every
merge a carry walks over are in that list, so a commit comment carries as a review does. A
commit comment counts only from a counted named reviewer. Anyone else's commit comment is
dropped, also an account's with write access, so this adds nothing to what a writer can do.

A commit comment is an item of kind `commit`. It is read as a review is: its first line by
`verdictOf`, and its commit is the `commit_id` GitHub records, or none when the first full hash
in its text names another commit. Its time is `created_at`.

## Events

`review.yml` gains one event:

```yaml
  commit_comment:
    types: [created]
```

GitHub runs `commit_comment` from the default branch, and checks out the default branch's
head, so the base branch's script decides. GitHub gives `commit_comment` no `edited` or
`deleted` type. An edited or deleted commit comment is read at the next event (assumption
"An edited commit comment waits for the next event"). For a commit comment the check decides
the open pull requests GitHub gives for the commit (`GET /commits/{sha}/pulls`) and every
open pull request whose head is the commit (as for a fork's review). The concurrency group
also keys on `github.event.comment.commit_id`, so two comments on one commit wait for each
other. The workflow gets no new permission: `contents: read` and `pull-requests: read` cover
the reads.

## The status and the log

When the item that decides `review` is a named reviewer's, the description ends
` by reviewer <login>`:

| Case | Description |
|---|---|
| Approval at the head | `approved at <head> by reviewer <login>` |
| Carried approval | `approved at <R>, carried to <head> over <n> merge(s) of main by reviewer <login>` |
| Failing latest verdict | today's text, then ` by reviewer <login>` |
| Changes requested after the approval | today's text, then ` by reviewer <login>` (the objection's author) |

A description longer than 140 characters is cut as today. The log has one line for the names
(`named reviewers: a, b`, or `named reviewers: none (… does not read
as a login)`) when the variable holds anything; with no reviewer named there is no such line and
no line per login, as before. Otherwise one line per login whose text was read: `counted: write access`,
`counted: named reviewer`, `not counted: named reviewer that opened the pull request`,
`not counted: named reviewer that wrote commit <sha8>`, `not counted: named reviewer; the
commits of the pull request could not all be read`, or `not counted: no write access and
not a named reviewer`.

## Interfaces

- `decide({ pr, items, writers, reviewers?, excluded?, carry? })` and `carryAsked(...)`:
  `reviewers` is the set of counted named reviewers and `excluded` the set of excluded ones,
  both in lower case. Both default to empty, so every call without them decides as today.
- `run({ eventName, event, repo, api, log, reviewers? })`: `reviewers` is the text of the
  variable. `main()` passes `process.env.IVK_REVIEWERS`.

## Files

- `scripts/review-check.mjs` (owner's patch): `reviewersOf`, the roles, commit comments,
  the event, the description and the log; the header comment.
- `.github/workflows/review.yml` (owner's patch, given as a text diff): the variable, the
  event, the concurrency key and the comment.
- `tests/review-check/fake-github.ts`: the pull request's author and commits, commit comments,
  and the pull requests of a commit.
- `tests/review-check/reviewer.test.ts`: the scenarios through `run()`.
- `tests/review-check/readers/reviewer-before.mjs`: the script as it was before this change,
  for "Nothing else changes".
- `tests/review-check/workflow.test.ts`: the event, the variable and the documentation.
- `docs/ci.md`, `README.md`, `CLAUDE.md`.

## Out of scope

Reading a verdict from a commit status, a check run or a file. A reviewer named per pull
request. Asking GitHub whether an app may write: an app's permission is not what the check
reads, and the variable decides.
