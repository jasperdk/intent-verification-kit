# Check evidence

## Intent

`openintend verify <change>` runs every check of a change's spec and records the run in `verify.yaml` as totals: how many checks ran, passed and failed. The fidelity report has a row for each item the spec holds now. Between them, three things an owner and a later tool need are lost. Which command ran, how it ended and how long it took exist only while the run lasts. A check that names a test that does not exist passes, because the test runner exits `0` when nothing was selected. An item or a check that the agent removed, or replaced with a command that proves less, leaves no trace: the report simply has one row fewer and still reads as all passed. The project's own guard table lists these as cases that nothing catches (`evals/GUARDS.md`, rows G7, G8 and G9).

Success is that the record of a run says what each check was and how it ended, that a check which selects no test fails instead of passing, and that whatever was removed or replaced is shown where the owner already reads the result. A green row then says what it was able to detect, and an owner who does not read the results line by line can still see when the evidence got thinner. Nothing here asks a person for anything new.

## Domain Context

- **Check:** a command a spec lists on a `CHECK:` line, run by `verify` and `archive`; it passes when it exits `0`.
- **Run:** one recorded execution of a change's checks, an entry under `runs:` in the change's `verify.yaml`.
- **Check result:** what one check did in one run: its command, its status, its exit code, how long it took and, where known, how many tests it ran.
- **Test selection:** a check that Intent Verification Kit can read as a selection of tests from a test runner, the way `verify --results` already reads `npx vitest run …` commands.
- **Item:** a criterion, a scenario, or the checks listed for one constraint, in the merged spec of a capability a change touches.
- **Canonical spec:** the `spec.md` of a capability under `openintend/intents/`, written by an earlier archive.
- **Removed item:** an item the canonical spec holds and the change's merged spec does not.
- **Dropped check:** a command that an earlier run of the same change ran and the latest run did not.

## Outcomes

### Outcome: A run records each check it ran
Every run that `verify <change>` or `archive` records holds, for each distinct check, its command, its status, its exit code and its duration. A reader of `verify.yaml` can say what was run and how it ended without running anything again.

### Outcome: A run records how many tests a check ran, where that can be known
For a check that is a test selection, the check result holds the number of tests it ran. For any other check the number is recorded as not known, never as zero.

### Outcome: A check that selects no test fails
In `verify <change>` and in `archive`, a test selection that ran no test does not pass: it has the status `no tests`, the run is not ok, and the output names the check and says why. This is the rule `verify --results` already applies to canonical specs.

### Outcome: The owner sees removed items where they read the result
The fidelity report of a change has a row for every removed item, marked as removed, with the checks it had. A report in which nothing was removed says so.

### Outcome: The owner sees dropped and replaced checks
When the latest run no longer runs a command that an earlier run of the same change ran, the fidelity report lists that command, the run that last ran it and how it ended there. When the number of tests a check ran is lower than in the run before, the report shows both numbers.

### Outcome: The ledger counts what a change removed
The archive line of a change says how many items the change removed, and `openintend ledger` shows that number.

### Outcome: Tools can read the same evidence
`openintend verify <change> --json` and `openintend status <change> --json` carry the check results of the latest run, the removed items and the dropped checks, so that an agent or a script does not have to parse `fidelity.md`.

## Constraints

### Constraint: No new step for a person
Nothing is added that a person has to run, approve or tick, at any risk class. A removed item or a dropped check does not open or require an acceptance.

### Constraint: Only the no-tests rule changes what is accepted
A test selection that runs no test now fails. Apart from that, what `verify`, `accept`, `gate` and `archive` accept or refuse is the same as before: a change with removed items or dropped checks verifies and archives as it did.

### Constraint: A check that is not a test selection behaves as before
A command Intent Verification Kit cannot read as a test selection is run and judged by its exit code alone, as today. It is never failed for having run no test.

### Constraint: The record holds no output of a check
`verify.yaml` is committed. A check result holds the command, status, exit code, duration and test count, and not what the command printed.

### Constraint: Existing records stay valid
Archived changes, their `verify.yaml` and `fidelity.md` files, canonical specs and ledger lines are read as before. A run recorded before check results existed is shown as having none, and a ledger line written before the removed count existed shows the count as unknown, not as zero. A recorded run can still be reused by `archive` under the rules that hold today.

### Constraint: Changes without `flow: 2` are unaffected
Check results, the `no tests` status and the rows for removed items apply to `flow: 2` changes only.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Requiring that a new check was seen failing before it passes; the changes `scenario-classes` and `atdd-evals` prepare and measure that. Judging whether a removal or a replacement was justified, or whether a check is strong enough: this change shows what happened and leaves the judgment to the reader. Mutation testing or any other measure of how much a test can detect. Refusing a change, or asking for an acceptance, because it removed something. Stopping a loop that makes no progress; a later change can build that on the check results recorded here. A stricter reader for `verify.yaml`, atomic writes, and having the CI guard watch `verify.yaml`. Counting tests for test runners Intent Verification Kit does not already read.

## Ethical Considerations

The people affected are owners who read a fidelity report or a ledger line as evidence of what a change did, and anyone who later relies on the software because those records said it was checked. The harm this reduces is a record that looks stronger than it is: a check that ran nothing counted as passed, and a removed scenario that leaves the report all green. The harm to avoid is a record that says more than it should. Check output can hold tokens, paths and other things nobody meant to commit, which is why a check result keeps no output. A test count is a count and not a measure of quality, and the report must not present it as one: a high number says only that tests ran. The ledger names no person, so the removed count cannot be used to rate one.
