# Spec: invariant-tests

## Criteria

### Criterion: The invariants are listed in one file
Serves: The rules are written down as rules
`tests/invariants/INVARIANTS.md` SHALL list every invariant the generated tests hold
OpenIntend to, each as one sentence with an identifier and the test file that
exercises it, and the suite SHALL fail when the list and the tests disagree.

#### Scenario: Every listed invariant has a test
- GIVEN the list of invariants
- WHEN the list test reads it
- THEN every identifier names a test file that exists and that mentions the identifier
- CHECK: `npx vitest run tests/invariants/list.test.ts`

#### Scenario: A test for an unlisted invariant
- GIVEN a generated test that names an identifier the list does not hold
- WHEN the list test runs
- THEN it fails and names the identifier
- CHECK: `npx vitest run tests/invariants/list.test.ts`

### Criterion: The intent gate follows what the approval covers
Serves: Gates hold for step sequences nobody wrote by hand
For generated sequences of workflow steps on a `flow: 2` change, the intent gate
SHALL be open exactly when an approval exists that was recorded after every reopen
and after the last edit to `change.yaml`'s `id`, `risk`, `corrects` or `capabilities`
or to a file under `intents/`.

#### Scenario: An edit to something the approval covers
- GIVEN a generated sequence that ends with an edit to an intent file or to the risk after an approval
- WHEN the gates are computed
- THEN the intent gate is closed
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts`

#### Scenario: An edit to something the approval does not cover
- GIVEN a generated sequence in which, after an approval, only the spec, `design.md`, `tasks.md`, `progress.md`, the implementer or a performer is edited
- WHEN the gates are computed
- THEN the intent gate is still open
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts`

#### Scenario: After a reopen
- GIVEN a generated sequence at high risk that holds a reopen decision
- WHEN no approval has been recorded since the reopen
- THEN the intent gate is closed, whatever else happened since
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts`

### Criterion: A later gate is never open while an earlier one is closed
Serves: Gates hold for step sequences nobody wrote by hand
For generated approvals, review decisions, verify runs and hashes, the gates SHALL
satisfy: archive open implies review open, and at high risk review open implies
intent open.

#### Scenario: Generated records, not generated steps
- GIVEN approvals, decisions and runs generated directly, including sequence numbers that tie and hashes that do not match
- WHEN the gates are computed
- THEN no gate is open after a closed one
- CHECK: `npx vitest run tests/invariants/gate-order.test.ts`

#### Scenario: Along a generated sequence of steps
- GIVEN a generated sequence of workflow steps
- WHEN the gates are computed after every step
- THEN the same implication holds at every step
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts`

### Criterion: Archive publishes only what was approved, verified and reviewed
Serves: Nothing unverified is published
For generated sequences, `archive` SHALL succeed only when the intent gate is open,
at high effective risk the latest review accepted exactly the intent and spec as they
then are, and either the latest verify run passed on that intent and spec with no
file edited since, in which case archive runs no check, or the checks pass when
archive runs them on the intent and spec as they then are.

#### Scenario: Archive attempted at every point of a sequence
- GIVEN a generated sequence of workflow steps with an archive attempted at a generated point
- WHEN the reference model says a condition is not met
- THEN archive exits `1`, and when the model says all are met it exits `0`
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

#### Scenario: What is published is what was approved
- GIVEN a sequence whose archive succeeds
- WHEN the canonical `intent.md` and `spec.md` are read
- THEN they equal the merged intent and spec of the change as they were at its last approval and its last passing run
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

#### Scenario: Archive on an earlier run, and on its own
- GIVEN a change accepted on a passing run
- WHEN it is archived with a check that would fail now, and again after an edit to its design
- THEN the first archive succeeds without recording a run, and the second records the run it makes and succeeds or is refused as that run passes or fails
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`
- CHECK: `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run|archive: it runs the checks when the last run failed"`

### Criterion: A refused archive publishes nothing
Serves: Nothing unverified is published
When `archive` exits `1`, the canonical intents and specs, every `capability.yaml`,
the ledger, the archive folder and the change's `change.yaml`, `intents/` and
`specs/` SHALL be byte for byte as they were before it ran.

#### Scenario: Refused before any check ran
- GIVEN a generated sequence whose archive is refused because a gate is closed
- WHEN the project folder is compared before and after
- THEN nothing at all differs
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

#### Scenario: Refused because a check failed
- GIVEN a generated sequence whose archive is refused because a check failed
- WHEN the project folder is compared before and after
- THEN only the change's `verify.yaml` and `fidelity.md` differ
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

### Criterion: The ledger only grows and stored risk never falls
Serves: Nothing unverified is published
Across generated sequences that open and archive more than one change on the same
capability, the ledger text after each step SHALL start with the ledger text before
it, SHALL gain exactly one line per successful archive and none otherwise, and each
capability's stored risk SHALL never be lower than it was unless the archived change
held an approved risk statement for it, which sets it to the stated risk.

#### Scenario: Two changes on one capability at generated risks
- GIVEN a capability archived at a generated risk and a second change on it at another generated risk
- WHEN the second change is archived
- THEN the ledger has gained exactly one line after the first, and the stored risk is the higher of the two
- CHECK: `npx vitest run tests/invariants/ledger-risk.test.ts`

#### Scenario: Steps that are not an archive
- GIVEN any generated step other than a successful archive
- WHEN the ledger is read after it
- THEN it is unchanged
- CHECK: `npx vitest run tests/invariants/ledger-risk.test.ts`

#### Scenario: A second change with a generated risk statement
- GIVEN a capability archived at a generated risk and a second change on it with an approved statement to a generated lower or equal risk
- WHEN the second change is archived
- THEN the stored risk is the stated one, and without the statement it would have been the higher of the two
- CHECK: `npx vitest run tests/invariants/ledger-risk.test.ts`

### Criterion: Parsers never throw
Serves: Parsers survive any text
For generated text, the parsers of intents, old-format intents, specs, deltas and
section deltas SHALL return a value and MUST NOT throw. The ledger reader SHALL return
its entries or refuse the text as a broken project file, and MUST NOT fail otherwise.

#### Scenario: Arbitrary text
- GIVEN generated strings of any characters, including none, control characters, a byte order mark and lone surrogates
- WHEN each parser reads them
- THEN each returns without throwing
- CHECK: `npx vitest run tests/invariants/parsers.test.ts`

#### Scenario: Ledger text
- GIVEN generated ledger lines: JSON objects of every version, other JSON, and lines that are not JSON
- WHEN the ledger reader reads them
- THEN it returns entries, or refuses the text as a broken project file
- CHECK: `npx vitest run tests/invariants/parsers.test.ts`

#### Scenario: Nearly valid files
- GIVEN valid intents, specs and deltas with lines generated to be deleted, doubled, swapped, re-levelled, fenced or given other line endings
- WHEN each parser reads them
- THEN each returns without throwing
- CHECK: `npx vitest run tests/invariants/parsers.test.ts`

### Criterion: Commands that read generated files exit 0, 1 or 2
Serves: Parsers survive any text
In a temporary project whose `change.yaml`, intents, specs, deltas, `verify.yaml`,
`config.yaml` and ledger hold generated or nearly valid text, `validate`, `status`,
`gate`, `show`, `verify`, `archive` and `ledger` SHALL return an exit code of `0`,
`1` or `2` and MUST NOT throw.

#### Scenario: Read-only commands on a damaged project
- GIVEN a temporary project with one or more files replaced by generated text
- WHEN each command runs in process
- THEN it returns a result whose exit code is `0`, `1` or `2`
- CHECK: `npx vitest run tests/invariants/command-exits.test.ts`

### Criterion: A failure reports its seed and its smallest case
Serves: A failure can be replayed and is kept
When a generated case breaks an invariant, the test's failure message SHALL hold the
seed, the smallest failing case as readable steps or text, and the command that
replays it; running with that seed SHALL produce the same failure.

#### Scenario: A deliberately broken rule
- GIVEN the suite's own runner and a toy property that fails for some inputs
- WHEN the runner reports the failure
- THEN the message holds a seed, the smallest failing input and a replay command
- CHECK: `npx vitest run tests/invariants/harness.test.ts`

#### Scenario: Replaying the seed
- GIVEN the seed from that failure
- WHEN the property is run again with it
- THEN the same smallest failing input is reported
- CHECK: `npx vitest run tests/invariants/harness.test.ts`

### Criterion: Failing cases are kept as pinned cases
Serves: A failure can be replayed and is kept
`tests/invariants/pinned.test.ts` SHALL hold, as ordinary example tests, every case a
generated test has found to fail, each named after its invariant, starting with the
tied sequence number case.

#### Scenario: An approval that ties with a reopen
- GIVEN an approval whose sequence number equals that of a reopen decision
- WHEN the gates are computed
- THEN the intent gate is closed
- CHECK: `npx vitest run tests/invariants/pinned.test.ts`

### Criterion: A run reports how much it exercised and fails when that is too little
Serves: A passing run says how much it tried
Every generated test SHALL print one line with its invariant, seed, cases run, cases
skipped and, for sequences, steps run per kind of step, and SHALL fail when fewer
cases ran than asked for, when more than half were skipped, or when a kind of step
or an outcome the invariant is about was never reached.

#### Scenario: A property whose cases are nearly all skipped
- GIVEN the suite's own runner and a toy property whose precondition rejects almost every case
- WHEN it runs
- THEN it fails and says how many cases were skipped
- CHECK: `npx vitest run tests/invariants/harness.test.ts`

#### Scenario: A sequence test that never archives
- GIVEN the suite's own runner and a toy sequence property required to reach an outcome it never reaches
- WHEN it runs
- THEN it fails and names the outcome
- CHECK: `npx vitest run tests/invariants/harness.test.ts`

#### Scenario: The real tests print their line
- GIVEN the sequence tests of the gates
- WHEN they pass
- THEN the output holds a line for each invariant with its seed and counts
- CHECK: `npx vitest run tests/invariants/report.test.ts`

### Criterion: The same seed gives the same cases
Serves: Deterministic and within the time CI has
With a given seed, every generator of the suite SHALL produce the same cases on every
run, and no generated case SHALL depend on the clock or on the order a folder is
listed in.

#### Scenario: Generating twice
- GIVEN each generator of the suite and a fixed seed
- WHEN cases are generated twice
- THEN both lists are equal
- CHECK: `npx vitest run tests/invariants/determinism.test.ts`

#### Scenario: A sequence replayed under another clock
- GIVEN a generated sequence of workflow steps
- WHEN it is run twice with clocks that start at different times
- THEN the gates and exit codes after every step are the same
- CHECK: `npx vitest run tests/invariants/determinism.test.ts`

## Constraint Checks

### Constraint: Tests only
- CHECK: `npx vitest run tests/invariant-tests-scope.test.ts -t "nothing outside the tests uses the invariant tests"`
- BASELINE: nothing under src/, bin/ or scripts/ has used the invariant tests since generated-invariant-tests wrote them

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`

### Constraint: The model is not a copy of the code
- CHECK: `npx vitest run tests/invariants/model-independence.test.ts`

### Constraint: Approvals in tests stay labelled
- CHECK: `npx vitest run tests/invariants/labelled.test.ts`

### Constraint: Deterministic and within the time CI has
- CHECK: `node tests/invariants/support/budget.mjs`

## Assumptions

### Assumption: What a refused archive leaves alone
The intent says a refused archive "leaves the project's files as they were". The
README says an archive refused because a check failed has recorded that run in
`verify.yaml` and `fidelity.md`, and the constraint Tests only forbids changing that.
The outcome's purpose is that nothing unverified is published, so "the project's
files" is read as what is published or approved: canonical intents and specs,
`capability.yaml`, the ledger, the archive folder and the change's `change.yaml`,
`intents/` and `specs/`. The run record is checked to be the only other difference.

### Assumption: One check per test file
A check that names a test with `-t` exits `0` when the name matches nothing, which is
the weakness the README describes. Every check here runs a whole file, and vitest
fails a file that holds no test, so a check cannot pass by running nothing. Scenarios
that share a file share its check.

### Assumption: A fresh seed on every run
The intent wants sequences nobody thought of, so each run draws a new seed and prints
it; `INVARIANT_SEED` replays one. A fixed seed would make CI repeat the same cases
for ever. The cost is that a pull request can fail on a defect it did not introduce;
the failure is then pinned and reported, not retried until it passes.

### Assumption: The list lives beside the tests
"In one place" is read as one file, `tests/invariants/INVARIANTS.md`, with a pointer
from the development notes (`docs/development.md`, linked from the README). The
documentation's other pages describe the product to its users and are not the place
for a list of test rules.

### Assumption: Commands run in process
The tests call the `run<Name>` functions and the internal gate functions, not the
built binary, so that thousands of steps fit in the time budget. `src/cli.ts` only
maps a `CommandResult` to output and an exit code and is covered by the existing
tests of the binary.

### Assumption: The ledger reader may refuse
"Parsers never throw" is the project's convention for the parsers of intents, specs
and deltas. The ledger reader is not one of them: it refuses a line that is not a
JSON object as a broken project file, which the commands turn into exit `2`. The
outcome's purpose is that no text makes a command fail in an uncontrolled way, so the
reader is held to "entries or that refusal, nothing else".

### Assumption: Interactive commands are outside the sequences
`approve` and `review` need a terminal. In a sequence, an approval or a review
decision is recorded through `approveIntentAs` and `decideAs` as `test:reviewer`;
the prompts themselves keep their existing example tests.

### Assumption: What "not a copy" can be checked for
A command can check that the reference model imports nothing from `src/` and reads no
gate reason strings. Whether it states outcomes instead of re-deriving the rule order
is a judgement for the pull request's reviewer; `INVARIANTS.md` gives each model rule
beside the README sentence it comes from so that judgement can be made.

### Assumption: Two minutes is measured on the suite alone
`budget.mjs` runs `tests/invariants` once and fails when it takes more than 120
seconds, with the default number of cases. `INVARIANT_RUNS` raises the number for a
longer local run and is not subject to the budget.

### Assumption: The library is fast-check, used without its vitest plug-in
The intent allows one development dependency and names none. `fast-check` generates
cases, command sequences and smallest failing cases and is maintained; its vitest
plug-in would be a second dependency and is not needed.

### Assumption: The model's checked state is the files a sequence edits
The generated sequences edit only files of the change itself. The reference model
therefore counts an edit to `design.md`, `tasks.md` or `progress.md`, with the intent
and the spec, as what makes a run a run of other files. Files outside the change are
covered by the tests of `check-reuse`, not by the generated sequences.
