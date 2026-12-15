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
