# Spec delta: loops

## MODIFIED Criteria

### Criterion: The loop command answers with an exit code
Serves: One command says whether the agent may stop
`ivk loop <change>` SHALL exit `0` when the agent may stop and `1` when it must
continue, for a `flow: 2` change. The stop line SHALL go to stdout with the reason and
the owner's command when there is one; the continue line SHALL go to stderr with the
next step and the round. `--json` SHALL print `change`, `answer`, `reason`, `round`,
`max_rounds` and `next` on stdout for both answers.

#### Scenario: Continue while the checks have not passed
- GIVEN an approved change with no verify run, or whose last run failed
- WHEN the loop is asked
- THEN it exits `1`, stdout is empty, and stderr names the round and `ivk verify <change>` as the implementer's next step
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: Stop before the approval
- GIVEN a change whose intent gate is closed
- WHEN the loop is asked
- THEN it exits `0` and stdout says `stop (owner)` with `ivk approve <change>`
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: After a reopen both steps are printed
- GIVEN a change at high risk whose latest review is a reopen
- WHEN the loop is asked
- THEN it exits `0` and the stop line names the implementer's revision of the intent and then the owner's approval
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: The answer as JSON
- GIVEN a change that must continue, and one that may stop
- WHEN the loop is asked with `--json`
- THEN stdout holds the six keys, `reason` is `null` when continuing and `max_rounds` is `null` without a budget
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: Through the built binary
- GIVEN the built `ivk` binary and a temporary project
- WHEN `ivk loop <change>` runs before and after the archive
- THEN it exits `1` and then `0`
- CHECK: `npx vitest run tests/commands/loop.test.ts`

### Criterion: instructions loop prints the contract
Serves: The agent is told the contract
`ivk instructions loop` SHALL print the rules of working in a loop: the goal is
the approved intent, a check is not removed or weakened to get a pass, what to do each
round, how to ask whether the agent may stop, and when to block. The text MUST NOT
depend on a harness. `instructions spec` SHALL carry the sentence about not weakening a
check.

#### Scenario: The loop instructions
- GIVEN the built-in artefacts
- WHEN `instructions loop` runs, as text and with `--json`
- THEN it exits `0` and names `ivk loop`, `ivk block`, `ivk verify`, `progress.md` and the sentence `Do not remove or weaken a check to get a pass.`
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract|instructions spec says not to weaken a check"`

#### Scenario: The spec instructions
- GIVEN the built-in artefacts
- WHEN `instructions spec` runs
- THEN its text holds the same sentence
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract|instructions spec says not to weaken a check"`
