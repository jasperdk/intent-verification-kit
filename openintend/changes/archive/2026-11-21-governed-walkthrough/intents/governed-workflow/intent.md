# Governed workflow

## Intent

Passing tests do not show that a change serves its purpose. A person has to look at
the result, and when it misses the goal they need a way to say so that changes what
happens next. This capability gives OpenIntend the Red path through a change:
recorded human approvals that gates check, a fidelity review in which a person
decides what happens to the work, and an archive that publishes only what was
reviewed.

It succeeds when a person can reject an implementation that passes its tests,
correct the intent, and afterwards see who approved what, what was reviewed at each
attempt, and why the final result was accepted. A small shift-handover application
demonstrates the whole loop.

## Domain Context

- **Step:** one of `intent`, `design`, `tasks`, `fidelity`, `archive`. Implementation
  sits between `tasks` and `fidelity` and has no gate.
- **Approval:** a record in `change.yaml` of a step, a non-empty reviewer name, a time
  and a digest.
- **Digest:** a hash of what the reviewer saw. Each step's digest includes the digest
  of the step before it, so a change upstream makes every later approval stale.
  The `intent` digest covers the change ID, its risk and every intent file in the
  change. The `archive` digest also covers the canonical base.
- **Current approval:** an approval whose digest equals the digest computed now, and
  which was recorded after the latest decision to reopen intent.
- **Canonical base:** the intent files in `openintend/intents/` that the change would
  create or replace, as they are now.
- **Implementation reference:** a non-empty pointer to the reviewed implementation,
  such as a commit, written in `fidelity.md`.
- **Review:** a person's fidelity scores, notes and decision on one implementation.
- **Decision:** `accept`, `accept-deviation`, `correct` or `reopen`.
- **Revision:** a numbered snapshot under `reviews/` of the intent, design, tasks and
  fidelity report as they were when a review was recorded.
- **Ledger event:** one versioned line in `ledger.jsonl` per archived change. The line
  written by hand for the first change has no version and is a legacy row.
- **Capability risk:** the risk class a canonical capability is validated at, stored
  beside its intent in `capability.yaml`.
- **Performer:** who carried out a step, recorded as `human` or `agent:<name>`.

## Success Criteria

### Criterion: A Red gate needs a current approval
`gate <change> <step>` SHALL exit `0` only when a current approval exists for that
step, and otherwise SHALL exit `1` and name the step and the reason.

#### Scenario: Unapproved draft
- GIVEN a change with no approvals
- WHEN `gate` is run for `intent`
- THEN it exits `1` and says the intent step has no approval

#### Scenario: Edited after approval
- GIVEN an approved design
- WHEN `design.md` is edited and `gate` is run for `design`
- THEN it exits `1` and says the approval is stale

### Criterion: Approval is a person's act
`approve <change> <step>` SHALL require an interactive terminal, a non-empty reviewer
name and a typed confirmation, and the shipped CLI SHALL offer no flag, environment
variable or input file that records an approval without them.

#### Scenario: No terminal
- GIVEN a change awaiting intent approval
- WHEN `approve` is run with its input not attached to a terminal
- THEN it exits `2`, explains why, and `change.yaml` is unchanged

#### Scenario: Blank reviewer
- GIVEN an interactive `approve`
- WHEN the reviewer name is empty or only spaces
- THEN no approval is recorded

#### Scenario: Approving out of order
- GIVEN a change whose intent is not approved
- WHEN `approve` is run for `design`
- THEN it refuses and names the step that must be approved first

### Criterion: Upstream changes close downstream gates
Each approval SHALL be bound to the steps before it, so that changing an earlier
artefact, the change's risk or its ID makes every later approval stale.

#### Scenario: Intent revised after everything was approved
- GIVEN current approvals for intent, design and tasks
- WHEN an intent file in the change is edited
- THEN `gate` exits `1` for intent, design and tasks

#### Scenario: Risk raised
- GIVEN an approved intent at risk `standard`
- WHEN the change's risk is set to `high`
- THEN `gate` exits `1` for `intent`

### Criterion: Task progress leaves approvals intact
Progress on tasks SHALL be recorded outside the approved task text.

#### Scenario: A task is completed
- GIVEN approved tasks
- WHEN a task is marked done in `progress.md`
- THEN `gate` for `tasks` still exits `0`

### Criterion: The fidelity report follows the intent
`fidelity <change>` SHALL write a report with one row for each criterion, scenario,
constraint and ethical consideration in the change's intent, keep the status and
evidence already entered for rows that still exist, and compute completeness and
correctness from the rows.

#### Scenario: Report for a change with scenarios
- GIVEN an intent with two criteria, three scenarios and one constraint
- WHEN `fidelity` is run
- THEN the report has those rows, and completeness and correctness are percentages

#### Scenario: No scenarios
- GIVEN a low-risk intent with no scenarios
- WHEN `fidelity` is run
- THEN correctness and overall are shown as not applicable and stored as `null`

#### Scenario: Intent gains a criterion
- GIVEN a report with evidence entered
- WHEN a criterion is added to the intent and `fidelity` is run again
- THEN existing evidence is kept and the new row is shown as not addressed

### Criterion: A person decides what happens to the work
`fidelity <change> --review` SHALL require an interactive terminal and an
implementation reference, SHALL collect consistency and alignment scores from 0 to
100 each with a non-empty note, and SHALL record exactly one decision.

#### Scenario: Accept
- GIVEN a report with all rows addressed
- WHEN the reviewer enters scores, notes and `accept`
- THEN the review is recorded and the fidelity step can be approved

#### Scenario: Missing note
- GIVEN an interactive review
- WHEN a score is entered with an empty note
- THEN the review is not recorded

#### Scenario: No terminal
- GIVEN a prepared report
- WHEN `fidelity --review` is run without a terminal
- THEN it exits `2` and records nothing

### Criterion: Reopening intent sends the change back
A `reopen` decision SHALL require a reason, SHALL make the intent approval and every
later approval no longer current, and SHALL keep archive closed until a new review
accepts the work.

#### Scenario: Passing tests miss the goal
- GIVEN an implementation whose scenarios all pass
- WHEN the reviewer decides `reopen` with a reason
- THEN `gate` exits `1` for `intent` even though no file has changed yet, and
  `archive` refuses

### Criterion: A correction keeps the approved intent
A `correct` decision SHALL require a reason, SHALL leave intent, design and tasks
approvals current, and SHALL keep archive closed until a review of a different
implementation reference accepts the work.

#### Scenario: Implementation fixed
- GIVEN a `correct` decision
- WHEN the implementation reference is unchanged and a new review is attempted
- THEN the review is refused until the reference changes

### Criterion: An accepted deviation stays visible
An `accept-deviation` decision SHALL require a reason and SHALL be recorded in the
ledger event.

#### Scenario: Deviation accepted
- GIVEN a report with one unmet row
- WHEN the reviewer decides `accept-deviation` with a reason and the change is archived
- THEN the ledger event's decision is `accept-deviation` and the reason is in the
  archived review

### Criterion: Every review is kept
Each recorded review SHALL be preserved as a numbered revision containing the intent,
design, tasks and report as reviewed, the scores, notes, decision and reviewer.

#### Scenario: Two reviews
- GIVEN a change reviewed once with `reopen` and once with `accept`
- WHEN the change is archived
- THEN the archive contains both revisions, and the first shows the original intent

### Criterion: Archive checks before it writes
`archive <change>` SHALL verify every step's current approval, a final decision of
`accept` or `accept-deviation`, the canonical base, and that each intent file
validates at the risk it will be stored with, and on any failure SHALL exit `1` and
leave the change folder, the canonical intents and the ledger exactly as they were.

#### Scenario: Missing archive approval
- GIVEN an accepted change with no archive approval
- WHEN `archive` is run
- THEN it exits `1` and nothing is written

#### Scenario: Last decision was not an acceptance
- GIVEN a change whose latest review decided `correct`
- WHEN `archive` is run
- THEN it exits `1` and nothing is written

#### Scenario: Stale base
- GIVEN an approved archive for a change that replaces an existing capability
- WHEN that capability's canonical intent is edited and `archive` is run
- THEN it exits `1`, says the base changed, and nothing is written

### Criterion: Archive publishes the reviewed result once
A successful `archive` SHALL write each capability's intent and capability risk to
the source of truth, move the change folder with its revisions into the archive, and
append exactly one ledger event last. Archiving a change ID that already has a ledger
event SHALL exit `0` and write nothing.

#### Scenario: A new capability
- GIVEN a fully approved, accepted change with one new capability
- WHEN `archive` is run
- THEN the capability's `intent.md` and `capability.yaml` exist, the change is in the
  archive folder and the ledger has one new event with the change's ID

#### Scenario: Archive run twice
- GIVEN an archived change
- WHEN `archive` is run again with the same ID
- THEN it exits `0`, says the change is already archived and the ledger is unchanged

#### Scenario: Replacing an existing capability
- GIVEN a change holding a complete new text for an existing capability
- WHEN it is archived
- THEN the canonical intent equals the change's text

### Criterion: The ledger keeps its history
Ledger events SHALL carry a version, the change ID, date, risk, the performer of each
step, the four scores, the overall, the final decision and the number of revisions,
and existing lines SHALL never be rewritten.

#### Scenario: The first change's row
- GIVEN the ledger line written by hand for `intent-format-and-validate`
- WHEN a new change is archived
- THEN that line is byte-for-byte unchanged and is read as a legacy row

#### Scenario: Unscored change
- GIVEN an accepted low-risk change with no scenarios
- WHEN it is archived
- THEN its event has `null` for correctness and overall

### Criterion: The walkthrough shows a person changing the outcome
The repository SHALL contain a runnable shift-handover example whose README takes a
person through approving an intent, seeing a passing implementation miss the goal,
reopening intent, reviewing the correction and archiving it.

#### Scenario: First implementation
- GIVEN tasks "Restock gloves" (open) and "Count stock" (done) and an intent requiring
  the handover to list task titles
- WHEN the first implementation is run
- THEN its output contains both titles and its scenario passes

#### Scenario: After the intent is revised
- GIVEN the revised intent requiring only outstanding tasks
- WHEN the corrected implementation is run
- THEN its output contains "Restock gloves" and not "Count stock"

#### Scenario: Finished walkthrough
- GIVEN the walkthrough completed in a fresh folder
- WHEN its archive is inspected
- THEN there are two revisions, one ledger event, and `openintend validate` exits `0`

## Validation

- Unit tests for digests, approval currency, report generation, score calculation and
  each archive refusal.
- Acceptance tests run the built binary in temporary projects for `gate`, `fidelity`,
  `archive` and `validate`. They also run `approve` and `fidelity --review` without a
  terminal and expect exit `2`.
- Approvals and reviews needed to set up a test are written by the test through the
  project's internal functions, never through the CLI, and name a reviewer that
  starts with `test:`. The interactive prompts are tested with injected input and
  output streams. The interactive commands in a real terminal are exercised by the
  person running the walkthrough.
- Every archive refusal is checked by comparing the project folder before and after.
- Edge cases: a change ID that does not exist; an intent file deleted after approval;
  a `change.yaml` that cannot be parsed; scores outside 0 to 100; a review with no
  implementation reference; archiving a change that replaces one capability and adds
  another.

## Constraints

### Constraint: Plain files and existing dependencies
State lives in the change folder, the canonical intents and the ledger. No new runtime
dependency is added.

### Constraint: No approval bypass in the product
Nothing shipped in the package records an approval or a review without an interactive
terminal. Test helpers that do so live under `tests/` and are not published.

### Constraint: Complete files only
A change holds complete intent files. Archive creates or wholly replaces a
capability. Item-level deltas belong to a later change.

### Constraint: Not safe against interruption or concurrent use
This capability does not lock the project and does not recover from a process killed
during archive. The README says so and says what to check by hand if it happens.

### Constraint: Risk is declared, not derived
The change's risk is the value in `change.yaml`. Raising risk automatically from the
paths a change touches (`force_high`) is not implemented here.

### Constraint: All dials are Red
Gates treat every step as Red. Amber, Green, per-agent dials and the evidence reader
that would justify moving them belong to the dial-move change.

### Constraint: Example data stays separate
The handover example runs in its own folder with its own configuration and ledger.
Nothing from it is written to OpenIntend's own ledger.

### Constraint: Runtime
Node 26 or later.

## Ethical Considerations

Approvals record a person's name, because accountability is their purpose. Ledger
events record only `human` or `agent:<name>`, so the ledger cannot be read as a
record of an individual's performance.

The gates check the CLI's own transitions. Anyone who can write to the repository,
including an agent with shell access, can edit `change.yaml` or call internal
functions directly. The documentation says this plainly and does not describe an
approval as proof that a person acted.

Alignment and the review decision are entered by a person. An agent may prepare the
report and its evidence; it does not score alignment or choose the decision. The
walkthrough's reviews are entered by the person running it, and test reviewers are
labelled as such so that they cannot be mistaken for real decisions.

Because low-risk changes without scenarios are unscored, they produce no evidence
towards autonomy. Work at the lowest risk therefore stays under full review until a
later change decides how such work can earn trust. This is a known cost, not an
oversight.
