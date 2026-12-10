# Spec delta: loops

## MODIFIED Criteria

### Criterion: A passing change is never stopped for the budget
Serves: A passing loop asks the owner nothing new
When the latest verify run passed on the files as they are, the next step SHALL be the
review or the archive whatever the round count, and `approve` SHALL answer that there
is nothing to approve.

#### Scenario: The checks pass on the last round of the budget
- GIVEN a budget of 1 round, one round used, and then a passing current run
- WHEN the loop is asked
- THEN it exits `1` with `openintend archive <change>` as the implementer's next step
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: A spent budget on a passing change
- GIVEN a spent budget and a last run that passed and is current
- WHEN the next step is computed
- THEN it is the archive at standard risk, and the owner's review with no budget stop when a review is asked
- CHECK: `npx vitest run tests/status.test.ts -t "a spent budget stops work|a spent budget never stops a passing change|a standing block is the owner step|a block does not outrank a closed intent gate"`

#### Scenario: Not a reason to approve
- GIVEN a spent budget and a last run that passed and is current
- WHEN the owner runs approve
- THEN it answers that there is nothing to approve
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`
