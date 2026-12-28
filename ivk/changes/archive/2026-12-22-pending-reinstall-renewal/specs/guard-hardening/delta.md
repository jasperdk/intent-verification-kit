# Spec delta: guard-hardening

## MODIFIED Criteria

### Criterion: The matcher covers every shell tool
Serves: The hook covers every shell tool it has rules for, One source for the rules
The Claude Code adapter SHALL check `Bash` and `PowerShell` commands with the same
rules. Its matcher and the entry `hooks install` writes SHALL name exactly the tools the
adapter checks, and this repository's `.claude/settings.json` SHALL name each of them
except a tool listed in `tests/hooks/pending-reinstall.json`. A listed tool SHALL be one
the adapter checks and those settings lack, with a date at most 14 days ahead; a date
that has passed SHALL fail no test. `scripts/pending-reinstall.mjs` SHALL print a warning
annotation for each entry whose date has passed and exit `0`; with `--base <ref>` it
SHALL exit `1` when the base's list has such an entry and the pull request changes a hook
file, the adapter or the list without leaving the list empty, and also when the pull
request's list gives a tool the base's list names a later date than the base's.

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

#### Scenario: A pending entry is sound
- GIVEN lists that name a tool the settings already have, a tool the adapter does not check, a date more than 14 days ahead, a date that has passed, and a tool that fits
- WHEN the rule for the list judges each
- THEN the first three fail, each naming why, and the last two pass
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: pending"`

#### Scenario: An overdue entry warns
- GIVEN a list with an entry whose date has passed
- WHEN the script runs without a base
- THEN it prints a warning annotation that names the tool and its date, and exits `0`
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: warning"`

#### Scenario: An overdue entry stops only hook work
- GIVEN a base whose list has an overdue entry, and pull requests that change only other files, move the entry's date, add an entry, change the adapter, change a hook file, and reinstall the settings and empty the list
- WHEN the script runs with `--base` on each
- THEN the first and the last exit `0`, and the others exit `1` naming the overdue tool
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: overdue"`

#### Scenario: A pending date does not move later
- GIVEN a base whose list has an entry that is not yet overdue, and pull requests that move its date later, keep it, move it earlier, take it off with the reinstall, and list a new tool with a date within 14 days
- WHEN the script runs with `--base` on each
- THEN the first exits `1` naming the tool and both dates, and the others exit `0`
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-renewal: later"`

#### Scenario: A pending reinstall is reported
- GIVEN project settings whose tool-call hook entry lacks a tool the adapter checks
- WHEN `ivk hooks status` runs
- THEN it reports the tool-call hook as out of date, and after `ivk hooks install` as current
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: status"`
- BASELINE: hooks status has reported an entry that lacks a checked tool as out of date since the matcher check; this change only relies on it
