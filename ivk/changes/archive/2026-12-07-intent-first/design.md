# Design: intent-first

This file is the whole approved design for the change. Its reasoning and the
alternatives considered are in
`docs/superpowers/specs/2026-11-23-intent-first-design.md`; interfaces and test lists
per task are in `docs/superpowers/plans/2026-11-26-intent-first.md`. Where a task, an
issue or the plan differs from this file, this file wins.

## Scope

In:

- The intent-first intent format and the spec format, with deltas for both.
- `flow: 2` changes: one approval, `verify`, `review` at high risk, `archive` on
  passing checks.
- `verdict`, `new --corrects`, `ledger`, and `v` 3 ledger lines.
- `new`, `instructions`, `show`, `status` and `validate` for the new files.
- The CI guard, the Claude Code hook, `CLAUDE.md`, the README and the walkthrough.

Out, for the next change (the first under the new flow): removing the governed
workflow's code and commands; converting this repository's own intents, including the
root `openintend` intent, whose criteria on dials and on a single workflow describe
the old flow until then.

Out altogether: risk dials, a second reviewing agent, a sandbox for checks, a
per-task briefing command.

## How the two flows live together

Every command that differs asks whether the change has `flow: 2` and hands such a
change to new modules. The code paths of a change without `flow: 2` are not edited
beyond that dispatch, and a pinned test shows its step digests are byte-identical.
This change is itself a change without `flow: 2`.

## Design

### Who owns which file

| File | Written by | Approved by a person |
|---|---|---|
| `intent.md` (or its delta) and `change.yaml` | a person, or an agent as a draft | yes, once |
| `spec.md` (or its delta), `design.md`, `tasks.md` | the agent | no |
| `verify.yaml`, `fidelity.md` | the CLI | no |
| `progress.md` | the agent | no |

### Repository layout

```
openintend/
  config.yaml
  ledger.jsonl
  intents/
    <capability>/intent.md        the source of truth: what a person asked for
    <capability>/spec.md          what the agent derived from it; replaced at archive
    <capability>/capability.yaml
  changes/
    <change>/
      change.yaml                 ID, risk, performers, corrects, approvals, reviews
      intents/<capability>/intent.md | delta.md     approved
      specs/<capability>/spec.md | delta.md         not approved
      design.md, tasks.md, progress.md              not approved
      verify.yaml                 every verify run: time, counts, pass or fail
      fidelity.md                 the report written by the last verify run
    archive/YYYY-MM-DD-<change>/
```

`openintend/dials.yaml` is removed.

### The intent file

Six elements, as before, but two of them are different:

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

- `Outcomes` replaces `Success Criteria`. An outcome is `### Outcome: <name>` followed
  by one or two sentences about what is true for a person or a system once the work
  is done. It has no scenarios. `validate` reports a `#### Scenario:` heading or a
  GIVEN/WHEN/THEN line inside an intent file as an error, with a message that it
  belongs in the spec.
- `Out of Scope` replaces `Validation`. It is prose.
- `Constraints` is unchanged.

| Risk | Elements `validate` requires |
|---|---|
| `low` | Intent, and at least one outcome or one constraint |
| `standard` | plus Domain Context, at least one outcome |
| `high` | all six; Ethical Considerations and Out of Scope must not be empty |

### The spec file

Written by the agent after the intent is approved.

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
The intent does not mention cancelled tasks. They are left off the note because
nobody has to act on them.
```

- A criterion has a `Serves:` line naming one or more outcomes or constraints from the
  intent, separated by commas.
- A scenario has one or more `CHECK:` lines. Each holds one shell command in
  backticks. Exit code `0` means the check passed.
- `Constraint Checks` lists every constraint from the intent that no criterion
  serves. A constraint that cannot be checked by a command says so:
  `- CHECK: none (reason)`. A scenario may not use `none`.
- An assumption records a decision the agent made where the intent was silent. This
  is where the agent uses the purpose to decide instead of guessing unseen.

`validate` checks a spec against its intent:

- every `Serves:` name exists in the intent;
- at `standard` and `high`, every outcome is served by at least one criterion;
- every criterion has a scenario, and every scenario has a check;
- every constraint is served by a criterion or listed under `Constraint Checks`;
- names are unique, compared without regard to case.

A missing spec is not an error for `validate` until the change is verified; `verify`
and `archive` refuse a change that has an intent without a spec.

Deltas work for both files with the code that exists: an intent delta may add, modify
or remove outcomes and constraints and replace a prose element; a spec delta may add,
modify or remove criteria, constraint checks and assumptions.

### Gates

| Step | What opens it | `low` | `standard` | `high` |
|---|---|---|---|---|
| `intent` | `openintend approve <change>` by a person | asked | asked | asked |
| (derive and implement) | the `intent` gate being open | | | |
| `review` | `openintend review <change>` by a person, after a passing verify | | | asked |
| `archive` | every check passes when `archive` runs them | | | |

- The approval covers `change.yaml` and everything under the change's `intents/`,
  by hash, as today. An edit to either closes the `intent` gate. The prompt shows the
  risk and says what else the person will be asked for at that risk.
- For a delta, the approval also records the hash of the canonical intent it was
  written against. If that canonical file has changed since, the `intent` gate is
  closed and the person approves again, so nothing is published that differs from
  what they read. This replaces the check the archive approval made.
- Whether a review is asked follows the higher of the change's risk and the stored
  risk of every capability it touches, the same rule `validate` uses today. The
  approve prompt shows that effective risk.
- A change may hold only `specs/` and no `intents/`: the agent derives the spec again
  from an unchanged intent, for instance to correct an assumption. It still takes one
  approval, which covers `change.yaml`; for such a change `change.yaml` must list the
  capabilities it touches under `capabilities:`.
- Edits to the spec, the design or the tasks close nothing.
- `openintend gate <change> design` and `... tasks` keep working and answer as
  `intent` does, so existing instructions that call them still hold.
- There is no separate approval of the archive at any risk.

### `openintend verify [change]`

With a change: validates the intent and the spec, then runs every distinct `CHECK`
command once from the project root, with a time limit per command
(`verify.timeout_seconds` in `config.yaml`, default 600). It writes `fidelity.md`, a
table with one row per outcome, criterion, scenario, constraint and assumption,
showing what serves it, the command, and `passed`, `failed`, `timed out` or
`unchecked`. It appends the run to `verify.yaml`. It exits `0` only when validation
has no errors, at least one check ran, and every check passed. Otherwise it exits `1`
and lists what failed with the end of each command's output.

For a change that uses deltas, the checks are those of the whole merged spec of every
capability the change touches, so a regression in an untouched criterion is caught.
`fidelity.md` shows every row of the merged capability and marks the ones the change
added or modified. The counts in the ledger (`outcomes`, `criteria`, `checks`,
`unchecked`, `assumptions`) cover only the added and modified items.

Without a change: runs the checks of every canonical `spec.md`. This shows when the
code has drifted from what was archived, and CI runs it on every pull request. Two
cases do not fail it:

- A failing check in a capability that an open change with an open `intent` gate
  touches is reported as `pending <change>`. The repository is trunk-based, so the
  code for an approved change lands before its archive replaces the canonical spec.
- When there is nothing to check (a new project, or only old-format capabilities) it
  says so and exits `0`. The rule that at least one check must run applies to a
  change, not to the project.

`archive` runs the same checks itself immediately before it publishes, so a stale
`verify.yaml` cannot open it. Its run is appended to `verify.yaml` and rewrites
`fidelity.md` like any other. On success it replaces the canonical `intent.md` and
`spec.md`, moves the change folder to the archive and appends the ledger line, as
today.

### `openintend review <change>` (high risk only)

A person reads `fidelity.md` and records one of: accept, accept with a deviation and
a reason, ask for a correction, or reopen the intent. This is today's
`fidelity --review` without the four scores. It needs an interactive terminal.

Every verify run records the hash of the merged intent and spec it ran against.
`review` refuses unless the latest run passed. A review is tied to those two hashes
and to nothing else: running the checks again does not make it stale, and editing
the intent or the spec does. The reviewed `fidelity.md` is kept under `reviews/` as
today.

### Measuring the result

- **`openintend verdict <change> <met|partly|missed>`** records a person's judgement
  of an archived change, with a one-line note. It needs an interactive terminal, like
  `approve`. It appends a line to the ledger and nothing waits for it. A later verdict
  on the same change is appended too; readers use the latest.
- **`openintend new <id> --corrects <archived-change>`** writes `corrects:` into
  `change.yaml`. When the correcting change is archived, its ledger line names what it
  corrects, and readers show the earlier change as corrected.
- **`openintend ledger [--json]`** prints one row per archived change (risk,
  implementer, checks run, unchecked items, assumptions, failed verify runs, verdict,
  corrected by) and totals of `met`, `partly`, `missed`, no verdict
  and corrected.

Ledger lines:

```json
{"v":3,"type":"archive","id":"shift-handover","date":"2026-12-01","risk":"standard","implementer":"agent:claude","performers":{"intent":"human","spec":"agent:claude","implement":"agent:claude"},"outcomes":1,"criteria":1,"checks":2,"unchecked":0,"assumptions":1,"verify_runs":3,"failed_runs":2,"review":null,"corrects":[]}
{"v":3,"type":"verdict","id":"shift-handover","date":"2026-12-09","verdict":"partly","note":"Cancelled tasks should have been listed."}
```

`verify_runs` counts every recorded run including the one `archive` makes, and
`failed_runs` those that did not pass. `review` holds the decision and the number of reviews for a `high` change. Lines with
`v` 1 or 2 stay readable and appear in `ledger` with their old scores and no verdict.

### Old-format files

A canonical intent that still has `Success Criteria` is read as before and reported
by `validate` as old-format, as a warning. A change that touches such a capability
must supply a complete new `intent.md` and a complete `spec.md`; a delta against an
old-format file is refused. Project-wide `verify` skips old-format capabilities and
says so.

### What is retired

These go in two stages; see "Building it".

- The `design`, `tasks`, `fidelity` and `archive` approvals, and
  `openintend approve <change> <step>` for those steps.
- `openintend fidelity <change>` and `fidelity --review`, replaced by `verify` and
  `review`.
- The four fidelity scores.
- `openintend/dials.yaml` and the dial sections of the earlier design.

### Documents and rules that change with it

- `README.md`: the workflow, the file formats, every command above, the ledger.
- `CLAUDE.md`: approved files of an open change become `change.yaml` and `intents/`;
  the closing procedure becomes "run `verify`, then `archive`"; rule 1 also covers
  `review` and `verdict`.
- `scripts/ci-guard.mjs`: stops guarding `design.md` and `tasks.md`; keeps guarding
  approvals, reviews, the ledger, canonical files and the archive. CI adds
  `node bin/openintend.js verify`.
- `examples/handover/`: the walkthrough becomes a person writing a short intent, the
  agent deriving the spec, a passing verify, an archive, a `partly` verdict and a
  correcting change.

### Building it

| # | Change | Workflow it runs under |
|---|---|---|
| 0 | Close `deltas-and-authoring` | today's |
| 1 | `intent-first`: add everything in this document | today's, `high` risk: the last three-decision change |
| 2 | Convert this repository's own three intents to the new format, with checks pointing at the existing tests, and remove the old flow | the new one, `high` risk: the first run of the experiment |

Change 1 has to be closed by the workflow it replaces, so the old flow stays in the
code until change 2:

- `openintend new` writes `flow: 2` into `change.yaml`. A change with that key follows
  this document. A change without it is an old-flow change and keeps today's rules:
  old-format intent files, the five approvals, `fidelity` and `fidelity --review`,
  and a `v` 2 ledger line. `new` cannot create an old-flow change.
- Change 1 is itself an old-flow change, written as old-format deltas against the
  old-format canonical intents. `validate` exits `0` on `main` throughout.
- Change 2 removes the old-flow code, the old commands and the `flow` check once no
  open change needs them. Old-format canonical files and old ledger lines stay
  readable after that, as described above.

### Limits to state in the README

- `verify` and `archive` run commands taken from files in the repository, with the
  permissions of whoever runs them. Treat a spec like a script.
- A review is tied to the intent and the spec, not to the code. Code changed after a
  review is caught only if a check fails when `archive` runs.
- A passing check proves only what the command tests. The agent writes both the
  scenario and the check, so `verify` cannot show that the intent was met. The verdict
  is the measurement.
- An approval, a review and a verdict are records. Anyone who can write to the
  repository can edit the files directly, as today.

## Decisions beyond the design document

- The canonical-base check covers every capability under the change's `intents/`,
  whether it holds a delta or a complete file.
- `review` refuses `accept` while a row is `unchecked`; `accept-deviation` with a
  reason is needed.
- `verdict` requires a note for `partly` and `missed` and records no name.
- `gate <change> archive` reports from the last recorded verify run; `archive` itself
  runs the checks again.
- A refused `archive` whose checks failed leaves that run in `verify.yaml` and the
  rewritten `fidelity.md`; it writes nothing else.
- The approval hash covers `id`, `risk`, `corrects` and `capabilities` of
  `change.yaml`, not `implementer` or `performers`, as today.
