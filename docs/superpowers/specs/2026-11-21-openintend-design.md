# OpenIntend — design

Date: 2026-11-21
Status: revised after review, awaiting approval

## Intent and why

Spec-driven tools such as OpenSpec give a coding agent a durable specification to work
from. Intent-Driven Development (IDD, intentdrivendevelopment.org) argues that this is
not enough once agents do most of the implementation: someone must also decide how much
autonomy the agent gets at each step, measure whether what was built matches what was
meant, and keep ethical and strategic decisions with people.

OpenIntend is to IDD what OpenSpec is to spec-driven development: a small CLI plus a
folder of Markdown and YAML in the repository that makes the IDD loop concrete and
checkable. It is built using itself: every capability after a hand-written seed is
specified, gated, measured and archived through OpenIntend's own workflow.

## Goals

- A repository-local format for Intent Specifications with IDD's six elements.
- A change workflow with the same shape as OpenSpec's (propose, refine, implement,
  archive into the source of truth), carrying intent instead of specs.
- Risk Dials that the CLI enforces: a step set to Red cannot proceed without a recorded
  human approval.
- Intent Fidelity recorded for every archived change in an append-only ledger.
- Dial moves towards more autonomy allowed only when the ledger holds the evidence
  IDD's thresholds require.
- The amount of required specification scales with the change's risk.
- OpenIntend's own repository is the first and continuous user of all of the above.

## Non-goals

- No dependency on OpenSpec: not at runtime, not at build time, not as a schema or
  file-format host. OpenSpec is prior art only.
- No importer or converter for OpenSpec projects.
- No dashboard or web UI.
- No automated scoring of the alignment dimension.
- No IDD Maturity Model assessment.
- Agent integration beyond Claude Code skills and a generic `AGENTS.md` block is left
  for later.

## Anti-goals

These would make the project a failure even if everything works:

- A gate an agent can pass silently on a human's behalf.
- Fidelity numbers with no evidence behind them.
- Ceremony for low-risk changes heavy enough that people route around the tool.
- A hierarchy designed before duplication exists (IDD's "Premature Abstraction").

## Constraints

- TypeScript on Node 26+, ESM, published to npm as `openintend`, binary `openintend`.
- Runtime dependencies kept minimal: `commander` (CLI) and `yaml`. Tests with `vitest`.
- All state lives in plain files under `openintend/` in the user's repository. No
  database, no network calls, no telemetry.
- Deterministic output and `--json` on every read command, so agents can drive it.
- Spelling is `OpenIntend` / `openintend` throughout.

## Approaches

1. **Standalone TypeScript CLI — chosen.** Same shape as OpenSpec, own formats, own
   validation, and the only option where gates and dial moves are enforced by code.
   Most work.
2. **Custom schema on top of OpenSpec.** Cheap, but governance would be advisory and
   the framework would depend on OpenSpec rather than on itself. Ruled out by the
   owner: OpenIntend must not depend on OpenSpec.
3. **Markdown and agent skills only.** Fast and tool-agnostic, but nothing is
   validated or enforced, which lands directly on the first two anti-goals.

## Design

### Repository layout

```
openintend/
  config.yaml                 project settings, risk classes, optional inherits
  dials.yaml                  Red defaults, per-agent dial positions and move history
  ledger.jsonl                append-only fidelity ledger
  intents/
    <capability>/intent.md    source of truth
    <capability>/capability.yaml   validation risk for this capability
  changes/
    <change>/
      change.yaml             change ID, risk, step performers and approvals
      intents/<capability>/intent.md   delta against the source of truth
      design.md
      tasks.md
      fidelity.md             current evidence, scores and reviewer decision
      reviews/                earlier reviewed versions and decisions
    archive/YYYY-MM-DD-<change>/
```

### Intent file

Markdown with six fixed second-level headings:

```markdown
# <Capability>

## Intent
Why this exists, the problem, the outcome that defines success.

## Domain Context
Terms and entities, in the project's own language.

## Success Criteria
### Criterion: <name>
The system SHALL ...
#### Scenario: <name>
- GIVEN ... WHEN ... THEN ...

## Validation
What must be tested, edge cases, behaviour on failure.

## Constraints
### Constraint: <name>
...

## Ethical Considerations
Who is affected, what harm could arise, whether this should exist.
```

Criteria and Constraints are itemised so they can be changed individually and counted
for fidelity. The other four elements are prose.

### Deltas

A change's intent file holds only what changes:

- `## ADDED Criteria`, `## MODIFIED Criteria`, `## REMOVED Criteria`
- `## ADDED Constraints`, `## MODIFIED Constraints`, `## REMOVED Constraints`
- `## REPLACED Intent | Domain Context | Validation | Ethical Considerations`
  (the whole element is replaced)

A new capability is written as a complete intent file. MODIFIED items carry the full
new text. `archive` applies deltas to `openintend/intents/` and fails without writing
anything if a referenced item does not exist.

### Risk classes

Each change declares `risk: low | standard | high` in `change.yaml`. `config.yaml` may
list path globs that force `high` (for example `src/gates/**`).

| Risk | Elements `validate` requires |
|---|---|
| low | Intent, Constraints |
| standard | plus Domain Context, Success Criteria (each with a scenario), Validation |
| high | all six, Ethical Considerations non-empty |

Change risk governs the work. A capability also has a validation risk so that moving
an intent into the source of truth preserves its meaning. For a new capability, archive
saves the effective change risk in `capability.yaml`. For an existing capability, use
the higher of its stored risk and the effective change risk to validate the merged
document, then persist that level. Existing capabilities without metadata use the
project default until their next archive. Project-wide validation reads the stored
level. An explicit `validate --risk` remains a diagnostic override. The archive
command independently resolves risk and validates the prospective canonical state.

### Workflow and gates

Draft and review intent, design and tasks in order. Implementation follows the
approved tasks. Fidelity review compares the result with the approved intent, then
a reviewer decides whether the change is ready to archive.

- **Red.** The person running `approve <change> <step>` reviews the artefact,
  supplies a non-empty identity and confirms in an interactive terminal. The approval
  records the step, time and digest of the reviewed version. The gate rejects missing
  or stale approvals. Keep task progress separate from the approved task text.
- **Amber.** The step proceeds and appears in the spot-check list in `status`.
- **Green.** The step proceeds and records a notification.

Intent stays Red at every risk. Archive stays Red for high-risk changes.
Implementation has no dial. Other gates resolve the dial for the performer of that
step and its change risk. A new agent starts at Red. These checks govern CLI
transitions. A person or agent with write access can edit repository files directly.

### Fidelity and the review decision

`fidelity <change>` prepares a report against the merged intent. For each criterion,
scenario, constraint and ethical consideration record a status and an evidence
reference tied to the reviewed implementation. Keep the four dimensions visible.

| Dimension | Rule |
|---|---|
| Completeness | Percentage of rows addressed, with a status and supporting evidence. |
| Correctness | Percentage of scenarios with passing evidence. With zero scenarios record `null` and display “N/A (no scenarios)”. |
| Consistency | Reviewer enters 0–100 and explains how the implementation fits its constraints and surrounding system. |
| Alignment | A human enters 0–100 and explains whether the observed result serves the intended outcome. |

Overall is the minimum when all four scores are numeric. With zero scenarios overall
is also `null`. A low-risk change in that state can archive with evidence for its
constraints, reviewer notes and the usual approvals. It supplies no promotion evidence.

After inspecting the report, the person runs `fidelity <change> --review` to record
scores, notes and a decision on that revision. A person can accept the result, accept a documented deviation
with a reason, request an implementation correction, or reopen intent. A correction
returns to implementation and requires fresh evidence and fidelity review. Reopening
intent preserves the reviewed intent, implementation reference, report and reason
in the change history. The revised intent goes through its Red gate again, followed
by fresh downstream approvals and evidence. The history retains the reviewed text,
performer, scores, notes and evidence from each attempt. Either return path keeps archive closed.
An accepted deviation remains visible and makes that change ineligible for promotion.

### Archive and recovery

The archive approval covers the proposed canonical changes, effective risk, reviewed
implementation reference, report and review decisions. `archive <change>` recomputes
these inputs and checks every applicable gate itself, including when called directly.
It checks the expected canonical base, merged validation, evidence references,
required notes and final human decision before publishing anything.

Canonical files and their risk metadata, the archived change folder and one ledger
event form one logical operation keyed by an immutable change ID. Serialize archives
within a project. Stage the result and retain enough local recovery state to resume
after interruption. Publish the ledger event last, once the archive and canonical
state are in place. Readers and writers must finish recovery or report a pending
archive before using affected state. A refusal leaves the active change intact and
the ledger untouched. Retrying a completed archive returns the original result.
A conflicting canonical change requires a new review of the merge.

### Moving a dial

`dial move <step> <risk> <red|amber|green> --agent <name>` applies only to that
agent's dial. Moving towards Red is always allowed. Permanent Red positions are
fixed. To move to Amber, the last 20 qualifying observations for that step, risk and
agent must each score at least 85. To move to Green, the last 50 must each exceed 95.

Each ledger event records date, change ID, risk, implementer, the four change scores
and overall, plus the reviewed steps. Each step observation identifies the actual
performer (`human` or `agent:<name>`), step, review outcome and evidence in the
archived change. It contributes at most once per change and dial. For a fully scored
change its observation score is the change overall capped by the lowest reviewed
score for that step (a reviewer enters 0–100 with a reason when reviewing the step).
Retain earlier attempts, including a step returned for rework. An unreviewed step
has no qualifying observation. This lets a good final result coexist with evidence
that the agent needed help on an earlier step.

Use archive order within the matching observations and include low scores in the
window. Record the contributing change IDs and scores with each move. Human work
provides a comparison baseline. Legacy change-level records, including the first
bootstrap entry, remain readable as history and supply no qualifying observations.
The published IDD thresholds apply per step and specialist agent. The aggregate and
the last-N rule above are OpenIntend choices. [Intent Fidelity](https://intentdrivendevelopment.org/concepts/intent-fidelity/)

### Commands

`init`, `new <change>`, `status [change]`, `list`, `show <item>`,
`instructions <artefact>`, `validate [item]`, `approve`, `gate`, `fidelity`,
`archive <change>`, `dial show`, `dial move`, and later `promote`.

### Agent integration

`init` writes Claude Code skills (`shape`, `apply`, `measure`, `archive`) and a block
in `AGENTS.md`. They tell the agent to call `gate` before each step and to stop when
it fails. `instructions <artefact>` prints the template and guidance for an artefact,
so the guidance lives in the CLI rather than in copies.

### Hierarchy and promotion (last)

`config.yaml` may list `inherits:` paths to domain or organisation intent folders.
Inherited constraints and ethical considerations are merged in for `validate` and
`fidelity`; a project may extend them, and `validate` fails on a silent override.
`promote` copies a proven criterion or constraint upward and replaces it locally with
a reference. Built only after the rest is in use.

### Ethical considerations for OpenIntend itself

The ledger measures people as well as agents. By default it records only
`human` or `agent:<name>`, never an individual's name, so it cannot be used as a
per-person performance record. Approvals do record who approved, because
accountability is their purpose.

## Building it with itself

| # | Change | From then on |
|---|---|---|
| 0 | Seed, by hand: OpenIntend's own intent files, all dials Red, empty ledger | the repository describes itself in its own format |
| 1 | Intent format and `validate` | intent files are machine-checked |
| 2 | Govern one change in a small handover-list application outside OpenIntend | a reviewer sees a passing implementation miss the user goal, reopens intent, reviews the correction and archives it once |
| 3 | Generalize the walkthrough to multi-capability deltas, `new`, `status` and `instructions` | teams can run the same loop across an existing project |
| 4 | Amber and Green gates, spot-checks and `dial move` | each agent earns autonomy from reviewed work on that step and risk |
| 5 | `init` and agent skills | agents drive the workflow from installed skills |
| 6 | Hierarchy and `promote` | optional |

Change 2's approved scope is `openintend/changes/governed-walkthrough/design.md`. The
owner trimmed it on 2026-11-21: per-agent dials, the evidence reader, per-step review
scores, `force_high`, locking and recovery from an interrupted archive described in
the sections above are the target design and are deferred to later changes.

Change 2 implements the Red path through the real CLI for one new capability. The
application runs in a separate local project with its own config, intents and ledger.
Its standard-risk change concerns the handover list. OpenIntend's change delivering
the walkthrough is high risk because it introduces approval and ledger code. Each
project records its own decisions. The new CLI governs the application run. The tooling change uses the bootstrap
procedure for any multi-capability merge that change 3 will introduce. Such a
manual archive is historical and supplies no promotion evidence. The implementation
plan defines the two reviews, the low-risk acceptance case and the archive failure cases.

Every change after the seed has an intent, design, tasks and fidelity report. Use
each delivered command from the following change onward and record any manual
deviation. All bootstrap dials stay Red. Changes to gates, approvals and the ledger
are high risk.

## Left to the builder

- Internal module layout and parser implementation.
- Exact wording of templates, instructions and error messages.
- The precise YAML shape of `change.yaml`, `dials.yaml` and `config.yaml`, within what
  is described above.
- Whether correctness evidence is read from a test reporter or entered by hand in the
  first version.

## Calls made without asking

- Overall fidelity is the minimum of four numeric dimensions. Zero scenarios leave both correctness and overall unscored.
- “Sustained” means every one of the last N qualifying observations on the same dial meets its threshold.
- Three risk classes with the element requirements in the table above.
- `approve` needs an interactive terminal.
- The ledger records implementer kind, not names.
- Claude Code is the first supported agent.
