# Spec delta: review-check

## ADDED Criteria

### Criterion: A named reviewer's verdict counts
Serves: A named reviewer's verdict counts, Only someone with write access gives a verdict
A review or comment whose author is a named reviewer counted for the pull request SHALL count in every rule of the check as one from an account with write access does: how its first line is read, which commit it names, the carry and a later request for changes. Logins SHALL be compared without case.

#### Scenario: A named reviewer approves the head
- GIVEN a named reviewer that GitHub says has no write access, and its review "**Verdict: approved.**" at the head
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval at the head passes"`

#### Scenario: A named reviewer asks for changes after an approval
- GIVEN an approval at the head by the owner, then a named reviewer's comment at the head whose first line is "Verdict: changes requested"
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's request for changes after an approval fails"`

#### Scenario: A named reviewer's approval carries
- GIVEN a named reviewer's approval at R, then a clean merge of main
- WHEN the check decides
- THEN it passes, carried to the head
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval carries over a clean merge of main"`

#### Scenario: The name in another case
- GIVEN the variable names "Proofworks-Reviewer[BOT]" and the review's author is "proofworks-reviewer[bot]"
- WHEN the check decides
- THEN the approval counts
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer is found in any case"`

### Criterion: Only the owner names a reviewer
Serves: Only the owner names a reviewer
The check SHALL take the named reviewers only from the repository variable `IVK_REVIEWERS`, which the base branch's workflow hands to the script: a list of GitHub logins separated by commas or white space. A value with any part that is no GitHub login SHALL name nobody. With no reviewer named, the check SHALL decide every pull request as it did before, with the same calls to GitHub.

#### Scenario: The workflow hands over the variable
- GIVEN this repository's review workflow
- WHEN it is read
- THEN the script gets the variable `IVK_REVIEWERS` and nothing else names a reviewer
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check takes the reviewers from a repository variable"`

#### Scenario: A value that does not read
- GIVEN values such as "reviewer[bot];other", "https://github.com/reviewer", "-reviewer" and "re--viewer"
- WHEN the check reads them
- THEN each names nobody, and a reviewer's approval in such a pull request does not count
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a value that does not read names nobody"`

#### Scenario: Several names
- GIVEN the value "alice, proofworks-reviewer[bot]  bob"
- WHEN the check reads it
- THEN it names the three logins
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "the names are separated by commas or white space"`

#### Scenario: Nobody named
- GIVEN pull requests with reviews, comments, carries and owner steps, and no reviewer named (the variable unset or empty)
- WHEN the check decides each
- THEN it sets the same status and makes the same calls as the check before this change
- BASELINE: the check already decides these pull requests; the check keeps the named reviewers from changing any of them when none is named
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`

### Criterion: A named reviewer's commit comment is a verdict
Serves: A named reviewer may post on the head commit
A comment on a commit of the pull request SHALL be read as a review is when its author, as GitHub records it, is a named reviewer counted for the pull request; its commit SHALL be the commit GitHub records, or none when the first full hash in its text names another. Anyone else's commit comment SHALL count for nothing. The check SHALL read the comments of every commit GitHub lists for the pull request, and a new commit comment SHALL decide the pull requests that hold its commit.

#### Scenario: An approval on the head commit
- GIVEN a locked conversation and a named reviewer's comment "**Verdict: approved.**" on the head commit
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's comment on the head commit approves it"`

#### Scenario: Anyone else's commit comment
- GIVEN a named reviewer, and an approval as a comment on the head commit by the owner, who has write access, and one by an account that is not named
- WHEN the check decides
- THEN neither counts and the check fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment by anyone but a named reviewer counts for nothing"`

#### Scenario: A commit comment that names another commit
- GIVEN a named reviewer's comment on the head commit whose text approves another full commit hash
- WHEN the check decides
- THEN it names no commit and the check fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment whose text names another commit names none"`

#### Scenario: A commit comment on an older commit
- GIVEN a named reviewer's approval as a comment on R, then a commit of the pull request's own
- WHEN the check decides
- THEN it fails, naming R
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment on an older commit is no approval at the head"`

#### Scenario: A commit comment's approval carries
- GIVEN a named reviewer's approval as a comment on R, then a clean merge of main
- WHEN the check decides
- THEN it passes, carried to the head
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment's approval carries over a clean merge of main"`

#### Scenario: A request for changes on the head commit after an approval
- GIVEN a named reviewer's approval at the head, then its comment on the head commit "Verdict: changes requested"
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment asking for changes after the approval fails"`

#### Scenario: A commit comment decides its pull requests
- GIVEN a new comment on a commit that is the head of one open pull request, and one on a commit that only an earlier pull request holds
- WHEN the check runs on each
- THEN it sets the status of the open pull request that holds the commit, and of no closed one
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "a comment on a commit decides the open pull requests that hold it"`

### Criterion: A reviewer never approves its own work
Serves: A reviewer never approves its own work
A named reviewer's review, comment or commit comment SHALL count for nothing on a pull request whose author GitHub gives as that reviewer, or one with a commit whose GitHub author or committer is that reviewer, or one whose commits cannot all be read. An account with write access that is not named SHALL count as before, whoever wrote the code.

#### Scenario: The reviewer opened the pull request
- GIVEN a pull request opened by the named reviewer, and its approval at the head
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it opened counts for nothing"`

#### Scenario: The reviewer wrote or committed a commit
- GIVEN a pull request with one commit whose GitHub author is the named reviewer, and one with a commit whose GitHub committer is that reviewer, each with that reviewer's approval at the head as a review and as a commit comment
- WHEN the check decides each
- THEN each fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it has a commit in counts for nothing"`

#### Scenario: The commits cannot all be read
- GIVEN a named reviewer's approval at the head, where listing the pull request's commits fails, and where GitHub lists fewer commits than the pull request has
- WHEN the check decides each
- THEN each fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer counts for nothing when the commits cannot all be read"`

#### Scenario: A writer beside a named reviewer
- GIVEN a named reviewer, and a pull request opened by the owner with commits by the owner, and the owner's approval at the head
- WHEN the check decides
- THEN it passes, as before
- BASELINE: an account with write access counted before whoever wrote the code; the check keeps naming a reviewer from changing that
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "an account with write access counts as before beside a named reviewer"`

### Criterion: The status names the reviewer
Serves: The check says whose verdict it counted
When the verdict or request for changes that decides the check is a named reviewer's, the status description SHALL end with "by reviewer" and its login. The log SHALL give the named reviewers, and for each login whose text was read whether it counted by write access, as a named reviewer, or not at all and why.

#### Scenario: The description
- GIVEN a named reviewer's approval at the head, its approval carried over a merge of main, and its request for changes
- WHEN the check decides each
- THEN the descriptions read "approved at <head> by reviewer <login>", "approved at <R>, carried to <head> over 1 merge of main by reviewer <login>", and the failure followed by "by reviewer <login>"
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "the description names the reviewer whose verdict decided"`

#### Scenario: The log
- GIVEN texts by the owner, a named reviewer, an excluded named reviewer and an account that is neither
- WHEN the check decides
- THEN the log names the reviewers, and gives for each login whether it counted and why
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "the log says how each login counted"`

### Criterion: The documentation names the factory's part and what the check proves
Serves: The documentation says what the factory provides, The documentation says what the check proves
`docs/ci.md` SHALL name the reviewer's own identity, whose credential no worker holds, the variable that names it, and the comment on the head commit for a locked conversation, and SHALL say that nothing in this repository provides them. `docs/ci.md`, the README, `CLAUDE.md`, the script and the workflow SHALL no longer say that verdicts come from the owner's account. They SHALL say what a passing `review` shows, that it is a proof only as far as the credentials are kept from the workers, and that merging, the `owner-step` label and every owner step stay the owner's.

#### Scenario: What the factory provides
- GIVEN the CI documentation
- WHEN its review check section is read
- THEN it names the reviewer's own identity and credential, the variable `IVK_REVIEWERS`, and the comment on the head commit for a locked conversation, as the factory's to provide
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names what the factory provides for a reviewer"`

#### Scenario: What the check proves
- GIVEN the CI documentation, the README, the agents' rules, the script and the workflow
- WHEN they are read
- THEN none says verdicts are posted from the owner's account, and the documentation says what a passing check shows, its limit, and what stays the owner's
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says what a passing review check proves"`

## MODIFIED Criteria

### Criterion: Only write access counts
Serves: Only someone with write access gives a verdict
A review or comment SHALL count only when GitHub says its author has write, maintain or admin permission on the repository, or when its author is a named reviewer counted for the pull request. Any other answer, or a failed lookup, SHALL make it not count.

#### Scenario: A verdict from someone without write access
- GIVEN an approval at the head from an account with read access only, and one whose permission cannot be read
- WHEN the check decides
- THEN neither counts and the check fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"`

#### Scenario: Changes requested without write access
- GIVEN an approval at the head from the owner, then "Verdict: changes requested" from an account without write access
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"`

### Criterion: Every event decides the current head
Serves: The check follows the pull request
The check SHALL be decided again on a push, a new target, a label change, a posted, edited or dismissed review, a posted, edited or deleted comment, and a posted comment on a commit, and SHALL set its result on the head commit the pull request has when it is read.

#### Scenario: The events that start the check
- GIVEN this repository's workflows
- WHEN their triggers are read
- THEN pushes, target and label changes, comments, comments on a commit and reviews each start the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"`

#### Scenario: The result lands on the head read now
- GIVEN an event that names an older head of a pull request
- WHEN the check runs
- THEN it reads the pull request again and sets the status "review" on the head it has now
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"`

#### Scenario: A review on a fork's pull request
- GIVEN a finished review event that lists no pull request, as for a fork
- WHEN the check runs
- THEN it decides the open pull request whose head is the event's commit
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"`

#### Scenario: A comment on an issue
- GIVEN a comment on an issue that is no pull request
- WHEN the check runs
- THEN it sets no status
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"`

## MODIFIED Constraint Checks

### Constraint: Nothing else changes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"`
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`
- BASELINE: the check already decides these pull requests; the checks keep the carry and the named reviewers from changing any of them

### Constraint: The owner patches the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"`
- BASELINE: the script and the workflow are already a zone and the workflow already holds one write right; the checks keep both, so the owner's patch stays at high risk and adds no right

## ADDED Assumptions

### Assumption: The variable's name and form
The intent names a repository variable and leaves its name and form open. It is `IVK_REVIEWERS`, a list of logins separated by commas or white space, because one variable is easy to set and to read in GitHub's settings. A value that does not read names nobody, as "A value the check cannot read for sure names nobody" asks.

### Assumption: A named reviewer is judged as one
A login that is both named and has write access is judged as a named reviewer: on a pull request it opened or has a commit in, its text counts for nothing. The outcome "A reviewer never approves its own work" says a named reviewer's text counts for nothing there; the stricter reading keeps that true whatever else the login may do.

### Assumption: Has a commit in
"Has a commit in" is read from the commits GitHub lists for the pull request (the commits reachable from the head and not from the base branch), by the GitHub login GitHub links to each commit's author and committer. Main's commits a merge brings in are not the pull request's work and are not listed. GitHub lists at most 250 commits; a pull request with more cannot have them all read, so a named reviewer counts for nothing there.

### Assumption: An edited commit comment waits for the next event
GitHub starts a workflow only when a commit comment is created, not when it is edited or deleted. The check reads the comment's present text at the next event of the pull request. An edit that withdraws an approval therefore does not fail the check until then, and the documentation says so.
