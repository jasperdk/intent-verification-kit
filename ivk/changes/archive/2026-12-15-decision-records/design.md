# Design: decision-records

This file starts with what was settled with the owner on 2026-12-14, before the build.
Whoever builds the change adds the approach, the modules and the formats below it. The
approved intent wins where the two differ.

## How a decision differs from a spec

A spec and a decision have the same mechanics: a statement, and checks that `verify`
runs. They differ in what the statement answers to.

| | Spec | Decision |
|---|---|---|
| Answers | Is what the owner asked for met? | How did we choose to build it, and why? |
| Traced to | An outcome or a constraint of one intent | Nothing in an intent: it could have gone another way |
| Belongs to | One capability | The project or a context, across capabilities |
| Its checks look at | Behaviour, from outside | Structure: dependencies, layering, technology |
| Holds | Criteria and scenarios | The choice, the reason and what was rejected |
| Who writes it | The agent, from the approved intent | The agent, in `design.md` |
| Changes by | A delta: the old text is replaced | Superseding: the old record stays and names its successor |

How to tell them apart: a check that serves something in an intent belongs in that
capability's spec. A check for something no intent asks for belongs to a decision.

The three kinds of text, by who chooses:

- **Intent** (outcomes and constraints): what must be true. The owner approves it.
- **Rule** (the change `inherited-rules`): a constraint that binds more than one
  capability. The owner approves it once.
- **Decision** (this change): how it is built. The agent or the team chooses, nobody
  approves it, and the owner sees it only when it is superseded or removed.

## Where architecture decision records fit

A decision record is what other projects call an architecture decision record (ADR).
The statuses of an ADR are the steps of a change:

| ADR status | Here |
|---|---|
| Proposed | A decision in the `design.md` of an open change |
| Accepted | A current decision record, written by `archive` |
| Superseded | A record that names its successor, marked by `archive` |

Choices such as the technology stack, the cloud provider and the tooling belong to the
`platform` context, or to the project where there are no contexts. Who makes the choice
decides the form:

- **The owner's choice**, such as the cloud provider, the language or a vendor: the
  binding part is a rule in a rule set, approved like any intent. A decision in the same
  change names that rule; its record holds the reason and what was rejected, and is
  listed with the rule (the outcome "A decision can give the reason for a rule").
- **The agent's or the team's choice** within that, such as a parsing library or how
  the layers depend on each other: a decision record alone.

Examples of decision checks. Each is a test the project writes; the tool only runs it.

| Decision | Check |
|---|---|
| The runtime dependencies are `commander` and `yaml` | A test that reads `package.json`; in this repository `tests/invariants/dependencies.test.ts` already does this |
| Nothing under `src/` names a harness | `tests/invariants/harness.test.ts` |
| The billing context does not import from checkout | A test using an architecture tool such as ArchUnit or dependency-cruiser |
| Infrastructure runs on one cloud provider | A test that the infrastructure code uses only that provider's modules, or `CHECK: none` with the reason |

## What the documentation must carry

The outcome "The documentation describes decisions" includes the comparison of specs and
decisions and the mapping to ADRs above: the builder moves both into the documentation
page for decisions, so they do not stay only in this file.

## Decided with the owner

- Adding a decision asks nothing of a person. Superseding or removing one, or removing
  or altering one of its checks, is named in the change's approved files.
- Decisions are checkable in the same way as specs, with any architecture tool behind
  the test.
- Decisions are kept per context, in `ivk/contexts/<context>/decisions/`, with technical
  topics in a `platform` context, and in `ivk/decisions/` for the project.

# How it is built

Written on `main` at 5ef1706c, against the designs of `contexts` and `inherited-rules` (drafts, branches
`orchestrator/change-contexts/contexts-build` and `orchestrator/openintend-180/inherited-rules`).
The build starts once both are merged into `main`, contexts first; it reuses that change's layout (`src/context/layout.ts`), its archive plan
(`src/archive/plan.ts`), the `paths:` of `before.yaml` and its approach to optional
ledger keys. One pull request: spec and tests, red run, build, documentation,
`ivk verify`, `ivk archive`. The base branch's guard judges it and knows no decision
records; the pull request writes none, so nothing in it needs the new guard.

## A decision in design.md

A decision is a level-3 heading `### Decision: <name>` outside a fence, anywhere in the
change's `design.md`; it ends at the next heading of level 1 to 3. Its body:

```markdown
### Decision: Parse YAML with the yaml package
Applies to: project
Supersedes: Parse YAML by hand
Rule: One YAML library
Chosen: every YAML file is read with `yaml`'s `parseDocument`, which keeps line numbers.
Reason: errors must name the line; a hand parser drifts from the YAML spec.
Rejected: js-yaml, which gives no line numbers without a second pass; a hand parser.
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "yaml"`
- CHECK: none (no test can show that a hand parser was not written in a shell script)
```

| Line | Required | Meaning |
|---|---|---|
| `Applies to:` | yes | `project`, or `context <name>`: a context the project has or the change creates |
| `Chosen:` | yes | what was chosen (may run over several lines up to the next labelled line) |
| `Reason:` | yes | why |
| `Rejected:` | yes | what was rejected; `none` is allowed with a reason, never empty |
| `CHECK:` | at least one | as in a spec: a command in backticks, or `none (<reason>)` |
| `Supersedes:` | no | the name of a current decision this one replaces; one per line, several lines allowed |
| `Rule:` | no | the name of a rule (a constraint of a rule set of `inherited-rules`): of a rule set the change adds or alters, or of a canonical one |

`src/decision/design.ts` parses it (pure, never throws; `parseSections` cannot be used
because `design.md` has no schema: it scans headings with the fence tracker of
`src/intent/fence.ts`). A `design.md` without a `### Decision:` heading gives no decision and
no issue, so every existing design stays valid; archived designs are never read for
decisions.

**Names.** A decision is named by its name alone, case-insensitively, as a criterion is.
*My call* (the same as the capability names of `contexts`): a name is unique in the whole
project and never used again, also after its record is superseded or removed, so
`Supersedes:` needs no scope and a record's file name never changes. The file name is the
name's slug: lowercase, every run of characters outside `[a-z0-9]` one `-`, trimmed of `-`.

**Validation** (`validate`, and `verify` and `archive` before they run anything), in
`src/decision/validate.ts`, each issue with its line in `design.md`:

| Code | When |
|---|---|
| `decision-invalid` | a required line is missing or empty, `Applies to:` is neither form, a `CHECK:` is malformed |
| `decision-unknown-context` | `Applies to: context <c>` and neither the project nor the change has `<c>` |
| `decision-twice` | two decisions of the change, or a decision and any record, share a name or a slug |
| `decision-not-current` | `Supersedes:` or a name under `decisions:` in `change.yaml` is no current record |
| `decision-unnamed` | a decision supersedes a record that `change.yaml` does not name under `decisions.supersede` |
| `decision-named-unused` | `decisions.supersede` names a record no decision of the change supersedes |
| `decision-unknown-rule` | `Rule:` names no rule of a rule set the change touches or of a canonical rule set |

`ivk instructions design` gains a section on decisions: the format above, when a choice is
a decision and when it is a rule or a spec item (the comparison at the top of this file),
and that adding one asks nothing of the owner while superseding or removing one does.

## Naming a reversal in the approved files

`change.yaml` gets one optional key, an approved fact like `place:` of `contexts`:

```yaml
decisions:
  supersede: [Parse YAML by hand]
  remove: [Keep a changelog by hand]
```

- `supersede`: each name must be superseded by a decision of the change's `design.md`.
- `remove`: the record is marked removed without a successor.

`approvalHash` adds `['decisions', {supersede, remove}]` (names lowercased, sorted) only when
the key is present and not empty, so every change without it hashes as before and no
recorded approval changes meaning. Adding or changing the key after approval closes the
intent gate: the owner approves the reversal by approving the change. The hook's rule 2
already protects `change.yaml`, and the guard's rules A and B already compare it.

A decision's checks are its `CHECK:` lines, kept in its record. A record changes only
through `archive`, and `archive` changes a record only by marking it superseded or removed,
so removing or altering a check of a current decision is only possible by superseding the
decision (named) or by removing it (named). The test a check selects can be deleted; then
the check fails (a selection that matches no test fails) and the change cannot pass verify
until it supersedes the decision. A test weakened in place is not found, as for a spec.

`src/summary.ts` (what `ivk approve` prints) gets one line per name:
`Supersedes decision: <name> (<scope>) by <new name>` and
`Removes decision: <name> (<scope>)`. Added decisions are not listed: adding asks nothing.

## The decision record

```
ivk/decisions/<slug>.md                       a project decision
ivk/contexts/<context>/decisions/<slug>.md    a decision of a context
```

```markdown
# Decision: Parse YAML with the yaml package

Change: yaml-parser
Date: 2026-12-20
Applies to: project
Supersedes: Parse YAML by hand
Rule: One YAML library

## Chosen
every YAML file is read with ...

## Reason
...

## Rejected
...

## Checks
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "yaml"`
- CHECK: none (no test can show ...)
```

No person is named: the record holds the change ID and the date only (Constraint: Nobody
is named). When a later archive supersedes or removes it, that archive adds one line after
`Date:` and changes nothing else:

```
Superseded by: Parse YAML with a streaming parser (change yaml-streaming, 2027-02-01)
Removed by: change drop-changelog (2027-02-01)
```

A record is **current** when it has neither line. `src/decision/record.ts` writes and
parses records (pure, never throws); `src/decision/records.ts` lists every record of the
project (`ivk/decisions/` and each context's `decisions/`, through the context layout).

## Archive

`archive` adds the decisions to the plan of `src/archive/plan.ts`: a write for each new
record, and a write of the marked bytes for each record it supersedes or removes. Nothing
else is written, so two archives that add decisions touch no shared file (the outcome
"Archive publishes each decision as a record"). The guard's bench applies the same plan
(rule K), so it judges exactly what `archive` writes.

Refusals before any check runs: every validation error above, a record path that already
exists, and a record to mark that is not current on disk. `before.yaml` records every
path the plan writes in `paths:` (null for a new record), so `archive --undo` deletes the
new records and restores the marked ones, and removes a `decisions/` folder it left empty.

The archive's `fingerprint` includes the parsed decisions and `change.yaml`'s
`decisions:`, so a `design.md` edited while the checks run refuses as other edits do.

**Ledger line.** One optional key, written only when the archive writes a record, so a line
without decisions is byte for byte what it is today:
`decisions: { "<project path>": "<sha256 of the record>" }` for each record written or
marked, placed before `content`. Rule N of the guard compares it like the other facts.
`ledger --check` checks each record against the latest line that names its path. A record
no line names is not reported, as a canonical file no line names is not: the guard's rule C
finds one added by hand.

## Verify

**Which decisions** (`src/decision/scope.ts`): for a change, the decisions it adds, plus
the current records where it applies (every project record, and the records of each
context of a capability the change touches, places or moves out of), minus the records it
supersedes or removes. For the project (`ivk verify` without a change): every current
record. A record that is not current is never run.

**`verify <change>`** runs the commands of those decisions with the spec's commands, each
distinct command once. The run in `verify.yaml` gets `decisions: <sha256>` (only when the
change has decisions in scope), the hash of the checked decision texts; `reusableRun`
compares it too, so `archive` never publishes on a run that did not run a decision now in
scope. The `intent` and `spec` hashes do not change, so an acceptance does not end when a
decision is added (Constraint: Adding a decision asks nothing of a person).

`fidelity.md` gets a section `## Decisions` after the criteria: one row per decision with
its name, `added`/`current`, its scope and the result of each check. A `CHECK: none` row
shows its reason as `not checkable` and never counts as unchecked: whether an acceptance is
asked depends on the spec's rows only, as today. A failing decision check makes the run
fail, as a failing spec check does.

**`verify`** without a change adds one line per current decision beside the capabilities:
`decision <name> (<scope>): passed | failed | pending | skipped`, `pending` when an open
change whose intent gate is open names it under `decisions:` in its `change.yaml`,
`skipped` when its only checks are `none`. `--results` answers decision checks from the
test reports like any other selection.

## Red run

`verify <change> --red` runs the checks of the decisions the change adds, beside its new
and baseline items. A decision check is expected to pass (*My call* of the intent: it
guards what is built later). Its entry in the red run has `class: decision`; when it passes
it is recorded `red: false` with `not_red: guards what is built later`, when it fails
`red: true`. It never counts as missing (`redStatus` ignores the class), so it never stops
the change. `--replay` runs only new and baseline items, as today. The fidelity report's
`## Decisions` row shows `passed at red: guards what is built later` for such a check.

## Finding decisions

A new command, `ivk decisions` (`src/commands/decisions.ts`), reads only:

| Form | Prints |
|---|---|
| `ivk decisions` | the current decisions of the project, then of each context, one line each: name, scope, change, date, number of checks |
| `ivk decisions --context <c>` | the current decisions of that context, then the project's, which apply there too |
| `ivk decisions --change <id>` | what the change adds, supersedes and removes, and the current decisions where it applies |
| `--all` (with any form) | also superseded and removed records, each with its successor or the removing change |
| `--json` | the same as JSON |

Exit `0`; `2` for an unknown context or change. `ivk status <change>` prints one line when
any decision is in scope: `Decisions: <n> current where it applies; adds <a>; supersedes
<s>; removes <r>`, with `ivk decisions --change <id>` named for the list. `ivk show
<change>` is unchanged.

## Rules (the outcome "A decision can give the reason for a rule")

Aligned with the design of `inherited-rules` (branch `orchestrator/openintend-180/inherited-rules`
at 090f3dd3), which is built before this change: a rule set is a capability with the
reserved name `rules` (the project's, `ivk/rules/`) or `rules/<context>`
(`ivk/contexts/<context>/rules/`), a rule is one of its constraints, and `rule-name-twice`
keeps a rule name unique across every rule set. So a rule is named by its name alone.

- `Rule: <name>` names a constraint of a rule set. It resolves against the merged rule
  sets the change touches (it holds `intents/rules/…`) first, then the canonical rule sets
  (`ruleSets(root)` of `src/rules/sets.ts`), names compared case-insensitively. *My call:*
  a canonical rule counts too, so a later change can supersede the reason for a rule
  without altering the rule; the intent's case, a decision in the change that adds the
  rule, is the first of the two.
- No such rule: `decision-unknown-rule`, an error.
- The record keeps the line with the rule set it resolved to:
  `Rule: <name> (rules/platform)`.
- **Listed with the rule.** `ivk show rules` and `ivk show rules/<context>` (a rule set is
  shown like a capability) print after each constraint the current decisions that name
  it: `Reason: decision <name> (ivk decisions --all)`. `ivk decisions` prints
  `rule <name> (<rule set>)` on the line of such a decision. The approve summary, which
  shows a rule's full text when the rule itself is approved, adds
  `Reason given by decision: <name>` under a rule a decision of the same change names.
- Built after `inherited-rules` was merged into `main`, on its `changeRuleSets` and `rulesOf`.
- **Scope.** For "where a change applies", a touched rule set counts by its context:
  `rules` brings only the project's decisions, `rules/<context>` that context's too.

## Protection

| Layer | Added for decision records |
|---|---|
| Hook, rule 4 (`src/hooks/rules.ts`) | refuses edits under `ivk/decisions/` (records in a context are under `ivk/contexts/`, which `contexts` already protects) |
| Guard C (`guard.ts`) | a changed file under `ivk/decisions/` or `ivk/contexts/<c>/decisions/` needs a new archive folder whose `design.md` holds the decision (a new record) or whose `change.yaml` names it under `decisions:` (a marked record) |
| Guard K (`approved.ts`) | the bench applies the plan with its decision writes, and compares every path; `writtenByNone` walks the decision folders |
| Guard N | compares the ledger key `decisions` |
| Guard M | unchanged: covers everything under `ivk/` |
| `ledger --check` | each record against its latest ledger hash |

## Out of scope

- A change that only adds decisions and touches no capability: `archive` still refuses
  "touches no capability". Adding decisions inside a change asks nothing more; a change of
  its own for decisions is a later change, and the owner's to decide.
- Reading the archived designs into records, and this repository's own decisions: later
  changes (the intent's Out of Scope). This design's examples are in fences, so this
  change publishes no record.

## Test plan

Temporary projects from `tests/helpers/project.ts`; approvals through `approveIntentAs`.

| File | Covers |
|---|---|
| `tests/decisions/design.test.ts` | parsing, the validation codes, `instructions design` |
| `tests/decisions/archive.test.ts` | records written, marked, the ledger key, `--undo`, no shared file |
| `tests/decisions/verify.test.ts` | which decisions run, fidelity rows, project verify, `--results`, the run hash |
| `tests/decisions/red.test.ts` | a passing decision check in a red run, the fidelity note, replay |
| `tests/decisions/reversal.test.ts` | `decisions:` in `change.yaml`: approval hash, refusals, the approve summary |
| `tests/decisions/protect.test.ts` | hook rule 4, guard C, K and N, `ledger --check` |
| `tests/decisions/list.test.ts` | `ivk decisions` and its options, `status` |
| `tests/decisions/rules.test.ts` | `Rule:` against a rule set, listed with the rule |
| `tests/decisions/docs.test.ts` | the README and the pages |
