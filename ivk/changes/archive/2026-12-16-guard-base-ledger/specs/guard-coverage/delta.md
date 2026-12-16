# Spec delta: guard-coverage

## MODIFIED Criteria

### Criterion: An archive's ledger line is worked out again
Serves: The ledger line matches the archive, Honest work passes as before
For every change a pull request archives, the guard SHALL work out the facts of its ledger line from the archived files and the base branch, the base branch's ledger included, with the code `archive` uses, and SHALL fail, with or without the label, when the line has another value for one or lacks one. Facts that only the agent's machine knows, the link to the line before, and keys the guard does not know SHALL be left alone.

#### Scenario: One fact altered at a time
- GIVEN an approved change that was archived
- WHEN its risk, its implementer, a count, its acceptance, what it corrects, its date or a content hash is altered in the new line, or a fact is taken out
- THEN the guard fails each time and names the fact, the value in the line and the value it worked out
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"`

#### Scenario: Several archives in one pull request
- GIVEN two changes to one capability, archived one after the other, and the same with a count altered in the second line
- WHEN the guard judges both pull requests
- THEN it works the second line out on what the first archive left: the first pull request passes, and the altered count is the one finding of the other
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"`

#### Scenario: What the guard cannot know
- GIVEN an archived change with an acceptance, whose line says how many files changed after it, and a line with a key from a later version
- WHEN the guard judges them
- THEN it reports neither
- BASELINE: the guard read no fact of a line before, so it reported neither then
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"`

#### Scenario: Archives as they are made
- GIVEN changes at each risk, with and without an acceptance, baselines, red runs, blocks and corrections, and one whose archive was undone and made again
- WHEN `archive` writes their lines and the guard judges them
- THEN it reports nothing
- BASELINE: an honest archive passed before and must go on passing
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"`

#### Scenario: A correction with decisions
- GIVEN an approved change that corrects an archived change and records decisions in its design, archived as `archive` archives it
- WHEN the guard judges the pull request
- THEN it reports nothing: it works out the same decisions the line holds, because the change it corrects is on the base branch's ledger
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"`
