# Spec: review-check

The workflows run only on GitHub, so the scenarios read the workflow files and run the check's script against a fake GitHub that answers the API calls it makes.

## Criteria

### Criterion: Only an approval at the head passes
Serves: The check passes only on an approval at the head
The check SHALL pass when the latest counted review verdict says approved and names the head commit, and SHALL fail otherwise with a description that names the head and the latest verdict. A review SHALL name the commit GitHub records for it; a comment SHALL name the first full commit hash in its text.

#### Scenario: An approval at the head
- GIVEN a pull request whose latest review says "Verdict: approved" at its head commit
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"`

#### Scenario: An approval at an older commit
- GIVEN a pull request approved at a commit that is no longer its head
- WHEN the check decides
- THEN it fails, and the description names the head and the approved commit
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"`

#### Scenario: No verdict
- GIVEN a pull request with reviews and comments, none of them a verdict
- WHEN the check decides
- THEN it fails, saying there is no review verdict yet for the head
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"`

#### Scenario: Changes requested after an approval
- GIVEN an approval at the head, followed by "Verdict: changes requested" at the head
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"`

#### Scenario: A comment names its commit
- GIVEN a comment whose first line is "**Verdict: approved**" and whose text names the head by its full hash, and one that names it only by a short hash
- WHEN the check decides
- THEN the first passes, and the second names no commit and fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"`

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

### Criterion: Doubt fails
Serves: Doubt fails
A verdict whose text names another full commit hash than the commit GitHub records for its review SHALL name no commit. After the approval, a counted review or comment whose first line says "changes requested" in any form, at the head or naming no commit, SHALL fail the check.

#### Scenario: Text and review disagree
- GIVEN a review recorded at the head whose text approves another full commit hash
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"`

#### Scenario: Changes requested in another form
- GIVEN an approval at the head, then a review at the head whose first line is "Review of the head (base x): **changes requested**"
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"`

### Criterion: Only write access counts
Serves: Only someone with write access gives a verdict
A review or comment SHALL count only when GitHub says its author has write, maintain or admin permission on the repository. Any other answer, or a failed lookup, SHALL make it not count.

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

### Criterion: An owner step's pull request passes
Serves: An owner step's pull request passes
A pull request labelled `owner-step` whose head branch starts with `owner-step/` SHALL pass without a verdict, with a description that says so. The label or the branch alone SHALL NOT pass.

#### Scenario: The owner step's pull request
- GIVEN a pull request labelled owner-step on a branch named owner-step/approve-x, without verdicts
- WHEN the check decides
- THEN it passes and says it is an owner step
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"`

#### Scenario: Only one of the two
- GIVEN a pull request with the label on another branch, and one on such a branch without the label
- WHEN the check decides
- THEN both fail
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"`

### Criterion: The owner's step is written down
Serves: The owner's step is named
The CI documentation SHALL describe the review check, its limit, and the owner's one step: add `review` as a required status check in the `Main` ruleset.

#### Scenario: The documentation
- GIVEN the CI documentation, the README and the agents' rules
- WHEN they are read
- THEN they name the review check, the verdict form, its limit and the owner's one step
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"`

### Criterion: No pull request code runs
Serves: No pull request code runs
The workflow that sets the status SHALL run only on events that take the workflow from the base branch, SHALL check out only the check's script and nothing of the pull request, SHALL keep no credential in the checkout, and SHALL hold no right but reading and setting commit statuses. The workflow that a review starts SHALL hold no right and run nothing but a message.

#### Scenario: The status workflow
- GIVEN this repository's workflows
- WHEN the one that sets the status is read
- THEN it runs only on base branch events, reads only the base branch's script and holds only the right to set statuses
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"`

#### Scenario: The review event workflow
- GIVEN this repository's workflows
- WHEN the one a review starts is read
- THEN it holds no right, names no secret and runs nothing of the pull request
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"`

### Criterion: The check is quick
Serves: Fast enough not to race the merge
The status workflow SHALL install no package, run one script, and stop within two minutes.

#### Scenario: Nothing to install
- GIVEN the status workflow
- WHEN its steps are read
- THEN it installs nothing, runs one script and has a two minute limit
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"`

### Criterion: The check's script is a zone
Serves: Its code is a zone
The project's zones SHALL include the check's script, and a pull request that changes it SHALL need a change at high risk with an approved intent.

#### Scenario: The zone
- GIVEN this repository's config
- WHEN its zones are read
- THEN the check's script and the workflows are zones
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`

### Criterion: The CLI stays as it is
Serves: The CLI is unchanged
No source of the CLI SHALL name the review check, the package SHALL NOT ship it, and the runtime dependencies SHALL stay `commander` and `yaml`.

#### Scenario: The package
- GIVEN the package and the CLI's sources
- WHEN they are read
- THEN the review check is in neither, and the dependencies are the two
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"`
- BASELINE: the CLI never named a review check, and this change adds none; the check guards that it stays so
