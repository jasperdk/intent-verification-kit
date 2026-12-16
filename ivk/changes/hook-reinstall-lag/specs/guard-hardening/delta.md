# Spec delta: guard-hardening

## MODIFIED Criteria

### Criterion: The matcher covers every shell tool
Serves: The hook covers every shell tool it has rules for, One source for the rules
The Claude Code adapter SHALL check `Bash` and `PowerShell` commands with the same
rules. Its matcher and the entry `hooks install` writes SHALL name exactly the tools the
adapter checks, and this repository's `.claude/settings.json` SHALL name each of them
except a tool listed as pending in `tests/hooks/coverage.test.ts`. A pending tool SHALL
be one the adapter checks and those settings lack, with a date that has not passed and is
at most 14 days ahead.

#### Scenario: PowerShell
- GIVEN a `PowerShell` call that runs `openintend approve`, and one that runs `npm test`
- WHEN the hook is asked
- THEN the first is refused under rule 1 and the second passes
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"`

#### Scenario: The matcher and the checked tools agree
- GIVEN the tools Claude Code offers
- WHEN each is given a call the rules refuse
- THEN the tools the adapter refuses for are exactly the tools in its matcher and in the entry `hooks install` writes, and this repository's settings name each of them but the pending ones
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "matcher"`

#### Scenario: A pending entry expires
- GIVEN pending lists that name a tool the settings already have, a tool the adapter does not check, a date that has passed, a date more than 14 days ahead, and a tool that fits
- WHEN the test's rule judges each
- THEN the first four fail, each naming why, and the last passes
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: pending"`

#### Scenario: A pending reinstall is reported
- GIVEN project settings whose tool-call hook entry lacks a tool the adapter checks
- WHEN `ivk hooks status` runs
- THEN it reports the tool-call hook as out of date, and after `ivk hooks install` as current
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: status"`
