# Spec delta: ci

## ADDED Criteria

### Criterion: The changed paths decide the class
Serves: A pull request that changes no code skips the suite
The class of a pull request SHALL be decided from the paths it changes against its merge
base. It SHALL be `owner record` when every changed path is a `change.yaml` of an open
change whose only difference is in `approvals:`, `reviews:` or acceptances, or
`ivk/ledger.jsonl` with lines only appended; `draft` when every changed path is one of those
or a `change.yaml`, `design.md`, `tasks.md`, `issues.yaml`, `progress.md` or a file under
`intents/`, `specs/` or `contexts/` of a folder `ivk/changes/<id>/` other than the archive;
and `code` otherwise. It SHALL also be `code` when it removes any file of a change whose
`change.yaml` on the base branch holds an approval, or alters that change's `intents/`,
`contexts/` or `change.yaml` other than by added `approvals:`, `reviews:` or acceptance
entries. A push to `main` SHALL be decided the same way against its first parent.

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

#### Scenario: Everything else is code
- GIVEN pull requests that each change one of: a workflow, a script, `package.json`, `package-lock.json`, a file under `src/`, `tests/`, `adapters/`, `schemas/` or `docs/`, the README, a canonical intent, the archive, `ivk/config.yaml`, `ivk/README.md`, or a change's `queued.yaml`, `verify.yaml`, `fidelity.md` or `loop.yaml`
- WHEN the class is decided
- THEN each is code, named by that path
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "everything else is code"`

#### Scenario: Editing an approved change's intent is code
- GIVEN a change with an approval on the base branch, and a pull request whose only change is an edit of a file under that change's `intents/`
- WHEN the class is decided
- THEN it is code, named by that file, because the edit can close the gate that keeps its capabilities' failing checks pending
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "editing an approved change's intent is code"`

#### Scenario: Removing a file of an approved change is code
- GIVEN a change with an approval on the base branch, and a pull request that removes its folder, or only a spec delta under its `specs/`
- WHEN the class is decided
- THEN it is code
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "removing a file of an approved change is code"`

#### Scenario: A rewritten ledger line is code
- GIVEN a pull request that changes a line of the ledger that is on the base branch
- WHEN the class is decided
- THEN it is code
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a rewritten ledger line is code"`

#### Scenario: A push to main
- GIVEN a merge commit on `main` whose first parent differs from it only by an approval
- WHEN the class is decided for that push
- THEN it is an owner record
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a push to main is decided against its first parent"`

### Criterion: A skipped run still checks what reads ivk/
Serves: A pull request that changes no code skips the suite
For an owner record or a draft the `verify` job SHALL run `validate`, `ledger --check` and
the tests that read this repository's `ivk/` folder, and SHALL skip the rest of the suite and
`verify --results`; for code it SHALL run every step it runs today.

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
The `verify` job SHALL run the deciding script as the base branch has it, read with `git`,
never the pull request's copy, and SHALL run every step when the merge base or the changed
paths cannot be read or the script exits non-zero.

#### Scenario: The pull request's copy is not run
- GIVEN this repository's CI workflow
- WHEN its `verify` job is read
- THEN the deciding script is taken from the base branch with `git`
- CHECK: `npx vitest run tests/ci.test.ts -t "the class is decided by the base branch's script"`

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
