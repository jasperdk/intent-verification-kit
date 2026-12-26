# intent-first-workflow

## Intent

This tool is an experiment in intent-driven development. In the earlier workflow a
person approves criteria and scenarios, a design and a task list, then reviews the
result and approves the archive. That is spec-driven development with stricter
approvals, so it tests nothing new.

This capability is the workflow every new change follows, and it tests a different
claim: an agent does good work when a person hands it the purpose and the limits, and
the agent works out the behaviour itself. A person approves a short intent. The agent
derives a spec from it, with a command that proves each scenario. The tool runs those
commands, and a passing run opens the archive. Afterwards a person records whether the
intent was met.

It succeeds when a change asks a person for one decision before the work, a high-risk
change by default asks for a second only when the checks leave something for a person
to judge, and the ledger shows how often the agent got it right.

## Domain Context

- **Flow:** a change with `flow: 2` in `change.yaml` is an intent-driven change. A
  change without it is refused, as `governed-workflow` says.
- **Intent file:** `intent.md` in the intent-driven format: Intent, Domain Context,
  Outcomes, Constraints, Out of Scope, Ethical Considerations.
- **Outcome:** `### Outcome: <name>` with one or two sentences about what is true for
  a person or a system once the work is done. It has no scenarios.
- **Spec:** `spec.md`, written by the agent: Criteria, Constraint Checks, Assumptions.
- **Serves:** the line of a criterion that names the outcomes or constraints it is for.
- **Check:** a `CHECK:` line holding one shell command in backticks. Exit code `0`
  means it passed. `CHECK: none (reason)` declares a constraint unchecked.
- **Unchecked row:** a row of the report that no check shows, such as a constraint
  declared `CHECK: none`.
- **Assumption:** a decision the agent made where the intent was silent.
- **Merged:** an intent or spec as it will read after archive: the change's complete
  file, or the canonical file with the change's delta applied.
- **Old format:** a canonical intent that still has Success Criteria.
- **Effective risk:** the higher of the change's risk and the stored risk of every
  capability it touches.
- **Verify run:** one execution of a change's checks, recorded in `verify.yaml`.
- **Acceptance:** a person's answer on a verified change, by default a high-risk one,
  recorded by `accept`: `accept`, `accept-with-gaps`, `fix` or `revise-intent`.
- **Verdict:** `met`, `partly` or `missed`, recorded on an archived change.

## Outcomes

### Outcome: An intent holds outcomes, not scenarios
`validate` accepts an intent-driven intent file with the six elements above and the two optional elements of a security promise, What Is Protected and What Is Not Protected, and reports a scenario heading or a GIVEN, WHEN or THEN list line in it as an error.

### Outcome: Intent requirements scale with risk
By default, `validate` requires Intent and at least one outcome or constraint at `low`;
also Domain Context and at least one outcome at `standard`; and all six elements, none
empty, at `high`. `risk-policy` lets a project set the required elements of a class.

### Outcome: A spec is checked against its intent
`validate` reports a criterion that serves nothing or serves a name the intent does
not have, an outcome no criterion serves at `standard` and `high`, a criterion
without a scenario, a scenario without a check, and a constraint that is neither
served by a criterion nor listed under Constraint Checks. One exception, the intent-only
state: while an open change has no spec file of its own (under
`specs/<capability>/`) for a capability, `validate` reports no outcome and no
constraint that the change adds or modifies there as unserved, so an intent that adds
or modifies items can be reviewed and approved alone, for a delta as for a new
capability. A delta that removes an item the canonical spec serves or checks still
needs a spec delta that removes that criterion or check. The intent-only state of that
capability ends when the change writes the spec file; from then on every rule above
applies as today. *My call:* it is read from the files, not a key in `change.yaml`, which is approved by
hash.

### Outcome: Deltas work for intents and specs
A change can add, modify and remove outcomes and constraints and replace a prose
element of an intent, and add, modify and remove criteria, constraint checks and
assumptions of a spec, with a `delta.md`.

### Outcome: Old-format capabilities are replaced whole
A change that touches a capability whose canonical intent is in the old format
supplies a complete intent and a complete spec. `validate` reports the old format as a
warning and a delta against it as an error.

### Outcome: One approval covers the intent
The `intent` gate of an intent-driven change is open only while a person's approval, or where `risk-policy` hands the step over the policy, matches `change.yaml` (ID, risk, `corrects`, `capabilities`, the loop budget and the `red` mark) and every file under the change's `intents/`. Editing the spec, the design or the tasks does not close it.

### Outcome: The approval is tied to the canonical intent
The `intent` gate closes when the canonical intent the approval was made against has
changed in what the change approved, as `close-in-one-pr` says which changes count.
*My call:* the old criterion closed the gate on any change to the canonical intent;
`close-in-one-pr` narrowed it to the items a change names, and this outcome defers to
it instead of repeating the rule.

### Outcome: Approval is a person's act in every new command
`approve`, `accept` and `verdict` refuse to run without an interactive terminal and
write nothing when they refuse. An approval and an acceptance also need a non-empty
name and a choice made at that terminal, and no flag, environment variable or input
file records one without them.
*My call:* the old criterion named `review`, which `decision-words` renamed to
`accept`.

### Outcome: The reviewer's name is offered, not retyped
Where a decision asks for a name, the question offers the repository's git user name,
so that pressing Enter accepts it, and requires a typed name when there is none.

### Outcome: Answers are checked as they are typed
A command that asks a person to decide checks each answer when it is given, explains
what is expected when the answer is not valid, and asks again. After three invalid
answers to one question it gives up and records nothing.

### Outcome: The gate answers by exit code
`gate <change> <step>` exits `0` only when that step is open, and otherwise exits `1`
and names the step and the reason.

### Outcome: The approval prompt says what follows
`approve` shows the effective risk and says whether the person will be asked again.

### Outcome: Verify runs every check once
`verify <change>` validates the intent and the spec, runs each distinct check command
of the merged spec of every touched capability once, writes `fidelity.md` and appends
the run to `verify.yaml`. It exits `0` only when there are no validation errors, at
least one check ran and every check passed.

### Outcome: An invalid spec runs nothing
`verify` and `archive` execute no command when the intent or the spec has a
validation error.

### Outcome: A check has a time limit
A check is stopped after `verify.timeout_seconds` (default 600) and reported as
`timed out`.

### Outcome: Project-wide verify shows drift
`verify` without a change runs the checks of every canonical spec and exits `1` when
one fails, except that a failure in a capability touched by an open change with an
open `intent` gate is reported as pending, and a project with nothing to check exits
`0`. It writes nothing.

### Outcome: A high-risk result is accepted when there is something to decide
By default, when the effective risk is `high` and a row is unchecked, or the latest
acceptance answered `fix`, archive requires a person's accepting answer recorded by
`accept` after a passing verify run. The answer is tied to what it was made on (see
`lasting-decisions`): running the checks again leaves it current, and editing the
change's intent or spec makes it stale. By default no acceptance is asked below
`high`, nor at `high` when every row is checked; `risk-policy` lets a project ask for
one more or less often.
*My call:* the old criterion, "A high-risk change is reviewed", asked a review of
every high-risk change; `decision-prompts` limited it to changes with something
unchecked, and `decision-words` renamed the review to an acceptance.

### Outcome: Every acceptance is kept
Each recorded acceptance is kept with its answer, its reason and who gave it, beside a
numbered copy of the report and the verify runs it was given on. Work with an unchecked
row is never recorded as a plain `accept`.

### Outcome: Archive publishes only verified work
`archive` of an intent-driven change publishes only on a passing verify run of the
checked state as it is at archive time, running the checks itself unless a passing run
of that same state can be reused, and only while the `intent` and `accept` gates are
open. It then writes the merged intent and spec to `openintend/intents/`, moves the
change folder to the archive and appends one ledger line. It asks for no approval of
its own.
*My call:* the old criterion, "Archive runs the checks itself", always ran them;
`check-reuse` lets archive reuse a run of the same state, which this outcome allows.

### Outcome: Archiving twice changes nothing
`archive` of a change ID that already has a ledger line exits `0` and writes nothing.
The ledger line is the last thing an archive writes, and an existing line is never
rewritten.

### Outcome: The ledger records what the agent did
The ledger line of an intent-driven change has `v` 3 and `type` `archive`, and records
the effective risk, implementer, performers, the number of outcomes, criteria,
checks, unchecked constraints and assumptions the change added or modified, the
number of verify runs and failed runs, the acceptance answer or `null`, and
`corrects`. Keys that later capabilities add are described by them.

### Outcome: A person records a verdict afterwards
`verdict <change> <met|partly|missed>` appends a `v` 3 `verdict` line for an archived
change, with a note, and blocks or changes nothing else. The latest verdict for a
change is the one readers use.

### Outcome: A change can name what it corrects
`new --corrects <id>` records an archived change as corrected by the new one, and
refuses an ID that is not archived.

### Outcome: The ledger can be read as a result
`ledger` prints one row per archived change with its counts, verdict and corrections,
and totals of `met`, `partly`, `missed`, no verdict and corrected. Lines written
before this capability appear with their old scores.

### Outcome: New changes are intent-driven
`new` writes `flow: 2` and templates in the intent-driven format. `instructions`
describes the intent, delta and spec formats, and `status` names the next step and
whose it is for an intent-driven change.

### Outcome: The walkthrough shows a person changing the outcome
The repository holds a runnable shift-handover example whose walkthrough takes a
person from `new` through approving an intent, verifying and archiving the work,
recording a verdict that it was only partly met, and a change that corrects it, to
`ledger`; a test replays it.
*My call:* this outcome comes from `governed-workflow`, whose walkthrough showed a
`reopen` decision. The walkthrough now runs this workflow and shows the change of
outcome as a `partly` verdict and a correction.

### Outcome: A security promise names what it covers and what it does not
An intent may hold two more elements, `## What Is Protected` and `## What Is Not Protected`. Writing either one is how an author marks the intent as making a security promise. The author names one asset, file or path the promise covers, or one limit it has, per list line. At `high`, `validate` then requires both lists and checks their form, not their content: list lines only, at least one, none ending open. *My call:* below `high` the two elements are accepted and not checked; an open ending is "etc.", "and so on" or "…".

### Outcome: A missing or open list is reported before the owner reads it
In an open change at `high`, one list without the other, an empty list, a line in a list that is not a list item, or an item that ends open is an error with its line, and `status` names fixing it, not the owner's approval. In a canonical intent each is a warning.

### Outcome: A delta adds or changes the lists
A delta writes either list with `## REPLACED What Is Protected` or `## REPLACED What Is Not Protected`, which adds the element where the canonical intent has none, and `validate` checks the merged intent.

### Outcome: The templates and the instructions ask for both
At `high`, the intent template `new` writes holds both headings after Constraints, and the delta template holds both as `## REPLACED` headings. Each comes with a comment saying to fill both when the change promises that something is protected and to delete both when it does not. `instructions` describes the two elements, what writing one means and the rule. *My call:* left empty, the headings are reported as an empty list, so the author decides once per high-risk change, for a new capability and for a delta alike.

### Outcome: The documentation says what the lists cost
`README.md` and `docs/` describe the two elements, the rule, its issues and the questions `new` asks for them, and say the cost: high-risk intents get longer for the owner to read, and a list of what is protected reads as complete, which is why the list of what is not protected goes with it. They also say that `validate` checks the lists' form, not that each line names a real asset.

## Constraints

### Constraint: The spec is never approved
No command asks a person to approve a spec, a design or a task list of an
intent-driven change, and no gate depends on their content other than through the
checks.

### Constraint: No person's act without a terminal
Nothing shipped in the package records an approval, an acceptance or a verdict
without an interactive terminal. Test helpers that do so live under `tests/`.

### Constraint: Nobody is named in the ledger
Ledger lines record `human` or `agent:<name>`. A verdict records no name.

### Constraint: Plain files and existing dependencies
State lives in the change folder, the canonical intents and the ledger. No runtime
dependency is added.

### Constraint: Commands run as the user
Checks run in a shell from the project root with the permissions of whoever runs
`verify` or `archive`. There is no sandbox. The documentation says so.

### Constraint: Old records stay readable
Archived changes, canonical intents in the old format and ledger lines with `v` 1 or
2 are read as before.

### Constraint: Git is optional for a name
The default name is read with `git config user.name`. Without git, or without a name
there, the command asks for one.

### Constraint: Not safe against interruption or concurrent use
No command locks the project, and an archive that is killed between its writes is not
recovered. The documentation says so and says what to check by hand if it happens.

### Constraint: Example data stays separate
The handover example runs in its own folder with its own configuration and ledger.
Nothing from it is written to this repository's own ledger.

### Constraint: The intent-only state ends before a build counts
The `intent` gate requires what it requires today, and `approve` still refuses an
intent that does not validate. Every command that runs, replays or publishes checks
(`verify`, `verify --red`, `verify --replay`, `archive`, `archive --queue` and the
archive job) still refuses a change whose own spec does not cover an outcome or a
constraint it adds or modifies. `status` still names writing the spec as the agent's
step once the gate is open, so `ivk loop` keeps the agent working.
Canonical specs are checked as today.

### Constraint: Cheap where it does not help
An intent with neither list gets no new issue at any risk, and no command asks a person for a new step. The lists hold no items: no criterion serves them, and the gates, the approval by hash and the acceptance work as before.

### Constraint: Earlier intents stay valid
A canonical, archived or open intent written before this change gets no new issue, and an open `intent` gate stays open.

## Out of Scope

Earned autonomy, or any rule that lets the record of past changes remove a person's decision; the one dial is the owner's risk policy (`risk-policy`). A sandbox for checks. A second agent that verifies the work inside the product. What later capabilities add to this workflow and describe themselves: loops and their budget (`loops`), coverage of changed items (`change-coverage`), scenario classes and baselines (`scenario-classes`), check evidence (`check-evidence`), reuse of a verify run (`check-reuse`), the decision prompts and their pull requests (`decision-prompts`, `decision-words`), and closing a change in one pull request (`close-in-one-pr`).

## Ethical Considerations

This capability removes human checkpoints on purpose, so the harm to consider is work
that nobody looked at being treated as correct. Three things limit it. A person still
approves what is asked for in every change. By default, a high-risk change with
something no check shows is still accepted by a person before it becomes the source of
truth. And the report and the documentation say plainly that a passing check proves
only what the command tests, because the agent writes both the scenario and the check.

`verify` executes commands found in repository files. Someone who can write a spec can
make another person's machine or the CI runner execute a command, which is the same
trust a test script already has; the documentation states it.

The ledger measures how often an agent's work was judged as meeting the intent. It
records `human` or `agent:<name>` and never a person's name, and a verdict records no
name, so it cannot serve as a record of an individual's performance or judgement.
