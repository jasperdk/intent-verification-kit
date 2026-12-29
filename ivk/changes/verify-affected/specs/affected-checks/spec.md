# Spec: affected-checks

## Criteria

### Criterion: A rule selects the checks it names
Serves: Only a rule can leave a check out
`ivk verify --affected` SHALL run the checks of every affected rule whose paths match a changed file, and every check that no rule names, and SHALL leave out only a check that rules name and that no matching rule names.

#### Scenario: A changed file under a rule
- GIVEN a project whose one rule names the test file of a check for changes under `src/`, and another check no rule names
- WHEN only a file under `docs/` that a second rule with no tests covers changes
- THEN the named check is not run and the unnamed check runs
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "a rule leaves out the checks it names"`

#### Scenario: A changed file the rule covers
- GIVEN the same project
- WHEN a file under `src/` changes
- THEN both checks run, the named one selected by that file
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "a matching rule selects its checks"`

#### Scenario: A file no rule matches
- GIVEN the same project
- WHEN a file no rule's paths match changes, alone or beside a covered one
- THEN every check runs and the reason names that file
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "a file no rule matches selects every check"`

#### Scenario: The configuration, the manifest or the lockfile changes
- GIVEN the same project, with rules that match every path
- WHEN `ivk/config.yaml`, `package.json` or a lockfile changes
- THEN every check runs and the reason names the file
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "config, manifest or lockfile selects every check"`

#### Scenario: A project without rules
- GIVEN a project that declares no affected rule
- WHEN a file changes
- THEN every check runs and the output says the project declares no rule
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "no rule is a full selection"`

#### Scenario: Nothing changed
- GIVEN a project with rules, whose working tree equals its base
- WHEN the affected run runs
- THEN no check runs, the output says nothing changed, and the exit is 0
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "nothing changed runs nothing"`

#### Scenario: Plain commands are never named
- GIVEN a rule whose tests pattern would match every file
- WHEN a covered file changes
- THEN a check that is a plain command, and a selection without a file filter, still run
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "only a selection with filters can be named"`

### Criterion: Doubt selects more
Serves: Doubt runs more
The affected run SHALL select every check, and say why, when the changed files or a rule cannot be read; SHALL run a test selection whose own test file changed; and SHALL run every Vitest test file under `verify.test_paths` that no canonical check names.

#### Scenario: The changed files cannot be read
- GIVEN a project outside git, a project with an unknown `--since` ref, one whose ref has no merge base with HEAD, and one whose `origin` has no default branch
- WHEN the affected run runs in each
- THEN every check runs and the first line says why the changed files could not be read
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "unreadable changed files select every check"`

#### Scenario: A rule cannot be read
- GIVEN a project whose `verify.affected` is not a list, or has a rule with an unknown key, no paths, or a pattern that is not one
- WHEN the affected run runs
- THEN every check runs and the reason names the rule's problem, while `ivk validate` reports it
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "an unreadable rule selects every check"`

#### Scenario: A check's own test file changed
- GIVEN a check that a rule names, whose rule does not match the changes
- WHEN its own test file changes, also as an untracked file
- THEN the check runs, selected because its test file changed
- CHECK: `npx vitest run tests/verify-affected/selection.test.ts -t "a changed test file runs its own checks"`

#### Scenario: Test files no check names
- GIVEN a test file under `verify.test_paths` that no canonical check names, a helper under it that is no test file, and a project that also declares another test runner
- WHEN any file changes
- THEN the test file runs as a Vitest run, the helper does not, and one line says test files of the other runner that no check names are not found
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "unnamed test files run"`

#### Scenario: Changed files are read from the working tree
- GIVEN a branch with a committed, a staged, an unstaged, an untracked, a deleted and a renamed file against its merge base, and an ignored file
- WHEN the changed files are read
- THEN every one of them but the ignored file is a changed file, the rename as both its paths
- CHECK: `npx vitest run tests/verify-affected/changed.test.ts -t "changed files of the working tree"`

### Criterion: This repository's rules are tested
Serves: A wrong rule is found before CI
In this repository a test SHALL fail when a test file a rule names reaches a path outside that rule's paths, or reads the repository; and CI's full run SHALL say, for each failed check, whether an affected run from the pull request's base would have left it out.

#### Scenario: Every named test stays inside its rule
- GIVEN this repository's rules
- WHEN the reach of each test file a rule names is computed (imports followed, URLs it names, the built program as `src/`, `adapters/`, `bin/` and `package.json`)
- THEN every path of each reach matches the rule's paths, no named test is one that reads the repository, and the rules name at least one test
- CHECK: `npx vitest run tests/verify-affected/rules.test.ts -t "every named test stays inside its rule"`

#### Scenario: A wrong rule is caught
- GIVEN rules that name a test reading a helper outside the rule's paths, a test that reads the repository, and a test that imports a computed path
- WHEN the reach check runs on them
- THEN it reports each of the three
- CHECK: `npx vitest run tests/verify-affected/rules.test.ts -t "a wrong rule is caught"`

#### Scenario: CI's failure says what an affected run would have done
- GIVEN a full project run with a failing check, `GITHUB_BASE_REF` set and the base on `origin`
- WHEN the run ends, once where the rules leave the check out and once where they select it
- THEN its output says that an affected run from the base would have left it out, and the other time that it would have run it and why
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "a full run's failure says what an affected run would have done"`

#### Scenario: No note outside a pull request's run
- GIVEN the same failing full run without `GITHUB_BASE_REF`
- WHEN the run ends
- THEN its output has no line about an affected run
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "no affected note without a base"`
- BASELINE: the full run prints no line about an affected run today; the test keeps it so when the note is added

### Criterion: The output names what did not run
Serves: The output says what did not run
The affected run SHALL say it is an affected run with its base on the first line, say for each check that ran which changed path selected it, list every check left out by capability with their count, and end with `<passed> of <selected> selected checks passed; <n> not run`; `--json` SHALL carry `"affected": true`, the base, the changed files and every check left out.

#### Scenario: The text report
- GIVEN a project where one check is selected by a changed file, one runs because no rule names it and one is left out
- WHEN the affected run runs
- THEN the first line names an affected run, not a full one, and the base; each run check carries its reason; the left-out check is listed by capability with the count; and the summary has the selected form, never the full run's
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "the text report of an affected run"`

#### Scenario: The JSON report
- GIVEN the same project
- WHEN the affected run runs with `--json`
- THEN the output has `affected: true`, the base, the merge base, the changed files, each selected check with its reason and each check left out
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "the json report of an affected run"`

### Criterion: The done condition is documented
Serves: The local done condition names it
`CLAUDE.md`, `docs/development.md`, the README and `docs/commands/verify.md` SHALL say that a contributor runs the build, `validate`, the affected run and, on a change being built, `verify <change>`; that the full suite and the full `verify` are CI's; and that a pull request lists what its local run left out.

#### Scenario: The four pages name the done condition
- GIVEN this repository's documentation
- WHEN `CLAUDE.md`, `docs/development.md`, `README.md` and `docs/commands/verify.md` are read
- THEN each names `ivk verify --affected` in the local done condition, says the full suite and the full verify are CI's, and says the pull request lists what was left out
- CHECK: `npx vitest run tests/verify-affected/docs.test.ts -t "the done condition names the affected run"`

#### Scenario: The option and the key are documented
- GIVEN the command and configuration pages
- WHEN they are read
- THEN `docs/commands/verify.md` documents `--affected` with `--since`, and the configuration page documents `verify.affected`
- CHECK: `npx vitest run tests/verify-affected/docs.test.ts -t "the option and the key are documented"`

### Criterion: An affected run records nothing
Serves: An affected run is never a record
An affected run SHALL write no file and fire no event, so no later step can see it, and SHALL be exit 2 with a change, `--red`, `--replay` or `--list`. With `--results` it SHALL answer the selected checks from the test reports as the full run does, name the checks it left out as not run, and still write nothing.

#### Scenario: Nothing is written
- GIVEN a git project with an open change, a canonical spec, rules and an `on.verified` command
- WHEN an affected run passes and another fails
- THEN no file of the project changed, no event command ran, and `ivk status` of the change reads as before
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "an affected run writes nothing"`

#### Scenario: The options it cannot be given with
- GIVEN a project
- WHEN `--affected` is given with a change, `--red`, `--replay` or `--list`
- THEN each is exit 2 with a usage message, and no check runs; `--results` is not among them
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "affected cannot be given with"`

#### Scenario: Answered from the test reports
- GIVEN a git project with rules, a changed file under a rule, and test reports outside the project in which a selected test failed
- WHEN `ivk verify --affected --results <dir>` runs, as text and as JSON
- THEN the selected test check is answered from the reports and not run, the check left out is named as not run, the run fails with the failed check, the summary says how many were answered from the test results, and no file of the project changed
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "an affected run answers its selected checks from the test reports"`

### Criterion: The archive job does not use the affected run
Serves: The archive job stays the full run
No step of the archive job SHALL run `--affected`, and a test SHALL fail when one does. Whether another workflow runs it is the change `ci-narrowed-runs`'.

#### Scenario: The archive job
- GIVEN the archive job's workflow and its script
- WHEN they are read
- THEN neither holds `--affected`, and the same check flags a text that does
- CHECK: `npx vitest run tests/verify-affected/rules.test.ts -t "the archive job runs no affected run"`
- BASELINE: no archive-job step runs `--affected` today; the test keeps it so

### Criterion: A selected failure fails the run
Serves: A failure is a failure
A selected check that fails SHALL make the affected run exit 1, and a selected check of a capability an approved open change touches SHALL read `pending <change>` as in the full run.

#### Scenario: A failed selected check
- GIVEN a selected check that fails
- WHEN the affected run runs
- THEN it exits 1 and names the failure
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "a selected failure exits 1"`

#### Scenario: A pending capability
- GIVEN a selected check that fails, of a capability an approved open change touches
- WHEN the affected run runs
- THEN the capability reads pending with the change, and the exit is 0 as in the full run
- CHECK: `npx vitest run tests/verify-affected/command.test.ts -t "a selected check can be pending"`

### Criterion: The saving is stated
Serves: The saving is measured
`docs/development.md` SHALL state, for a documentation-only, a test-only and a `src/` change on this repository, the checks and test files an affected run selects and leaves out, and the full run's wall time from CI's record with its runs named. It SHALL say that an affected run's own wall time was not measured, and why, and that no saving is shown for a `src/` change.

#### Scenario: The three cases
- GIVEN `docs/development.md`
- WHEN its section on the affected run is read
- THEN it gives, for a documentation-only, a test-only and a `src/` change, the checks and test files selected and left out and the full run's time in CI, names the runs that time comes from, and says that the affected run's time was not measured and why
- CHECK: `npx vitest run tests/verify-affected/docs.test.ts -t "the page states the selection and the full run of CI"`

## Constraint Checks

## Assumptions

### Assumption: The saving is measured by its selection
*The orchestrator's call, 28 December 2026, not the owner's words; the owner may overrule it.* The constraint asks for local wall times of a full and an affected run. On this repository's shared machine the full local run does not finish (the nested project-wide verify of `tests/commands/verify.test.ts`), and an affected run starts one `vitest` process per check, so each case would take hours. The page states the selection of each case, measured without running a check, and the full run's time from CI's runs on `main`.

### Assumption: Rules name test files
A rule names checks by the file filters of their test selections, matched against its `tests` patterns: a check is named when every filter matches. The intent's rule names "certain checks" and its reach test is per test file, so the test file is the unit. Plain commands cannot be named, so they always run.

### Assumption: Test files are found by Vitest's naming
A test file under `verify.test_paths` is a file whose name has `.test.` or `.spec.` before a JavaScript or TypeScript extension. Files of other runners are not found, which the run says; accepted by the owner on 22 Dec 2026 as a documented limit.

### Assumption: The base of CI's note is GitHub's
The full run's note on a failure uses `origin/$GITHUB_BASE_REF`, set only in a pull request's run in GitHub Actions; without it no note is printed, since there is no pull request's base to compare with.
