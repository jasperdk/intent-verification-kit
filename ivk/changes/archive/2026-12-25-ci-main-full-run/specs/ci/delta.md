# Spec delta: ci

## MODIFIED Criteria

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

## ADDED Criteria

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

## MODIFIED Constraint Checks

### Constraint: The archive job is unchanged
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"`

## ADDED Assumptions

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
