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

A person makes three decisions about a change: whether the plan is right, whether the
result serves its purpose, and whether it should become the source of truth. The
commands ask for those three decisions and no more. Review that is tiresome gets
skipped or rubber-stamped, so each extra prompt is a cost to the thing it protects.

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
- **Changed item:** a criterion, scenario, constraint or ethical element that a change
  adds or whose text differs from the canonical base. For a new capability, every
  item.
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
- **Plan:** the intent, design and tasks of a change, taken together.
- **Confirmation:** the reviewer's explicit yes. Typing `y` for most approvals; typing
  the change ID for the archive of a high-risk change.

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
`approve` SHALL require an interactive terminal, a non-empty reviewer name and a
confirmation, and the shipped CLI SHALL offer no flag, environment variable or input
file that records an approval without them.

#### Scenario: No terminal
- GIVEN a change awaiting intent approval
- WHEN `approve` is run with its input not attached to a terminal
- THEN it exits `2`, explains why, and `change.yaml` is unchanged

#### Scenario: Blank reviewer
- GIVEN an interactive `approve` in a repository with no git user name
- WHEN the reviewer name is left empty or only spaces at every attempt
- THEN no approval is recorded

#### Scenario: Confirmation declined
- GIVEN an interactive `approve`
- WHEN the reviewer answers the confirmation with anything other than yes
- THEN no approval is recorded and the command says so

#### Scenario: Archiving a high-risk change
- GIVEN a high-risk change ready for its archive approval
- WHEN the reviewer answers the confirmation with `y`
- THEN no approval is recorded, because the change ID must be typed

#### Scenario: Approving out of order
- GIVEN a change whose intent is not approved
- WHEN `approve` is run for `design`
- THEN it refuses and names the step that must be approved first

### Criterion: One approval covers the plan
`approve <change>` with no step SHALL, when any of intent, design or tasks lacks a
current approval, show all three and record an approval for each one that needs it
from a single name and a single confirmation.

#### Scenario: A new change
- GIVEN a change with no approvals
- WHEN the reviewer runs `approve <change>`, gives a name and confirms once
- THEN the intent, design and tasks gates are all open

#### Scenario: Only the design changed
- GIVEN a fully approved plan whose `design.md` is then edited
- WHEN the reviewer runs `approve <change>` and confirms
- THEN approvals are recorded for design and tasks only, and the intent approval is
  the one recorded before

#### Scenario: The plan is approved and the work accepted
- GIVEN a change whose plan and fidelity gates are open
- WHEN the reviewer runs `approve <change>`
- THEN it asks for the archive approval

#### Scenario: Nothing to approve
- GIVEN a change whose plan is approved and which has no accepting review
- WHEN the reviewer runs `approve <change>`
- THEN it records nothing and says the next step is the fidelity review

### Criterion: A single step can still be approved
`approve <change> <step>` SHALL approve exactly that step, under the same ordering
rules as before.

#### Scenario: One step by name
- GIVEN a change with no approvals
- WHEN the reviewer runs `approve <change> intent` and confirms
- THEN only the intent gate is open

### Criterion: The reviewer's name is offered, not retyped
The name question SHALL offer the git user name of the repository as its default, so
that pressing Enter accepts it, and SHALL require a typed name when there is none.

#### Scenario: Git name present
- GIVEN a repository whose git user name is "Ada Lovelace"
- WHEN the reviewer presses Enter at the name question
- THEN the approval is recorded as by "Ada Lovelace"

#### Scenario: A different name typed
- GIVEN the same repository
- WHEN the reviewer types "Grace Hopper"
- THEN the approval is recorded as by "Grace Hopper"

### Criterion: Answers are checked as they are typed
An interactive command SHALL check each answer when it is given, explain what is
expected when the answer is not valid, and ask again, giving up without recording
anything after three invalid answers to one question.

#### Scenario: A word where a score belongs
- GIVEN a review asking for the consistency score
- WHEN the reviewer types "yes"
- THEN the command says a whole number from 0 to 100 is needed and asks again at once

#### Scenario: Corrected on the second try
- GIVEN that reply
- WHEN the reviewer then types "90" and completes the review
- THEN the review is recorded with consistency 90

#### Scenario: Three invalid answers
- GIVEN a review asking for the decision
- WHEN the reviewer gives three answers that are not one of the four decisions
- THEN the command exits `1` and nothing is recorded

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
`fidelity <change>` SHALL write a report with one row for each changed item of the
change's merged intent, keep the status and
evidence already entered for rows that still exist, and compute completeness and
correctness from the rows.

#### Scenario: Report for a change with scenarios
- GIVEN an intent with two criteria, three scenarios and one constraint
- WHEN `fidelity` is run
- THEN the report has those rows, and completeness and correctness are percentages

#### Scenario: A delta that modifies one criterion
- GIVEN a capability with ten criteria and a delta that modifies one of them
- WHEN `fidelity` is run
- THEN the report has rows for that criterion and its scenarios only

#### Scenario: A complete file that changes one constraint
- GIVEN a change holding a complete intent that differs from the canonical one in one
  constraint
- WHEN `fidelity` is run
- THEN the report has one row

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
- GIVEN a report in which every row is `met`
- WHEN the reviewer enters scores, notes and `accept`
- THEN the review is recorded

#### Scenario: Accept with a row that is not met
- GIVEN a report with one row `unmet` or `partial`
- WHEN the reviewer chooses `accept`
- THEN the command says `accept-deviation` is needed and asks for the decision again

#### Scenario: Missing note
- GIVEN an interactive review
- WHEN the note for a score is left empty at every attempt
- THEN the review is not recorded

#### Scenario: No terminal
- GIVEN a prepared report
- WHEN `fidelity --review` is run without a terminal
- THEN it exits `2` and records nothing

### Criterion: An accepting review approves the fidelity step
A review that decides `accept` or `accept-deviation` SHALL also record the fidelity
approval, by the same reviewer, of the report as it stands with that review in it.

#### Scenario: Accepted
- GIVEN an approved plan and a prepared report
- WHEN the reviewer records an accepting review
- THEN the fidelity gate is open without a separate `approve`

#### Scenario: Not accepted
- GIVEN the same change
- WHEN the reviewer decides `correct` or `reopen`
- THEN no fidelity approval is recorded

#### Scenario: Report edited after the review
- GIVEN an accepted change
- WHEN `fidelity.md` is edited
- THEN the fidelity gate is closed as stale

### Criterion: The reviewer sees what is not met
Before its first question, `fidelity --review` SHALL list every row whose status is
not `met`, with its status and evidence, or say that every row is met.

#### Scenario: Two rows unmet
- GIVEN a report with two rows marked `unmet`
- WHEN the review starts
- THEN both rows are shown before the consistency question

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

#### Scenario: A delta
- GIVEN an accepted change whose delta adds a criterion to an existing capability
- WHEN it is archived
- THEN the canonical intent is the merged intent, containing the new criterion and
  every earlier one unchanged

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
- A walkthrough count: the README's person steps for one round are one plan approval,
  one review and one archive approval.
- Edge cases: input that ends in the middle of a question; a git user name that is
  only spaces; `approve <change>` when the plan is stale because intent changed after
  a review; a change ID that does not exist; an intent file deleted after approval;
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

### Constraint: The approved text is what is merged
The intent approval covers each `intent.md` and `delta.md` in the change. Archive
merges exactly those files into the canonical base it was approved against; if
either has changed, the approval is stale.

### Constraint: Not safe against interruption or concurrent use
This capability does not lock the project and does not recover from a process killed
during archive. The README says so and says what to check by hand if it happens.

### Constraint: Risk is declared, not derived
The change's risk is the value in `change.yaml`. Raising risk automatically from the
paths a change touches (`force_high`) is not implemented here.

### Constraint: All dials are Red
Gates treat every step of a governed change as Red. Amber, Green and per-agent dials
are not built and are not planned: an intent-first change is gated by its risk class
instead.

### Constraint: Example data stays separate
The handover example runs in its own folder with its own configuration and ledger.
Nothing from it is written to OpenIntend's own ledger.

### Constraint: Existing records stay valid
Approvals and reviews recorded by the earlier commands keep working. For a change
without `flow: 2` no file format changes, and `gate` and `archive` are unchanged.

### Constraint: Git is optional
The default name is read with `git config user.name`. Without git, or without a
name, the command asks for one. Nothing else is read from git.

### Constraint: Runtime
Node 26 or later.

### Constraint: Applies to changes without flow 2
This capability describes changes whose `change.yaml` has no `flow: 2`. A change with
`flow: 2` is gated, verified and archived as the intent-first workflow capability
describes.

## Ethical Considerations

Approvals record a person's name, because accountability is their purpose. Ledger
events record only `human` or `agent:<name>`, so the ledger cannot be read as a
record of an individual's performance.

The gates check the CLI's own transitions. Anyone who can write to the repository,
including an agent with shell access, can edit `change.yaml` or call internal
functions directly. The documentation says this plainly and does not describe an
approval as proof that a person acted.

Fewer prompts must not become fewer decisions. One confirmation may cover the three
parts of a plan only because all three are shown together before it is asked. An
accepting review may stand as the fidelity approval only because it is the same
person's judgement of the same report. The archive of a high-risk change keeps the
typed change ID, because that is the last point at which a mistake can be stopped.
The offered name is a convenience and can be wrong on a shared machine; it is shown
before the confirmation so the reviewer can replace it.

Alignment and the review decision are entered by a person. An agent may prepare the
report and its evidence; it does not score alignment or choose the decision. The
walkthrough's reviews are entered by the person running it, and test reviewers are
labelled as such so that they cannot be mistaken for real decisions.

Because low-risk changes without scenarios are unscored, they produce no evidence
towards autonomy. Work at the lowest risk therefore stays under full review until a
later change decides how such work can earn trust. This is a known cost, not an
oversight.
