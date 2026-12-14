# Spec delta: verdict-evidence

## MODIFIED Criteria

### Criterion: Each class stands against IDD's thresholds
Serves: Each class is placed against IDD's thresholds
Each class line SHALL say where the class stands against IDD's thresholds, named as
IDD's and not Intent Verification Kit's: fewer than 20 verdicts; below 85%; at or above 85% over
20 or more; or at or above 95% over 50 or more. For the standing a change counts as
met only when its latest verdict is `met` and no later change corrected it; the
sample is the number of verdicts; the rate is over all verdicts of the class.

#### Scenario: At and below 20 verdicts
- GIVEN one class with 19 verdicts all `met` and one with 20 verdicts of which 17 are `met`
- WHEN `ivk ledger` runs
- THEN the first stands at fewer than 20 verdicts and the second at or above 85% over 20 or more
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"`

#### Scenario: At and below 85%
- GIVEN a class with 20 verdicts of which 16 are `met`
- WHEN `ivk ledger` runs
- THEN it stands below 85%
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"`

#### Scenario: At and below 50 verdicts, at and below 95%
- GIVEN classes with 49 verdicts all `met`, 50 verdicts with 48 `met`, 60 verdicts with 57 `met` (exactly 95%) and 50 verdicts with 47 `met`
- WHEN `ivk ledger` runs
- THEN they stand at 85% over 20 or more, 95% over 50 or more, 95% over 50 or more, and 85% over 20 or more
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"`

#### Scenario: A corrected met does not count toward the standing
- GIVEN a class with 20 verdicts all `met`, four of them corrected by later changes
- WHEN `ivk ledger` runs
- THEN the class shows `met 20 of 20` for its share but stands below 85% with 16 of 20 met and not corrected
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"`

#### Scenario: The thresholds are named as IDD's
- GIVEN a ledger with one archived change
- WHEN `ivk ledger` runs
- THEN the heading of the class lines names IDD's thresholds, their values, and says Intent Verification Kit does not adopt them
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"`
