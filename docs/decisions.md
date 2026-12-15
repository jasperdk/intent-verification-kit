# Decisions

How a change is built is decided in its `design.md`: which structure, which library, which
of two ways, and why. A **decision** gives such a choice a lasting place: it is written once
where it is made, published by `ivk archive` as a **decision record**, held by checks that
`ivk verify` runs as it runs the checks of a spec, and reversed only where the owner sees it.
A decision is a choice about how the software is built that no intent asked for and that
could have gone another way.

## How a decision differs from a spec

A spec and a decision have the same mechanics: a statement, and checks that `verify` runs.
They differ in what the statement answers to.

| | Spec | Decision |
|---|---|---|
| Answers | Is what the owner asked for met? | How did we choose to build it, and why? |
| Traced to | An outcome or a constraint of one intent | Nothing in an intent: it could have gone another way |
| Belongs to | One capability | The project or a context, across capabilities |
| Its checks look at | Behaviour, from outside | Structure: dependencies, layering, technology |
| Holds | Criteria and scenarios | The choice, the reason and what was rejected |
| Who writes it | The agent, from the approved intent | The agent, in `design.md` |
| Changes by | A delta: the old text is replaced | Superseding: the old record stays and names its successor |

A check that serves something in an intent belongs in that capability's spec. A check for
something no intent asks for belongs to a decision.

The three kinds of text, by who chooses:

- **Intent** (outcomes and constraints): what must be true. The owner approves it.
- **Rule** (a rule set): a constraint that binds more than one capability. The owner
  approves it once.
- **Decision**: how it is built. The agent or the team chooses, nobody approves it, and the
  owner sees it only when it is superseded or removed.

## Architecture decision records

A decision record is what other projects call an architecture decision record (ADR). The
statuses of an ADR are the steps of a change:

| ADR status | Here |
|---|---|
| Proposed | A decision in the `design.md` of an open change |
| Accepted | A current decision record, written by `archive` |
| Superseded | A record that names its successor, marked by `archive` |

Choices such as the technology stack, the cloud provider and the tooling belong to a
`platform` [context](contexts.md), or to the project where there are no contexts. Who makes
the choice decides the form:

- **The owner's choice**, such as the cloud provider, the language or a vendor: the binding
  part is a rule in a rule set, approved like any intent. A decision in the same change
  names that rule with `Rule:`; its record holds the reason and what was rejected.
- **The agent's or the team's choice** within that, such as a parsing library or how the
  layers depend on each other: a decision record alone.

Examples of decision checks. Each is a test the project writes; Intent Verification Kit
includes no architecture tool and only runs the check:

| Decision | Check |
|---|---|
| The runtime dependencies are `commander` and `yaml` | A test that reads `package.json` |
| Nothing under `src/` names a harness | A test that reads the source files |
| The billing context does not import from checkout | A test using an architecture tool such as ArchUnit or dependency-cruiser |
| Infrastructure runs on one cloud provider | A test that the infrastructure code uses only that provider's modules, or `CHECK: none` with the reason |

## Writing a decision

The agent writes a decision in the change's `design.md`, anywhere outside a code fence, as a
level-3 heading `### Decision: <name>`. It ends at the next heading of level 1 to 3:

```markdown
### Decision: Parse YAML with the yaml package
Applies to: project
Chosen: every YAML file is read with `yaml`'s `parseDocument`, which keeps line numbers.
Reason: errors must name the line; a hand parser drifts from the YAML spec.
Rejected: js-yaml, which gives no line numbers without a second pass; a hand parser.
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "yaml"`
```

| Line | Required | Meaning |
|---|---|---|
| `Applies to:` | yes | `project`, or `context <name>`: a context the project has or the change creates |
| `Chosen:` | yes | what was chosen; it may run over several lines |
| `Reason:` | yes | why |
| `Rejected:` | yes | what was rejected |
| `CHECK:` | at least one | as in a spec: one command in backticks, or `CHECK: none (<reason>)` when no check can show it |
| `Supersedes:` | no | the name of a current decision this one replaces; one per line |
| `Rule:` | no | the name of a rule it gives the reason for: of a rule set the change adds or alters, or of a canonical one |

A design without a `### Decision:` heading is valid and has no decisions; no archived design
is read for decisions. A decision is named by its name alone, compared case-insensitively.
A name is unique in the whole project and never used again, also after its record is
superseded or removed. `ivk instructions design` prints these rules.

Adding a decision asks nothing of a person: no approval, acceptance or question beyond
what the change needs already. Its checks never decide whether an acceptance is asked.

## Publishing: the decision record

`ivk archive` writes each decision of the change as its own file:

| Path | Holds |
|---|---|
| `ivk/decisions/<slug>.md` | a decision of the project |
| `ivk/contexts/<context>/decisions/<slug>.md` | a decision of a context |

The slug is the name in lower case, each run of other characters than `a`–`z` and `0`–`9`
one `-`. No file lists the decisions, so two archives that add decisions share no file. A
record names the change it came from and the date, never a person:

```markdown
# Decision: Parse YAML with the yaml package

Change: yaml-parser
Date: 2026-12-20
Applies to: project

## Chosen
every YAML file is read with `yaml`'s `parseDocument`, which keeps line numbers.

## Reason
errors must name the line; a hand parser drifts from the YAML spec.

## Rejected
js-yaml, which gives no line numbers without a second pass; a hand parser.

## Checks
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "yaml"`
```

A record is **current** when no later archive marked it. The ledger line of the archive
records the SHA-256 of each record it wrote or marked under `decisions`, and
`ivk archive --undo` takes the records back with the rest of the archive.

## Checking

`ivk verify <change>` runs the checks of the decisions the change adds and of the current
decisions where it applies: every project decision, and those of the context of each
capability the change touches, places or moves out of. Those it supersedes or removes, and
records that are not current, are not run. A failing decision check fails the run, as a
failing spec check does. `fidelity.md` has a `## Decisions` section with one row per decision
it ran; a decision whose only check is `CHECK: none` shows `not checkable` and its reason. The
run in `verify.yaml` holds the hash of the decisions it ran, and `archive` reuses a run only
when the decisions in scope are still the same.

`ivk verify` without a change runs the checks of every current decision and prints a line
for each: `decision <name> (<scope>): passed`, `failed`, `pending <change>` (an open change
whose intent gate is open supersedes or removes it) or `skipped (no check can show it)`.
With `--results` a test selection of a decision is answered from the test reports like
any other.

**A check that never failed.** A decision check usually passes when it is written, because it
guards what is built later. In a red run (`ivk verify <change> --red`) a check of a decision
the change adds runs beside the new and baseline items; when it passes it is recorded with
the reason `guards what is built later` and does not stop the change, and the fidelity
report shows `passed at red: guards what is built later`. A replay does not ask it to fail.

## Superseding and removing

A change replaces a current decision by adding a decision with `Supersedes: <name>`, and
removes one without a successor. Either is the owner's to see: the change names it in its
`change.yaml`, which the owner approves:

```yaml
decisions:
  supersede: [Parse YAML by hand]
  remove: [Keep a changelog by hand]
```

`ivk approve` prints one line for each name, `Supersedes decision: <name> (<scope>) by <new
name>` or `Removes decision: <name> (<scope>)`. A change without the key hashes as before;
adding or changing it closes the intent gate. When the change is archived, the old record
stays and gets one line after `Date:`, nothing else changes:

```text
Superseded by: Parse YAML with a streaming parser (change yaml-streaming, 2027-02-01)
Removed by: change drop-changelog (2027-02-01)
```

A decision's checks are the `CHECK:` lines of its record, and a record changes only by these
marks, so removing or altering a check of a current decision is possible only by superseding
or removing the decision. Deleting the test a check selects makes the check fail until the
decision is superseded. A test weakened in place is not found, as for a spec.

`ivk validate` reports, and `verify` and `archive` refuse:

| Code | When |
|---|---|
| `decision-invalid` | a required line is missing or empty, `Applies to:` is neither form, or a `CHECK:` is malformed |
| `decision-unknown-context` | the decision applies to a context neither the project nor the change has |
| `decision-twice` | two decisions of the change, or a decision and any record, share a name or a slug |
| `decision-not-current` | `Supersedes:` or a name under `decisions:` is no current decision |
| `decision-unnamed` | a decision supersedes one that `decisions.supersede` of `change.yaml` does not name |
| `decision-named-unused` | `decisions.supersede` names a decision no decision of the change supersedes |
| `decision-unknown-rule` | `Rule:` names no rule of a rule set |

## Finding decisions

[`ivk decisions`](commands/decisions.md) lists the current decisions of the project, of a
context (`--context`) or of a change (`--change`); `--all` adds superseded and removed
records, each with its successor or the change that removed it. `ivk status <change>`
prints `Decisions: <n> current where it applies; adds …; supersedes …; removes …` when a
decision is in scope.

## What protects them

A decision record is written and marked only by `ivk archive`. The hook refuses an edit under
`ivk/decisions/` (rule 4; a context's records are under `ivk/contexts/`, which it refuses
already). The guard reports a record that changed although no archive of the pull request
writes or marks it (rule C), a record that differs from what the archive gives (rule K) and
a ledger line whose `decisions` differ (rule N). `ivk ledger --check` checks each record
against the latest line that names it.
