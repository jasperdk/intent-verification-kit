# Delta: ci

## MODIFIED Outcomes

### Outcome: No test runs twice in one CI run
In one run of CI, a test of the suite is executed once on the code being checked, whether
or not canonical checks select it. On a pull request the `replay` job also runs the checks
of the changes it replays, on the code as it was before they were built. That answers
another question, so it does not count as running a test twice.
