# Spec delta: ci

## ADDED Criteria

### Criterion: The changed paths decide the class
Serves: A pull request that changes no code skips the suite, Doubt runs everything
The class of a pull request SHALL be decided from the paths it changes against its merge
base. It SHALL be `owner record` when its only differences are added entries under
`approvals:`, `reviews:` or acceptances of a `change.yaml` of an open change, and lines
appended to `ivk/ledger.jsonl`. It SHALL be `draft` when every changed path is in a folder
`ivk/changes/<id>/` outside the archive whose `intent` gate is closed on the base branch and
at the head, and is not its `queued.yaml`, `refused.yaml`, `verify.yaml`, `fidelity.md` or
`loop.yaml`. It SHALL be `code` otherwise. Each gate SHALL be read by the base branch's build
of `ivk`, on the base branch's project and on the pull request's, with the policy source the
guard uses; a change whose folder is absent on a side SHALL count as closed there, and a gate that build cannot read SHALL make the pull request `code`. A push to `main` SHALL be
decided against the commit `main` pointed at before the push, and SHALL be `code` when that
commit is missing, all zeros, or not an ancestor of the pushed commit.

#### Scenario: An approval is an owner record
- GIVEN a pull request whose only change is an added approval in one open change's `change.yaml`
- WHEN the class is decided
- THEN it is an owner record
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "an approval is an owner record"`

#### Scenario: A new intent draft is a draft
- GIVEN a pull request that adds a change folder with a `change.yaml`, an intent delta and a spec delta
- WHEN the class is decided
- THEN it is a draft
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a new intent draft is a draft"`

#### Scenario: Any edit of a change with an open gate is code
- GIVEN a change whose current approval opens its intent gate on the base branch, and pull requests that each only edit a file under its `intents/`, edit its spec delta, remove its spec delta, or remove its folder
- WHEN the class is decided
- THEN each is code, named by that path, because a change with an open gate can keep its capabilities' failing checks pending
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "any edit of a change with an open gate is code"`

#### Scenario: A change opened by policy is code
- GIVEN a base branch whose `ivk/config.yaml` sets `risk.standard.intent: policy`, an unapproved open change at standard risk whose gate that policy opens, and pull requests that each only edit its intent or remove its folder
- WHEN the class is decided
- THEN each is code, and the notice names the change's open gate as the reason
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a change opened by policy is code"`

#### Scenario: An edit of a change with a closed gate is a draft
- GIVEN an open change with an approval of an earlier text, so that its intent gate is closed, and a pull request that only edits its spec delta
- WHEN the class is decided
- THEN it is a draft
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "an edit of a change with a closed gate is a draft"`

#### Scenario: An edit that opens a gate is code
- GIVEN an open change whose intent gate is closed on the base branch, and a pull request that edits its intent back to the approved text
- WHEN the class is decided
- THEN it is code, because the gate is open at the head
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "an edit that opens a gate is code"`

#### Scenario: A gate is read from the commit as committed
- GIVEN a pull request that opens an intent gate at the head and adds, in the change's folder, git attributes that change what an export of the files holds
- WHEN the class is decided
- THEN it is code, because the gate is read from the committed files, and an attributes file is code wherever it is
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a gate is read from the commit, not as git exports it"`

#### Scenario: A gate that cannot be read is code
- GIVEN a pull request that only edits a change whose `change.yaml` the base branch's build cannot load
- WHEN the class is decided
- THEN it is code, and the notice says the gate could not be read
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a gate that cannot be read is code"`

#### Scenario: An approval together with an edit is code
- GIVEN a pull request that adds an approval to a change and edits that change's spec delta
- WHEN the class is decided
- THEN it is code
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "an approval together with an edit is code"`

#### Scenario: Everything else is code
- GIVEN pull requests that each change one of: a workflow, a script, `package.json`, `package-lock.json`, a file under `src/`, `tests/`, `adapters/`, `schemas/` or `docs/`, the README, a canonical intent, a decision, a rule set, the archive, `ivk/config.yaml`, `ivk/README.md`, or a change's `queued.yaml`, `verify.yaml`, `fidelity.md` or `loop.yaml`
- WHEN the class is decided
- THEN each is code, named by that path
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "everything else is code"`

#### Scenario: A rewritten ledger line is code
- GIVEN a pull request that changes a line of the ledger that is on the base branch
- WHEN the class is decided
- THEN it is code
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a rewritten ledger line is code"`

#### Scenario: A push to main is decided against main before the push
- GIVEN a push to `main` of two commits, a change under `src/` and then an added approval
- WHEN the class is decided for that push
- THEN it is code, named by the file under `src/`; and a push of one merge commit that only adds an approval is an owner record
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a push to main is decided against main before the push"`

#### Scenario: An unknown commit before the push is code
- GIVEN pushes whose commit before the push is all zeros, is not in the checkout, or is not an ancestor of the pushed commit
- WHEN the class is decided
- THEN each is code, and the notice says the paths could not be read
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "an unknown commit before the push is code"`

### Criterion: A skipped run still checks what reads ivk/
Serves: A pull request that changes no code skips the suite
For an owner record or a draft the `verify` job SHALL run `validate`, `ledger --check` and
the tests that read this repository's `ivk/` folder, and SHALL skip the rest of the suite and
`verify --results`; for code it SHALL run every step it runs today. The pending hook reinstall step SHALL run in every class.

#### Scenario: The workflow's steps per class
- GIVEN this repository's CI workflow
- WHEN its `verify` job is read
- THEN the suite and the canonical verify run only for code, and validate, the ledger check and the tests that read `ivk/` run for every class
- CHECK: `npx vitest run tests/ci.test.ts -t "the verify job runs the steps of its class"`

### Criterion: The tests that read ivk/ are found by one rule
Serves: The tests that read ivk/ are chosen by a rule
The tests that read this repository's own files SHALL be selected by one rule the workflow
names, and a test SHALL fail when a test file reaches this repository's root outside it.

#### Scenario: A test that reads the root without the rule
- GIVEN the test files of this repository
- WHEN they are read
- THEN every file that reaches the repository's root does so in the way the rule selects
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"`

### Criterion: The required jobs run on every pull request
Serves: The required checks still report
The jobs `verify` and `replay` of the CI workflow and `guard` of the guard workflow SHALL
have no `paths` or `paths-ignore` filter, and SHALL start on every pull request; `docs/ci.md`
SHALL state the duration of `verify` for an owner record and a draft before and after this
change, each with the link of a real run.

#### Scenario: No path filter
- GIVEN the CI and guard workflows
- WHEN their triggers and jobs are read
- THEN none has a path filter, and `verify`, `replay` and `guard` start on every pull request
- CHECK: `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"`
- BASELINE: neither workflow has a path filter and the three jobs start on every pull request today; this change keeps that while it skips steps inside `verify`

#### Scenario: A pull request that changes no code reports every required check
- GIVEN this repository's CI and guard workflows, and an owner record or a draft
- WHEN their jobs are read
- THEN no job's condition reads the class, the class decision cannot fail the job, and so `verify`, `replay` and `guard` each run and report a result, never a skipped job
- CHECK: `npx vitest run tests/ci.test.ts -t "a required check reports for a pull request that changes no code"`

#### Scenario: The time saved
- GIVEN `docs/ci.md`
- WHEN it is read
- THEN it states the duration of `verify` for an owner record and a draft, before and after, each with the link of a real run
- CHECK: `npx vitest run tests/ci.test.ts -t "the page states the time an owner record saves"`

### Criterion: The run names its class and what it skipped
Serves: The run says what it skipped
The class decision SHALL print a notice and write to the job summary the class, for code the
first path that made it code, and the steps skipped.

#### Scenario: An owner record's notice
- GIVEN an owner record
- WHEN the class is decided
- THEN the notice and the summary name the class and the skipped suite and canonical verify
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "the notice names the class and what was skipped"`

#### Scenario: Code names its path
- GIVEN a pull request that changes an approval and a file under `src/`
- WHEN the class is decided
- THEN the notice names code and that file
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "code names the path that made it code"`

### Criterion: The class comes from the base branch and doubt runs everything
Serves: Doubt runs everything
The `verify` job SHALL run the deciding script and the `ivk` that reads the gates as the base
branch has them, checked out and built from the base branch apart from the pull request's
checkout, never the pull request's copy, and SHALL run every step when the merge base or the changed
paths cannot be read or the script exits non-zero.

#### Scenario: The pull request's copy is not run
- GIVEN this repository's CI workflow
- WHEN its `verify` job is read
- THEN the deciding script and the `ivk` that reads the gates come from the base branch
- CHECK: `npx vitest run tests/ci.test.ts -t "the class is decided by the base branch's script"`

#### Scenario: A failed decision runs everything
- GIVEN a base branch without the deciding script, or a judge that cannot be built
- WHEN the class step runs
- THEN it says the class could not be decided, sets no skip and no test selection, and every step runs
- CHECK: `npx vitest run tests/ci.test.ts -t "a failed decision runs everything"`

#### Scenario: A pull request cannot make itself count as changing no code
- GIVEN pull requests that each change, beside an added approval, the deciding script, the workflow, the test configuration, a test helper or the package manifest, and a class step that is given no text of the pull request
- WHEN the class is decided
- THEN each is code, named by that path
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a pull request cannot make itself count as changing no code"`

#### Scenario: No merge base
- GIVEN a checkout in which the merge base cannot be found
- WHEN the class is decided
- THEN it is code, and the notice says the paths could not be read
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "unreadable paths are code"`

### Criterion: A skipped run answers no canonical check and says so
Serves: No check is skipped unseen
A run of an owner record or a draft SHALL answer no canonical check, pass none and fail
none, and its notice SHALL say that the base branch's answers stand.

#### Scenario: Nothing is answered
- GIVEN a draft
- WHEN the `verify` job runs
- THEN no canonical check is reported as passed, and the notice says the base branch's answers stand
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a skipped run answers no canonical check"`

## ADDED Constraint Checks

### Constraint: The archive job is unchanged
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"`

### Constraint: Only the owner changes the workflow
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "the workflow and the deciding script are zones"`

## ADDED Assumptions

### Assumption: Durations on 18 December 2026
The owner-record pull request #613 ran `verify` for 7 min 8 s, 6 min 34 s of it the suite
(run 50240623787); `replay` took 15 s, `guard` about 25 s, `decide` 15 to 35 s. Its merge
ran `verify` on `main` again for 6 min 38 s (run 50241760256). The draft pull request #619
ran `verify` in three rounds for 8 min 6 s, 6 min 10 s and 9 min 12 s (runs 50251522267,
50253327572, 50255262854).

### Assumption: Replay and the review check stay as they are
`replay` costs about 15 s and finds no red run in an owner record or a draft, which hold no
`verify.yaml` or `loop.yaml`; `decide` reads no file. Neither changes.

### Assumption: Only an open intent gate reaches a canonical result
The canonical `verify` reads open change folders in two places only: a failing check is
`pending` while an open change whose intent gate is open touches its capability or reverses
its decision. A gate opens by a person's approval or by the default branch's risk policy
(`intent: policy` in `ivk/config.yaml`), so the class reads the gate, not the approval list.
A change whose gate is closed on both sides changes no canonical answer; an added approval can
only turn a failing check pending, as a full run would. Everything else that reads open
changes runs in every class: `validate` (with the decisions' and the coverage checks) and the
guard (with intent coverage). Decisions, rule sets, contexts and canonical files are outside
the change folders and so are code. If a later change lets a closed gate reach a canonical
result, this rule must change with it.

### Assumption: Reading the gates costs seconds
The `verify` job checks the base branch out into a folder of its own, installs and builds it
(1 to 3 s each with the npm cache, as in run 50240623787), and runs that build's
`ivk gate <change> intent` for each change the pull request touches, on both projects; it
starts no code of the pull request.
