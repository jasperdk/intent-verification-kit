# OpenIntend

## Intent

Coding agents build whatever they are given, quickly and confidently. Spec-driven
tools give them a durable specification to work from, but leave three questions to
habit: how much autonomy the agent gets at each step, whether what was built matches
what was meant, and which decisions must stay with people. Intent-Driven Development
(IDD) answers those questions as a methodology; it does not ship tooling.

OpenIntend makes the IDD loop concrete inside a repository: a small CLI plus a folder
of Markdown and YAML that holds intent, enforces gates, records fidelity and lets
autonomy grow only on evidence. It succeeds when a team can run a change from intent
to archive with every human decision recorded and every implementation measured, and
when OpenIntend's own development is run that way.

## Domain Context

- **Intent Specification (intent file):** a Markdown file describing one capability
  through six elements.
- **Element:** one of Intent, Domain Context, Success Criteria, Validation,
  Constraints, Ethical Considerations.
- **Criterion:** one named, normative statement under Success Criteria.
- **Scenario:** a GIVEN/WHEN/THEN example under a criterion.
- **Constraint:** one named boundary under Constraints.
- **Change:** a folder holding everything for one piece of work: intent delta, design,
  tasks, fidelity report, approvals.
- **Delta:** the part of a change's intent that differs from the source of truth.
- **Risk class:** `low`, `standard` or `high`; decides how much specification and
  review a change needs.
- **Dial:** the control level of a workflow step for a risk class and the performer
  of that step: Red (a person
  approves), Amber (a person spot-checks), Green (a person is notified).
- **Gate:** the check before a workflow step that enforces its dial.
- **Approval:** a recorded human decision that lets a Red gate pass.
- **Fidelity:** how closely an implementation matches its intent, scored on
  completeness, correctness, consistency and alignment.
- **Ledger:** the append-only record of archived changes: one event per change with
  its fidelity scores, the performer of each step and the final review decision.
- **Archive:** closing a change by merging its delta into the source of truth and
  writing its ledger entry.

## Success Criteria

### Criterion: Intent has a repository-local format
OpenIntend SHALL store each capability's intent as a Markdown file with IDD's six
elements under `openintend/intents/`.

#### Scenario: A capability is described
- GIVEN a repository using OpenIntend
- WHEN a capability is specified
- THEN its intent is a single file with the six element headings that people and
  agents can both read

### Criterion: Changes follow one workflow
OpenIntend SHALL carry every change through intent, design, tasks, implementation,
fidelity and archive, and archiving SHALL merge the change's delta into the source of
truth.

#### Scenario: A change is archived
- GIVEN a change whose delta adds a criterion to an existing capability
- WHEN the change is archived
- THEN the capability's intent file contains the new criterion and the change folder
  is in the archive

### Criterion: Red gates are enforced
A workflow step whose dial is Red SHALL NOT proceed without a recorded human approval
of the current version of its artefact.

#### Scenario: Approval is missing
- GIVEN a change whose design step is Red and has no approval
- WHEN the gate for that step is checked
- THEN the check fails and says which approval is missing

### Criterion: Every archived change is measured
OpenIntend SHALL record the four fidelity dimensions for every archived change in the
ledger, with correctness and overall unscored when there are no scenarios, using the same rules for human and agent implementers.

#### Scenario: Archive without a fidelity report
- GIVEN a change with no completed fidelity report
- WHEN archive is attempted
- THEN it is refused and nothing is written

### Criterion: Autonomy expands only on evidence
A dial SHALL move to Amber or Green only when the ledger holds qualifying observations
for that step, risk and agent at the required threshold, and SHALL always be movable back towards Red.

#### Scenario: Not enough evidence
- GIVEN a ledger with five entries for a risk class
- WHEN a dial for that risk class is moved to Amber
- THEN the move is refused and the shortfall is stated

### Criterion: Specification scales with risk
The elements required of a change SHALL depend on its risk class, so that a low-risk
change needs only Intent and Constraints.

#### Scenario: A low-risk change
- GIVEN a change with risk `low` whose intent has only Intent and Constraints
- WHEN it is validated
- THEN it passes

### Criterion: OpenIntend is built with itself
Every capability of OpenIntend after the seed SHALL be delivered as an OpenIntend
change in this repository, using each command from the change after the one that
introduced it.

#### Scenario: A step is done by hand after its command exists
- GIVEN a command that already exists
- WHEN a later change performs that step by hand
- THEN the change's fidelity report lists it as a deviation

## Validation

- OpenIntend's own repository passes `openintend validate`.
- A gate cannot be passed silently on a person's behalf: test that approval refuses to
  run without an interactive terminal and that editing an approved artefact
  invalidates its approval.
- Fidelity numbers have evidence: test that a report with unfilled rows or scores
  without notes cannot be archived.
- Low-risk changes stay light: test that a `low` change passes with two elements and
  no scenarios.
- No hierarchy before duplication: inheritance and promotion are not built until the
  other capabilities are in use.
- Failure behaviour: every command run outside a project, or on a missing item, prints
  one clear line and exits with a usage error; no partial writes on a failed archive.

## Constraints

### Constraint: No OpenSpec dependency
OpenIntend does not depend on OpenSpec at runtime, at build time, or as a host for its
schemas or file formats. OpenSpec is prior art only.

### Constraint: Platform
TypeScript on Node 26 or later, ESM, published to npm as `openintend` with the binary
`openintend`.

### Constraint: Minimal dependencies
Runtime dependencies are `commander` and `yaml`. Tests use `vitest`.

### Constraint: Plain files only
All state lives in plain files under `openintend/` in the user's repository. No
database, no network calls, no telemetry.

### Constraint: Agent-drivable
Every read command has deterministic output and a `--json` form.

### Constraint: Spelling
The name is `OpenIntend` / `openintend` everywhere.

## Ethical Considerations

OpenIntend measures the work of people as well as agents. A fidelity ledger could be
turned into a per-person performance record, which would discourage honest scoring and
harm the people measured. The ledger therefore records only `human` or
`agent:<name>`, never an individual's name. Approvals do record who approved, because
accountability is their purpose.

OpenIntend can create false assurance. An approval command raises the bar for an agent
acting on a person's behalf, but it cannot prove that a person acted: an agent with
shell access could still write the approval file. The documentation states this limit
plainly rather than presenting gates as tamper-proof.

Alignment, the judgement of whether the work serves its real purpose, is never scored
by an agent. Deciding what should exist, and whether it should, stays with people.
