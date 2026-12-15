# inherited-rules

## Intent

A rule that holds for the whole project has no place to be written once. Each intent repeats it as a constraint: "No new runtime dependency" stands 50 times in this repository's intents and archive, each time read by the owner and each time given its own check. A rule nobody remembered to repeat does not bind the change at all. Other tools solve this with one constitution file, which stops working when a project is too large for one file and when its areas need different rules.

This capability lets a project state a rule once, for the whole project or for one context, and have every change it applies to inherit it. Success is that the owner approves a rule once, an intent no longer repeats it, an agent is told the rules that apply to its change and no others, and the rule's checks still run.

## Domain Context

- **Context:** a named area of a project, as the change `contexts` defines it.
- **Rule:** a constraint that binds more than one capability, with its checks.
- **Rule set:** rules kept together as a canonical intent and spec that hold constraints only: `ivk/rules/` for the project, `ivk/contexts/<context>/rules/` for a context.
- **In scope:** a rule is in scope for a capability when it is a project rule, a rule of the capability's context, or a rule of another context that says it applies everywhere.
- **Inherited constraint:** a rule in scope for a capability a change touches.
- **Unchecked rule:** a rule whose spec says no check can show it, with the reason.

## Outcomes

### Outcome: A rule is stated once
A project keeps its rules in the project rule set and each context's rules in that context's rule set. A rule set is created and altered only by `ivk archive` of an approved change, like any canonical intent.

### Outcome: A context can make a rule apply everywhere
A context's rule applies to that context's capabilities. *My call:* a rule may state that it applies to every context, so that a `platform` context can own the technical rules of the whole project.

### Outcome: A change inherits the rules in scope
An intent does not repeat an inherited constraint: `ivk validate` and `ivk verify` treat it as part of every capability it is in scope for. A constraint in a change with the name of an inherited one and different text is an error.

### Outcome: The owner sees inherited rules by name
The summary `ivk approve` prints lists each inherited constraint by name and rule set, without its text, and the words are not counted towards the reading limit. A rule's full text is shown when the rule itself is approved.

### Outcome: The agent is told the rules of its change
`ivk status <change>` names the rule sets in scope for the change, and `ivk show <change>` prints their constraints in full. Rules that are not in scope are not printed.

### Outcome: Inherited checks run with the change
`ivk verify <change>` runs the checks of every rule in scope, and the fidelity report has a row for each with the rule set it comes from. `ivk verify` without a change runs the checks of every rule set once.

### Outcome: An unchecked rule is judged once
An unchecked rule asks for the owner's acceptance in the change that adds or alters it. *My call:* in a change that only inherits it, the fidelity report lists it and no acceptance is asked for it, so the owner is not asked the same question in every change.

### Outcome: The documentation describes rules
The README and the documentation pages describe the rule sets, what is in scope, what `approve` and `verify` show, and how a rule is changed.

### Outcome: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` report each canonical intent that the change does not touch, and that the rule set is in scope for, that has a constraint with the name of one of its rules, as the change leaves it, and other text. A capability outside the rule set's scope may keep its own constraint of that name. The change is refused before it is archived, so no canonical file it did not name becomes invalid.

### Outcome: A rule name is used once across rule sets in the change that adds it
When a change creates or alters a rule set, the same commands report a rule whose name another rule set uses, as the change leaves them: the project rule set's names against every context's, as a context's are already checked against the project's and each other's, also when one of the rules applies to every context. The clash is found in the change that adds it and not after its archive.

## Constraints

### Constraint: A rule only adds
A rule set never removes or weakens a constraint, a check or a gate of a capability, and a context's rule never weakens a project rule.

### Constraint: Without rule sets nothing changes
In a project that has no rule set, every command prints and writes what it does today. A project without contexts can still have project rules.

### Constraint: Decisions already made keep their state
An approval or acceptance of an open change does not end because a rule in scope for it was added or altered. The change's next verify run has to pass the rule's checks before it is archived.

### Constraint: Nothing gets weaker
The hooks, the guard and the ledger check protect a rule set as they protect a canonical intent and spec.

### Constraint: No new step for a person
No command, option or question is added for a person.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Rules shared between repositories, the `inherits:` key of the first design. Removing the constraints this repository's canonical intents repeat today: a later change, once this is built. Outcomes, ethical considerations and project sections in a rule set. Deciding from a pull request's changed files which rules apply: the checks of every rule set run in CI on every pull request already. Decisions about how something is built, which the change `decision-records` covers.

## Ethical Considerations

The people affected are the owner, who reads fewer words per change, and every team a rule binds. What is lost is that the owner no longer reads a rule's text in each change, so a rule could bind a change without anyone looking at it again; its name is shown every time, its text was approved once, and its checks run on every change. A rule set gives whoever can change it power over many teams at once. It changes only through an intent a person approves, and the guard protects it like any canonical file.
