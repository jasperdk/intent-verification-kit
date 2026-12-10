# Spec delta: verdict-evidence

## MODIFIED Criteria

### Criterion: The README explains the figures
Serves: The README explains the figures and their limits
The page of `openintend ledger` (`docs/commands/ledger.md`), linked from `README.md`,
SHALL document the class figures, how each share is counted, that unknown is not met,
the minimum of five verdicts, the standing, that the thresholds are IDD's and published
without data, that the figures decide nothing, and that they are not a rating of anyone.

#### Scenario: The README section
- GIVEN `docs/commands/ledger.md`, linked from the README's command table
- WHEN its section on the verdict rates per risk class is read
- THEN it holds each of those points and the `verdictRates` JSON key
- CHECK: `npx vitest run tests/readme.test.ts -t "verdict rates"`
