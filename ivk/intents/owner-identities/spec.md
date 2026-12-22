# Spec: owner-identities

## Criteria

### Criterion: A project names its owners in its settings
Serves: A project names its owners
Intent Verification Kit SHALL read `owners` in `ivk/config.yaml` as a list of GitHub logins, an absent key or an empty list naming no one. `ivk validate` SHALL report a value that is not a list, or an entry that is not a GitHub login, as the error `owners-invalid` against `ivk/config.yaml`, and SHALL NOT report `owners` as an unknown key.

#### Scenario: Reading the names
- GIVEN configs with `owners: [alice, Bob-2]`, with `owners: []` and without the key
- WHEN the names are read and `validate` runs
- THEN the first names alice and Bob-2, the others name no one, and validate exits `0` without a warning about `owners`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"`

#### Scenario: Broken values
- GIVEN configs whose `owners` is a string, a map, a list holding a number, a login with a space, one that starts with a hyphen and one of 40 characters
- WHEN `validate` runs
- THEN each is the error `owners-invalid` on `ivk/config.yaml` and validate exits `1`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"`

### Criterion: The label counts only from a named owner
Serves: Only an owner's step is accepted
Where the base branch names owners, the guard SHALL turn the findings an owner step causes into notices only when GitHub says a named owner opened the pull request and a named owner added the latest `owner-step` label, logins compared without regard to case. Otherwise those findings SHALL fail, and one more finding SHALL say who GitHub named for which act and that the names are set under `owners` in `ivk/config.yaml` on the base branch.

#### Scenario: The owner's own step
- GIVEN a base naming the owner, and a pull request with an added approval that the owner opened, labelled and pushed
- WHEN the guard runs with the label
- THEN the approval is a notice and the guard passes, saying the label was added by a named owner
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"`

#### Scenario: Another opened it or added the label
- GIVEN the same pull request opened by another login, and one labelled by another login
- WHEN the guard runs with the label
- THEN both fail on the approval, and the added finding names the other login, what GitHub says it did, and `owners` in `ivk/config.yaml`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"`

#### Scenario: Logins without regard to case
- GIVEN a base naming `Owner` and a pull request GitHub says `owner` opened and labelled
- WHEN the guard runs with the label
- THEN the label counts
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"`

#### Scenario: Through the built binary
- GIVEN a git repository whose base names the owner, a branch with an added approval, a run event and a GitHub that answers with the owner, then with another login
- WHEN `ivk guard main` runs with the label
- THEN it exits `0` with the approval as a notice, then `1` naming the other login
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"`

### Criterion: The names are the base branch's
Serves: The names come from the base branch
The guard SHALL judge the label by the names of the base branch, and where the branch started and the base branch's tip both name owners, only by the names both hold. Names the pull request adds, changes or removes SHALL NOT count for that pull request.

#### Scenario: A pull request names its own owner
- GIVEN a base naming the owner, and a pull request that adds another login to `owners` and that the other login opened and labelled
- WHEN the guard runs with the label
- THEN the label does not count, and the change of the names fails with the rest
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"`

#### Scenario: The tip took a name out
- GIVEN a branch that started where `owners` named two logins, a base branch whose tip names one of them, and a pull request the other opened and labelled
- WHEN the guard runs with the label
- THEN the label does not count
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"`

### Criterion: Changing the names is an owner step's finding
Serves: Changing the names is an owner's step
The guard SHALL report a finding when a pull request adds, changes or removes `owners`, or leaves a value that does not read where it changed it, and only the owner's label SHALL turn it into a notice. The same logins in another order or another case SHALL NOT be a finding.

#### Scenario: Adding, changing and removing
- GIVEN a base without `owners` and a head that adds it; a base naming one login and heads that name another, remove the key, empty the list and set a string
- WHEN the guard compares base and head
- THEN each is a finding naming `owners` in `ivk/config.yaml` and the owner's label
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"`

#### Scenario: Another order or case
- GIVEN a base naming `alice` and `bob`, a head naming `Bob` and `alice`, and a head naming `Bob` and `carol`
- WHEN the guard compares base and head
- THEN only the head naming `carol` has a finding about the names
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"`

#### Scenario: The first names
- GIVEN a base without `owners` and a pull request that adds them, with the label
- WHEN the guard runs
- THEN the finding is a notice and the guard passes without asking GitHub, as the label counts today
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"`

### Criterion: Another's push ends the acceptance
Serves: Another's push ends the acceptance
Where the base branch names owners, the guard SHALL NOT count the label when anyone other than a named owner pushed to the pull request's branch at or after the time the latest label was added. Pushes before the label, and pushes by a named owner after it, SHALL leave it counting; a label added again by a named owner after another's push SHALL count.

#### Scenario: Pushes before and after the label
- GIVEN an owner's pull request with another login's push before the label, the owner's push after it, another login's push after it, and another login's push followed by the owner adding the label again
- WHEN the guard runs with the label
- THEN the label counts in the first, second and fourth, and in the third the finding names the other login as having pushed after the label
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"`

### Criterion: Not knowing fails
Serves: Not knowing fails
Where the base branch names owners and the label is on, the guard SHALL fail when it cannot find out who opened the pull request, who added the label or who pushed the commit it judges: no run event, no pull request in it, GitHub not answering, no record of the label being added, a pull request from another repository, or no recorded push of the judged commit. The finding SHALL say what could not be found out and how to give the guard access, and the label SHALL cover no finding.

#### Scenario: What cannot be found out
- GIVEN a base naming the owner and a pull request with an added approval, and each of: no run event, an event without a pull request, GitHub failing, no `labeled` record, a head in another repository, and no push of the judged commit
- WHEN the guard runs with the label
- THEN each fails on the approval and on a finding that says the guard could not find out who did it, and why
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"`

#### Scenario: A base whose settings do not read
- GIVEN a base branch whose `ivk/config.yaml` does not read, and a pull request with the label
- WHEN the guard runs
- THEN it fails and says it could not read the names
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"`

### Criterion: Without names nothing changes
Serves: Without the setting, nothing changes
Without `owners` on the base branch the guard SHALL ask GitHub nothing and report what it reported before, with and without the label, and `hooks install` SHALL write the guard workflow as before.

#### Scenario: The label as today
- GIVEN a project without `owners` and a branch with an added approval, and a base branch without `ivk/config.yaml` and a branch that adds the project
- WHEN the guard runs without the label, and with it where a GitHub program would fail if asked
- THEN the first fails on the approval without the label and passes with it, the second passes with the label, and GitHub is not asked
- BASELINE: without owners this is what the guard does today
- CHECK: `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"`

#### Scenario: The workflow as today
- GIVEN a project without `owners`
- WHEN `hooks install` writes the guard workflow
- THEN it asks only to read the repository's contents and hands the guard no token
- BASELINE: without owners this is the workflow the tool writes today
- CHECK: `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"`

### Criterion: The guard workflow gains read access only
Serves: New access is read-only
Where the project names owners, `hooks install` SHALL write a guard workflow whose only permissions are to read the repository's contents and to read pull requests, and that hands the job's token to the guard step only. The guard and `hooks status` SHALL read the workflow with and without that access as current, so updating it is no finding.

#### Scenario: The workflow with owners
- GIVEN a project that names owners
- WHEN `hooks install` writes the guard workflow
- THEN its permissions are `contents: read` and `pull-requests: read` and nothing else, and only the guard step gets the token
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"`

#### Scenario: Either text is current
- GIVEN a guard workflow as written without owners and one as written with them, with the same command
- WHEN `hooks status` reads them and the guard compares a pull request that switches one for the other
- THEN both read as current, and the switch is no finding
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"`

### Criterion: The owners are documented
Serves: A project names its owners
`README.md` and the pages of the configuration, the guard, `validate`, CI and the hooks SHALL describe `owners`, which acts the guard asks GitHub about, the finding when the label does not count, the code `owners-invalid`, the workflow's read access and how an owner who is locked out gets back in.

#### Scenario: The pages
- GIVEN `README.md` and the documentation pages
- WHEN they are read
- THEN each names `owners` and the part it covers
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"`

### Criterion: The guard asks GitHub about a request with read access only
Serves: GitHub says who marked a request
Where the base branch's policy requires a request at a class, the guard SHALL ask GitHub what each request a pull request relies on is and in which repository, who added and removed the label `ivk-request` and when, who changed its title or text and when, and how it was closed, judged by the owners on the base branch; the guard workflow `ivk hooks install` writes SHALL add read access to issues and no other permission.

#### Scenario: The workflow for a request key
- GIVEN a project with owners and `risk.standard.request: required`
- WHEN `ivk hooks install` writes the guard workflow
- THEN its permissions are those for a project with owners plus `issues: read`, and none other
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"`

### Criterion: This repository's owners are named
Serves: This repository names its owners
This repository's `ivk/config.yaml` SHALL name at least one owner under `owners`, and its guard workflow SHALL be the one `ivk hooks install` writes for a project with owners.

#### Scenario: The names and the workflow
- GIVEN this repository's `ivk/config.yaml` and `.github/workflows/ivk-guard.yml`
- WHEN the owners are read and the workflow is compared with the one `ivk hooks install` writes
- THEN at least one owner is named and the workflow is the one for a project with owners
- CHECK: `npx vitest run tests/self.test.ts -t "this repository names its owners"`

## Assumptions

### Assumption: The first names pass as the label does today
"Changing the names is an owner's step" and "Without the setting, nothing changes" meet when a project names its owners for the first time. The names come from the base branch, which has none, so nothing changes: the pull request that adds them is a finding the label covers, and the label counts as today. From then on only a named owner's label counts.

### Assumption: An empty list names no one
`owners: []` is read as no setting. Reading it as "nobody may make an owner step" would lock the owner out by an empty line, the harm the ethical considerations name. Emptying a list that named owners is a change of the names, so the base's owner decides it.

### Assumption: A label is judged whenever it is on
Where the base names owners, the guard judges the label whenever it is on, also when it covers no finding: a label claims an owner's step, and "Not knowing fails" does not depend on what the label would cover. A label a non-owner added is removed, or added again by an owner.

### Assumption: The stricter names count
The guard takes today's rules from both the commit the branch started from and the base branch's tip (untrusted-pull-requests). For the names that is the stricter reading: where both name owners, only a login both name counts, so a name the owner took out on the tip no longer counts for an older branch.

### Assumption: A push at the label's second is after it
GitHub records times to the second. A push by someone other than a named owner within the second the label was added counts as after it, the reading that never accepts a step the owner did not see.

### Assumption: A pull request from another repository cannot be judged
GitHub records the pushes of a branch in the repository that holds it. Owner steps open their pull request from a branch of the project's own repository; for a pull request from another repository the guard cannot find out who pushed, so with owners named and the label on it fails.

### Assumption: Read access only where owners are named
The delta to untrusted-pull-requests allows read-only access to what GitHub records about a pull request where `owner-identities` needs it. It is needed only where the project names owners, so `hooks install` asks for it only then, and a project without names keeps today's workflow.

### Assumption: The canonical sentences on the label stay
`owner-step-publishing` and `untrusted-pull-requests` say only the owner adds the label. Without names that remains the owner's arrangement, as today; with names the guard now checks it. Neither sentence becomes false, so this change adds no delta to them.

## Constraint Checks

### Constraint: Not knowing a request fails
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"`
