# Spec delta: decision-prompts

## MODIFIED Criteria

### Criterion: Approve all asks about each change
Serves: Every pending approval in one sitting, Each intent is still approved on its own
`openintend approve --all` SHALL list every open change with `flow: 2` whose `intent` gate is closed, skip with a reason each whose intent does not validate, list as skipped with its `openintend approve <change>` command each change whose loop stopped, list as skipped with the message of the removed workflow each change without `flow: 2`, ask about none of those, ask the name once, then for each change show its ID, risk, purpose, outcome and constraint names and the path to its full text, and offer the numbered choices `1` approve and `2` skip, as *A decision is a numbered choice* requires. After the last answer it SHALL record an approval for each change answered `1`. After three invalid answers to any change, or when input ends, or when a change shown was edited before the approvals are recorded, it SHALL record nothing for any change and exit `1`.

#### Scenario: Two changes, one approved
- GIVEN two open changes with pending intent approvals
- WHEN the person answers `1` to the first and `2` to the second
- THEN only the first has an approval, and the output names both outcomes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"`

#### Scenario: An old change is skipped with the message
- GIVEN an open change with `flow: 2` waiting for approval, and an open change without `flow: 2`
- WHEN the person runs `approve --all`
- THEN only the first is asked about, and the second is listed as skipped with the message that the earlier workflow is removed and how to go on, and nothing is recorded for it
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"`

#### Scenario: No default answer
- GIVEN two open changes with pending approvals, the first answered `1`
- WHEN the person answers the second with an empty line three times
- THEN nothing is recorded for either and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"`

#### Scenario: A change edited while asked
- GIVEN two changes answered `1`, one of whose intent is edited before the end
- WHEN the approvals would be recorded
- THEN nothing is recorded, the edited change is named and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"`

## REMOVED Criteria

### Criterion: The earlier workflow keeps its prompts
The earlier workflow is removed.

### Criterion: The earlier-workflow review asks no scores
`fidelity --review` is removed.

### Criterion: Recorded findings let the person accept
`fidelity --review` is removed.

### Criterion: The earlier-workflow close is one owner command
`fidelity --review` is removed.
