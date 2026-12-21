# Spec delta: risk-policy

## ADDED Criteria

### Criterion: The request key limits every opener but a person
Serves: The policy can require an owner's request, A person needs no request
At `risk.<class>.request: required`, `gate`, `status`, `loop` and `archive` SHALL let an opener of the `intent` gate other than a person open it only for a change that names a request in `change.yaml`, SHALL leave a change that names none, or that holds a step that stays a person's, waiting for `ivk approve`, and SHALL open the gate on a person's approval either way; `validate` SHALL report a value other than `required`, a `request:` that is no issue number, and the key where `owners` names nobody, as errors.

#### Scenario: A change with a request
- GIVEN a project with owners, `risk.standard.intent: policy` and `risk.standard.request: required`, and a valid `standard` change whose `change.yaml` names `request: 12`
- WHEN `ivk gate <change> intent` runs
- THEN it exits 0 and says that the guard checks who marked the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"`

#### Scenario: A change without a request
- GIVEN the same project and a valid `standard` change with no `request:`
- WHEN `ivk gate <change> intent` runs, and then a person approves it
- THEN the gate first exits 1 and names `ivk approve`, and opens after the approval
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"`

#### Scenario: A step that stays a person's
- GIVEN the same project and a `standard` change with `request: 12` that also holds a risk statement
- WHEN `ivk gate <change> intent` runs
- THEN it exits 1 and names `ivk approve`
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a person's step still waits with a request"`

#### Scenario: A request key that cannot work
- GIVEN a project with `risk.standard.request: always`, `risk.low.request: required` and no `owners`, and a change with `request: twelve`
- WHEN `ivk validate` runs
- THEN it exits 1 and reports all three, each with its line
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request key that cannot work"`

### Criterion: The guard counts a request by its kind, its label and its history
Serves: A request is an issue an owner marked, gate holds the form, the guard holds who
For every pull request that adds or changes a file in the folder of a change whose class requires a request, and the one that queues or archives it, the guard SHALL judge the request named on the pull request's head and SHALL report a finding, naming what is missing and `ivk approve`, unless GitHub says it is an issue of the base repository, its title starts with the change's id and a colon, its latest labelling with the label then named `ivk-request` was by a named owner on the base branch and the label is still on, no label was renamed to or from that name since, nobody outside the owners changed its title or text since that labelling, and its current state is not closed as not planned; it SHALL not ask about pull requests that touch no file of such a change.

#### Scenario: An issue an owner marked
- GIVEN an issue an agent filed whose title starts with the change's id and a colon, to which a named owner then added the label `ivk-request`
- WHEN the guard judges a pull request that changes the change's spec
- THEN it reports no finding for the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an issue an owner marked counts"`

#### Scenario: An item that is not an issue of the base repository
- GIVEN, in turn, a request number that is a pull request an owner opened and labelled, and one GitHub answers only by redirecting to another repository
- WHEN the guard judges a pull request that changes the change's spec
- THEN each time it fails with a finding that says the item is no issue of the base repository
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an item that is no issue of the base repository is no request"`

#### Scenario: A request that does not count
- GIVEN, in turn, an issue labelled by a login outside the owners, one whose label an owner added and then removed, one whose title or text another login changed after the label, and one closed as not planned
- WHEN the guard judges a pull request that queues the change
- THEN each time it fails with a finding that names what is missing
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"`

#### Scenario: A title that does not name the change
- GIVEN, in turn, an owner's marked request whose title starts with another change's id, one whose title starts with an id of which the change's id is only a part, and one that names the change's id only in its text
- WHEN the guard judges a pull request that changes the change's spec
- THEN each time it fails with a finding that says the title does not name the change
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only a title that starts with the id names the change"`

#### Scenario: A label that is not the owner's latest
- GIVEN, in turn, a request an owner labelled that another login then unlabelled and labelled again, one whose label was named otherwise when an owner added it and was renamed to `ivk-request` later, and one whose `ivk-request` label was renamed to another name after an owner added it
- WHEN the guard judges a pull request that changes the change's spec
- THEN each time it fails with a finding that says the owner's labelling does not stand
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only the owner's latest labelling under that name counts"`

#### Scenario: Closed as not planned, then reopened
- GIVEN an owner's marked request that was closed as not planned and is open again
- WHEN the guard judges a pull request that changes the change's spec
- THEN it reports no finding for the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a reopened request counts by its current state"`

#### Scenario: A swapped request and a pull request beside the change
- GIVEN a change whose request counts on the base branch
- WHEN one pull request changes its `request:` to an issue that does not count, and another changes only code outside the change's folder
- THEN the guard fails the first, judging the request on its head, and asks nothing about a request for the second
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the guard judges the head's request on the change's pull requests only"`

### Criterion: A request serves one change
Serves: One request, one change
`gate` and the guard SHALL refuse a change whose request another change, open or archived, on the base branch or the pull request's branch, already names, and `validate` SHALL report two changes that name one request as an error.

#### Scenario: A request named twice
- GIVEN an archived change that named `request: 12`
- WHEN a second change names `request: 12`, and `ivk gate` runs, a pull request adds it, and `validate` runs on a project that holds both
- THEN `gate` exits 1 naming the first change, the guard fails naming it, and `validate` exits 1
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"`

#### Scenario: A new change under an archived change's id
- GIVEN an archived change `c1` that named `request: 12`, and a new change written under the same id `c1` that names `request: 12` again
- WHEN `ivk gate` runs, a pull request adds it, and `validate` runs
- THEN the archived change counts as another change: `gate` exits 1, the guard fails naming the archive, and `validate` exits 1
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an archived change of the same id holds its request"`

### Criterion: An owner's later edit is a notice
Serves: A later edit of the request
The guard SHALL report an owner's edit of a request made after the label was last added, by GitHub's times, as a notice, and SHALL count the request as before.

#### Scenario: The owner edits the request
- GIVEN an owner's marked request whose text the owner edited after adding the label
- WHEN the guard judges a pull request that changes the change's spec
- THEN it passes and reports the edit as a notice
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"`

### Criterion: The instructions ask to quote the request
Serves: The intent quotes its request
Where the change's class requires a request, `ivk instructions` for the intent SHALL tell the agent to quote the request and mark each element it added as *My call*.

#### Scenario: The intent instructions
- GIVEN a project whose `standard` class requires a request
- WHEN the intent instructions are printed for a `standard` change
- THEN they say to quote the request and to mark added elements as *My call*
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the instructions ask to quote the request"`

### Criterion: The record names the request
Serves: The record names the request
A gate opened where a request is required SHALL be recorded under `policy:` with the request beside the key, the value and the commit, and the archive's ledger line, `status` and `ledger` SHALL name the request, and no record SHALL say a person or an owner asked.

#### Scenario: From gate to ledger
- GIVEN a change opened by the policy with `request: 12` where a request is required
- WHEN it is verified and archived
- THEN its policy record, its ledger line and the output of `status` and `ledger` name request 12, and no record names a person
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"`

### Criterion: Dropping the request is a weaker policy
Serves: Dropping the request is a weaker policy
The guard SHALL report taking `request: required` off a class, or removing it with the `risk:` map, as a weaker policy unless the owner's label covers it, SHALL not report adding it, and the hook SHALL refuse an edit of `ivk/config.yaml` that takes it off; after it is added, a policy-opened gate of an open change of that class with no request SHALL wait for a person.

#### Scenario: Adding and dropping
- GIVEN a project at `risk.standard.intent: policy` with an open `standard` change that names no request
- WHEN a pull request adds `risk.standard.request: required`, and another takes it off again
- THEN the first is no finding and the change's gate waits for a person once it is merged, and the second is a finding without the owner's label
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: dropping the request is a weaker policy"`

#### Scenario: The hook refuses dropping it
- GIVEN a project whose `standard` class requires a request
- WHEN an agent's edit of `ivk/config.yaml` takes the key off
- THEN the hook refuses it, naming the weaker policy
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the hook refuses dropping the request"`

### Criterion: The documentation describes the request key
Serves: The documentation says what a request proves
`README.md` and `docs/` SHALL describe the request key, what makes a request count, the findings, and the limits: that a request binds the change's name and not its intent, that an edit after the guard's last run is seen by the next pull request on the change, and what a project whose owner and agents share one account gets.

#### Scenario: The pages
- GIVEN `README.md` and the pages under `docs/`
- WHEN they are read
- THEN they name the key, the request's conditions, the findings and the three limits
- CHECK: `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request key is documented"`

## ADDED Constraint Checks

### Constraint: Without the request key, nothing changes
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"`
- BASELINE: without the key this is what the gate, verify, the instructions, the guard and the workflow do today

### Constraint: Off here until agents have their own identity
- CHECK: `npx vitest run tests/self.test.ts -t "risk-policy-origin: this repository requires no request and opens no gate by policy"`
- BASELINE: this repository's ivk/config.yaml sets no intent rule and no request today, and the owner keeps it so until #31
