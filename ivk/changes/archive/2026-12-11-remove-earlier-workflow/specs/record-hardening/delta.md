# Spec delta: record-hardening

## MODIFIED Criteria

### Criterion: verify --list prints the check list
Serves: The checks of a change can be listed without running them, Listing has no effect
`ivk verify <change> --list` SHALL print each distinct check command of the
change's merged spec, in the order `verify` runs them, with the scenarios and
constraints it serves, and run nothing; with `--json` it SHALL print the same list as
JSON. It SHALL write no file, record no run and leave the loop untouched.

#### Scenario: A check shared by two items
- GIVEN a spec in which one command checks a scenario and a constraint
- WHEN verify --list runs
- THEN the command is printed once with both items, and nothing runs
- CHECK: `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"`

#### Scenario: JSON
- GIVEN the same spec
- WHEN verify --list --json runs
- THEN the list is printed as JSON with each command and its items
- CHECK: `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"`

#### Scenario: Nothing changes
- GIVEN an approved change in its loop
- WHEN verify --list runs, with and without --json
- THEN every file of the project is as it was
- CHECK: `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"`

#### Scenario: No checks, wrong usage
- GIVEN a change whose spec has no command, and --list without a change or with --results
- WHEN verify --list runs
- THEN it says there are no checks, and exits 2 on wrong usage
- CHECK: `npx vitest run tests/verify/list.test.ts -t "a change without checks, and wrong usage"`
- BASELINE: both are answered this way today; only the case of the earlier workflow left the test

### Criterion: Help names the steps the code knows
Serves: Help text describes the commands as they are
The help of `gate` and `approve` SHALL name the steps from the steps the code knows, the
help of `archive` SHALL say what opens it, and the package description, also shown by
`ivk --help`, SHALL describe intents, approval, checks and the ledger.

#### Scenario: gate and approve
- GIVEN the program
- WHEN the help of gate and of approve is read
- THEN gate names the three steps the code knows, and approve the intent alone
- CHECK: `npx vitest run tests/help.test.ts -t "gate help names the steps|approve help names the intent"`

#### Scenario: archive and the package
- GIVEN the program and the package description
- WHEN the help of archive and of the program is read
- THEN archive names the passing checks and the acceptance where one is asked, and the description names the workflow
- CHECK: `npx vitest run tests/help.test.ts -t "archive help names what opens it|the package description"`
