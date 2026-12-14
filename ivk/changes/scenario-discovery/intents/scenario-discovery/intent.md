# Scenario discovery

## Intent

After a person approves a short intent, the agent derives the scenarios from it. `openintend instructions spec` tells the agent the format of a spec and that it records an assumption where the intent is silent, but not where to look for that silence. So the scenarios cover what the intent says, and the gaps show up later as code that does something nobody decided: a limit off by one, a request handled twice, an error the user never sees. The `silent-*` tasks of the adoption evals measure exactly this: what the request did not say.

Success is that the agent walks the same fixed list of areas for every criterion, and every gap it finds is either covered by a scenario, decided on record as an assumption, or handed back to the owner. The scenarios that come out describe what a person or a system can observe, not how the code is built. All of this comes from the instructions the agent already reads. The owner does not have to answer questions or do any new step. The effect on the `silent-*` tasks is measured and logged, whatever it turns out to be.

## Domain Context

- **Discovery list:** the fixed areas the agent checks for every criterion: boundaries (exactly at a limit, the first value outside it), time (time zone, clock, the edges of a day), state (already done, a repeated request), errors (what the user observes, what is stored), quantities (rounding, units, zero, negative), identity and permission, and quality attributes, which need a number and a unit.
- **Finding:** an area of the discovery list that a criterion leaves open, where the intent either answers it, is silent but its purpose decides it, or is silent on something too large to assume.
- **Limit:** a number or a time in a criterion that separates accepted from refused, or one behaviour from another.
- **Observable outcome:** what a person or another system can see or receive, in the domain's own words, as opposed to the endpoints, tables, frameworks, files or functions that produce it.
- **Instructions:** the text `openintend instructions spec` prints. It is the same for every harness.

## Outcomes

### Outcome: The agent is told where to look
`openintend instructions spec` carries the discovery list and says what to do with each finding: write a scenario where the intent answers it, an `### Assumption:` where the intent is silent and its purpose decides it, and run `openintend block` where it is too large to assume.

### Outcome: A limit has both sides
The instructions ask that, for each limit in a criterion, there is one scenario exactly at the limit and one just outside it.

### Outcome: Scenarios describe what can be observed
The instructions say that a scenario describes an observable outcome in domain language, and `openintend validate` warns about a `THEN` line that names a file path or a function of the project. *My call:* this is a warning, never an error, because the check is a heuristic.

### Outcome: The effect is measured
The `silent-*` tasks of the adoption evals are run with and without the new instructions, and the result goes into `evals/CHANGES.md`, whatever it is.

## Constraints

### Constraint: No new step for a person
No new file in a change, no new step, and nothing for a person to tick or approve, at any risk class.

### Constraint: Existing specs stay valid
A spec that validates today still validates with the same exit code. Every new finding of `validate` is a warning.

### Constraint: One text for every harness
The instructions remain one text, the same for every harness and every eval arm.

## Out of Scope

A command that asks the discovery questions interactively, of the agent or of a person. Holdout scenarios. Checking that a scenario at or outside a limit actually exists: the instructions ask for it, and nothing enforces it. Marking assumptions that came from the discovery list differently from other assumptions. *My call:* they are not marked, so the spec format and the ledger stay as they are.

## Ethical Considerations

The people affected are owners who approve a short intent and trust that the scenarios cover it, and the users of what gets built, who meet the gaps nobody decided. The harm this reduces is silent behaviour: a limit, a repeat or an error that the code handles in a way no one chose and no record shows. The harm to avoid is the opposite one: a list that the agent follows by rote, filling specs with assumptions nobody reads, or a warning that teaches people to ignore warnings. That is why the list asks for decisions on record and not for more scenarios as such, why the warning never blocks, and why the effect is measured before it is trusted.
