# Spec: decision-records

## Criteria

### Criterion: A decision is written in design.md and checked there
Serves: A decision is written where it is made
A `### Decision: <name>` heading outside a fence in a change's `design.md` SHALL be read as a decision with what was chosen, the reason, what was rejected, where it applies (`project` or `context <name>`) and its checks; `ivk validate` SHALL report a decision that lacks one of them, names an unknown context or reuses a name; `ivk instructions design` SHALL say how a decision is written.

#### Scenario: A decision is read
- GIVEN a change whose `design.md` holds a decision with every line
- WHEN its decisions are read
- THEN the name, choice, reason, rejected choices, scope and checks are given
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "a decision in design.md is read with its choice, reason, rejected, scope and checks"`

#### Scenario: A decision without a required line
- GIVEN a decision without a reason, one without a rejected choice, one without `Applies to:` and one without a check
- WHEN `ivk validate` runs
- THEN it exits 1 and reports `decision-invalid` for each with its line
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision without a reason, a rejected choice, a scope or a check"`

#### Scenario: An unknown context
- GIVEN a decision that applies to a context neither the project nor the change has
- WHEN `ivk validate` runs
- THEN it reports `decision-unknown-context`
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision for a context the project and the change do not have"`

#### Scenario: A name used twice
- GIVEN two decisions of a change with names that differ only in case, and a decision with the name of a superseded record
- WHEN `ivk validate` runs
- THEN it reports `decision-twice` for each
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision name that is used twice or by a published record"`

#### Scenario: A heading in a fence
- GIVEN a `design.md` whose only `### Decision:` heading is inside a code fence
- WHEN its decisions are read
- THEN there are none and no issue is reported
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "a decision heading inside a fence is not read"`

#### Scenario: The instructions
- GIVEN any project
- WHEN `ivk instructions design` runs
- THEN it describes the decision heading, its lines, the two scopes and naming a reversal in `change.yaml`
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "instructions design describes how a decision is written"`

### Criterion: Archive writes one record per decision
Serves: Archive publishes each decision as a record
`ivk archive` SHALL write each decision of the change as its own file, `ivk/decisions/<slug>.md` or `ivk/contexts/<context>/decisions/<slug>.md`, holding the change ID and the date, SHALL write no file that lists decisions, SHALL record each record it writes in its ledger line, and `ivk archive --undo` SHALL take the records back.

#### Scenario: A project decision and a context decision
- GIVEN an approved, verified change with a project decision and a decision of a context
- WHEN it is archived
- THEN each is a record at its path with the change ID, the date and its lines
- CHECK: `npx vitest run tests/decisions/archive.test.ts -t "archive writes each decision as its own record with the change and the date"`

#### Scenario: Two archives write no shared file
- GIVEN two changes that each add a decision
- WHEN both are archived
- THEN the files each archive writes under the decision folders are its own records only
- CHECK: `npx vitest run tests/decisions/archive.test.ts -t "two archives that add decisions write no shared file"`

#### Scenario: The ledger line
- GIVEN an archived change with decisions, and one without
- WHEN their ledger lines are read
- THEN the first has `decisions` with the hash of each record it wrote, and the second has no `decisions` key
- CHECK: `npx vitest run tests/decisions/archive.test.ts -t "the ledger line holds the hash of every record the archive wrote"`

#### Scenario: Undo
- GIVEN an archive that wrote one record and marked another superseded
- WHEN `ivk archive --undo` runs
- THEN the new record is gone and the marked one is as it was
- CHECK: `npx vitest run tests/decisions/archive.test.ts -t "archive --undo removes the records it wrote and restores those it marked"`

### Criterion: Decision checks run with verify
Serves: A decision can carry checks
A decision SHALL carry at least one `CHECK:` line, a command or `none (<reason>)`. `ivk verify <change>` SHALL run the checks of the decisions the change adds and of the current decisions where it applies, and fail when one fails; `ivk verify` without a change SHALL run the checks of every current decision.

#### Scenario: The decisions a change runs
- GIVEN a project decision, a decision of the context of a touched capability, a decision of another context and a change that adds a decision
- WHEN `ivk verify <change>` runs
- THEN the checks of the first two and the added one run, those of the other context do not, and `fidelity.md` has a row for each that ran
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "verify of a change runs the checks of the decisions it adds and of the current decisions where it applies"`

#### Scenario: A failing decision check
- GIVEN a current project decision whose check fails
- WHEN `ivk verify <change>` runs
- THEN the run fails and names the check
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "a failing decision check fails verify of the change"`

#### Scenario: A superseded decision is not run
- GIVEN a change that supersedes a current decision, and a superseded record
- WHEN `ivk verify <change>` runs
- THEN neither of their checks runs
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "verify of a change skips decisions that are superseded or that it supersedes"`

#### Scenario: The project
- GIVEN two current decisions and a superseded one
- WHEN `ivk verify` runs without a change, also with `--results`
- THEN it prints a line for each current decision with its result, answers selections from the reports, and runs nothing of the superseded one
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "verify without a change runs the checks of every current decision"`

#### Scenario: A decision no check can show
- GIVEN an added decision whose only check is `none (<reason>)`
- WHEN `ivk verify <change>` runs
- THEN its row in `fidelity.md` gives the reason and the run passes
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "a decision that no check can show gives its reason"`

#### Scenario: A decision added after the run
- GIVEN a passing run, and then a decision added to `design.md`
- WHEN `ivk archive` runs
- THEN it does not publish on the earlier run but runs the checks again
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "archive does not reuse a run made before a decision was added"`

### Criterion: A decision check that passes at red is recorded, not stopped
Serves: A check that never failed says why
In a red run, a check of a decision the change adds SHALL run; when it passes it SHALL be recorded with the reason that it guards what is built later, it SHALL never count as an item not seen red, and the fidelity report SHALL show it.

#### Scenario: The red run
- GIVEN a change with a new spec item that fails at red and an added decision whose check passes
- WHEN `ivk verify <change> --red` runs
- THEN the decision's entry has `class: decision` and the reason, and the run is ok
- CHECK: `npx vitest run tests/decisions/red.test.ts -t "a decision check that passes in a red run is recorded with its reason"`

#### Scenario: Archive is not stopped
- GIVEN that red run and a passing verify run
- WHEN `ivk archive` runs
- THEN it archives, and `fidelity.md` shows the decision check as passed at red with the reason
- CHECK: `npx vitest run tests/decisions/red.test.ts -t "a decision check that never failed does not stop the change and the fidelity report shows it"`

#### Scenario: Replay
- GIVEN a bound change with an added decision whose check passes at red
- WHEN `ivk verify <change> --replay` runs
- THEN it does not ask the decision check to fail
- CHECK: `npx vitest run tests/decisions/red.test.ts -t "replay does not ask a decision check to fail at red"`

### Criterion: A reversal is named in change.yaml and shown to the owner
Serves: Reversing a decision is the owner's to see
A change SHALL supersede or remove a current decision only when its `change.yaml` names it under `decisions.supersede` or `decisions.remove`; that key SHALL be part of what the owner approves; `ivk approve` SHALL print one line for each name; `ivk validate` and `ivk archive` SHALL refuse a supersede that is not named, a name that is no current decision and a supersede name no decision uses; and `archive` SHALL mark the record with its successor or as removed, leaving the rest of it as it was.

#### Scenario: Unnamed supersede
- GIVEN a change whose decision supersedes a current decision that `change.yaml` does not name
- WHEN `ivk validate` and `ivk archive` run
- THEN both refuse with `decision-unnamed`
- CHECK: `npx vitest run tests/decisions/reversal.test.ts -t "a supersede not named in change.yaml is refused by validate and archive"`

#### Scenario: A name that is wrong
- GIVEN a `change.yaml` naming a decision that is not current, and one naming a supersede no decision of the change makes
- WHEN `ivk validate` runs
- THEN it reports `decision-not-current` and `decision-named-unused`
- CHECK: `npx vitest run tests/decisions/reversal.test.ts -t "validate reports a named decision that is not current or not superseded"`

#### Scenario: The owner approves the names
- GIVEN an approved change
- WHEN `decisions:` is added to its `change.yaml`
- THEN its intent gate closes as stale, and a change without the key hashes as before
- CHECK: `npx vitest run tests/decisions/reversal.test.ts -t "decisions in change.yaml are part of what the owner approves"`

#### Scenario: The approve summary
- GIVEN a change that supersedes one decision, removes another and adds a third
- WHEN the summary `ivk approve` prints is built
- THEN it has one line for the supersede with the successor and one for the removal, and none for the added decision
- CHECK: `npx vitest run tests/decisions/reversal.test.ts -t "the approve summary shows one line for each decision the change supersedes or removes"`

#### Scenario: Marked records
- GIVEN that change, approved and verified
- WHEN it is archived
- THEN the superseded record names its successor, the removed one names the change, and each is otherwise unchanged
- CHECK: `npx vitest run tests/decisions/reversal.test.ts -t "archive marks a superseded record with its successor and a removed one with the change"`

### Criterion: A decision can name the rule it gives the reason for
Serves: A decision can give the reason for a rule
A decision's `Rule:` line SHALL name a rule of a rule set the change adds or alters, or of a canonical rule set; `ivk validate` SHALL report one that names no such rule, the record SHALL keep the line, and where the rule is printed in full the current decisions that name it SHALL be listed with it.

#### Scenario: A decision names a rule
- GIVEN a change that adds a rule to the project rule set and a decision that names it
- WHEN it is archived and the rule set is shown
- THEN the record holds the `Rule:` line with its rule set, the approve summary names the decision under the rule, and `ivk show rules` lists the decision with the rule
- CHECK: `npx vitest run tests/decisions/rules.test.ts -t "a decision that names a rule of the change is listed with the rule"`

#### Scenario: An unknown rule
- GIVEN a decision whose `Rule:` names no rule of the change or of a canonical rule set
- WHEN `ivk validate` runs
- THEN it reports `decision-unknown-rule`
- CHECK: `npx vitest run tests/decisions/rules.test.ts -t "validate reports a decision that names an unknown rule"`

### Criterion: The current decisions can be listed
Serves: Decisions can be found
`ivk decisions` SHALL list the current decisions of the project and of each context, `--context <c>` those that apply in a context, `--change <id>` what a change adds, supersedes and removes and the current decisions where it applies, and `--all` also superseded and removed records with their successor; `ivk status <change>` SHALL name the current decisions where the change applies.

#### Scenario: The list of the project
- GIVEN a project decision, a decision of a context and a superseded one
- WHEN `ivk decisions` runs
- THEN it lists the two current ones with scope, change and date, exits 0, and lists the superseded one only with `--all`, with its successor
- CHECK: `npx vitest run tests/decisions/list.test.ts -t "ivk decisions lists the current decisions and with --all a superseded one with its successor"`

#### Scenario: A context and a change
- GIVEN those records and an open change that touches a capability of the context and adds a decision
- WHEN `ivk decisions --context <c>` and `ivk decisions --change <id>` run, also with `--json`
- THEN the first lists the context's and the project's decisions, the second what the change adds and the current decisions where it applies
- CHECK: `npx vitest run tests/decisions/list.test.ts -t "ivk decisions lists the decisions of a context and of a change"`

#### Scenario: Unknown names
- GIVEN any project
- WHEN `ivk decisions --context nowhere` and `ivk decisions --change nothing` run
- THEN each exits 2 and says what is unknown
- CHECK: `npx vitest run tests/decisions/list.test.ts -t "ivk decisions refuses an unknown context or change"`

#### Scenario: Status
- GIVEN that open change
- WHEN `ivk status <change>` runs
- THEN it names the current decisions where the change applies and what it adds
- CHECK: `npx vitest run tests/decisions/list.test.ts -t "status names the current decisions where the change applies"`

### Criterion: The documentation describes decisions
Serves: The documentation describes decisions
The README and the pages under `docs/` SHALL describe how a decision is written, published, checked, superseded and found, `docs/commands/decisions.md` SHALL describe the command, and the page for decisions SHALL carry the comparison of specs and decisions and the mapping to architecture decision records.

#### Scenario: The pages
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they describe each of the five steps and the command, and the decisions page has both tables
- CHECK: `npx vitest run tests/decisions/docs.test.ts -t "the README and the pages describe how a decision is written, published, checked, superseded and found"`

## Constraint Checks

### Constraint: Adding a decision asks nothing of a person
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "adding a decision keeps the approval and asks no acceptance"`

### Constraint: The tool runs checks, not an architecture tool
- CHECK: `npx vitest run tests/decisions/verify.test.ts -t "a decision check runs any command as a spec check does"`

### Constraint: Published records change only through archive
- CHECK: `npx vitest run tests/decisions/protect.test.ts -t "the hook refuses an edit of a decision record"`
- CHECK: `npx vitest run tests/decisions/protect.test.ts -t "the guard refuses a decision record changed outside an archive and accepts one an archive wrote"`
- CHECK: `npx vitest run tests/decisions/protect.test.ts -t "ledger --check reports a decision record that differs from its ledger line"`

### Constraint: Existing designs stay valid
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "a design without decisions is valid and archives as before"`
- BASELINE: a design.md without decisions is valid in open and archived changes today, as this test expects

### Constraint: Nobody is named
- CHECK: `npx vitest run tests/decisions/archive.test.ts -t "a decision record names its change and no person"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/decisions/design.test.ts -t "the runtime dependencies are commander and yaml"`
- BASELINE: the package depends on commander and yaml today

## Assumptions

### Assumption: Decision names are unique in the project for good
A decision is named by its name alone, as a capability is in `contexts`. A name is never used again, also after its record is superseded or removed, so `Supersedes:` needs no scope and a record's path never changes.

### Assumption: A decision's checks are the CHECK lines of its record
"Removes or alters one of its checks" is read as the record's `CHECK:` lines. Archive changes a record only by marking it, so such a change is only possible by superseding or removing the decision, which is named. A deleted test makes its selection fail; a test weakened in place is not found, as for a spec.

### Assumption: A removed decision keeps its record
"Removes a current decision" is read as marking its record removed by the change, as a superseded record stays and names its successor, so the history of decisions is never lost.

### Assumption: Where a change applies
The current decisions where a change applies are the project's and those of each context of a capability the change touches, places or moves out of.

### Assumption: Decisions come within a change that touches a capability
A change that only adds decisions and touches no capability is not added: `archive` still refuses it. Adding a decision inside a change asks nothing more of a person.
