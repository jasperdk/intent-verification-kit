# Spec: guard-hardening

## Criteria

### Criterion: The guard workflow runs the base branch's judge
Serves: A pull request is judged by the base branch's judge, Never an agent-settable bypass, One source for the rules
The guard workflow `openintend hooks install` writes SHALL run on `pull_request_target`,
SHALL install and build only a checkout of the base branch, SHALL check out the pull
request into a separate folder without credentials and never run anything from it,
and SHALL run the guard from the base checkout with `--head` naming that folder.

#### Scenario: The workflow text
- GIVEN the workflow `hooks install` writes, and this repository's own
- WHEN it is read
- THEN it listens to `pull_request_target`, checks the pull request out into `.openintend-pr` without credentials, runs `npm ci` and the guard only in the base checkout, passes `--head .openintend-pr`, and this repository's copy is current
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "workflow"`

#### Scenario: A pull request that replaces its own judge
- GIVEN a git branch that records an approval by hand and also replaces `bin/openintend.js`, `node_modules/.bin/openintend`, `scripts/ci-guard.mjs` and the guard workflow with versions that always pass
- WHEN the guard of the base build runs from another folder with `--head` naming the branch's checkout
- THEN it exits `1` naming the approval and the weakened workflow, and none of the branch's files was run
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "judge"`

#### Scenario: The head option
- GIVEN a folder that is not a project, and a branch with ordinary work
- WHEN `openintend guard main --head <dir>` runs on each
- THEN it exits `2` naming the folder, and `0`
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "head option"`

### Criterion: The label waives only owner-step findings
Serves: The owner's label waives only owner-step findings, No new step for a person, No finding is lost, Never an agent-settable bypass
With the label `owner-step` the guard SHALL report as notices only findings an owner
step causes (an added approval, acceptance or review, a verdict line, a gate closed
by an added review or by one overridden approved file), SHALL keep every other finding
a violation, and SHALL say which findings the label covered.

#### Scenario: Owner steps pass with the label
- GIVEN branches that add an approval, an acceptance, a review that reopens a change, a verdict line, and an override of one approved file
- WHEN the guard compares each with its base, with and without the label
- THEN without it each is a violation; with it each is a notice and there are no violations
- CHECK: `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"`

#### Scenario: Other findings fail with the label
- GIVEN branches that remove an approval, change a review record, edit the ledger, change a loop event, weaken a hook, edit two approved files, and add an approval while editing an approved file
- WHEN the guard compares each with its base with the label
- THEN each still has the violation it has without the label
- CHECK: `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"`

#### Scenario: The output names what the label covered
- GIVEN a git branch that adds an approval and edits the ledger by hand
- WHEN `openintend guard` runs with `GUARD_ALLOW_OWNER_STEP=1`, and without it
- THEN with it it exits `1`, prints the approval as a notice, the ledger edit as an error, and a line saying the label covered one finding; without it the approval is marked as one the label covers
- CHECK: `npx vitest run tests/guard/owner-step.test.ts -t "output"`

### Criterion: The tool-call hook fails closed
Serves: A hook that cannot do its job refuses, Never an agent-settable bypass
`ivk hook claude-code pre-tool-use` and `scripts/claude-hook.mjs` SHALL exit `2` with a
message that says the hook failed, not that a rule was broken, when the input is not
JSON, names no tool, or lacks the command or file the tool needs, and when checking the
call fails. When the hook's code cannot be loaded, or `scripts/claude-hook.mjs` is told
that checking failed, the criterion "A stale build lets only the build through" decides
instead.

#### Scenario: Input the hook cannot read
- GIVEN empty input, text that is not JSON, JSON with no tool name, and a `Bash` call with no command
- WHEN the hook is asked about each, through the adapter, the built binary and the script
- THEN each exits `2` saying the hook could not read its input, and a readable allowed call exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"`

#### Scenario: A hook that fails while deciding
- GIVEN an adapter whose check throws, and a project whose files make the rules throw
- WHEN the hook runs
- THEN it exits `2` saying the hook failed while checking the call
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"`

#### Scenario: Not built and unreadable
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN its input is not JSON
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"`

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

### Criterion: Approvals are never written into a change.yaml by hand
Serves: An unapproved change.yaml cannot be given an approval by hand, No finding is lost
The hook SHALL refuse an `Edit`, `MultiEdit`, `Write` or `NotebookEdit` that changes
the `approvals:` or `reviews:` of an open change's `change.yaml`, whether or not the
change has an approval, and SHALL let other edits of an unapproved `change.yaml`
through.

#### Scenario: An unapproved change
- GIVEN an open change with no approval
- WHEN an `Edit`, a `MultiEdit` and a `Write` add an `approvals:` entry, a `Write` adds a `reviews:` entry, a `Write` creates a new `change.yaml` with an approval, and an `Edit` changes only `risk:`
- THEN the first five are refused under rule 1 and the last passes
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"`

### Criterion: The documentation says what binds
Serves: The README says what binds
The documentation (`docs/hooks.md` and `docs/commands/hook.md`, linked from `README.md`) and `CLAUDE.md` SHALL describe the guard as run from the base branch, the
label as waiving only owner-step findings, the hook as failing closed and covering
`PowerShell` and hand-written approvals, name the hook an early warning and the guard
the check that binds, and say that the guard check must be required on the hosting
service.

#### Scenario: The texts
- GIVEN `docs/hooks.md` with `docs/commands/hook.md`, and `CLAUDE.md`
- WHEN they are read
- THEN each names `pull_request_target` or the base branch for the guard, the owner-step findings, the hook failing closed, `PowerShell`, the early warning and the required check
- CHECK: `npx vitest run tests/guard/docs.test.ts`

### Criterion: A stale build lets only the build through
Serves: A stale build does not lock the agent out, A hook that cannot do its job refuses, The exception cannot be widened, No finding is lost
When the hook's code (the built CLI's hook command or the harness adapter) throws
while `scripts/claude-hook.mjs` loads it, or loads and then throws while deciding, the
script SHALL exit `0` for a `Bash` or `PowerShell` call that is a recovery command, and
SHALL exit `2` for every other `pre-tool-use` call and for input it cannot read.

#### Scenario: The fault of #323
- GIVEN a copy of the hook script whose adapter imports an export its `dist/hooks/rules.js` lacks
- WHEN it is asked about `npm run build`, `npm ci`, `npm ci && npm run build` and ` npm run build ` through `Bash` and `PowerShell`
- THEN each exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"`

#### Scenario: Everything else is refused
- GIVEN the same copy
- WHEN it is asked about `npm test`, `npm run build && openintend approve x`, `cd . && npm run build`, `npm run build > x`, `openintend approve x`, and an `Edit` of a file under `src/`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"`

#### Scenario: A built CLI that throws on load
- GIVEN a copy of the hook script whose `dist/` modules throw when imported
- WHEN it is asked about `npm run build` and `npm test`, with and without the `hook claude-code pre-tool-use` arguments
- THEN the build exits `0` and `npm test` exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"`

#### Scenario: Unreadable input with a stale build
- GIVEN the copy whose adapter cannot load
- WHEN its input is not JSON
- THEN it exits `2` saying the hook could not read its input
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"`

#### Scenario: A hook that loads and then fails lets the recovery through
- GIVEN a copy whose adapter loads and throws while it checks a call
- WHEN it is asked about `npm run build`, `git merge --abort` and `npm test`
- THEN the first two exit `0` and `npm test` exits `2` saying the hook failed while checking the call
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: a deciding failure lets the recovery through"`

#### Scenario: Nothing widens the build commands
- GIVEN the copy whose adapter cannot load, an environment variable and a file in the copy that each name `npm test`
- WHEN it is asked about `npm test`
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"`

### Criterion: The stale-build refusal names the fix
Serves: The refusal names the fix
A refusal because the hook's code cannot be loaded, or its rules failed, SHALL say
which of the two happened, quote the error, list every recovery command as it passes
with the route (look, go back, rebuild), and say that the hook failed, not a rule. The
`stop` event in the same state SHALL exit `0` and print the same text.

#### Scenario: The message
- GIVEN the copy whose adapter imports a missing export
- WHEN it refuses `npm test`
- THEN its message says the hook cannot load its own code, holds the import error, names `git status`, `git diff`, `git merge --abort`, `git checkout -- <path>`, `npm ci` and `npm run build`, and says this is the hook failing, not a rule being broken
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"`

#### Scenario: The message of a deciding failure
- GIVEN a copy whose adapter loads and throws while it checks a call
- WHEN it refuses `npm test`
- THEN its message says the hook failed while checking, holds the error, and lists the same recovery commands, and its `stop` event exits `0` and prints the same text
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the deciding message names the route"`

#### Scenario: Stopping
- GIVEN the same copy
- WHEN it runs the `stop` event
- THEN it exits `0` and prints the fix
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"`

### Criterion: The documentation describes the build exception
Serves: The README and CLAUDE.md describe the exception
`README.md` and `CLAUDE.md` SHALL say that the hook lets only the recovery commands
through while its code cannot load or its rules fail, and name each of them.

#### Scenario: The texts
- GIVEN `README.md` and `CLAUDE.md`
- WHEN they are read
- THEN each describes the exception and names `git status`, `git diff`, `git merge --abort`, `git checkout -- <path>`, `npm ci`, `npm run build` and `npm ci && npm run build`
- CHECK: `npx vitest run tests/guard/docs.test.ts -t "hook-recovery"`

### Criterion: An archive and a moved item are the only exceptions
Serves: No finding is lost, Never an agent-settable bypass
The guard SHALL report a closed intent gate as a notice only for a change whose files are untouched and whose canonical text moved only through the pull request's own archive, and the hook SHALL let an agent edit only the files under `intents/` of a change whose approved items another archive moved.

#### Scenario: Every other closed gate is a finding
- GIVEN a pull request whose archive closes the gate of another change
- WHEN it also edits a file of that change, or the canonical text by hand
- THEN the guard fails as before, with or without the label
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes|canonical text the archive did not write|the label does not turn an edited change"`

#### Scenario: Every other approved file is protected
- GIVEN a change whose gate is open or closed for another reason, and one with a moved item
- WHEN an agent edits the intents of the first and the `change.yaml` of the second
- THEN both are refused as before, and no edit of the first makes the hook let it through
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason|change.yaml stays protected|an agent cannot open the door"`

### Criterion: The records of an archived change are compared with the base
Serves: An approval is compared when its change is archived
For every change a pull request archives, the guard SHALL compare the `approvals`, the
`reviews` and the files under `reviews/` in its archive folder with those of the open
change on the base, SHALL report each difference, and SHALL count as an owner step's
finding only a list that grew with its earlier entries unchanged and a record file that
was added.

#### Scenario: An approval or an acceptance added on the way
- GIVEN two pull requests that each archive a change: one adds its approval, one its acceptance
- WHEN the guard compares each with its base, without and with the label
- THEN without the label each fails and names the change's archived record, and with it each passes with the same findings as notices
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"`
- BASELINE: the guard has judged both this way since `archived-approvals`; a change of the earlier workflow is archived no more, and `approved-archive` says an archive of one is always a finding

#### Scenario: A record altered or removed on the way
- GIVEN pull requests that archive a change and alter its approval, replace it with one for another intent, remove it, alter its acceptance, or alter or remove a record file
- WHEN the guard compares each with its base, without and with the label
- THEN each fails both times
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"`

#### Scenario: An approval added after an undone archive
- GIVEN a branch that archived a change, undid the archive, added an approval and archived again
- WHEN `openintend guard` runs on the branch, without and with the label
- THEN it fails naming the added approval, and passes with the label
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"`

#### Scenario: A change the base does not have
- GIVEN a pull request that opens, approves and archives a change, and one that renames an open change, approves it and archives it under the new name
- WHEN the guard compares each with its base, without and with the label
- THEN each fails both times
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"`
- BASELINE: an archive of a change the base does not have open is already reported as changed outside an archive, which the label does not cover; the check keeps it so

### Criterion: A linked change folder is judged
Serves: A linked change folder hides nothing
The guard SHALL treat a change folder that is a symbolic link to a folder with a
`change.yaml` as an open change.

#### Scenario: An approval behind a link
- GIVEN a pull request that moves an open change elsewhere, links to it from `openintend/changes/` and adds an approval
- WHEN the guard compares it with its base, without and with the label
- THEN without the label it fails naming the added approval, and with it the finding is a notice
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"`

### Criterion: A broken merge is undone through the recovery commands
Serves: A broken merge can be undone without a person, A stale build does not lock the agent out
While the hook's code cannot load or its rules fail, `scripts/claude-hook.mjs` SHALL
exit `0` for a `Bash` or `PowerShell` call whose command, without leading and trailing
spaces, is exactly `git status`, `git diff`, `git merge --abort`, `npm ci`,
`npm run build` or `npm ci && npm run build`, or is `git checkout -- ` followed by one
or more plain paths, each outside the protected paths.

#### Scenario: Conflict markers in the adapter
- GIVEN a repository in the middle of a merge whose `adapters/claude-code/index.mjs` holds conflict markers, with the hook script wired to it
- WHEN it is asked about `git status`, `git diff`, `git merge --abort` and `npm run build`, and the git commands are run once they pass
- THEN each exits `0`, and after the abort the hook loads and decides again: it lets `npm test` through and refuses `ivk approve x` by its rule
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: conflict markers are undone"`

#### Scenario: Plain paths outside the protected ones
- GIVEN the copy whose adapter cannot load
- WHEN it is asked about `git checkout -- adapters/claude-code/index.mjs` and `git checkout -- src/hooks/rules.ts README.md`
- THEN each exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: plain paths pass"`

### Criterion: The recovery commands cannot hide another call
Serves: The exception cannot be widened, The recovery set trades reach for safety, Never an agent-settable bypass
While the hook's code cannot load or its rules fail, every call that is not exactly a
recovery command SHALL exit `2`, also when it starts with one.

#### Scenario: Chained, piped, redirected or substituted
- GIVEN the copy whose adapter cannot load
- WHEN it is asked about `git status; ivk approve x`, `git status && rm -rf ivk`, `git diff | sh`, `git diff > ivk/ledger.jsonl`, `git status $(ivk approve x)`, `` git status `x` ``, `(git merge --abort)`, `git diff --output=ivk/ledger.jsonl` and `git merge --abort --no-verify`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: nothing hides behind a recovery command"`
- BASELINE: while the hook cannot load, every call but the build is refused today; the check keeps these refused once the recovery commands pass

#### Scenario: Paths that reach the protected ones
- GIVEN the same copy
- WHEN it is asked about `git checkout -- .`, `git checkout -- ivk/ledger.jsonl`, `git checkout -- IVK/x`, `git checkout -- src/../ivk/x`, `git checkout -- .claude/settings.json`, `git checkout -- .github/workflows/ivk-guard.yml`, `git checkout -- ':(top)ivk'`, `git checkout -- 'src/*'`, `git checkout -- -f`, `git checkout HEAD -- src/x.ts` and `git checkout --`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: protected paths are refused"`
- BASELINE: while the hook cannot load, every call but the build is refused today; the check keeps these refused once the recovery commands pass

#### Scenario: What stays a person's
- GIVEN the same copy
- WHEN it is asked about `git reset --hard HEAD~1`, `git rebase --abort`, `git stash`, and an `Edit` and a `Write` of `adapters/claude-code/index.mjs`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the rest stays refused"`
- BASELINE: while the hook cannot load, every call but the build is refused today; the check keeps these refused once the recovery commands pass

### Criterion: An override shares its pull request with the spec edit
Serves: An override can bring the spec edit it calls for, The label covers nothing more
With the label `owner-step`, the guard SHALL report the intent gate an override of one approved file closes as a notice also when the same pull request changes that change's files under `specs/`, its `design.md` or its `tasks.md` (the companion files, and no other), only when the pull request archives no change, the base branch's `change.yaml` of the change says `flow: 2`, the companion files leave the capabilities the change touches and its effective risk as they are, and the gate is closed for the same reason with the companion files as on the base branch; it SHALL still fail every other finding, and without the label the closed gate SHALL fail as today.

#### Scenario: Override and spec edit together
- GIVEN an intent-driven change with an open intent gate and a spec criterion serving an outcome
- WHEN a pull request labelled `owner-step` removes that outcome from one approved intent file and removes the criterion from the spec
- THEN the guard passes and reports the closed gate as a notice the label covers, also with the change's `design.md` and `tasks.md` changed beside it, and without the label it fails with the closed gate
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an override with a spec edit beside it is an owner step"`

#### Scenario: A second approved file beside the override
- GIVEN the same change
- WHEN a pull request labelled `owner-step` changes two approved files of it and its spec
- THEN the guard fails with the closed gate as a finding
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "two approved files beside a spec edit are no owner step"`
- BASELINE: today any file beside an override fails with the label; this change keeps this case failing

#### Scenario: A spec edit that closes the gate itself
- GIVEN the same change
- WHEN a pull request labelled `owner-step` overrides one approved file and its spec edit changes the capabilities the change touches (and so what its effective risk is read from), or removes the spec
- THEN the guard fails with the closed gate as a finding
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a companion edit that closes the gate on its own is no owner step"`
- BASELINE: today any file beside an override fails with the label; this change keeps this case failing

#### Scenario: A file beyond the companions
- GIVEN the same change
- WHEN a pull request labelled `owner-step` overrides one approved file and also changes the change's `progress.md`
- THEN the guard fails with the closed gate as a finding
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a file beyond the companions beside an override is no owner step"`
- BASELINE: today any file beside an override fails with the label; this change keeps this case failing

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

### Constraint: Archiving approved work needs no label
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"`
- BASELINE: these pull requests pass today because the guard compares nothing; the check keeps them passing once it does

### Constraint: Intent and spec still agree both ways
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "a spec serving a removed outcome and an unserved outcome stay errors"`
- BASELINE: validate refuses both today; this change leaves validate as it is
