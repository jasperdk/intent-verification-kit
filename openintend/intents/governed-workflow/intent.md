# governed-workflow

## Intent

Passing tests do not show that a change serves its purpose. A person has to look at
the result, and when it misses the goal they need a way to say so that changes what
happens next. This capability is the earlier workflow, the one for changes whose
`change.yaml` has no `flow: 2`: recorded approvals of five steps that gates check, a
fidelity review in which a person decides what happens to the work, and an archive
that publishes only what was reviewed. `new` no longer opens such a change. The
workflow stays so that changes opened under it can be finished and their records
read, until a later change removes it.

It succeeds when a person can reject an implementation that passes its tests, correct
the intent, and afterwards see who approved what, what was reviewed at each attempt,
and why the final result was accepted.

A person makes three decisions about such a change: whether the plan is right,
whether the result serves its purpose, and whether it becomes the source of truth.
The commands ask for them in two sittings: one approval of the plan, and one review
whose accepting decision also approves the archive. Review that is tiresome gets
skipped or rubber-stamped, so each extra prompt is a cost to the thing it protects.

## Domain Context

- **Step:** one of `intent`, `design`, `tasks`, `fidelity`, `archive`. Implementation
  sits between `tasks` and `fidelity` and has no gate.
- **Approval:** a record in `change.yaml` of a step, a non-empty reviewer name, a time
  and a digest.
- **Digest:** a hash of what the reviewer saw. Each step's digest includes the digest
  of the step before it, so a change upstream makes every later approval stale. The
  `intent` digest covers the change ID, its risk and every intent file in the change.
  The `archive` digest also covers the canonical base.
- **Current approval:** an approval whose digest equals the digest computed now, and
  which was recorded after the latest decision to reopen intent.
- **Changed item:** a criterion, scenario, constraint or ethical element that a change
  adds or whose text differs from the canonical base. For a new capability, every
  item.
- **Canonical base:** the intent files in `openintend/intents/` that the change would
  create or replace, as they are now.
- **Implementation reference:** a non-empty pointer to the reviewed implementation,
  such as a commit, written in `fidelity.md`.
- **Review:** a person's decision on one implementation, with its reason where the
  decision asks for one. Reviews recorded before scores were dropped also hold
  consistency and alignment scores.
- **Decision:** `accept`, `accept-deviation`, `correct` or `reopen`.
- **Finding:** an entry in the report's `## Findings for later changes` section that a
  row not `met` can point to.
- **Revision:** a numbered snapshot under `reviews/` of the intent, design, tasks and
  fidelity report as they were when a review was recorded.
- **Ledger event:** one versioned line in `ledger.jsonl` per archived change. The line
  written by hand for the first change has no version and is a legacy row.
- **Capability risk:** the risk class a canonical capability is validated at, stored
  beside its intent in `capability.yaml`.
- **Performer:** who carried out a step, recorded as `human` or `agent:<name>`.
- **Plan:** the intent, design and tasks of a change, taken together.
- **Confirmation:** the reviewer's explicit yes: typing `y`, or typing the change ID
  to approve the archive of a high-risk change on its own.

## Outcomes

### Outcome: A gate needs a current approval
`gate <change> <step>` exits `0` only when a current approval exists for that step,
and otherwise exits `1` and names the step and the reason.

### Outcome: Approval is a person's act
`approve` requires an interactive terminal, a non-empty reviewer name and a
confirmation, and the shipped CLI offers no flag, environment variable or input file
that records an approval without them.

### Outcome: One approval covers the plan
`approve <change>` with no step, when any of intent, design or tasks lacks a current
approval, shows all three and records an approval for each one that needs it from a
single name and a single confirmation.

### Outcome: A single step can still be approved
`approve <change> <step>` approves exactly that step, and never before the step
before it.

### Outcome: The reviewer's name is offered, not retyped
The name question offers the repository's git user name as its default, so that
pressing Enter accepts it, and requires a typed name when there is none.

### Outcome: Answers are checked as they are typed
An interactive command checks each answer when it is given, explains what is expected
when the answer is not valid, and asks again, giving up without recording anything
after three invalid answers to one question.

### Outcome: Upstream changes close downstream gates
Each approval is bound to the steps before it, so that changing an earlier artefact,
the change's risk or its ID makes every later approval stale.

### Outcome: Task progress leaves approvals intact
Progress on tasks is recorded outside the approved task text.

### Outcome: The fidelity report follows the intent
`fidelity <change>` writes a report with one row for each changed item of the
change's merged intent, keeps the status and evidence already entered for rows that
still exist, and computes completeness and correctness from the rows.

### Outcome: A person decides what happens to the work
`fidelity <change> --review` requires an interactive terminal and an implementation
reference, asks the reviewer's name and exactly one decision from a numbered list,
and asks no score.
*My call:* the old criterion asked consistency and alignment scores from 0 to 100;
`decision-prompts` dropped them. This outcome says what the review asks now.

### Outcome: An accepting review approves the fidelity and archive steps
A review that decides `accept` or `accept-deviation` also records the fidelity and the
archive approval, by the same reviewer, of the report as it stands with that review in
it, so that the next step is the archive.
*My call:* the old criterion approved only the fidelity step; `decision-prompts` made
the same review approve the archive too.

### Outcome: The reviewer sees what is not met
Before its first question, `fidelity --review` lists every row whose status is not
`met`, with its status and evidence, or says that every row is met.

### Outcome: Reopening intent sends the change back
A `reopen` decision requires a reason, makes the intent approval and every later
approval no longer current, and keeps the archive closed until a new review accepts
the work.

### Outcome: A correction keeps the approved intent
A `correct` decision requires a reason, leaves the intent, design and tasks approvals
current, and keeps the archive closed until a review of a different implementation
reference accepts the work.

### Outcome: An accepted deviation stays visible
An `accept-deviation` decision requires a reason and is recorded in the ledger event.
Work with a row not `met` is never recorded as a plain `accept`.

### Outcome: Every review is kept
Each recorded review is preserved as a numbered revision containing the intent,
design, tasks and report as reviewed, the decision, its reason, the reviewer, and the
scores where the review recorded them.

### Outcome: Archive checks before it writes
`archive <change>` verifies every step's current approval, a final decision of
`accept` or `accept-deviation`, the canonical base, and that each intent file
validates at the risk it will be stored with. On any failure it exits `1` and leaves
the change folder, the canonical intents and the ledger exactly as they were.

### Outcome: Archive publishes the reviewed result once
A successful `archive` writes each capability's intent and capability risk to the
source of truth, moves the change folder with its revisions into the archive, and
appends exactly one ledger event last. Archiving a change ID that already has a
ledger event exits `0` and writes nothing.

### Outcome: The ledger keeps its history
Ledger events of this workflow carry a version, the change ID, date, risk, the
performer of each step, the four scores (consistency and alignment `null` when the
review asked none), the overall, the final decision and the number of revisions, and
existing lines are never rewritten.

## Constraints

### Constraint: Plain files and existing dependencies
State lives in the change folder, the canonical intents and the ledger. No new runtime
dependency is added.

### Constraint: No approval bypass in the product
Nothing shipped in the package records an approval or a review without an interactive
terminal. Test helpers that do so live under `tests/` and are not published.

### Constraint: The approved text is what is merged
The intent approval covers each `intent.md` and `delta.md` in the change. Archive
merges exactly those files into the canonical base it was approved against; if either
has changed, the approval is stale.

### Constraint: Not safe against interruption or concurrent use
This capability does not lock the project and does not recover from a process killed
during archive. The documentation says so and says what to check by hand if it
happens.

### Constraint: Risk is declared, not derived
The change's risk is the value in `change.yaml`. Raising risk automatically from the
paths a change touches is not done here.

### Constraint: Every step is a person's approval
Every gate of a change without `flow: 2` needs a person's approval. No step is passed
by a spot check, a notice or the record of earlier changes.
*My call:* the old constraint was called "All dials are Red". Dials are not built and
not planned, so the constraint says what holds without the word.

### Constraint: Existing records stay valid
Approvals and reviews recorded by earlier versions of the commands keep working. For
a change without `flow: 2` no file format changes, and `gate` and `archive` read it as
before.

### Constraint: Git is optional
The default name is read with `git config user.name`. Without git, or without a name,
the command asks for one. Nothing else is read from git to record a decision.

### Constraint: Runtime
Node 26 or later.

### Constraint: Applies to changes without flow 2
This capability describes changes whose `change.yaml` has no `flow: 2`. A change with
`flow: 2` is gated, verified and archived as `intent-first-workflow` describes.

## Out of Scope

Opening a new change in this workflow: `new` writes `flow: 2`. Amber, Green and
per-agent dials, and any step that passes without a person's approval. Removing the
workflow: a later change does that, and with it retires this capability; old-format
files and `v` 1 and 2 ledger lines stay readable after it. Publishing a decision as a
pull request, which `decision-prompts` describes. The handover walkthrough, which now
runs the intent-driven workflow and is described by `intent-first-workflow`.
*My call:* the old criterion "The walkthrough shows a person changing the outcome"
and the constraint "Example data stays separate" move to `intent-first-workflow`,
because the walkthrough no longer uses this workflow.

## Ethical Considerations

Approvals record a person's name, because accountability is their purpose. Ledger
events record only `human` or `agent:<name>`, so the ledger cannot be read as a record
of an individual's performance.

The gates check the CLI's own transitions. Anyone who can write to the repository,
including an agent with shell access, can edit `change.yaml` or call internal
functions directly. The documentation says this plainly and does not describe an
approval as proof that a person acted.

Fewer prompts must not become fewer decisions. One confirmation may cover the three
parts of a plan only because all three are shown together before it is asked. An
accepting review may stand as the fidelity and archive approval only because it is
the same person's judgement of the same report, made after the rows not met were
shown. The offered name is a convenience and can be wrong on a shared machine; it is
shown before the confirmation so the reviewer can replace it.

The review decision is entered by a person. An agent may prepare the report and its
evidence; it does not choose the decision. Test reviewers are labelled as such so that
they cannot be mistaken for real decisions.
