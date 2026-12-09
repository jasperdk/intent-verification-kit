# Spec delta: loops

## MODIFIED Criteria

### Criterion: The README holds recipes that were run and the limits
Serves: Recipes that were run
The documentation SHALL have a page "Running a change as a loop" (`docs/loops.md`),
linked from the README, in which every recipe
names the harness version it was run on, and SHALL state the four limits: the round
count is a record, the agent writes the checks it loops against, wiring that lets a
judge read what the agent shows is weaker than a hook or an outer loop, and a block can
be lifted by the agent; the README's limits SHALL link to them. The handover walkthrough SHALL include a loop with a block and
the owner's answer.

#### Scenario: The section and its limits
- GIVEN `docs/loops.md` and the README
- WHEN the page is read
- THEN it exists and the README links it, holds at least the shell recipe, every recipe names a version it was run on, and the four limits are stated
- CHECK: `npx vitest run tests/loop`

#### Scenario: The walkthrough loops
- GIVEN the handover example
- WHEN the walkthrough is replayed
- THEN a failing verify, a continue, a block, a blocked stop, the second approval, a continue, a passing verify and the archive follow each other, the loop then answers stop, and the archive line holds `"rounds":2,"approvals":2,"blocks":1`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

## MODIFIED Assumptions

### Assumption: Recipes are checked by what the README says, not by running a harness
The outcome asks that every printed recipe was run with the version it names. No
command can show that a harness was run on a machine, and CI has no agent harness. The
check is that every recipe states its version and that the shell recipe, which needs no
harness, is there; that each was really run is stated in the pull request of that task
and is the reviewer's to accept. A recipe that was not run is left out, so the page
(`docs/loops.md`) may hold fewer than five.

## MODIFIED Constraint Checks

### Constraint: No harness code in the product
- CHECK: `npx vitest run tests/loop`
