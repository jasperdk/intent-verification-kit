# spec-serves

## Intent

A criterion of a spec names the outcomes and constraints it serves on its `Serves:`
line, separated by commas. An outcome or a constraint of an intent in the
intent-driven format may have a comma in its name, and `openintend validate` accepts
that intent. The `Serves:` line is then split at that comma, so the name arrives as
two names that the intent does not have. No criterion can serve the outcome. At risk
`standard` and `high` the spec cannot be made valid, and by then the intent is
approved, so the only way out is to edit an approved file and approve it again
(issue #160).

This happened in the change `loop-contract`: its first approved intent had the outcome
"A loop ends in one of four ways, and each is recorded" and the constraint "Gates,
verify and archive are unchanged". The owner reworded both and approved the intent a
second time. The same shape of name is common in English and is already in use: the
canonical `evals` intent has the constraint "The tool is used, not changed", and the
open change `decision-prompts` has the outcome "A reason is picked, not composed" and
the constraint "Offered reasons come from the files, not from an agent".

The fix chosen here reads the `Serves:` line against the names the intent has before
it splits it, so a name with a comma can be served as written. The alternative was to
let `validate` reject a comma in the name of an outcome or a constraint, so the problem
is caught before the approval. It was not chosen because it would turn intents that are
valid and approved today into errors: the canonical `evals` intent could only be
renamed through a change of its own, and `decision-prompts` would have to be reworded
before its approval. It would also make authors avoid a natural way of naming things,
for a limit that only exists because of how one line is parsed.

Success is that an author names outcomes and constraints as they would say them, the
agent serves each one by writing its name on a `Serves:` line, and every command that
reads that line agrees on what it names.

## Domain Context

- **Intent in the intent-driven format:** the `intent.md` or `delta.md` of a
  capability in a change with `flow: 2`, or a canonical intent with outcomes and
  constraints.
- **Serves line:** the `Serves:` line of a criterion in a spec or a spec delta: one or
  more names of outcomes or constraints of the intent, separated by commas.
- **Comma name:** the name of an outcome or a constraint that contains a comma.
- **Names compare** case-insensitively and ignore differences in whitespace, as
  everywhere else in Intent Verification Kit.
- **Commands that read a Serves line:** `validate` (unknown and unserved names),
  `verify` and `archive` (change coverage, and the fidelity report's "served by"),
  and `show` (the outline).

## Outcomes

### Outcome: A criterion can serve a comma name
A `Serves:` line that holds the name of an outcome or a constraint with a comma in it,
written as the intent writes it, serves that outcome or constraint. `validate` reports
neither `unknown-serves` nor `outcome-not-served` for it.

### Outcome: A comma name can be served together with other names
A `Serves:` line can name a comma name and other outcomes or constraints, in any
order, separated by commas, and each of them is served.

### Outcome: Every command reads a Serves line the same way
`validate`, change coverage in `verify` and `archive`, the fidelity report and `show`
find the same names on the same `Serves:` line, so a criterion that `validate`
accepts covers its outcome in `verify` and is listed under it in the report.

### Outcome: A name the intent lacks is still reported
A part of a `Serves:` line that is not the name of an outcome or a constraint of the
intent is reported as `unknown-serves`, as today, naming the part as it was written
between commas.

## Constraints

### Constraint: Comma names stay valid
`validate` reports no new error or warning for an outcome or a constraint whose name
contains a comma. Intents that are valid today stay valid.

### Constraint: Specs that are valid today read the same
The `Serves:` line keeps its syntax. A spec whose `Serves:` lines name no comma name
gives the same result in every command as before, and nothing in this repository's
canonical specs or open changes has to be edited.

### Constraint: The project's conventions
The parser and the validator stay pure. No runtime dependency is added. The behaviour
is described in the documentation (`README.md` or the page under `docs/` that covers
it) in the same pull request.

## Out of Scope

Rejecting commas in names: the alternative described above. Constraint Checks
headings, which are already read as one name. Separators other than the comma.
Renaming outcomes or constraints in existing intents. Old-format intents and changes
without `flow: 2`, whose specs have no `Serves:` line.

## Ethical Considerations

The people affected are authors of intents and the owner who approves them. The harm
removed is an approved intent that can never be verified, which forces a second
approval for a wording the tool accepted the first time. No one is worse off: nothing
that works today stops working.
