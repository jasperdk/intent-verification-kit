# Change authoring

## Intent

Starting a change today means copying files by hand and remembering their shapes, and
knowing where a change stands means running `gate` five times. Both make the workflow
easier to get wrong and harder for an agent to drive. This capability gives authors
four read-or-scaffold commands: start a change, see where it stands and what is next,
get the guidance for an artefact, and see the outline of an intent. It succeeds when
a person or agent can go from an idea to an approvable plan, and from any point to
the next step, without reading another change to find out how.

## Domain Context

- **Open change:** a folder under `openintend/changes/` that is not in `archive/`.
- **Artefact:** one of `intent`, `delta`, `design`, `tasks`, `fidelity`.
- **Next step:** the single action that moves a change forward, and whether it belongs
  to the owner or to whoever is doing the work.
- **Outline:** the criteria of an intent with their scenarios, and its constraints, by
  name only.

## Success Criteria

### Criterion: A change can be started with one command
`new <id>` SHALL create an open change with `change.yaml`, `design.md`, `tasks.md`
and `progress.md`, and for each `--capability` an `intent.md` template when the
capability is new or a `delta.md` template when it exists.

#### Scenario: A new capability
- GIVEN a project without a capability `reports`
- WHEN `openintend new monthly-report --capability reports` is run
- THEN `openintend/changes/monthly-report/intents/reports/intent.md` exists with the
  six element headings

#### Scenario: An existing capability
- GIVEN a project with a canonical capability `reports`
- WHEN `openintend new fix-totals --capability reports` is run
- THEN the change holds `intents/reports/delta.md` with commented examples of each
  operation

#### Scenario: Risk and implementer
- GIVEN `openintend new x --risk high --implementer agent:claude`
- WHEN the change is created
- THEN `change.yaml` has that risk and implementer and an empty approvals list

### Criterion: Starting never overwrites
`new` SHALL refuse an ID that is already an open change, is in the ledger, or is not a
valid ID, and SHALL write nothing when it refuses.

#### Scenario: The ID was archived before
- GIVEN the ledger has an event for `monthly-report`
- WHEN `openintend new monthly-report` is run
- THEN it exits `1`, says the ID was used, and creates nothing

### Criterion: A fresh change is not yet valid
The templates `new` writes SHALL fail `validate` until they are filled in, so that an
unfilled template cannot be approved by accident.

#### Scenario: Validating straight after `new`
- GIVEN a change just created with one new capability
- WHEN `openintend validate` is run
- THEN the template is reported as having empty required elements

### Criterion: Status says where a change stands and what is next
`status <change>` SHALL show each step's gate, the latest review, the report's
scores, the tasks marked done, and exactly one next step with whose it is.

#### Scenario: Plan not approved
- GIVEN a valid change with no approvals
- WHEN `openintend status <change>` is run
- THEN the next step is the owner's: `openintend approve <change>`

#### Scenario: Plan approved, no report
- GIVEN an approved plan and no `fidelity.md`
- WHEN `status` is run
- THEN the next step is the implementer's: implement the tasks, then run `fidelity`

#### Scenario: Work accepted
- GIVEN an accepted review and an open fidelity gate
- WHEN `status` is run
- THEN the next step is the owner's archive approval

#### Scenario: Intent reopened
- GIVEN a change whose latest review decided `reopen`
- WHEN `status` is run
- THEN it shows the reason and says the intent must be revised and the plan approved
  again

#### Scenario: The plan does not validate
- GIVEN a change whose intent has validation errors
- WHEN `status` is run
- THEN the next step is to fix them, before any approval

### Criterion: Status lists open changes
`status` with no change SHALL list every open change with its risk and next step, or
say there are none.

#### Scenario: Two open changes
- GIVEN two open changes at different points
- WHEN `openintend status` is run
- THEN both are listed, sorted by ID, each with its next step

### Criterion: Instructions come from the tool
`instructions <artefact>` SHALL print what the artefact is for, what a good one
contains, the rules `validate` or the gates apply to it, and a template.

#### Scenario: Asking about a delta
- GIVEN any project
- WHEN `openintend instructions delta` is run
- THEN the output names every operation and shows an example of each

#### Scenario: An unknown artefact
- GIVEN `openintend instructions plan`
- WHEN it is run
- THEN it exits `2` and lists the artefacts it knows

### Criterion: An intent can be seen in outline
`show <capability>` SHALL print the outline of a canonical intent, and
`show <change>` the outline of each merged intent in a change with added, modified
and removed items marked.

#### Scenario: A scenario under the wrong criterion
- GIVEN an intent in which a scenario sits under a criterion it does not belong to
- WHEN the outline is shown
- THEN the scenario appears indented under that criterion, where a reader can see it

#### Scenario: Outline of a change with a delta
- GIVEN a change whose delta adds one criterion and removes one constraint
- WHEN `openintend show <change>` is run
- THEN the added criterion is marked `+`, the removed constraint `-`, and unchanged
  items are unmarked

### Criterion: Agents can read every answer
`status`, `instructions` and `show` SHALL support `--json` with stable key order, and
all four commands SHALL exit `2` outside a project or for an unknown change,
capability or artefact.

#### Scenario: Status as JSON
- GIVEN an open change
- WHEN `openintend status <change> --json` is run
- THEN the output parses and includes `gates`, `next.command` and `next.who`

## Validation

- Unit tests for the template text, the next-step decision for every state in the
  scenarios above, and the outline.
- Command tests in temporary projects, including the built binary for one case each.
- `new` followed by `validate` fails; `new`, filling in the templates, then
  `validate` passes: a test fills them from fixtures.
- Edge cases: `new` with the same `--capability` twice; a capability path with a
  slash; an ID with spaces or starting with a dot; `status` for an archived ID says it
  is archived; a change with no intent files; `show` for a name that is both a change
  and a capability shows the change and says so.

## Constraints

### Constraint: Read or scaffold only
`status`, `instructions` and `show` write nothing. `new` only creates files in a
folder that did not exist. None of them records an approval, a review or a ledger
event.

### Constraint: Guidance lives in the code
Templates and instructions are part of the CLI, not copies in each repository, so
they change with the version of the tool.

### Constraint: Plain files and existing dependencies
No new runtime dependency.

### Constraint: Runtime
Node 26 or later.

## Ethical Considerations

`status` tells people and agents what to do next, so a wrong answer sends work the
wrong way. It never presents an owner's decision as something the implementer may do:
approvals and reviews are always shown as the owner's. Its wording says what the gates
report, not that a person has read anything.

`new` records an implementer as `human` or `agent:<name>`. It does not ask for or
store a person's name.
