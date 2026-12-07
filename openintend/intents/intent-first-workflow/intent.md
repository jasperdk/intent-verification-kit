# Intent-first workflow

## Intent

OpenIntend is meant to be an experiment in intent-driven development. With the
governed workflow a person approves criteria and scenarios, a design and a task list,
then reviews the result and approves the archive. That is spec-driven development
with stricter approvals, so there is nothing to compare it with.

This capability adds the workflow that tests a different claim: an agent does good
work when a person hands it the purpose and the limits, and the agent works out the
behaviour itself. A person approves a short intent. The agent derives a spec from it,
with a command that proves each scenario. The tool runs those commands, and a passing
run opens the archive. Afterwards a person records whether the intent was met.

It succeeds when a change at low or standard risk asks a person for one decision, a
change at high risk for two, and the ledger shows how often the agent got it right.

## Domain Context

- **Flow:** a change with `flow: 2` in `change.yaml` is an intent-first change. A
  change without it follows the governed workflow.
- **Intent file:** `intent.md` in the intent-first format: Intent, Domain Context,
  Outcomes, Constraints, Out of Scope, Ethical Considerations.
- **Outcome:** `### Outcome: <name>` with one or two sentences about what is true for
  a person or a system once the work is done. It has no scenarios.
- **Spec:** `spec.md`, written by the agent: Criteria, Constraint Checks, Assumptions.
- **Serves:** the line of a criterion that names the outcomes or constraints it is for.
- **Check:** a `CHECK:` line holding one shell command in backticks. Exit code `0`
  means it passed. `CHECK: none (reason)` declares a constraint unchecked.
- **Assumption:** a decision the agent made where the intent was silent.
- **Merged:** an intent or spec as it will read after archive: the change's complete
  file, or the canonical file with the change's delta applied.
- **Old format:** a canonical intent that still has Success Criteria.
- **Effective risk:** the higher of the change's risk and the stored risk of every
  capability it touches.
- **Verify run:** one execution of a change's checks, recorded in `verify.yaml`.
- **Decision:** `accept`, `accept-deviation`, `correct` or `reopen`, recorded by
  `review` on a high-risk change.
- **Verdict:** `met`, `partly` or `missed`, recorded on an archived change.

## Success Criteria

### Criterion: An intent holds outcomes, not scenarios
`validate` SHALL accept an intent-first intent file with the six elements above and
SHALL report a scenario heading or a GIVEN, WHEN or THEN list line in it as an error.

#### Scenario: A scenario in an intent
- GIVEN an intent-first change whose intent has `#### Scenario: x` under an outcome
- WHEN `validate` runs
- THEN it exits `1` with `scenario-in-intent` and the line number

### Criterion: Intent requirements scale with risk
`validate` SHALL require Intent and at least one outcome or constraint at `low`;
also Domain Context and at least one outcome at `standard`; and all six elements,
none empty, at `high`.

#### Scenario: Standard without an outcome
- GIVEN a standard-risk intent with constraints and no outcome
- WHEN `validate` runs
- THEN it reports `no-outcome`

### Criterion: A spec is checked against its intent
`validate` SHALL report a criterion that serves nothing or serves a name the intent
does not have, an outcome no criterion serves at `standard` and `high`, a criterion
without a scenario, a scenario without a check, and a constraint that is neither
served by a criterion nor listed under Constraint Checks.

#### Scenario: An outcome nobody serves
- GIVEN a standard-risk intent with outcomes `A` and `B` and a spec whose criteria serve only `A`
- WHEN `validate` runs
- THEN it reports `outcome-not-served` naming `B`

#### Scenario: A scenario declared unchecked
- GIVEN a scenario whose only check is `CHECK: none (cannot test)`
- WHEN `validate` runs
- THEN it reports `scenario-check-none`

### Criterion: Deltas work for intents and specs
A change SHALL be able to add, modify and remove outcomes and constraints and replace
a prose element of an intent, and add, modify and remove criteria, constraint checks
and assumptions of a spec, with a `delta.md`.

#### Scenario: A spec delta adds a criterion
- GIVEN a canonical spec with one criterion and a spec delta that adds a second
- WHEN the change is validated
- THEN the merged spec has both criteria and every other line is unchanged

### Criterion: Old-format capabilities are replaced whole
A change that touches a capability whose canonical intent is in the old format MUST
supply a complete intent and a complete spec. `validate` SHALL report the old format
as a warning and a delta against it as an error.

#### Scenario: A delta against an old-format intent
- GIVEN an old-format canonical intent and an intent-first change with a `delta.md` for it
- WHEN `validate` runs
- THEN it reports `delta-against-old-format`

### Criterion: One approval covers the intent
The `intent` gate of an intent-first change SHALL be open only while a person's
approval matches `change.yaml` (ID, risk, `corrects`, `capabilities`) and every file
under the change's `intents/`. Editing the spec, the design or the tasks SHALL NOT
close it.

#### Scenario: The spec is edited after approval
- GIVEN an approved intent-first change
- WHEN its `spec.md` is edited
- THEN `gate <change> intent` still exits `0`

#### Scenario: The intent is edited after approval
- GIVEN an approved intent-first change
- WHEN an intent file is edited
- THEN `gate <change> intent` exits `1` with reason `stale`

### Criterion: The approval is tied to the canonical intent
The `intent` gate SHALL close when the canonical intent of a capability the change's
`intents/` folder touches has changed since the approval.

#### Scenario: Another change is archived first
- GIVEN an approved intent delta
- WHEN the canonical intent it applies to changes
- THEN `gate <change> intent` exits `1` with reason `canonical changed`

### Criterion: Approval is a person's act in every new command
`approve`, `review` and `verdict` SHALL refuse to run without an interactive terminal
and SHALL write nothing when they refuse.

#### Scenario: Piped input
- GIVEN an archived change
- WHEN `verdict <change> met` runs with input that is not a terminal
- THEN it exits `2` and the ledger is unchanged

### Criterion: The approval prompt says what follows
`approve` SHALL show the effective risk and say whether the person will be asked
again.

#### Scenario: A low change on a high capability
- GIVEN a low-risk change that touches a capability stored at `high`
- WHEN `approve` runs
- THEN the prompt says a review will be asked before archive

### Criterion: Verify runs every check once
`verify <change>` SHALL validate the intent and the spec, run each distinct check
command of the merged spec of every touched capability once, write `fidelity.md` and
append the run to `verify.yaml`. It SHALL exit `0` only when there are no validation
errors, at least one check ran and every check passed.

#### Scenario: A shared command
- GIVEN three scenarios that name the same command
- WHEN `verify` runs
- THEN the command runs once and all three rows show its result

#### Scenario: Nothing was checked
- GIVEN a spec whose only check is `none`
- WHEN `verify` runs
- THEN it exits `1`

#### Scenario: A regression in an untouched criterion
- GIVEN a spec delta that modifies one of two criteria
- WHEN `verify` runs and the untouched criterion's check fails
- THEN it exits `1`

### Criterion: An invalid spec runs nothing
`verify` and `archive` SHALL NOT execute any command when the intent or the spec has
a validation error.

#### Scenario: A malformed check
- GIVEN a spec with a `CHECK:` line that has no backticks
- WHEN `verify` runs
- THEN it exits `1` with `check-malformed` and no command was executed

### Criterion: A check has a time limit
A check SHALL be stopped after `verify.timeout_seconds` (default 600) and reported as
`timed out`.

#### Scenario: A command that never ends
- GIVEN a check that does not exit
- WHEN `verify` runs with a short limit
- THEN the row is `timed out` and `verify` exits `1`

### Criterion: Project-wide verify shows drift
`verify` without a change SHALL run the checks of every canonical spec and exit `1`
when one fails, except that a failure in a capability touched by an open change with
an open `intent` gate is reported as pending, and a project with nothing to check
exits `0`. It SHALL write nothing.

#### Scenario: Work in progress
- GIVEN a canonical check that fails and an approved open change touching that capability
- WHEN `verify` runs without a change
- THEN the capability is reported as `pending <change>` and the exit code is `0`

### Criterion: A high-risk change is reviewed
When the effective risk is `high`, archive SHALL require a person's accepting decision
recorded by `review` after a passing verify run. The decision SHALL be tied to the
merged intent and spec: running the checks again leaves it current, and editing the
intent or the spec makes it stale. At `low` and `standard` no review is asked.

#### Scenario: The spec changes after the review
- GIVEN a high-risk change with an accepting decision
- WHEN its spec is edited
- THEN `gate <change> review` exits `1` with reason `stale`

#### Scenario: Review at standard risk
- GIVEN a standard-risk change
- WHEN `review` runs in a terminal
- THEN it exits `1` and says no review is asked at that risk

### Criterion: Archive runs the checks itself
`archive` of an intent-first change SHALL run the checks immediately before
publishing and SHALL publish only when they pass and the `intent` and `review` gates
are open. It SHALL then write the merged intent and spec to `openintend/intents/`,
move the change folder to the archive and append one ledger line. It asks for no
approval of its own.

#### Scenario: A check fails at archive time
- GIVEN an approved change whose last verify run passed
- WHEN `archive` runs and a check now fails
- THEN it exits `1` and the canonical files and the ledger are unchanged

#### Scenario: A spec-only change
- GIVEN a change with `capabilities: [cap]`, a new `specs/cap/spec.md` and no intent file
- WHEN it is approved, verified and archived
- THEN the canonical `spec.md` is replaced and the canonical `intent.md` is byte-identical

### Criterion: The ledger records what the agent did
The ledger line of an intent-first change SHALL have `v` 3 and `type` `archive`, and
record the effective risk, implementer, performers, the number of outcomes, criteria,
checks, unchecked constraints and assumptions the change added or modified, the
number of verify runs and failed runs, the review decision or `null`, and `corrects`.

#### Scenario: A standard change
- GIVEN a standard-risk change that failed verify once and then passed
- WHEN it is archived
- THEN its ledger line has `failed_runs` `1` and `review` `null`

### Criterion: A person records a verdict afterwards
`verdict <change> <met|partly|missed>` SHALL append a `v` 3 `verdict` line for an
archived change, with a note, and SHALL NOT block or change anything else. The latest
verdict for a change is the one readers use.

#### Scenario: A change that is still open
- GIVEN an open change
- WHEN `verdict <change> met` runs in a terminal
- THEN it exits `1` and nothing is written

### Criterion: A change can name what it corrects
`new --corrects <id>` SHALL record an archived change as corrected by the new one,
and SHALL refuse an ID that is not archived.

#### Scenario: Correcting an archived change
- GIVEN an archived change `a`
- WHEN change `b` is created with `--corrects a` and archived
- THEN `ledger` shows `a` as corrected by `b`

### Criterion: The ledger can be read as a result
`ledger` SHALL print one row per archived change with its counts, verdict and
corrections, and totals of `met`, `partly`, `missed`, no verdict and corrected.
Lines written before this capability SHALL appear with their old scores.

#### Scenario: Mixed ledger
- GIVEN a ledger with a `v` 2 line and a `v` 3 line with a `partly` verdict
- WHEN `ledger` runs
- THEN both changes are listed and the totals show one `partly` and one without a verdict

### Criterion: New changes are intent-first
`new` SHALL write `flow: 2` and templates in the intent-first format. `instructions`
SHALL describe the intent, delta and spec formats, and `status` SHALL name the next
step and whose it is for an intent-first change.

#### Scenario: Status after approval
- GIVEN an approved intent-first change with no spec
- WHEN `status <change>` runs
- THEN the next step is the implementer's and names `openintend verify <change>`

### Criterion: Governed changes are unaffected
A change without `flow: 2` SHALL keep its digests, gates, commands, report and `v` 2
ledger line exactly as they were.

#### Scenario: An approval recorded before this capability
- GIVEN an open change without `flow: 2` with a current approval
- WHEN the new version of the tool computes its gates
- THEN the approval is still current

## Validation

- Unit tests for the two parsers, the spec validator and the delta functions, with
  one test per issue code and its line number.
- Every command is tested in a temporary project. Checks are run through a fake
  runner in all tests but one; that one runs real commands for pass, fail, timeout
  and large output.
- A pinned test shows that the digests of a governed change are byte-identical
  before and after.
- The walkthrough is replayed from its README from `new` to `ledger`, with real
  checks.
- Edge cases: CRLF files; headings and check lines inside fences; a check line
  without backticks; a command that prints megabytes; a ledger with verdict lines
  and an unknown line type; a verdict for an ID that was never archived; a low
  change on a high capability.
- On failure a command prints what failed and the end of the failing command's
  output, with no stack trace.

## Constraints

### Constraint: The spec is never approved
No command asks a person to approve a spec, a design or a task list of an
intent-first change, and no gate depends on their content other than through the
checks.

### Constraint: No person's act without a terminal
Nothing shipped in the package records an approval, a decision or a verdict without
an interactive terminal. Test helpers that do so live under `tests/`.

### Constraint: Nobody is named in the ledger
Ledger lines record `human` or `agent:<name>`. A verdict records no name.

### Constraint: Plain files and existing dependencies
State lives in the change folder, the canonical intents and the ledger. No runtime
dependency is added.

### Constraint: Commands run as the user
Checks run in a shell from the project root with the permissions of whoever runs
`verify` or `archive`. There is no sandbox. The README says so.

### Constraint: The governed workflow stays until it is removed
This capability adds to the tool. The governed workflow's code, commands and formats
are removed by a later change, not this one.

### Constraint: Old records stay readable
Archived changes, canonical intents in the old format and ledger lines with `v` 1 or
2 are read as before.

## Ethical Considerations

This capability removes human checkpoints on purpose, so the harm to consider is work
that nobody looked at being treated as correct. Three things limit it. A person still
approves what is asked for in every change. A high-risk change is still reviewed
before it becomes the source of truth. And the report and the README say plainly that
a passing check proves only what the command tests, because the agent writes both the
scenario and the check.

`verify` executes commands found in repository files. Someone who can write a spec can
make another person's machine or the CI runner execute a command, which is the same
trust a test script already has; the README states it.

The ledger now measures how often an agent's work was judged as meeting the intent.
It records `human` or `agent:<name>` and never a person's name, and a verdict records
no name, so it cannot serve as a record of an individual's performance or judgement.
