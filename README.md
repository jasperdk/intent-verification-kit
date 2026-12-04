# OpenIntend

Intent-driven development in your repository: intent files, approvals that gate each
step, and a fidelity ledger, enforced by a CLI.

When a coding agent does most of the implementation, a specification is not enough.
Someone still has to decide whether the plan is right, whether the result serves its
purpose, and whether it should become the source of truth. OpenIntend makes those
three decisions explicit. It is a small CLI plus a folder of Markdown and YAML
(`openintend/`) in your repository:

- **Intent files** describe what must be true, in six fixed elements.
- **Gates** block a step until a person has approved exactly the files on disk.
- **Fidelity reports** compare what was built with what was meant, row by row.
- **The ledger** records one line per finished change, with its scores.

OpenIntend is built with itself: every change to this repository goes through the
workflow below. The concepts come from Intent-Driven Development
([intentdrivendevelopment.org](https://intentdrivendevelopment.org)).

## Contents

- [Install](#install)
- [The workflow in brief](#the-workflow-in-brief)
- [Project layout](#project-layout)
- [Intent files](#intent-files)
- [Risk classes](#risk-classes)
- [Changes](#changes)
- [Commands](#commands)
- [The fidelity report](#the-fidelity-report)
- [The ledger](#the-ledger)
- [Limits](#limits)
- [Not built yet](#not-built-yet)
- [Development](#development)

## Install

Requires Node.js 26 or later. OpenIntend is installed from source:

```sh
git clone https://github.com/Simplicitdk/OpenIntend.git
cd OpenIntend
npm ci
npm run build
npm link            # puts `openintend` on your PATH
```

A project is any folder that contains `openintend/config.yaml`. Commands look for it
in the current folder and then upwards, so they work from any subfolder. There is no
`init` command yet; create the files by hand:

```sh
mkdir -p openintend/intents openintend/changes
printf 'version: 1\ndefault_risk: standard\n' > openintend/config.yaml
touch openintend/ledger.jsonl
```

To try the whole loop on a small example in about ten minutes, follow the
[handover walkthrough](examples/handover/README.md).

## The workflow in brief

A change moves through five steps. Each has a gate, and a gate is open only while a
person's approval matches the files as they are now.

| Step | What is written | Who decides |
|---|---|---|
| `intent` | What must be true, and why | You approve the plan: one confirmation covers intent, design and tasks |
| `design` | How it will be built | |
| `tasks` | The work, in order | |
| (implement) | Code and tests. No gate of its own | |
| `fidelity` | A report with evidence for every item of the intent | You review it: scores and a decision |
| `archive` | The intent becomes the source of truth | You approve the archive |

So a finished change asks you for three decisions:

```sh
openintend new <change> --capability <name>   # start it; fill in the templates
openintend approve <change>             # 1. the plan is right
# ... the agent or you implement, then prepare and fill the report:
openintend fidelity <change>
openintend fidelity <change> --review   # 2. the result serves its purpose
openintend approve <change>             # 3. it should become the source of truth
openintend archive <change>
```

An agent can run `new`, `validate`, `gate`, `fidelity <change>` and `archive`. It cannot run
`approve` or `fidelity --review`: those record a person's decision and refuse to run
without an interactive terminal.

## Project layout

```
openintend/
  config.yaml                       project settings
  ledger.jsonl                      one line per archived change; append-only
  intents/
    <capability>/intent.md          the source of truth for a capability
    <capability>/capability.yaml    the risk the capability is validated at
  changes/
    <change>/
      change.yaml                   ID, risk, who performed each step, approvals, reviews
      intents/<capability>/intent.md   the intent as this change wants it, or
      intents/<capability>/delta.md    what changes in an existing capability's intent
      design.md
      tasks.md
      progress.md                   which tasks are done (not covered by any approval)
      issues.yaml                   optional: per-task issue data (not covered by any approval)
      fidelity.md                   the report, once prepared (for flow: 2, written by verify)
      verify.yaml                   flow: 2 only: every verify run, written by verify
      reviews/01/, 02/, ...         a snapshot of what was reviewed, per review
    archive/YYYY-MM-DD-<change>/    finished changes, moved here whole
```

A **capability** is one thing the system can do, named by its folder path under
`intents/`. Nested folders such as `billing/invoices` are allowed. No segment of a
capability path may be `intent.md`, `delta.md`, `spec.md` or `capability.yaml`, in
any case (`Intent.md` too), the files OpenIntend reads or writes in a capability folder: `new` refuses such a path,
`validate` reports it as `reserved-capability-name` and `archive` refuses a change that
touches one. A project that already has such a capability must rename it. A
**change** is a folder under `changes/` that is not in `archive/`.

`config.yaml`:

```yaml
version: 1
default_risk: standard    # low, standard or high; standard when omitted
verify:
  timeout_seconds: 600    # time limit per check command for `verify`; 600 when omitted
```

`capability.yaml` holds one key, `risk`, and is written by `archive`. Do not edit
`intents/`, `ledger.jsonl` or `changes/archive/` by hand.

## Intent files

An intent file is Markdown with a title and up to six second-level headings, spelled
exactly as here (case does not matter):

```markdown
# Shift handover

## Intent
Why this exists, the problem, and the outcome that defines success.

## Domain Context
Terms and entities, in the project's own language.

## Success Criteria

### Criterion: The note lists outstanding tasks
The handover SHALL list the title of every task that is not done.

#### Scenario: One task done, one open
- GIVEN two tasks, one of them done
- WHEN the handover is printed
- THEN only the open task's title appears

## Validation
What must be tested, edge cases, behaviour on failure.

## Constraints

### Constraint: Read only
The handover never changes the task list.

## Ethical Considerations
Who is affected, what harm could arise, whether this should exist.
```

Rules:

- Criteria are `### Criterion: <name>` under Success Criteria. Scenarios are
  `#### Scenario: <name>` under a criterion. Constraints are `### Constraint: <name>`
  under Constraints. The other four elements are prose.
- A scenario must contain both `WHEN` and `THEN`.
- A criterion should say `SHALL` or `MUST` (a warning if not).
- Names must be unique within an intent, compared without regard to case.
- Headings inside fenced code blocks are ignored.
- An element that holds only an HTML comment counts as empty.

### Intent-first files (`flow: 2`)

A change whose `change.yaml` has `flow: 2` uses two other formats: a short intent a
person approves, and a spec the agent derives from it. The format above is then the
*old format*. The rest of the `flow: 2` workflow is not built yet (see
[Not built yet](#not-built-yet)).

The intent (`intents/<capability>/intent.md`) has six elements: Intent, Domain
Context, Outcomes, Constraints, Out of Scope and Ethical Considerations.

```markdown
# Shift handover

## Intent
Why this exists, the problem, and what success looks like for the people it serves.

## Domain Context
Terms and entities, in the project's own language.

## Outcomes

### Outcome: The next shift knows what is left
Someone coming on shift can see what still has to be done without asking anyone.

## Constraints

### Constraint: Read only
The handover never changes the task list.

## Out of Scope
What this deliberately does not do.

## Ethical Considerations
Who is affected, what harm could arise, whether this should exist.
```

- Outcomes are `### Outcome: <name>` under Outcomes: one or two sentences about what
  is true once the work is done. Constraints are as above. The other four elements are
  prose.
- An intent holds no scenarios: a `#### Scenario:` heading or a `GIVEN`, `WHEN` or
  `THEN` list line is the error `scenario-in-intent`.

| Risk | Elements `validate` requires in an intent |
|---|---|
| `low` | Intent, and at least one outcome or one constraint |
| `standard` | plus Domain Context, at least one outcome |
| `high` | all six; Ethical Considerations and Out of Scope must not be empty |

The spec (`specs/<capability>/spec.md` in the change, `spec.md` beside a canonical
`intent.md`):

```markdown
# Spec: shift-handover

## Criteria

### Criterion: The note lists outstanding tasks
Serves: The next shift knows what is left
The handover SHALL list the title of every task that is not done.

#### Scenario: One task done, one open
- GIVEN two tasks, one of them done
- WHEN the handover is printed
- THEN only the open task's title appears
- CHECK: `npx vitest run tests/handover.test.ts -t "one done, one open"`

## Constraint Checks

### Constraint: Read only
- CHECK: `npx vitest run tests/handover.test.ts -t "does not write"`

## Assumptions

### Assumption: Cancelled tasks count as done
The intent does not mention them; nobody has to act on them.
```

- The title starts `Spec:`.
- A criterion has a `Serves:` line naming one or more outcomes or constraints of the
  intent, separated by commas. Every name must exist in the intent.
- At `standard` and `high`, every outcome is served by at least one criterion.
- Every criterion has a scenario, and every scenario has at least one `CHECK:` line
  holding one shell command in backticks.
- Every constraint is served by a criterion or listed under Constraint Checks. A
  constraint no command can check says `- CHECK: none (reason)`; a scenario may not.
- An assumption records a decision the agent made where the intent was silent.
- Names are unique, compared without regard to case.

Both files may be a `delta.md` instead. An intent delta (`# Delta: <capability>`) may
add, modify or remove outcomes and constraints and replace a prose element; a spec
delta (`# Spec delta: <capability>`) may add, modify or remove criteria, constraint
checks and assumptions. The operations are written as for the old format (see
[Deltas](#changes)).

How `validate` reads them:

- In a `flow: 2` change, the intent and the spec are checked merged with the
  canonical files, at the higher of the change's risk and the capability's stored
  risk. The spec is checked against the merged intent. Issues are reported against the
  change's file; issues of the merged file have no line and end
  `(in the merged intent)` or `(in the merged spec)`. A change that alters the intent
  but keeps the canonical spec has that spec checked against the changed intent, and
  its issues are reported against the change's intent file. A change that keeps the
  canonical intent (a spec-only change, or a capability named only under
  `capabilities:`) has that intent checked at the same risk; for a capability with no
  file in the change, the issues go against `change.yaml`, and only when `change.yaml`
  is validated: project-wide, or a folder or path that holds it.
- A change with an intent and no spec yet is valid, except for an old-format
  capability (below).
- A canonical intent with `Success Criteria` or `Validation` is old-format: it is
  checked by the old rules and gets the warning `old-format`. One with `Outcomes` or
  `Out of Scope`, or with a `spec.md` beside it, is checked by the new rules, and so is
  that `spec.md`. One with neither is checked by the old rules, without the warning.
- A `flow: 2` change that touches an old-format capability must supply a complete
  `intent.md` and `spec.md`; a delta against it is refused, and a complete `intent.md`
  without a `spec.md` is reported against that `intent.md`.

| Code | Level | Meaning |
|---|---|---|
| `old-format` | warning | A canonical intent in the old format; the next change to it must supply a complete `intent.md` and `spec.md` |
| `wrong-format-for-flow` | error | An old-format intent in a `flow: 2` change; an intent-first intent, a spec or a spec delta in a change without `flow: 2`; a canonical spec beside an old-format intent |
| `scenario-in-intent` | error | A scenario heading or a `GIVEN`/`WHEN`/`THEN` line in an intent-first intent |
| `no-outcome`, `no-outcome-or-constraint` | error | The intent has no outcome (standard, high), or neither an outcome nor a constraint (low) |
| `delta-against-old-format` | error | A delta for a capability whose canonical intent is old-format |
| `old-format-needs-complete-files` | error | A `flow: 2` change touches an old-format capability without a complete `intent.md` and `spec.md` |
| `spec-without-intent` | error | A spec, or a capability under `capabilities:`, with no intent in the change or under `openintend/intents`; a capability with no file in the change is reported against `change.yaml` |
| `unknown-serves`, `unknown-constraint` | error | A `Serves:` name, or a Constraint Checks item, that the intent lacks |
| `outcome-not-served`, `constraint-not-covered` | error | An outcome no criterion serves (standard, high); a constraint neither served nor listed |
| `criterion-without-serves`, `scenario-without-check`, `constraint-without-check`, `check-malformed`, `scenario-check-none` | error | A criterion without `Serves:`; a scenario or constraint check without a `CHECK:` line; a `CHECK:` line that is neither one command in backticks nor `none (reason)`; `none` in a scenario |

## Risk classes

Every change declares `risk: low | standard | high` in `change.yaml` (the project's
`default_risk` when omitted). Risk decides how much the intent must contain:

| Risk | Elements `validate` requires |
|---|---|
| `low` | Intent, Constraints (with at least one constraint) |
| `standard` | plus Domain Context, Success Criteria (each criterion with a scenario), Validation |
| `high` | all six; Ethical Considerations must not be empty |

A capability keeps the risk it was archived with in `capability.yaml`. Archiving a
later change never lowers it: the stored risk becomes the higher of the two.

Risk also changes one prompt: approving the archive of a `high` change asks you to
type the change ID instead of `y`.

## Changes

`change.yaml` is written by `openintend new` (or by hand) when a change is opened, and
by the CLI after that:

```yaml
id: monthly-report            # must equal the folder name
risk: standard
implementer: agent:claude     # "human" or "agent:<name>", never a person's name
performers:                   # optional; who did each step
  intent: human
  design: agent:claude
  tasks: agent:claude
  implement: agent:claude
approvals: []                 # written by `openintend approve`
```

A change ID starts with a letter or digit and may contain letters, digits, `.`, `_`
and `-`. `archive` is not allowed as an ID.

Three keys belong to the intent-first workflow, which is not built yet (see the
`intent-first` change). Each is optional; a change without them works as described
here.

```yaml
flow: 2                       # leave it out for the workflow described in this README
corrects: [shift-handover]    # archived changes this change corrects
capabilities: [shift-handover] # capabilities touched beyond intents/ and specs/
```

`flow` may only be `1` or `2`. In a `flow: 2` change, `corrects` must be a list of
change IDs, `capabilities` a list of capability paths, and every `reviews:` entry a
complete review record (`seq`, `n`, `by`, `at`, `decision`, `intent`, `spec`, and
optionally `reason` and `run`, a positive whole number). Anything else is a broken project file: every command that
reads the change exits `2`. A change without `flow: 2` ignores `corrects` and
`capabilities`.

The change's `intents/<capability>/intent.md` is a **complete** intent file: for a new
capability it is the whole intent, and for an existing one it is the whole intent as
it should read afterwards. Archiving replaces the canonical file with it.

For an existing capability the folder may instead hold a `delta.md`, never both. A
delta names only what changes:

```markdown
# Delta: <capability>

## ADDED Criteria
### Criterion: <new name>
...
## MODIFIED Criteria
### Criterion: <existing name>
<the whole criterion as it should now read, with all its scenarios>
## REMOVED Criteria
### Criterion: <existing name>
<why it is removed>

## ADDED Constraints / ## MODIFIED Constraints / ## REMOVED Constraints

## REPLACED Validation
<the whole element as it should now read>
```

`REPLACED` works for Intent, Domain Context, Validation and Ethical Considerations.
Between the title and the first operation a delta may hold only HTML comments, as
the template does: any other text there is not part of an operation, so it would be
lost, and `validate` reports it (`mislevelled-heading`).
The merged intent is the canonical intent with the delta applied. `validate`, the
digests, `approve`, `fidelity` and `archive` read delta files.

### How approvals work

An approval records the step, who approved, when, and a digest of what was approved.
The digests are chained: the intent digest covers the change ID, its risk and every
`intent.md` and `delta.md` in the change; design covers `design.md` and the intent digest; tasks, fidelity and
archive follow the same way. Editing anything upstream therefore makes every
approval downstream stale.
A digest covers a file's exact bytes: a file that is not valid UTF-8 is hashed as
its bytes, so changing even an invalid byte makes the approval stale.

A gate is closed for one of three reasons:

| Reason | Meaning |
|---|---|
| `no approval` | Nobody has approved the step |
| `stale` | A file the approval covers has changed since |
| `superseded by reopen` | A later review decided `reopen`, so the plan must be approved again |

The archive approval also records the canonical intents it was made against. If they
change before `archive` runs, the approval is stale and the merge must be reviewed
again.

## Commands

Every command exits `0` on success, `1` when the workflow refuses or a check fails,
and `2` for wrong usage, a broken project file, or when no project is found. A project
file that is there but cannot be read, such as a canonical `intent.md` without read
permission, is a broken project file: the command prints one line,
`Cannot read <path>: <reason>`, and writes nothing.

### `openintend new <id> [--risk <class>] [--implementer <who>] [--capability <path>]... [--corrects <change>]...`

Starts an intent-first (`flow: 2`) change in `openintend/changes/<id>/` and prints the
files it created, one per line. `new` cannot create a change without `flow: 2`.

- `change.yaml` with `id`, `risk` (default: the project's `default_risk`), `flow: 2`,
  `implementer` (default `human`; otherwise `agent:<name>` with no space in the name,
  never a person's name), `created` (today's date), `corrects` when given, and
  `approvals: []`. Every value is written quoted, so an ID such as `123` or `true`
  stays a string.
- `design.md`, `tasks.md` and `progress.md`.
- For each `--capability`: `intents/<capability>/delta.md` when the capability has a
  canonical intent in the intent-first format, otherwise a complete
  `intents/<capability>/intent.md`: for a new capability, and for one whose canonical
  intent is in the old format (`Success Criteria`), which a delta cannot apply to. A
  capability path may be nested (`billing/invoices`); repeating one creates it once. No
  segment may be `intent.md`, `delta.md`, `spec.md` or `capability.yaml`.
- No `specs/` folder: the agent writes the spec once the intent is approved
  (`openintend instructions spec`).
- `--corrects <change>` (repeatable) names an archived change this one corrects. Each
  must have an archive line in the ledger; otherwise `new` exits `1` with
  `"<change>" is not an archived change` and writes nothing.

The templates hold guidance in HTML comments, which `validate` treats as empty, so a
fresh change fails `validate` (`empty-element` for an intent template, `delta-empty`
for a delta template) until the templates are filled in. The intent template carries
one `### Outcome: <name>` heading to rename. For a capability whose canonical intent
is in the old format, `validate` also reports `old-format-needs-complete-files` until
the change holds a complete `specs/<capability>/spec.md`.

`new` only creates a folder that did not exist. It exits `1` and writes nothing when
the ID is already an open change, has an event in the ledger, or has an archive folder
`openintend/changes/archive/<date>-<id>`. An invalid ID, risk, implementer, capability
path or `--corrects` ID exits `2` and writes nothing. It records no approval.

### `openintend validate [path] [--risk <class>] [--json]`

Checks intent files against the elements their risk requires.

- Without `path`: every intent under `openintend/intents/` and every open change,
  including each `delta.md` in a change's `intents/` folder. A `delta.md` anywhere
  else is ignored.
- With `path`: that file, or every `intent.md`, `spec.md`, change `delta.md` and change
  `change.yaml` under that folder.
- It also reads `spec.md` files and the files of `flow: 2` changes; see
  [Intent-first files](#intent-first-files-flow-2).
- An intent in a change is checked at the change's risk; a canonical intent at its
  stored risk, or the project default.
- A `delta.md` is checked against the canonical intent, and its issues are reported
  against the delta file with their line. If it has no errors, the merged intent is
  validated at the higher of the change's risk and the capability's stored risk; those
  issues are reported against the delta file without a line, each message ending
  `(in the merged intent)`.
- `--risk` checks everything at the given class instead. It is a diagnostic; it does
  not change what `archive` requires.

Output is one line per issue, `path:line level code message`, then a summary. Exit `1`
if there is any error; warnings do not fail.

| Code | Level | Meaning |
|---|---|---|
| `missing-title` | error | No `# <Capability>` title |
| `missing-element` | error | A required element is absent |
| `empty-element` | error | A required element has no content |
| `duplicate-element` | error | An element heading appears twice |
| `duplicate-item` | error | Two criteria, or two constraints, share a name |
| `no-criterion-items` | error | Success Criteria has text but no `### Criterion:` |
| `no-constraint-items` | error | Constraints has text but no `### Constraint:` |
| `criterion-without-scenario` | error | A criterion has no scenario (standard and high) |
| `scenario-not-testable` | error | A scenario lacks `WHEN` or `THEN` (standard and high) |
| `mislevelled-heading` | error | A criterion, scenario or constraint heading at the wrong level or place; in a delta, also any heading whose text would not be applied: an extra `#` title, or a heading outside every operation and item; and any text under an ADDED, MODIFIED or REMOVED operation that no item holds, such as text before its first item or under a misplaced heading; and any text between the title and the first operation other than HTML comments |
| `criterion-not-normative` | warning | A criterion says neither `SHALL` nor `MUST` |
| `unknown-heading` | warning | A `##` heading that is not one of the six elements |
| `delta-item-exists` | error | ADDED names an item the canonical intent already has |
| `delta-item-missing` | error | MODIFIED or REMOVED names an item the canonical intent lacks |
| `delta-removal-without-reason` | error | A REMOVED item has no reason |
| `delta-unknown-operation` | error | A `##` heading in a delta that is not an operation |
| `delta-replace-not-allowed` | error | REPLACED names an element other than the four prose elements |
| `delta-empty` | error | A delta with no operations, or an operation with nothing in it |
| `delta-duplicate-operation` | error | An operation heading appears twice |
| `delta-for-new-capability` | error | A delta for a capability with no canonical intent: use `intent.md` |
| `intent-and-delta` | error | A capability folder holds both `intent.md` and `delta.md` |
| `reserved-capability-name` | error | A capability path, in a change (`intents/`, `specs/` or `capabilities:`, reported against `change.yaml`) or under `openintend/intents`, has a segment named `intent.md`, `delta.md`, `spec.md` or `capability.yaml` |

`--json` prints `{ "files": [{ "path", "risk", "issues" }], "errors", "warnings" }`.

### `openintend gate <change> <step> [--json]`

Reports whether a step has a current approval. `step` is `intent`, `design`, `tasks`,
`fidelity` or `archive`. Exit `0` when open, `1` when closed.

```
$ openintend gate monthly-report design
monthly-report design: closed (stale)
```

`--json` prints `{ "change", "step", "open": true, "by", "at" }` or
`{ "change", "step", "open": false, "reason" }`. Agents call this before starting a
step and stop when it exits `1`.

For a `flow: 2` change the steps are `intent`, `review` and `archive`; `design` and
`tasks` answer as `intent`, and `fidelity` exits `2`. An open gate prints what opened
it, and `--json` adds `"note"` when there is one.

| Step | Open when | Closed reasons |
|---|---|---|
| `intent` | The latest intent approval matches `change.yaml` and `intents/` as they are now, the canonical intents it was made against have not changed, and no later review decided `reopen` | `no approval`, `stale`, `canonical changed`, `superseded by reopen` |
| `review` | Below `high` effective risk: always (`not asked at this risk`). At `high`: the latest review decided `accept` or `accept-deviation` on the current merged intent and spec | `intent closed`, `no review`, `stale`, `decided <decision>` |
| `archive` | `intent` and `review` are open and the latest run in `verify.yaml` passed on the current merged intent and spec | the first closed gate's reason, `no verify run`, `last verify run failed`, `verified against other files` |

Editing a spec, `design.md` or `tasks.md` does not close the `intent` gate. An edit that
changes the merged spec makes an earlier `high` review `stale`, and `archive` needs a
new passing verify run on it. `gate <change> archive` reports the last recorded run;
`archive` runs the checks again itself.

### `openintend status [change] [--json]`

Shows where a change stands and the single next step, with whose it is. It reads
only: it writes nothing and records nothing.

```
$ openintend status monthly-report
monthly-report (risk standard)
  intent: open
  design: open
  tasks: open
  fidelity: open
  archive: closed (no approval)
Review 1: accept by A. Reviewer at 2026-11-21T10:00:00.000Z (overall 92)
Report: 7 row(s), 0 not addressed; completeness 100, correctness 100
Tasks done: 3
Next (owner): openintend approve monthly-report
```

The output is each step's gate, the latest review, the report's row count and scores,
the number of `- ` lines in `progress.md`, then `Next (<who>): <command>`. Some steps
add `Then (<who>): <command>` and a `Note:` line. `who` is `owner` or `implementer`.
Approvals and reviews are always the owner's.

The next step is the first of these that applies:

| State | Next step | Whose |
|---|---|---|
| An intent or delta of the change has validation errors | `openintend validate` | implementer |
| The latest review is `reopen` and the plan is not approved again | `revise the intent`, then `openintend approve <id>` | implementer, then owner |
| Any of `intent`, `design`, `tasks` is not current | `openintend approve <id>` | owner |
| No `fidelity.md`, or rows `not addressed` | `openintend fidelity <id>` (implement the tasks, then fill the report) | implementer |
| The latest review is `correct` and the report's `Implementation:` is unchanged | correct the implementation and update the reference in `fidelity.md` | implementer |
| No accepting review | `openintend fidelity <id> --review` | owner |
| The fidelity gate is closed | `openintend approve <id> fidelity` | owner |
| The archive gate is closed | `openintend approve <id>` | owner |
| Everything current | `openintend archive <id>` | implementer |

For an intent-first change (`flow: 2`) the output shows the three gates, the last
verify run and the tasks done:

```
$ openintend status shift-handover
shift-handover (risk high, flow 2)
  intent: open (approved by A. Reviewer at 2026-12-01T09:00:00.000Z)
  review: closed (no review)
  archive: closed (no review)
Run 2: passed at 2026-12-01T11:00:00.000Z (3 check(s): 3 passed, 0 failed, 0 unchecked)
Tasks done: 2
Next (owner): openintend review shift-handover
```

The first line adds `effective <risk>` when a capability the change touches is stored
at a higher risk than the change's. The run line ends with `; made against other files`
when the merged intent or spec has changed since the run, and reads `Run: none` before
the first run. The next step is the first of these that applies:

| State | Next step | Whose |
|---|---|---|
| A file of the change has validation errors | `openintend validate` | implementer |
| The latest review is `reopen` and the `intent` gate is closed | `revise the intent`, then `openintend approve <id>`; the note is the review's reason | implementer, then owner |
| The `intent` gate is closed | `openintend approve <id>` | owner |
| A capability with an intent has no spec | `openintend verify <id>` (derive the spec and implement it first) | implementer |
| The latest review is `correct` and no verify run is newer | `correct the implementation, then openintend verify <id>`; the note is the review's reason | implementer |
| No verify run, or the last one failed or was made against other files | `openintend verify <id>` | implementer |
| A review is asked (effective risk `high`) and the `review` gate is closed | `openintend review <id>` | owner |
| Everything current | `openintend archive <id>` | implementer |

Without `change` it lists every open change of either flow, sorted by ID, as
`<id>  <risk>  <who>: <command>`, or prints `No open changes.` A change whose
`change.yaml` cannot be read is listed as
`<id>  unreadable  implementer: fix openintend/changes/<id>/change.yaml, then openintend status (<error>)`
instead of stopping the list; any other broken project file still exits `2`.

A change that is not open but is in the ledger prints `<id>: archived on <date>` and
exits `0`. An unknown change exits `2`.

`--json` prints `{ "change", "risk", "gates", "review", "report", "progress", "next" }`
in that order: `gates` is `{ "intent": { "open", "reason"? }, … }` in step order,
`review` is `{ "n", "decision", "reason"?, "by", "at", "overall" }` or `null`, `report`
is `{ "implementation", "rows", "notAddressed", "completeness", "correctness" }` or
`null`, `progress` is the list of tasks done, and `next` is
`{ "command", "who", "then"?, "note"? }`. For a `flow: 2` change it prints
`{ "change", "risk", "flow", "gates", "run", "decision", "progress", "next" }`: `gates`
is `{ "intent", "review", "archive" }`, each `{ "open": true, "by"?, "at"?, "note"? }`
or `{ "open": false, "reason" }`; `run` is the last verify run as recorded in
`verify.yaml` plus `"current"`, or `null`; `decision` is
`{ "n", "decision", "reason"?, "by", "at", "run"? }` or `null`. Without `change`:
`{ "changes": [{ "change", "risk", "next" }] }`, where `risk` is `null` for an
unreadable `change.yaml` and `next.note` holds the error; for an archived change:
`{ "change", "archived": true, "date" }`.

### `openintend instructions <artefact> [--json]`

Prints what an artefact is for, what a good one contains, the rules `validate` and the
gates apply to it, and its template. `artefact` is `intent`, `delta`, `spec`,
`design`, `tasks` or `fidelity`, and each describes the intent-first (`flow: 2`)
format. The `intent`, `delta`, `design` and `tasks` templates are the ones
`openintend new` writes and `spec` is the one the agent fills in after the intent is
approved, with `<capability>` or `<id>` in place of the name. `fidelity` shows the
report `openintend verify` writes. It writes nothing.

```
$ openintend instructions spec
A spec says how the agent will show that an approved intent is met: ...

A good one contains:
- A title "# Spec: <capability>".
...

Rules:
- Every Serves: name exists in the intent (unknown-serves); ...
...

Template:

# Spec: <capability>
...
```

The `spec` rules explain `Serves:`, `CHECK:` lines, `CHECK: none (<reason>)` under
Constraint Checks (a scenario may not use `none`) and Assumptions. The `delta` rules name every operation, for intent and spec deltas, and every
`delta-*` issue code `validate` reports. An unknown artefact, or running outside a project, exits `2`.

`--json` prints `{ "artefact", "purpose", "contains", "rules", "template" }` in that
order; `contains` and `rules` are lists of strings.

### `openintend show <name> [--json]`

Prints an intent in outline. It writes nothing.

`name` is an open change or a capability path. For a capability it shows the
canonical intent. For a change it shows, for each capability the change touches, the
intent as it will be once the change is archived (the complete file, or the canonical
intent with the delta applied), with a marker in the first column.

For an old-format intent and a change without `flow: 2`, the outline is each criterion
with the scenarios that sit under it, then each constraint. For an intent-first
capability (one with `## Outcomes` or `## Out of Scope`, or a `spec.md` beside it)
and a `flow: 2` change, it is each outcome, each constraint, then each criterion of
the spec with what it serves and its scenarios:

```
$ openintend show shift-handover
shift-handover
  Outcome: The next shift knows what is left
  Constraint: Read only
  Criterion: The note lists outstanding tasks → The next shift knows what is left
    Scenario: One task done, one open
```

A `flow: 2` change is marked against the canonical intent and spec. A change without
a spec yet shows its intent only. A change to an old-format capability shows its
complete files as all added.

| Marker | Meaning |
|---|---|
| `+` | added: not in the canonical intent |
| `~` | modified: a criterion whose statement (with its `Serves:` line) or any scenario differs, or an outcome, constraint or scenario whose text differs |
| `-` | removed: listed from the canonical intent, after the items of its kind that remain |
| blank | unchanged |

```
$ openintend show fix-totals
reports
  Criterion: Totals are shown
    Scenario: One month
+ Criterion: Totals are rounded
+   Scenario: Half up
- Constraint: Old rule
```

Differences in trailing whitespace and blank lines do not count as changes. A
capability with no canonical intent shows every item as `+`. A scenario is listed
under the criterion it sits in, even when it was meant for another one, so a
misplaced scenario is easy to spot; a scenario heading outside any criterion is not
listed (`validate` reports it).

`show` reports only the errors that stop it from working out the merged intent: a
delta that does not fit the canonical intent (the `delta-*` codes, for example a
delta that removes a criterion the capability does not have) and a capability folder
holding both `intent.md` and `delta.md` (`intent-and-delta`). Those issues are listed
under the capability name in the format `validate` uses, the canonical outline is
shown unmarked, and the command still exits `0`. It does not validate the intent
itself: a complete intent, or a delta that applies cleanly, whose result breaks the
intent rules (for example `missing-element` for a missing Validation section) is
shown as proposed, with no issues. Run `openintend validate` to see those errors.

An open change wins over a capability of the same name; the first line then says
`"<name>" is both a change and a capability; showing the change.` A name that is
neither, or running outside a project, exits `2`.

`--json` prints `{ "kind", "name", "capabilities" }`: `kind` is `"change"` or
`"capability"`, and each entry of `capabilities` is `{ "capability", "source"?,
"issues"?, "items" }` (`source` and `issues` for a change only; `source` is `intent`
or `delta`). Each item is `{ "marker", "kind", "name", "scenarios" }` with `kind`
`criterion` or `constraint`, and each scenario is `{ "marker", "name" }`; an unchanged
item's marker is `""`.

For a `flow: 2` change each entry is `{ "capability", "intent", "spec", "items" }`,
where `intent` and `spec` are `{ "source", "file", "issues" }` (`source` is `file`,
`delta`, `canonical` or `none`). For an intent-first capability and a `flow: 2`
change, each item is `{ "marker", "kind", "name", "serves", "scenarios" }` with `kind`
`outcome`, `constraint` or `criterion`; `serves` and `scenarios` are empty except for
a criterion. For a `flow: 2` change, `show` lists the issues of both files. When the
intent has errors it shows the canonical outline unmarked; when only the spec has
errors, or there is no spec yet, it shows the marked intent without criteria.

### `openintend approve <change> [step]`

Records your approval. Needs an interactive terminal; there is no option to skip that.

Without `step` it approves what is next:

- every part of the plan (intent, design, tasks) that is not currently approved, with
  one confirmation; or
- the archive, once the plan is approved and the work has been accepted in a review.

It lists the files the approval covers, offers your git user name (Enter accepts it,
or type another), and asks you to confirm with `y`. Archiving a `high` change asks for
the change ID instead.

With `step` it approves only that step. A step cannot be approved before the one
before it, and `fidelity` cannot be approved before a review has accepted the work.

A `flow: 2` change has one approval, of its intent; `step` may only be `intent`, and
any other step exits `2`. The prompt lists `change.yaml` (ID, risk, the effective risk
when a touched capability is stored higher, `corrects` and `capabilities`) and each
file under `intents/`, then says what you will be asked next:

- at `low` and `standard` effective risk: *You will not be asked again: the change is
  archived when its checks pass.*
- at `high`: *You will be asked once more, to review the result before it is
  archived.*

You confirm with `y` at every risk. When the `intent` gate is already open it prints
`<change>: nothing to approve` and exits `0`.

### `openintend verify [change] [--json]`

Runs the checks of a `flow: 2` change. In order:

1. A change without `flow: 2` is refused (`"<id>" is not an intent-first change: use
   "openintend fidelity <id>"`), exit `1`.
2. A capability with an intent but no spec is refused (`<capability> has an intent but
   no spec: write openintend/changes/<id>/specs/<capability>/spec.md`), exit `1`.
3. The change's intents and specs are validated as `validate` does. An error exits `1`
   with the issues listed; **no command is run** and nothing is written.
4. Every distinct `CHECK` command of the merged spec of every capability the change
   touches runs once, one at a time, from the project root, through the shell. For a
   change that uses deltas that is the whole merged spec, so a regression in a
   criterion the change did not touch is caught. Each command has a time limit,
   `verify.timeout_seconds` in `config.yaml` (default 600); a value that is not a
   positive number is exit `2`, before anything runs.

A check **passes** when its command exits `0`. It is `failed` on any other exit and
`timed out` when it is stopped at the time limit or prints more than 16 MiB.

It then writes `fidelity.md` and appends the run to `verify.yaml` (`runs:`, a list of
`{ n, at, by, intent, spec, checks, passed, failed, unchecked, ok }`, where `intent`
and `spec` are the hashes of the merged files it ran against). `gate <change> archive`
reads the latest run. `fidelity.md` holds:

- `Verified: run <n> at <time>, <passed> of <checks> checks passed`;
- a table `| Capability | Kind | Item | Served by | Status | Changed |` with one row per
  outcome, criterion, scenario, constraint and assumption of every merged capability.
  A scenario takes the worst status of its checks (`timed out`, then `failed`, then
  `passed`); a criterion the worst of its scenarios; an outcome the worst of the
  criteria serving it, `unchecked` when none does; a constraint the worst of the
  criteria serving it and its own checks, `unchecked` when all it has is
  `CHECK: none (<reason>)`. An assumption has no status. `Changed` is `yes` for an item
  that is new or whose text differs from the canonical file (blank lines and trailing
  whitespace do not count);
- `## Failures`: each command that did not pass with the last 20 lines of its output
  (stdout, then stderr), or `None.`

It exits `0` only when validation has no error, at least one check ran and every check
passed. Otherwise it exits `1` and prints each failure with the end of its output, or
`no check ran`. `--json` prints `{ "change", "ok", "run", "rows", "failures", "issues" }`.

**Without a change** it runs the checks of every canonical `spec.md` under
`openintend/intents/`, each distinct command once, with the same time limit, and
**writes nothing**. This shows when the code has drifted from what was archived; CI
runs it on every pull request and on `main`. It prints one line per canonical
capability, then `<passed> of <checks> checks passed`, and each failure with the end
of its output on stderr:

- `<capability>: passed` when every check of its spec passed;
- `<capability>: failed` when one did not;
- `<capability>: pending <change>[, <change>]` when one did not and an open
  `flow: 2` change whose `intent` gate is open touches the capability. The
  repository is trunk-based, so an approved change's code lands before its archive
  replaces the canonical spec. A pending capability does not fail the run;
- `<capability>: skipped (old format)`, `skipped (no spec)` or `skipped (no check)`
  when its intent is old-format, it has no `spec.md`, or its spec has no command.

It exits `1` only when a capability is `failed`. When nothing ran (a new project, or
only skipped capabilities) it prints `Nothing to verify.` and exits `0`: the rule that
at least one check must run applies to a change, not to the project. `--json` prints
`{ "ok", "checks", "capabilities", "failures" }`.

`verify` runs commands taken from the spec with your permissions: treat a spec like a
script. A passing check proves only what its command tests.

### `openintend review <change>`

Records your review of a verified `flow: 2` change at `high` effective risk. Needs an
interactive terminal. In order, it refuses:

1. without an interactive terminal (`review needs an interactive terminal: ...`),
   exit `2`, before anything is read;
2. a change without `flow: 2` (`"<id>" is not an intent-first change: use "openintend
   fidelity <id> --review"`);
3. a change whose effective risk is not `high` (`<id>: no review is asked at risk
   "<risk>"`);
4. a closed `intent` gate (`<id>: the intent gate is closed (<reason>): run
   "openintend approve <id>" first`);
5. no verify run, a latest run that failed, or a latest run made against other merged
   files than the current ones (`<id>: <why>: run "openintend verify <id>" first`);
6. a latest review that decided `correct` with no verify run since.

Each of these exits `1`, and a broken `verify.yaml` exits `2`. It then shows the latest
run, the counts of what the change added or modified, every row that did not pass and
the `## Failures` section of `fidelity.md`, and asks for your name, a decision, and a
reason for anything but `accept`. An invalid answer is explained and asked again; after
three, nothing is recorded.

| Decision | Meaning | What happens next |
|---|---|---|
| `accept` | The result is right. Refused while any row is `unchecked` | The `review` gate opens; next is `archive` |
| `accept-deviation` | Accepted with known gaps; needs a reason | The `review` gate opens |
| `correct` | The intent is right, the result is not; needs a reason | Correct it, run `verify`, review again |
| `reopen` | The intent itself was wrong; needs a reason | The `intent` gate closes (`superseded by reopen`); revise the intent and approve it again |

The decision is written to `reviews:` in `change.yaml` with the hashes of the merged
intent and spec and the number of the verify run it was made on, and `fidelity.md`
and `verify.yaml` as reviewed are copied to `reviews/<nn>/`. A decision is tied to the
merged intent and spec: another verify run leaves it current, and an edit to either
makes it `stale`. If the change, its verify runs or `fidelity.md` change while you are
being asked, nothing is recorded.

The rows, their statuses and the counts are worked out again from the merged files the
latest run was made on. Whether that run passed, its number and its time are read from
`verify.yaml`, and the failures section from `fidelity.md`: both are written by
`verify`, and anyone who can write to the repository can edit them.

### `openintend fidelity <change>`

Creates or refreshes `fidelity.md` with a row for each item the change alters. Rows
come from the merged intent of each capability, whether the change holds a `delta.md`
or a complete `intent.md`:

- A new capability (no canonical intent yet): one row for every criterion, scenario
  and constraint, and one for Ethical Considerations when it has text.
- An existing capability, compared with its canonical intent by name
  (case-insensitively):
  - a criterion that is new or whose statement differs, with **all** its scenarios,
    because a changed statement can change what they must show;
  - a criterion whose set of scenarios differs, with its new or changed scenarios;
  - any other scenario whose text differs;
  - a constraint that is new or whose text differs;
  - Ethical Considerations, when its text differs and is not empty.

Trailing whitespace and blank lines do not count as differences, nor does a new order.
Removed items have no row, and neither do changes to Intent, Domain Context or
Validation. A change that only removes items gets a report with no rows: completeness
`100`, correctness and overall not scored. The reviewer still scores consistency and
alignment.

Statuses and evidence already entered are kept; rows for items that no longer
exist are dropped. It never touches the review. Exits `1` without writing anything when
a delta has errors (`"<id>" has delta errors: run "openintend validate"`). See
[The fidelity report](#the-fidelity-report).

### `openintend fidelity <change> --review`

Records your review of the report. Needs an interactive terminal. It shows the
computed scores and every row that is not `met`, then asks for:

1. **Consistency**, 0–100, and why: does the result fit its constraints and
   surroundings?
2. **Alignment**, 0–100, and why: does the result serve the purpose?
3. A **decision**, and a reason for anything but `accept`.
4. Your name.

An invalid answer is explained and asked again; after three, nothing is recorded.

| Decision | Meaning | What happens next |
|---|---|---|
| `accept` | The work is right. Only allowed when every row is `met` | The fidelity gate opens |
| `accept-deviation` | Accepted with known gaps; needs a reason | The fidelity gate opens; the ledger records the deviation |
| `correct` | The intent is right, the implementation is not | Fix it, change the `Implementation:` line, review again |
| `reopen` | The intent itself was wrong | Every plan approval is superseded; revise the intent and approve the plan again |

A review is refused when the report has no `Implementation:` reference, when a row is
still `not addressed` and the decision is an acceptance, or when the last review asked
for a correction and the implementation reference has not changed.

Each review is written into the report's `## Review` section and into `change.yaml`,
and the intents, design, tasks and report as reviewed are copied to
`reviews/<nn>/`.

### `openintend archive <change> [--json]`

Publishes a reviewed change. It checks everything before writing anything:

- all five gates are open;
- the latest review is an acceptance;
- `implementer` and `performers` are `human` or `agent:<name>`, with nothing after the
  name (no space, no line break), the same rule `new` applies;
- no capability the change touches has a segment named `intent.md`, `delta.md`,
  `spec.md` or `capability.yaml` (refused as `<capability>: "<name>" is a file name
  OpenIntend uses in a capability folder and cannot be a capability name`);
- every delta still fits the canonical intent (a delta issue is refused as
  `<capability>: <code>: <message>`);
- every merged intent validates at the risk it will be stored with: the higher of
  the change's risk and the capability's stored risk, so stored risk never falls;
- nothing that is not a regular file, such as the folder of a nested capability
  named `intent.md` or `capability.yaml` or a link to nothing, stands where it will write a capability's
  `intent.md` or `capability.yaml`;
- the capability's folder under `openintend/intents/`, and each folder above it, is
  missing or a folder (a link to a folder counts); a file or a link to nothing there
  is refused;
- archive writes only inside the project: an existing publish target, the
  capability's folder or any folder from `openintend/` down to it that resolves to a
  path outside the project is refused as `<capability>: <path> is a link to a path
  outside the project; archive writes only inside it`. Links that stay inside the
  project keep working, and a project reached through a linked path is not refused;
- it can write each `intent.md` and `capability.yaml`: an existing one must be
  writable, and for a missing one the nearest existing folder must be;
- `openintend/changes` can be written, `openintend/changes/archive` is missing or is a
  folder (a link to one counts) that can be written, and nothing, not even a link to
  nothing, stands at the archive folder for today.

If any check fails it exits `1`, lists every reason, and writes nothing. Otherwise it:

1. writes each merged intent (the complete `intent.md`, or the canonical intent with
   the `delta.md` applied) to `openintend/intents/<capability>/intent.md` and its risk
   to `capability.yaml`;
2. moves the change folder to `openintend/changes/archive/YYYY-MM-DD-<change>/`
   (the archived folder keeps the `delta.md`, not the merged text);
3. appends one event to `openintend/ledger.jsonl`.

Running it again for an archived change does nothing and exits `0`.

#### Archiving a `flow: 2` change

A `flow: 2` change is archived on passing checks; there is no archive approval. Before
running anything, `archive` collects every reason it cannot go ahead:

- no capability the change touches has a reserved segment name (as above), every
  delta fits its canonical file, and every capability with an intent has a spec;
- nothing that is not a regular file stands where it will write a capability's
  `intent.md` (only when the change supplies that capability's intent), `spec.md` or
  `capability.yaml`, the capability's folders are folders, none of them leads outside
  the project, and it can write there, as above;
- the archive destination can take the change, as above, with the same messages;
- the `intent` gate is open, and so is the `review` gate at `high` effective risk
  (`intent: <reason>`, `review: <reason>`, as `gate` reports them). When a
  capability's `capability.yaml` cannot be read, it is not read: the effective risk
  is the higher of the change's risk and every stored risk that can be read. If that
  is `high`, the review is checked; otherwise it is reported as
  `review not checked: the risk stored for <capability> cannot be read`;
- `implementer` and the `intent`, `spec` and `implement` performers are `human` or
  `agent:<name>`, with nothing after the name;
- every ID under `corrects:` is an archived change in the ledger.

If any of these fails it exits `1`, lists every reason, runs nothing and writes
nothing. Otherwise it runs every check of the merged spec, as `verify` does, and
records the run in `verify.yaml` and `fidelity.md` with `by: archive`. A stale
`verify.yaml` therefore never opens the archive. If a check fails, or validation finds
an error, it exits `1` and lists the failures; the run it recorded is the only thing it
writes.

When every check passes, it makes the checks above again. Archive publishes only what
was approved, verified and reviewed: if `change.yaml`, the change's intent or spec,
the canonical files or a stored risk changed while the checks ran, it exits `1`
(`the change or its canonical files changed while the checks ran`) and publishes
nothing. Otherwise it:

1. writes each capability's merged `intent.md` (only when the change supplies its
   intent; a spec-only change leaves the canonical `intent.md` as it is), its merged
   `spec.md`, and `capability.yaml` with the risk it is stored with;
2. moves the change folder, with its `verify.yaml`, to
   `openintend/changes/archive/YYYY-MM-DD-<change>/`;
3. appends one `v` 3 archive line to `openintend/ledger.jsonl`.

`--json` prints `{ "change", "archived", "capabilities", "event" }`, or on a refusal
`{ "change", "archived": false, "refusals", "run" }`, where `run` is the run archive
recorded or `null`.

### `openintend verdict <change> <met|partly|missed>`

Records your judgement of an archived change: whether the result met the intent. Needs
an interactive terminal. It refuses:

1. without an interactive terminal (`verdict needs an interactive terminal: ...`),
   exit `2`, before anything is read;
2. a value other than `met`, `partly` or `missed`, exit `2`;
3. a change that is not archived, open changes included (`"<id>" is not an archived
   change`), exit `1`.

It shows the change's row from the ledger and its current verdict, asks for a one-line
note (needed for `partly` and `missed`, optional for `met`) and then for confirmation
(`[y/N]`). It appends one `v` 3 verdict line to `openintend/ledger.jsonl` and records no
name. If the change's ledger entry changes while you are being asked, such as another
verdict on it, nothing is recorded. Nothing waits for a verdict and it changes nothing
else. A later verdict on the same change is appended too; `ledger` uses the latest.

### `openintend ledger [--json]`

Prints one row per archived change, in ledger order, then the totals:

```text
streamlined-approval  2026-11-21  high  agent:claude  overall 98  -
shift-handover  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  failed runs 2  partly  corrected by shift-handover-fix
shift-handover-fix  2026-12-12  standard  agent:claude  checks 3  unchecked 0  assumptions 1  failed runs 0  -
met 0, partly 1, missed 0, no verdict 2, corrected 1
```

A `v` 3 row shows its checks, unchecked items, assumptions and failed verify runs; a
`v` 1 or 2 row its old `overall` score; an unversioned row neither. Then the latest
verdict or `-`, and the archived changes whose `corrects` names it. A verdict for an ID
with no archive line and lines of an unknown type are not shown. An empty ledger prints
`No archived changes.` `--json` prints `{ "rows": [...], "totals": {...} }`, each row
with `id`, `date`, `v`, `risk`, `implementer`, `checks`, `unchecked`, `assumptions`,
`failedRuns`, `overall`, `verdict`, `verdictNote` and `correctedBy`, and totals `met`,
`partly`, `missed`, `none` and `corrected`. A line that is not JSON exits `2`.

## The fidelity report

`fidelity.md` after `openintend fidelity <change>`:

```markdown
# Fidelity: monthly-report

Implementation:

| Capability | Kind | Item | Status | Evidence |
|---|---|---|---|---|
| reports | criterion | Totals are shown | not addressed |  |
| reports | scenario | Totals are shown › One month | not addressed |  |
| reports | constraint | Read only | not addressed |  |

## Scores

- Completeness: 0
- Correctness: 0

## Review

Not reviewed.

## Deviations

None recorded.
```

Whoever implemented the change fills it in:

- **`Implementation:`** — a reference to what was built, such as a commit.
- **Status** — `met`, `partial`, `unmet` or `not addressed`.
- **Evidence** — where a reader can check it: a test name, a file, an output.
- **Deviations** and any further sections are free text and are kept across re-runs.

Four scores, each 0–100:

| Score | How it is set |
|---|---|
| Completeness | Computed: the share of rows that are not `not addressed` |
| Correctness | Computed: the share of scenario rows that are `met` and have evidence. `N/A (no scenarios)` when there are none |
| Consistency | Entered by the reviewer, with a note |
| Alignment | Entered by the reviewer, with a note |

**Overall** is the lowest of the four. It is not scored when correctness is not.

## The ledger

`openintend/ledger.jsonl` gets one JSON line per archived change:

```json
{"v":2,"id":"streamlined-approval","date":"2026-11-21","risk":"high","implementer":"agent:claude","performers":{"intent":"agent:claude","design":"agent:claude","tasks":"agent:claude","implement":"agent:claude"},"completeness":100,"correctness":98,"consistency":100,"alignment":100,"overall":98,"decision":"accept","revisions":1}
```

`decision` is `accept` or `accept-deviation`. `revisions` is the number of reviews the
change needed. Lines are only ever appended.

A `flow: 2` change is archived with a `v` 3 line, and a person's verdict on an archived
change is a `v` 3 verdict line:

```json
{"v":3,"type":"archive","id":"shift-handover","date":"2026-12-01","risk":"standard","implementer":"agent:claude","performers":{"intent":"human","spec":"agent:claude","implement":"agent:claude"},"outcomes":1,"criteria":1,"checks":2,"unchecked":0,"assumptions":1,"verify_runs":3,"failed_runs":2,"review":null,"corrects":[]}
{"v":3,"type":"verdict","id":"shift-handover","date":"2026-12-09","verdict":"partly","note":"Cancelled tasks should have been listed."}
```

- `risk` is the effective risk: the higher of the change's and the stored risk of every
  capability it touches.
- `outcomes`, `criteria`, `checks`, `unchecked` and `assumptions` count only what the
  change added or modified.
- `verify_runs` counts every recorded verify run, the one `archive` made included;
  `failed_runs` those that did not pass.
- `review` is `null` below `high`; at `high` it holds the latest decision and the
  number of decisions: `{"decision":"accept","revisions":1}`.
- `corrects` lists the archived changes this change corrects.

A verdict or an unknown line never makes an ID archived: `new` and `archive` look only
at archive lines (`v` 1 and 2 lines, `v` 3 lines with `type: archive`, and the
unversioned lines written before `archive` existed). A `v` 3 line of any other type is
kept and read as unknown.

A verdict line is written by `openintend verdict`; the latest verdict for an ID is the
one `openintend ledger` uses, and earlier ones stay in the file. A verdict records no
name.

The ledger records who did the work as `human` or `agent:<name>`, never a person's
name, so it cannot serve as a per-person performance record. Approvals and reviews in
`change.yaml` do record a name, because accountability is their purpose.

## Limits

- **An approval is a record, not proof.** `approve` and `fidelity --review` refuse to
  run without a terminal, but anyone who can write to the repository, including an
  agent with shell access, can edit `change.yaml` directly. The gates govern what the
  CLI will do; they do not make the files tamper-proof.
- **Archive is not safe against interruption or concurrent use.** If it is killed
  part-way, check by hand that the canonical intent is the reviewed one, that the
  change folder is under `changes/archive/`, and that the ledger has one line for the
  change. Do not run two archives in one project at once.
- **A verdict is a record too.** `verdict` refuses to run without a terminal, but
  anyone who can write to the repository can append a line to the ledger.
- **Every gate needs a person.** There is no lighter review for trusted work yet.
- **Scores are judgements with evidence, not measurements.** Nothing runs your tests
  or checks that the evidence exists.
- **`verify` runs commands from files in the repository** with the permissions of
  whoever runs it. Treat a spec like a script.
- **A passing check proves only what its command tests.** The agent writes both the
  scenario and the check, so `verify` cannot show that the intent was met. A command
  that matches no test, such as a mistyped test name, can still exit `0` and pass.

## Not built yet

These are designed but not in the CLI:

- **`init`** and installed agent skills.
- **`force_high`** path rules and inherited intents in `config.yaml`. The keys may
  appear in a config file but are ignored.

The full target design is in
[docs/superpowers/specs/2026-11-21-openintend-design.md](docs/superpowers/specs/2026-11-21-openintend-design.md).

## Development

```sh
npm ci          # install dependencies
npm run build   # compile TypeScript to dist/
npm test        # build, then run the suite (vitest)
node bin/openintend.js validate   # this repository's own intents must validate
node bin/openintend.js verify     # the checks of every canonical spec must pass
```

CI runs these on every pull request and on `main`. On pull requests it also runs
`node scripts/ci-guard.mjs origin/main`, which fails a pull request that closes an
open gate, changes a change's approvals or reviews (review decisions, for a `flow: 2`
change), adds a verdict line to the ledger, or edits the ledger, a canonical intent or
spec, or the archive by hand. For a `flow: 2` change only the `intent` gate counts:
its spec, `design.md` and `tasks.md` may change. A pull request that carries the
owner's own approval, review or verdict gets the label `owner-step` from the owner,
which turns the findings into notices.

For Claude Code, the checked-in `.claude/settings.json` runs
`scripts/claude-hook.mjs` before each shell command and file edit. It refuses
`openintend approve`, `openintend fidelity --review`, `openintend review` and
`openintend verdict`, and edits to the ledger, canonical intents, the archive and the
approved files of a change that has an approval (`change.yaml` and `intents/`, and
for a change without `flow: 2` also `design.md` and `tasks.md`), so an agent learns
about a broken rule before a pull request exists.

### Task issues

Each task of a change can be tracked as a GitHub issue.
`node scripts/task-issues.mjs <change> [--repo <owner/name>] [--dry-run]` creates or
updates one issue per `## <n>. <title>` section of the change's `tasks.md`, using the
GitHub CLI (`gh`). Run it from the project root; `--repo` defaults to the current
repository and `--dry-run` prints what it would create or change and writes nothing.

- The title is `<change> <n>/<total>: <title>`; the body holds the task text, a link
  to the change folder and a link to `CLAUDE.md` for the workflow rules, which are not
  copied into issues.
- An issue belongs to a task when the first line of its body is the header
  `<!-- openintend-task: <change>/<n> -->`; the same text anywhere else, such as a
  quote in a bug report, does not count. An issue without a header belongs to a task
  when its title starts with `<change> <n>/`, which adopts issues written before the
  script. When two issues claim one task (both by header, both by title, or one of
  each, open or closed) the script names them and stops before writing anything. Issue numbers are looked up this way, never computed. Every page of
  the repository's issues, open and closed, is read before anything is created.
- Open issues whose title or body differ are updated, closed issues are left alone and
  missing ones are created, so a second run changes nothing. It never assigns an issue.
- Exit codes: `0` done, `1` a `gh` call failed or two issues claim one task, `2` wrong usage or a broken
  `tasks.md` or `issues.yaml`: a change that is not a folder directly under
  `openintend/changes/` (archived changes are refused), two tasks with one number,
  invalid YAML, an empty `issues.yaml`, or a value of the wrong type. A key that is
  present must hold a valid value: `tasks:` or `owns: null` is refused, not read as
  empty. These are checked before any `gh` call.

What `tasks.md` does not hold goes in `openintend/changes/<change>/issues.yaml`, which
is optional and not covered by any approval:

```yaml
labels: [enhancement]              # added when an issue is created
tasks:
  2:
    depends_on: [1]                # task numbers, shown as their issue numbers
    owns: [src/commands/validate.ts, README.md]
    note: Free text shown under the task.
```

Rules for people and agents working on OpenIntend itself are in
[CLAUDE.md](CLAUDE.md).

## License

MIT
