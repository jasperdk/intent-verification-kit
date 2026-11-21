# OpenIntend — design

Date: 2026-11-21
Status: awaiting approval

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

- TypeScript on Node 20+, ESM, published to npm as `openintend`, binary `openintend`.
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
  dials.yaml                  dial position per step and risk class, with history
  ledger.jsonl                append-only fidelity ledger
  intents/
    <capability>/intent.md    source of truth
  changes/
    <change>/
      change.yaml             risk class, implementer, approvals
      intents/<capability>/intent.md   delta against the source of truth
      design.md
      tasks.md
      fidelity.md             evidence and scores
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

### Workflow and gates

Steps: `intent` → `design` → `tasks` → `implement` → `fidelity` → `archive`.
`implement` has no gate, as in IDD. Every other step has a dial per risk class in
`dials.yaml`.

- **Red:** `openintend gate <change> <step>` exits non-zero until
  `openintend approve <change> <step>` has recorded an approval (who, when, hash of
  the artefact approved). Editing the artefact afterwards invalidates the approval.
- **Amber:** the gate passes and the step is added to a spot-check list shown by
  `status`.
- **Green:** the gate passes and a notification line is recorded.

`approve` requires an interactive terminal and a typed confirmation, and refuses to
run otherwise. This raises the bar; it does not make impersonation impossible. A
determined agent with shell access could still forge the file, and the documentation
says so.

Permanently Red, not movable by `dial move`: the `intent` step (strategic and ethical
decisions) for all risk classes, and `archive` for `high` (final approval).

### Fidelity

`openintend fidelity <change>` builds `fidelity.md` from the merged intent: one row
per criterion, scenario, constraint and ethical consideration. Each row gets a status
and a pointer to evidence (a test name, a file, a note).

- **Completeness:** share of rows addressed. Computed.
- **Correctness:** share of scenarios with passing evidence. Computed; a configured
  test command may supply pass/fail.
- **Consistency:** 0–100 with a required note. Entered by a reviewer.
- **Alignment:** 0–100 with a required note. Entered by a human, always.

The overall score is the lowest of the four, so a weak dimension cannot be averaged
away. This is a design call; IDD does not define an aggregate.

`archive` refuses to run without a complete `fidelity.md`, then appends one ledger
line: date, change, risk, implementer kind (`human` or `agent:<name>`), the four
scores and the overall. Human and agent work use the same ledger and the same rules.

### Moving a dial

`openintend dial move <step> <risk> <red|amber|green>`:

- towards Red: always allowed.
- to Amber: the last 20 ledger entries for that risk class all score 85 or more.
- to Green: the last 50 all score above 95.
- permanent Reds: refused.

Every move is appended to the dial's history with the ledger lines that justified it.
"All of the last N" is this project's reading of IDD's "sustained".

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
| 2 | `new`, `status`, `instructions`, deltas, `archive` | changes are created and archived by the tool |
| 3 | Dials, `approve`, `gate` | gates are enforced, not just followed |
| 4 | `fidelity`, ledger, `dial move` | scores are generated and dial moves are evidence-checked |
| 5 | `init` and agent skills | agents drive the workflow from installed skills |
| 6 | Hierarchy and `promote` | optional |

Rules for the bootstrap:

- Every change, including 1, has a change folder with intent delta, design, tasks and
  fidelity report, written by hand where the command does not exist yet.
- Each change is planned in detail only when it starts, in its own `tasks.md`. The
  implementation plan written now covers changes 0 and 1.
- As soon as a command exists, the next change must use it. Any step done by hand
  after that is recorded in the change's `fidelity.md` as a deviation.
- All dials stay Red for the whole build. Seven changes cannot produce the 20 entries
  needed to move one.
- Changes to gates, approvals and the ledger are `high` risk.

## Left to the builder

- Internal module layout and parser implementation.
- Exact wording of templates, instructions and error messages.
- The precise YAML shape of `change.yaml`, `dials.yaml` and `config.yaml`, within what
  is described above.
- Whether correctness evidence is read from a test reporter or entered by hand in the
  first version.

## Calls made without asking

- Overall fidelity is the minimum of the four dimensions.
- "Sustained" means every one of the last N entries meets the threshold.
- Three risk classes with the element requirements in the table above.
- `approve` needs an interactive terminal.
- The ledger records implementer kind, not names.
- Claude Code is the first supported agent.
