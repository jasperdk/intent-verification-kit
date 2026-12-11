# Spec delta: decision-prompts

## MODIFIED Criteria

### Criterion: Approve all asks about each change
Serves: Every pending approval in one sitting, Each intent is still approved on its own
`ivk approve --all` SHALL list every open change with `flow: 2` whose `intent` gate is closed, skip with a reason each whose intent does not validate, list as skipped with its `ivk approve <change>` command each change whose loop stopped, list as skipped with the message of the removed workflow each change without `flow: 2`, ask about none of those, ask the name once, then for each change show its ID, risk, purpose, outcome and constraint names and the path to its full text, and offer the numbered choices `1` approve and `2` skip, as *A decision is a numbered choice* requires. After the last answer it SHALL record an approval for each change answered `1`. After three invalid answers to any change, or when input ends, or when a change shown was edited before the approvals are recorded, it SHALL record nothing for any change and exit `1`.

#### Scenario: Two changes, one approved
- GIVEN two open changes with pending intent approvals
- WHEN the person answers `1` to the first and `2` to the second
- THEN only the first has an approval, and the output names both outcomes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"`

#### Scenario: An old change is skipped with the message
- GIVEN an open change with `flow: 2` waiting for approval, and an open change without `flow: 2`
- WHEN the person runs `approve --all`
- THEN only the first is asked about, and the second is listed as skipped with the message that the earlier workflow is removed and how to go on, and nothing is recorded for it
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"`

#### Scenario: No default answer
- GIVEN two open changes with pending approvals, the first answered `1`
- WHEN the person answers the second with an empty line three times
- THEN nothing is recorded for either and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"`

#### Scenario: A change edited while asked
- GIVEN two changes answered `1`, one of whose intent is edited before the end
- WHEN the approvals would be recorded
- THEN nothing is recorded, the edited change is named and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"`

### Criterion: An owner step opens its own pull request
Serves: An owner step opens its own pull request, Only what the step wrote is committed, The checkout is left as it was once the pull request is open
After `approve`, `approve --all`, `accept` or `verdict` records a decision in a git repository with a remote `origin` and a logged-in `gh`, the command SHALL fetch `origin`, create the branch `owner-step/<change>-<step>` (`owner-step/approve-all` for `--all`, with `-2`, `-3` … added when the name exists) from the tip of the default branch named by `origin/HEAD`, commit on it the step's record laid onto the tip's version of each file the step writes, and, for an approval of an intent-driven change whose folder is absent from the tip, that change's approved files as they were shown, and nothing else, with the subject `change: <step> <change>` (`change: approve <n> intents` for `--all`, the changes listed in the body), push it, open a pull request against the default branch with the label `owner-step`, and print the pull request's link. Once it is open, each file the step wrote in the checkout that still holds exactly what the step wrote SHALL be put back as it was before the step (the files of a change new to the default branch that git does not track SHALL be removed instead, as the criterion on publishing such a change says), and each file it created removed; a file changed since SHALL be left as it is and named with the command that restores it; the owner's current branch, `HEAD`, index and every other file SHALL be as before. `approve --all` SHALL make one commit and one pull request for every approval it recorded, and none when it recorded none. No command SHALL merge the pull request.

#### Scenario: An approval is published
- GIVEN a change waiting for approval in a clone of a bare repository, and a `gh` stub on `PATH` that records its arguments
- WHEN the person approves it
- THEN the bare repository has a branch `owner-step/<change>-intent` whose one commit on top of the default branch changes only `change.yaml`, `gh pr create` was called with the default branch as base and the label `owner-step`, the link is printed, and the clone's branch, `HEAD`, index and `change.yaml` are as before the approval
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`

#### Scenario: A file edited before the restore is kept
- GIVEN an approval being published, and `change.yaml` in the clone edited again after the step wrote it and before the pull request opened
- WHEN the pull request is open
- THEN that `change.yaml` is left as it is, the output names it with the command that restores it, and no other file is touched
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"`

#### Scenario: Every owner step publishes
- GIVEN the same set-up for an acceptance (`accept`) and a verdict
- WHEN each records its decision
- THEN each opens a pull request whose commit holds only that step's record: in `change.yaml` and the acceptance's files under `reviews/`, in the ledger for the verdict
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"`
- BASELINE: an acceptance and a verdict have been published this way since `owner-step-pr`; only the removed review left the check

#### Scenario: Approve all is one pull request
- GIVEN three changes waiting for approval, answered `1`, `2` and `1`
- WHEN the approvals are recorded
- THEN one branch `owner-step/approve-all` holds one commit with the two `change.yaml` files answered `1`, and one pull request is opened
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"`

#### Scenario: Unrelated changes stay put
- GIVEN a checkout with an unrelated file edited, another staged, and a branch other than the default checked out
- WHEN an approval is published
- THEN the commit holds only `change.yaml`, and the edited file, the staged file and the checked-out branch are as before
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"`

### Criterion: The tests of accept say accept
Serves: The tests use the words of the decision
The tests of `ivk accept` SHALL be in `tests/commands/accept.test.ts`, with titles that use accept, `accept-with-gaps`, `fix` and `revise-intent` for the second decision of an intent-driven change. No test file SHALL be left for the old name `review`, which is no command any more. The titles of the tests of that decision in `tests/change/gates.test.ts`, `tests/commands/status.test.ts` and `tests/task-planning.test.ts` SHALL use the same words.

#### Scenario: Where the tests are
- GIVEN the test files of this repository
- WHEN the titles of the tests of the second decision are read
- THEN they are the tests of the command accept and use the new words, the old name has no tests, and no title of the second decision elsewhere says review, `accept-deviation`, `correct` or `reopen`
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"`
- BASELINE: it is about the test files alone: the file of the old name is deleted with this spec, before any product code

## REMOVED Criteria

### Criterion: The earlier workflow keeps its prompts
The earlier workflow is removed.

### Criterion: The earlier-workflow review asks no scores
`fidelity --review` is removed.

### Criterion: Recorded findings let the person accept
`fidelity --review` is removed.

### Criterion: The earlier-workflow close is one owner command
`fidelity --review` is removed.

## ADDED Assumptions

### Assumption: The test file of the old name goes with it
The outcome *The tests use the words of the decision* says `tests/commands/review.test.ts` keeps only the tests of the old name `review`. The command is removed, so the file has no test to keep and is deleted.
