# Spec: record-hardening

## Criteria

### Criterion: A run that disagrees with itself is refused
Serves: A verify record that is not whole is refused
Every run in `verify.yaml` SHALL be read with `ok` checked against its counts: `ok` is
true exactly when at least one check ran and none failed, and `passed` and `failed`
add up to `checks`. A run that disagrees SHALL make the file broken, with a message
that names the run and what disagrees.

#### Scenario: ok is true while a check failed
- GIVEN a run that says ok while one of its two checks failed
- WHEN it is read
- THEN reading is refused with "run 2: ok is true but 1 of 2 checks failed"
- CHECK: `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"`

#### Scenario: Every command that reads the record exits 2
- GIVEN an approved change whose verify.yaml holds a run that says ok while a check failed
- WHEN gate, status, loop, verify and archive run
- THEN each exits 2, names the run and what is wrong, and no file changes
- CHECK: `npx vitest run tests/verify/strict-commands.test.ts`

### Criterion: A run with a missing or mistyped field is refused
Serves: A verify record that is not whole is refused
Every field of a run SHALL be checked for presence and type: `n` a whole number above
zero, `at`, `intent` and `spec` text, `by` either `verify` or `archive`, `checks`,
`passed`, `failed` and `unchecked` whole numbers of zero or more, `ok` true or false,
`state` text when present, and `results`, when present, a list of whole check results
that agrees with `checks` and `failed`. `published:`, when present, SHALL name a
recorded run.

#### Scenario: A field is missing or has the wrong type
- GIVEN runs each missing a field or holding one of the wrong type
- WHEN they are read
- THEN each is refused, naming the run and the field
- CHECK: `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"`

#### Scenario: Results that disagree with the counts
- GIVEN a run whose results hold fewer checks than it counts, or more failures than it counts, or a result with a wrong status or count
- WHEN it is read
- THEN it is refused, naming the run and the result
- CHECK: `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"`

#### Scenario: published names no run
- GIVEN a verify.yaml whose published names a run that is not recorded
- WHEN it is read
- THEN it is refused; one that names a recorded run is read
- CHECK: `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"`

### Criterion: Records are written atomically
Serves: An interrupted write leaves the old record
`change.yaml`, `verify.yaml`, `loop.yaml` and `openintend/ledger.jsonl` SHALL be
written to a temporary file beside the record, flushed and renamed over it, so the
record holds either all of its old content or all of the new.

#### Scenario: A write that fails half way
- GIVEN a verify.yaml, a loop.yaml and a ledger, and a disk that fails half way through the next write
- WHEN a run, a loop event and a ledger line are written
- THEN each write fails, every record holds what it held before, and no temporary file is left
- CHECK: `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"`

#### Scenario: A process killed while writing
- GIVEN a large record being written by a process
- WHEN the process is killed during the write
- THEN the record holds either its old content or the whole new content
- CHECK: `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"`

#### Scenario: Every record writer writes atomically
- GIVEN the writers of change.yaml, verify.yaml, loop.yaml and the ledger
- WHEN their source is read
- THEN each writes through the atomic write and none writes the record in place
- CHECK: `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic|writeAtomic replaces the whole file"`

### Criterion: verify --list prints the check list
Serves: The checks of a change can be listed without running them, Listing has no effect
`openintend verify <change> --list` SHALL print each distinct check command of the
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

#### Scenario: No checks, the earlier workflow, wrong usage
- GIVEN a change whose spec has no command, a change of the earlier workflow, and --list without a change or with --results
- WHEN verify --list runs
- THEN it says there are no checks, refuses the earlier change with exit 1 as verify does, and exits 2 on wrong usage
- CHECK: `npx vitest run tests/verify/list.test.ts -t "a change without checks, a change without flow 2, and wrong usage"`

### Criterion: Help names the steps the code knows
Serves: Help text describes the commands as they are
The help of `gate` and `approve` SHALL name the steps of each workflow from the steps
the code knows, the help of `archive` SHALL say what opens it in each workflow, and
the package description, also shown by `openintend --help`, SHALL describe intents,
approval, checks and the ledger.

#### Scenario: gate and approve
- GIVEN the built CLI
- WHEN gate --help and approve --help are read
- THEN the steps named for each workflow are the steps the code knows
- CHECK: `npx vitest run tests/help.test.ts -t "gate help names the steps|approve help"`

#### Scenario: archive and the package
- GIVEN the built CLI and package.json
- WHEN archive --help and --help are read
- THEN archive names the intent-first and earlier conditions, and the description names the workflow
- CHECK: `npx vitest run tests/help.test.ts -t "archive help names what opens it|the package description"`

## Constraint Checks

### Constraint: Valid records stay valid
- CHECK: `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"`
- CHECK: `npx vitest run tests/loop`
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"`

### Constraint: Decisions and exit codes are unchanged
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts`
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"`

## Assumptions

### Assumption: What agreeing with itself means
The intent asks that `ok` agree with the counts. A run is taken to agree when `ok` is
true exactly when at least one check ran and none failed, and `passed` plus `failed`
is `checks`, because that is how `verify` and `archive` have always written it; every
recorded run in this repository meets it. `unchecked` counts rows of the report, not
checks, so it is checked only for its type.

### Assumption: What strict reading leaves alone
Strict reading checks every field the format defines and does not refuse keys it
does not know, as `loop.yaml` is read today: refusing them would stop a project whose
newer Intent Verification Kit added a field, and the intent's harm to avoid is refusing a record
that was written correctly.

### Assumption: Which writes are atomic
The intent's records are `change.yaml`, `verify.yaml`, `loop.yaml` and the ledger;
those four are written atomically. The ledger is appended by writing the old bytes,
unchanged, and the new line to a temporary file renamed over it. Other files the CLI
writes (`fidelity.md`, templates, the canonical intents and the archive) are not
records, and making `archive` resumable is out of scope.

### Assumption: --list reads no run
`--list` reads only the specs, so a broken `verify.yaml` does not stop it; it is a
way to look at a change, and the commands that decide from runs still refuse the file.
