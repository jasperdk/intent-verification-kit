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
file, the adapter or the list without leaving the list empty; when the pull request's list
gives a tool the base's list names with a date a later date than the base's, or an `until`
that is not a date, which counts as later; when the pull request's list drops a tool the
base's list names while the pull request's settings do not name it; and when it lists a
tool the base's list gives no date with an `until` that is not a date or is more than 14
days ahead. On a pull request CI SHALL run the base branch's copy of the script, the one
the class step builds, on the pull request's checkout, and SHALL fail the step when that
copy cannot be run.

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

#### Scenario: An until that is not a date counts as later
- GIVEN a base whose list has an entry that is not yet overdue, and a pull request whose list gives that tool an `until` that is not a date
- WHEN the script runs with `--base`
- THEN it exits `1` naming the tool, the base's date and that the pull request's value is not a date
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: not a date"`
- BASELINE: the renewal rule has refused an `until` that is not a date since pending-reinstall-renewal; this change writes it into the criterion

#### Scenario: A listed tool stays listed until the reinstall
- GIVEN a base whose list has an entry that is not yet overdue, and pull requests that take it off the list with settings that lack the tool, take it off and make the adapter stop checking the tool, and take it off with settings that name the tool
- WHEN the script runs with `--base` on each
- THEN the first two exit `1` naming the tool, and the last exits `0`
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: relisting"`

#### Scenario: A newly listed tool is due within 14 days
- GIVEN a base whose list is empty, and pull requests that list a tool due 14 days ahead, 15 days ahead, and with an `until` that is not a date
- WHEN the script runs with `--base` on each on the same day
- THEN the first exits `0`, and the other two exit `1` naming the tool
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: new entry"`

#### Scenario: The base branch's copy judges a pull request
- GIVEN CI's pending-reinstall step, a judge folder that holds the base's script, and a pull request that moves a pending date later and replaces its own copy of the script with one that always passes
- WHEN the step runs on the pull request, and again when the judge folder holds no script
- THEN the first exits `1` naming the tool, the second fails saying the base branch's script could not be run, and on a push without a base the step exits `0`
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: base"`

#### Scenario: A pending reinstall is reported
- GIVEN project settings whose tool-call hook entry lacks a tool the adapter checks
- WHEN `ivk hooks status` runs
- THEN it reports the tool-call hook as out of date, and after `ivk hooks install` as current
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: status"`
- BASELINE: hooks status has reported an entry that lacks a checked tool as out of date since the matcher check; this change only relies on it
