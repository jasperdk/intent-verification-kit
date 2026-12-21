# Spec delta: risk-policy

## ADDED Criteria

### Criterion: The request rule opens the gate only for a change that names a request
Serves: The policy can count only for an owner's request, Only the policy is limited
At `risk.<class>.intent: request`, `gate`, `status`, `loop` and `archive` SHALL treat the `intent` gate of a change that names a request in `change.yaml` as opened by the policy, and of a change that names none as waiting for a person; `validate` SHALL report a `request:` that is no issue number, and `request` where `owners` names nobody, as errors.

#### Scenario: A change with a request
- GIVEN a project with owners and `risk.standard.intent: request`, and a valid `standard` change whose `change.yaml` names `request: 12`
- WHEN `ivk gate <change> intent` runs
- THEN it exits 0 and says that the guard checks who made the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"`

#### Scenario: A change without a request
- GIVEN the same project and a valid `standard` change with no `request:`
- WHEN `ivk gate <change> intent` runs, and then a person approves it
- THEN the gate first exits 1 and names `ivk approve`, and opens after the approval
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"`

#### Scenario: A request rule that cannot work
- GIVEN a project with `risk.standard.intent: request` and no `owners`, and a change with `request: twelve`
- WHEN `ivk validate` runs
- THEN it exits 1 and reports both, each with its line
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request rule that cannot work"`

### Criterion: The guard counts a request only by its form and its history
Serves: A request is an owner's issue that names the change, gate holds the form, the guard holds who
For a pull request that works on a change opened by `request`, the guard SHALL report a finding unless GitHub says a named owner on the base branch opened the request, its title starts with the change's id and a colon, nobody outside the owners changed its title or text, and it is not closed as not planned; the finding SHALL name what is missing and `ivk approve` as the other way.

#### Scenario: An owner's request that names the change
- GIVEN a request opened by a named owner, titled with the change's id and a colon, never edited by another
- WHEN the guard judges a pull request that works on the change
- THEN it reports no finding for the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's request counts"`

#### Scenario: A request that does not count
- GIVEN, in turn, a request opened by a login outside the owners, one whose title names another change, one whose title or text another login changed, and one closed as not planned
- WHEN the guard judges a pull request that works on the change
- THEN each time it fails with a finding that names what is missing
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"`

### Criterion: A request serves one change
Serves: One request, one change
The guard SHALL report a change whose request another change, open or archived, on the base branch or the pull request's branch, already names, and `validate` SHALL report two changes that name one request as an error.

#### Scenario: A request named twice
- GIVEN an archived change that named `request: 12`
- WHEN a pull request opens a second change naming `request: 12`, and `validate` runs on a project that holds both
- THEN the guard fails naming the first change, and `validate` exits 1
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"`

### Criterion: An owner's later edit is a notice
Serves: A later edit of the request
The guard SHALL report an owner's edit of a request after the change named it as a notice, and SHALL count the request as before.

#### Scenario: The owner edits the request
- GIVEN an owner's request that the owner edited after the change was opened
- WHEN the guard judges a pull request that works on the change
- THEN it passes and reports the edit as a notice
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"`

### Criterion: The record names the request
Serves: The record names the request
A gate opened by `request` SHALL be recorded under `policy:` with the request beside the key, the value and the commit, and the archive's ledger line, `status` and `ledger` SHALL name the request.

#### Scenario: From gate to ledger
- GIVEN a change opened by `request` with `request: 12`
- WHEN it is verified and archived
- THEN its policy record, its ledger line and the output of `status` and `ledger` name request 12, and no record names a person
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"`

### Criterion: request is weaker than person and stronger than policy
Serves: request sits between person and policy
The guard SHALL report moving a class from `person` to `request` or from `request` to `policy` as a weaker policy, and SHALL not report moving it the other way; after `policy` becomes `request`, the policy-opened gate of an open change without a request SHALL wait for a person.

#### Scenario: The order of the three
- GIVEN a project at `risk.standard.intent: policy` with an open `standard` change that names no request
- WHEN a pull request moves the class to `request`, and another moves it from `request` to `policy`
- THEN the first is no finding and the change's gate waits for a person once it is merged, and the second is a finding without the owner's label
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: request sits between person and policy"`

### Criterion: The documentation describes the request rule
Serves: The documentation says what one account gets
`README.md` and `docs/` SHALL describe `request`, what makes a request count, the findings, and what a project whose owner and agents share one account gets.

#### Scenario: The pages
- GIVEN `README.md` and the pages under `docs/`
- WHEN they are read
- THEN they name `request`, the request's conditions, the findings and the one-account limit
- CHECK: `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request rule is documented"`

## ADDED Constraint Checks

### Constraint: Without request, nothing changes
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without request nothing changes"`
