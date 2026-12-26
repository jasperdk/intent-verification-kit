# Spec: ci

## Criteria

### Criterion: CI runs each test once
Serves: No test runs twice in one CI run
On the code being checked, CI SHALL run the suite once, minus the tests an other check runs itself, and SHALL answer every canonical test selection from the reports of those runs instead of starting it. A test that appears in more than one report SHALL fail the run. The checks the `replay` job runs on the code at red SHALL be a job of their own, whose runs are in none of those reports.

#### Scenario: The workflow runs each test in one place
- GIVEN this repository's CI workflow, its test configuration and the canonical specs
- WHEN the steps are read
- THEN the suite step leaves out exactly the tests the one other canonical check runs itself, both steps write reports to the same folder, the verify step answers from it, and the nested repository `verify` test is skipped there
- CHECK: `npx vitest run tests/ci.test.ts -t "each test runs once in CI"`
- BASELINE: CI has run this way since `ci-tests-once`

#### Scenario: The replay is a job of its own
- GIVEN this repository's CI workflow
- WHEN its jobs are read
- THEN one job replays, on pull requests only, and the job that runs the suite does not
- CHECK: `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"`
- CHECK: `npx vitest run tests/ci.test.ts -t "each test runs once in CI"`
- BASELINE: CI has replayed in a job of its own since `replay-red`; only this text did not mention it

#### Scenario: A selection is answered and not run
- GIVEN a canonical spec with a test selection and an other check, and a report holding the selected test
- WHEN `verify --results` runs
- THEN only the other check is started, and the selection passes from the report
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"`

#### Scenario: A test in two reports fails the run
- GIVEN two reports that hold the same test of the same file
- WHEN `verify --results` reads them
- THEN the run fails and the test is named
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"`

### Criterion: A selection selects what Vitest would
Serves: No test runs twice in one CI run, CI still fails when a canonical check would fail
A test selection SHALL select the tests Vitest would run for the same command: files whose path contains a filter, case-insensitively, and tests whose name, describe titles and title joined by ` > `, matches the pattern.

#### Scenario: Commands are read as shell words
- GIVEN commands with file filters, `-t` in its four spellings, single and double quotes, and escapes
- WHEN they are placed
- THEN each is a selection with those filters and that pattern
- CHECK: `npx vitest run tests/verify/selection.test.ts -t "placeCheck"`

#### Scenario: The selection agrees with Vitest
- GIVEN canonical commands of this repository, with a folder, a file, a pattern with alternatives and a nested describe
- WHEN the tests they select are compared with what `vitest list` lists for the same arguments
- THEN they are the same tests
- CHECK: `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"`

### Criterion: A failing check fails the run and is named
Serves: CI still fails when a canonical check would fail
`verify --results` SHALL fail when a selected test failed or its file failed to load, when an other check exits non-zero or times out, and when any test in the reports failed; the capability is named `failed` on stdout and the command, with the failed tests, on stderr.

#### Scenario: A selected test failed
- GIVEN a report in which a selected test failed
- WHEN `verify --results` runs
- THEN it exits 1, the capability is `failed`, and stderr names the command and the test
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"`

#### Scenario: A selected file failed to load
- GIVEN a report in which a selected file has a load error and no tests
- WHEN `verify --results` runs
- THEN the check fails
- CHECK: `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"`

#### Scenario: An other check fails or times out
- GIVEN an other check that exits 1 and one that times out
- WHEN `verify --results` runs
- THEN both are run and both fail the run, named as today
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"`

#### Scenario: A failed test no check selects
- GIVEN a report with a failed test that no canonical check selects
- WHEN `verify --results` runs
- THEN the run fails and the test is named
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"`

#### Scenario: The verify step runs after a failed suite
- GIVEN the CI workflow
- WHEN the suite step fails
- THEN the verify step still runs, so the failed check is named
- CHECK: `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"`

### Criterion: A selection that matches no test fails
Serves: A check that selects no test fails CI
A test selection that selects no test, or only skipped ones, SHALL fail and be named with `selects no test of the suite`.

#### Scenario: A renamed test
- GIVEN a canonical selection whose file or name pattern matches no test in the reports
- WHEN `verify --results` runs
- THEN it exits 1 and names the command
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"`

#### Scenario: Only skipped tests
- GIVEN a selection whose only matching test was skipped
- WHEN it is answered
- THEN it fails as selecting no test
- CHECK: `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"`

### Criterion: A check that cannot be placed fails
Serves: No check is skipped unseen
A command with a word `vitest` that is not a test selection the CLI can read SHALL fail the run without being run, even in a pending capability; every other command SHALL be run.

#### Scenario: Unreadable vitest commands
- GIVEN commands with another option, a `:line` filter, a pipe, a variable, a glob or an invalid pattern, and one that runs vitest in another way
- WHEN they are placed
- THEN each is unplaceable with a reason
- CHECK: `npx vitest run tests/verify/selection.test.ts -t "unplaceable"`

#### Scenario: An unplaceable check fails the run
- GIVEN a canonical check `npx vitest run tests/a.test.ts --bail` in a capability an approved open change touches
- WHEN `verify --results` runs
- THEN it is not run, the capability is `failed`, and the run exits 1
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"`

### Criterion: Pending capabilities stay pending
Serves: Pending capabilities do not fail CI
A failing selection or other check of a capability that an approved open `flow: 2` change touches SHALL be `pending` and SHALL not fail the run.

#### Scenario: A pending selection
- GIVEN a canonical selection that matches no test, in a capability an approved open `flow: 2` change touches
- WHEN `verify --results` runs
- THEN the capability is `pending` and it exits 0
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"`

### Criterion: Without the option verify is unchanged
Serves: The CLI behaves as before for its users
`openintend verify` without `--results` SHALL accept, refuse, run and print what it did before; `--results` with a change SHALL be a usage error.

#### Scenario: Project and change verify as before
- GIVEN the existing tests of `verify`
- WHEN they run
- THEN they pass unchanged
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"`

#### Scenario: The option only without a change
- GIVEN `verify c1 --results r.json`, a missing path, and a file that is not a test report
- WHEN it runs
- THEN each exits 2 and nothing runs
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"`

### Criterion: The local rule holds
Serves: The local rule is unchanged
Without `IVK_TEST_RESULTS` and its old name `OPENINTEND_TEST_RESULTS`, `npm test` SHALL run every test, the nested repository `verify` test included, with no extra reporter, and `CLAUDE.md` SHALL still ask for build, test, `validate` and `verify`.

#### Scenario: The local configuration
- GIVEN `vitest.config.ts`, `package.json` and `CLAUDE.md`
- WHEN they are read without the variable set
- THEN no reporter or exclusion is added, the test script is `vitest run`, and the four commands are required
- CHECK: `npx vitest run tests/ci.test.ts -t "the local rule"`

### Criterion: The documents say what CI runs
Serves: The documents say what CI does, The time saved is visible
The documentation (`docs/ci.md`, linked from `README.md`) and `CLAUDE.md` SHALL describe the CI steps and `verify --results`, the page of `openintend verify` SHALL document the option, and `docs/ci.md` SHALL state CI's duration before and after this change, from named runs.

#### Scenario: The documents
- GIVEN `docs/ci.md`, the page of `openintend verify` and `CLAUDE.md`
- WHEN they are read
- THEN `docs/ci.md` and `CLAUDE.md` both name `--results` and the left-out invariant tests, and the page of `openintend verify` documents the option
- CHECK: `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"`

#### Scenario: The time saved
- GIVEN `docs/ci.md`
- WHEN it is read
- THEN it states a duration before and one after, each with the link of a real run
- CHECK: `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"`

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
guard uses; a change whose folder is absent on a side SHALL count as closed there, and a gate that build cannot read SHALL make the pull request `code`. A push to `main` SHALL
be `code`, whatever it changes and whatever commit `main` pointed at before it, and its notice
SHALL say so; a run on `main` SHALL never be cancelled once it runs, so a commit whose waiting
run is replaced is covered by the full run of a later push.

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
#### Scenario: A push to main is always code
- GIVEN pushes to `main` of a merge commit that only adds an approval, of one that only adds an intent draft, and of two commits, a change under `src/` and then an added approval
- WHEN the class is decided for each push
- THEN each is code, nothing is skipped and no test selection is given, and the notice says that a push to `main` is always code
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a push to main is always code"`

#### Scenario: An unknown commit before the push is code
- GIVEN pushes whose commit before the push is all zeros, is empty, is not in the checkout, or is not an ancestor of the pushed commit
- WHEN the class is decided
- THEN each is code, and the notice says that a push to `main` is always code
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "an unknown commit before the push is code"`

#### Scenario: A replaced run on main is covered by a later full run
- GIVEN this repository's CI workflow, and a push to `main` whose waiting run is replaced by the run of a later push that only adds an approval
- WHEN the workflow's concurrency is read and the later push is classed
- THEN a run on `main` is never cancelled once it runs, and the later push is code, so its full run covers the commit of the replaced one
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a replaced run on main is covered by a later full run"`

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
The tests an owner record or a draft runs SHALL be selected by one rule the workflow names:
the test files that can read a file under this repository's `ivk/`. A test file that reaches
this repository's root SHALL be left out only when the rule shows that it reads nothing under
`ivk/`: every path it builds from the root (named `REPO`, `ROOT` or `repoRoot()`, or by its own
folder, its URL or the working folder) is written out in full and lies outside `ivk/`, and
everything it takes from a module, each export on its own together with what the module runs
when it is loaded, is shown the same way. A test whose reach the rule cannot bound (the root
itself passed on or stored, a path built from a value, a path that leaves the repository, or
an export that can read `ivk/`) SHALL be selected. A test SHALL fail when a test file can read
this repository's root in a way the rule does not see.

#### Scenario: A test that reads the root without the rule
- GIVEN the test files of this repository
- WHEN they are read
- THEN every file that reaches the repository's root does so in the way the rule selects
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"`

#### Scenario: A test that reads only outside ivk/ is left out
- GIVEN test files that read a page under `docs/` by a written-out path from the root, a file by a URL that leaves `tests/` for `docs/`, a script under `scripts/` by its path, a folder outside `ivk/` kept under a name of its own, a file beside them by their own folder, the built program, the evals' prompts by `repoRoot()`, and a function of a helper that reads only outside `ivk/` while another function of the same helper can read it
- WHEN the rule selects tests
- THEN none of them is selected
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a test that reads only outside ivk/ is left out"`

#### Scenario: A test that can read ivk/ is selected
- GIVEN test files that each read a written-out path under `ivk/`, pass the root itself on, build a path from the root and a value, climb back into `ivk/` with `..` from a folder outside it, leave the repository, store the root in an object, use the working folder, take a function from a helper that does one of these, or import a helper whose loading does one of these
- WHEN the rule selects tests
- THEN each of them is selected
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a test that can read ivk/ is selected"`

#### Scenario: This repository's narrow run
- GIVEN the test files of this repository
- WHEN the rule selects tests
- THEN the tests of the CI workflow, of the deciding script, of the ledger and of the self checks are selected, tests that read only documentation or the evals are not, and fewer files are selected than reach the root
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "the narrow run leaves out the tests that read nothing under ivk/"`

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

### Criterion: The page states the figures of a narrow run
Serves: The tests that read ivk/ are chosen by a rule
`docs/ci.md` SHALL state, for an owner record and for a draft, the number of test files the
run selected and the duration of `verify`, before and after this change, each with the link of
a real run. Until the second task of the change is done the "after" lines SHALL say that they
are measured once the rule is on `main`.

#### Scenario: The figures
- GIVEN `docs/ci.md`
- WHEN it is read
- THEN it states, for an owner record and for a draft, the test files and the duration of `verify` before, each with the link of a run, and after, each with the link of a run or, before the second task, as still to be measured
- CHECK: `npx vitest run tests/ci.test.ts -t "the page states the test files and time of a narrow run"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`

### Constraint: The archive job is unchanged
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"`

### Constraint: Only the owner changes the workflow
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "the workflow and the deciding script are zones"`

## Assumptions

### Assumption: The invariant tests are run by their budget check, not by the suite step
The intent counts `budget.mjs` as the one other check, which must be run, and it times its own run of `tests/invariants`. Running those tests in the suite step as well would run them twice, so CI's suite step leaves that folder out and the report of the run inside `budget.mjs` answers the selections of it. The time budget is measured as before.

### Assumption: The nested repository verify test is skipped in CI
`project: this repository verifies` runs every canonical check from inside the suite. In CI the verify step answers the same question in the same job, so the test is skipped when `IVK_TEST_RESULTS`, or its old name `OPENINTEND_TEST_RESULTS`, is set. Locally it runs as before.

### Assumption: Every failed test fails a run with --results
Today `npm test` fails CI on any failed test, also one only a pending capability selects. With the invariant tests run inside `budget.mjs`, a failing invariant test in a pending capability would otherwise pass; so with `--results` any failed test in the reports fails the run, which keeps CI as strict as today.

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

### Assumption: The rule reads the text of the test files
The rule decides from what a file writes, not by running it: a path is bounded when it is
written out in full in the file. A value passed on, joined at run time or given to a helper can
name anything, so it counts as a test that can read `ivk/`. The rule narrows the earlier one:
a file that does not reach the repository's root is not selected, as before, since it works in
temporary projects, and the earlier test that fails on a form the rule does not see stays.

### Assumption: The built program is code
Taking the built program (`BIN`) from a helper is not a read of `ivk/`, as before: a test runs
it in the folder it gives, and giving this repository's root is passing the root on, which the
rule selects.

### Assumption: The workflow is not changed
A push is made code by the deciding script, which the workflow already runs with the event, so
`.github/workflows/ci.yml` needs no change for the run to be full; its comment, which still
says a push is decided against `main` before it, is handed to the owner as text, as the owner
decided on issue #754. On a push the class step still builds the judge before it answers code,
which costs seconds.

### Assumption: The "before" figures
The "before" figures are those `ci-skips-unchanged-code` measured: the owner record #732 ran
159 of the 171 files the earlier rule selected, `verify` 7 min 35 s (run 50918014145), and the
draft #716 ran `verify` for 5 min 34 s (run 50913261365). The "after" figures come from the
next owner record and draft on `main` once the rule is there, as the owner decided on issue #754.
