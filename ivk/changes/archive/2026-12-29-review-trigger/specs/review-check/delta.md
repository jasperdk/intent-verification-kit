# Spec delta: review-check

## ADDED Criteria

### Criterion: The review workflow runs on events GitHub offers
Serves: The review workflow is valid, Main stays green
The review workflow SHALL run on `pull_request_target`, `issue_comment` and `workflow_run`, with the activity types it had before #801, and on no other event; it SHALL name no `commit_comment` trigger and no concurrency key for a comment's commit.

#### Scenario: The triggers of the review workflow
- GIVEN this repository's review workflow
- WHEN its triggers are read
- THEN they are exactly pushes and other pull request changes, comments, and the end of the review event workflow, as before #801
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"`

### Criterion: Every workflow names only what GitHub offers
Serves: A trigger GitHub does not offer fails a test, The review workflow is valid
A test SHALL read every workflow under `.github/workflows/`, and any workflow file named in `IVK_WORKFLOW_FILES` (a proposed text, outside the repository), and fail when one is not valid YAML, has a top-level key GitHub's workflow syntax does not list, names an event that is not one of GitHub Actions' workflow events, names an activity type GitHub does not list for its event, or has a job with neither `runs-on` nor `uses`. The test SHALL hold GitHub's lists with their source and the date they were read.

#### Scenario: The repository's workflows
- GIVEN this repository's workflows, and texts with `commit_comment`, an unknown activity type, an unknown top-level key, a job without `runs-on`, and YAML that does not read
- WHEN the test reads them
- THEN every workflow of the repository passes, and each of those texts is named with its fault
- CHECK: `npx vitest run tests/review-check/workflow-events.test.ts -t "every workflow names only events and activity types GitHub offers"`

### Criterion: A label change reads a commit comment
Serves: A commit comment's verdict counts at the next event, A named reviewer may post on the head commit
A label change on a pull request SHALL decide it, and the check SHALL then read a named reviewer's comments on the pull request's commits, so the reviewer causes the event at once with a label of its own choosing. The label SHALL count for nothing itself.

#### Scenario: A label after a commit comment
- GIVEN a named reviewer's approval as a comment on the head commit, and a label added to the pull request
- WHEN the check runs on the label event
- THEN it passes, and the same run with the label but no such comment fails
- BASELINE: the check already runs on a label change and reads commit comments; this keeps the route the documentation names
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a label change picks up a named reviewer's commit comment"`

### Criterion: The documentation says when a commit comment counts
Serves: The documentation says when a commit comment counts, The documentation says what the factory provides
`docs/ci.md` SHALL say that GitHub has no workflow event for a comment on a commit, that such a verdict counts at the pull request's next push, label change, comment or review, that the reviewer causes that event with a marker label (not `owner-step`), that the label grants nothing, and, in the part on what the factory provides, that the reviewer adds that label. No page SHALL name `commit_comment` as an event the check runs on.

#### Scenario: When it counts
- GIVEN the CI documentation and the agents' rules
- WHEN their review check parts are read
- THEN they say when a verdict on a commit counts and how the label causes the event, and name no `commit_comment` trigger
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict on a commit counts"`

## MODIFIED Criteria

### Criterion: Every event decides the current head
Serves: The check follows the pull request
The check SHALL be decided again on a push, a new target, a label change, a posted, edited or dismissed review, and a posted, edited or deleted comment, and SHALL set its result on the head commit the pull request has when it is read.

#### Scenario: The events that start the check
- GIVEN this repository's workflows
- WHEN their triggers are read
- THEN pushes, target and label changes, comments and reviews each start the check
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

### Criterion: A named reviewer's commit comment is a verdict
Serves: A named reviewer may post on the head commit
A comment on a commit of the pull request SHALL be read as a review is when its author, as GitHub records it, is a named reviewer counted for the pull request; its commit SHALL be the commit GitHub records, or none when the first full hash in its text names another. Anyone else's commit comment SHALL count for nothing. The check SHALL read the comments of every commit GitHub lists for the pull request at every event that decides it.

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

### Criterion: The documentation names the factory's part and what the check proves
Serves: The documentation says what the factory provides, The documentation says what the check proves
`docs/ci.md` SHALL name the reviewer's own identity, whose credential no worker holds, the variable that names it, the comment on the head commit for a locked conversation and the marker label the reviewer then adds, and SHALL say that nothing in this repository provides them. `docs/ci.md`, the README, `CLAUDE.md`, the script and the workflow SHALL no longer say that verdicts come from the owner's account. They SHALL say what a passing `review` shows, that it is a proof only as far as the credentials are kept from the workers, and that merging, the `owner-step` label and every owner step stay the owner's.

#### Scenario: What the factory provides
- GIVEN the CI documentation
- WHEN its review check section is read
- THEN it names the reviewer's own identity and credential, the variable `IVK_REVIEWERS`, the comment on the head commit for a locked conversation and the marker label, as the factory's to provide
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names what the factory provides for a reviewer"`

#### Scenario: What the check proves
- GIVEN the CI documentation, the README, the agents' rules, the script and the workflow
- WHEN they are read
- THEN none says verdicts are posted from the owner's account, and the documentation says what a passing check shows, its limit, and what stays the owner's
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says what a passing review check proves"`

## MODIFIED Constraint Checks

### Constraint: Nothing else changes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"`
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`

### Constraint: The owner patches the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"`
- BASELINE: the script and the workflow are already a zone and the workflow already holds one write right; the checks keep both, so the owner's patch stays at high risk and adds no right

## ADDED Assumptions

### Assumption: The script keeps its commit-comment branch
The script's branch for a `commit_comment` event can no longer run, since no workflow names that event. It is left as it is: removing it would be a second owner's patch to a script `changes-requested-hyphen` is also changing, for code that does nothing. The run test of that branch goes with the scenario it served.

### Assumption: Any label but owner-step
Nothing in the repository reads the marker label, so its name is the factory's to choose; the documentation suggests `review-posted`. Adding a label that is already on the pull request starts no event, so the reviewer takes it off and adds it again.
