# Spec delta: guard-coverage

## MODIFIED Criteria

### Criterion: An archive's ledger line is worked out again
Serves: The ledger line matches the archive, Honest work passes as before
For every change a pull request archives, the guard SHALL work out the facts of its ledger line with the code `archive` uses, from the archived files, the base branch and a ledger that holds the base branch's lines followed by the lines of the archives before it in the same pull request, and SHALL fail, with or without the label, when the line has another value for a fact, lacks a fact the archive gives, or holds a fact the archive does not give. When the facts cannot be worked out, because `archive` would stop or the base ledger cannot be read, the guard SHALL fail, name the reason and compare no fact of that line. A project without a ledger SHALL be judged as one with no archived change. Facts that only the agent's machine knows, the link to the line before, and keys the guard does not know SHALL be left alone.

#### Scenario: One fact altered at a time
- GIVEN an approved change that was archived, and an approved change with decisions, moves and contexts that corrects an archived change
- WHEN its risk, its implementer, a count, its acceptance, what it corrects, its date or a content hash is altered in the new line, or a fact is taken out, its decisions, moves or contexts included
- THEN the guard fails each time and names the fact, the value in the line and the value it worked out
- BASELINE: a fact taken out of a correction's line is found since `guard-base-ledger`, when the corrected change is on the base branch; the second check keeps it so
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"`
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a fact taken out of a correction is named with both values"`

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

#### Scenario: A correction of an archive in the same pull request
- GIVEN two approved changes, the second correcting the first and recording decisions, both archived by `archive` in one pull request, and the same pull request with the decisions taken out of the second line
- WHEN the guard judges both pull requests
- THEN the first passes, and the other fails and names the decisions as missing in the line with the value worked out
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a correction of an archive in the same pull request is worked out"`

#### Scenario: Facts that cannot be worked out
- GIVEN an archived change whose line `archive` would not have written, with its decisions, moves and contexts in the line and with them taken out
- WHEN the guard judges both pull requests
- THEN each fails with a finding that says the line cannot be worked out and why, and neither is reported as matching
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a line that cannot be worked out is a finding either way"`

#### Scenario: The base ledger
- GIVEN an archive on a base branch without a ledger, and an archive on a base branch whose ledger has a line that cannot be read
- WHEN the guard judges them
- THEN the first passes when its line holds what its archive gives, and the second fails and says the base ledger cannot be read
- BASELINE: the guard behaves so since `guard-base-ledger`; the check keeps it so
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a missing base ledger is empty and an unreadable one is a finding"`

## ADDED Criteria

### Criterion: A queued archive is judged with the base ledger
Serves: A queued archive is judged with the base ledger, Honest work passes as before
When a pull request adds or changes a change's `queued.yaml`, the guard SHALL judge the change on a bench that holds the base branch's ledger, as for an archive in the pull request.

#### Scenario: A queued correction
- GIVEN an approved change that corrects a change archived on the base branch and records decisions, queued as `archive --queue` queues it
- WHEN the guard judges the pull request
- THEN it reports nothing
- BASELINE: passes today, as the queued bench works out no line and asks no refusal beyond the gates; the check keeps it passing once it does
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a queued correction is judged with the base ledger"`
