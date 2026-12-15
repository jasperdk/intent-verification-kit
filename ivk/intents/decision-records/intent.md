# decision-records

## Intent

How a change is built is decided in its `design.md`: which structure, which library, which of two ways, and why. When the change is archived that file goes into a dated archive folder. This repository has 59 of them, with no list, no status and nothing that says a later change reversed an earlier choice. An agent building the next change does not know the decision exists, and nothing fails when it builds against it.

This capability gives a decision about how the software is built a lasting place and, where a test can show it, a check. Success is that a decision is written once where it is made, is found by whoever works in the same area later, is held by a deterministic check as a spec holds an outcome, and is reversed only where the owner can see it.

## Domain Context

- **Context:** a named area of a project, as the change `contexts` defines it.
- **Decision:** a choice about how the software is built that an intent did not ask for and that could have gone another way: what was chosen, why, and what was rejected.
- **Decision record:** one published decision, as one file under `ivk/decisions/` for the project or `ivk/contexts/<context>/decisions/` for a context.
- **Decision check:** a check that shows the software still follows a decision, for example an architecture test that fails when one area imports from another.
- **Current:** a decision record no later one supersedes.
- **Supersede:** to replace a current decision with a new one. The old record stays and names its successor.

## Outcomes

### Outcome: A decision is written where it is made
The agent writes a decision in the change's `design.md`, as `### Decision: <name>` with the reason, what was rejected and where it applies: the project or a context. `ivk instructions design` says how.

### Outcome: Archive publishes each decision as a record
`ivk archive` writes each decision of the change as its own decision record, with the change it came from and the date. No list of decisions is kept in a file that two archives would both have to edit.

### Outcome: A decision can carry checks
A decision lists its checks as a spec does, or says that no check can show it, with the reason. `ivk verify <change>` runs the checks of the decisions the change adds and of the current decisions where it applies. `ivk verify` without a change runs the checks of every current decision.

### Outcome: A check that never failed says why
A decision check usually passes when it is written, because it guards what is built later. *My call:* in a red run it is recorded with that reason and does not stop the change, and the fidelity report shows it.

### Outcome: Reversing a decision is the owner's to see
A change that supersedes or removes a current decision, or removes or alters one of its checks, names the decision in its approved files. `ivk approve` shows one line for each, and `ivk validate` and `ivk archive` refuse a change that does it unnamed.

### Outcome: A decision can give the reason for a rule
A choice the owner has to make, such as the cloud provider or the language, is a rule in a rule set of the change `inherited-rules`, approved like any intent. A decision in the same change can name that rule; its record then holds the reason and what was rejected, and is listed with the rule.

### Outcome: Decisions can be found
A command lists the current decisions of the project, of a context or of a change, and shows a superseded one with its successor. `ivk status <change>` names the current decisions where the change applies.

### Outcome: The documentation describes decisions
The README and the documentation pages describe how a decision is written, published, checked, superseded and found.

## Constraints

### Constraint: Adding a decision asks nothing of a person
A change that only adds decisions needs no approval, acceptance or question beyond what it needs today.

### Constraint: The tool runs checks, not an architecture tool
A decision check is a check like any other. Intent Verification Kit includes no architecture tool; a project uses its own, such as ArchUnit, in the tests its checks select.

### Constraint: Published records change only through archive
A decision record is written and marked as superseded only by `ivk archive`. The hooks and the guard protect it as they protect a canonical spec.

### Constraint: Existing designs stay valid
A `design.md` without decisions is valid, in open and in archived changes. No archived design is converted.

### Constraint: Nobody is named
A decision record names the change it came from, never a person.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

A gate or an approval for a design. Decisions that are proposed and not yet in force: a decision exists once its change is archived. Reading the 59 archived designs into records, and writing this repository's own decision checks: later changes. A checker for which context may depend on which: a project writes that as a decision with a check of its own. Importing records from other formats.

## Ethical Considerations

The people affected are everyone who builds later in the same area, and the owner. A checked decision binds later work although no person approved it, so an agent could fix its own choice in place, and a wrong check would block the work of others. Three things limit that: the record states the reason and what was rejected, so it can be argued with; any change may supersede it, on one named line the owner sees; and dropping a check that is in the way is refused unless it is named there.
