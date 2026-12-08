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
`openintend hook claude-code pre-tool-use` and `scripts/claude-hook.mjs` SHALL exit
`2` with a message that says the hook failed, not that a rule was broken, when the
input is not JSON, names no tool, lacks the command or file the tool needs, or when
checking the call fails.

#### Scenario: Input the hook cannot read
- GIVEN empty input, text that is not JSON, JSON with no tool name, and a `Bash` call with no command
- WHEN the hook is asked about each, through the adapter, the built binary and the script
- THEN each exits `2` saying the hook could not read its input, and a readable allowed call exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"`

#### Scenario: A hook that fails while deciding
- GIVEN an adapter whose check throws, a project whose files make the rules throw, and a script whose CLI cannot be loaded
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
rules, and its matcher, the entry `hooks install` writes and this repository's
`.claude/settings.json` SHALL name every tool the adapter checks.

#### Scenario: PowerShell
- GIVEN a `PowerShell` call that runs `openintend approve`, and one that runs `npm test`
- WHEN the hook is asked
- THEN the first is refused under rule 1 and the second passes
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"`

#### Scenario: The matcher and the checked tools agree
- GIVEN the tools Claude Code offers
- WHEN each is given a call the rules refuse
- THEN the tools the adapter refuses for are exactly the tools in its matcher, in the entry `hooks install` writes and in this repository's settings
- CHECK: `npx vitest run tests/hooks/coverage.test.ts -t "matcher"`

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
`README.md` and `CLAUDE.md` SHALL describe the guard as run from the base branch, the
label as waiving only owner-step findings, the hook as failing closed and covering
`PowerShell` and hand-written approvals, name the hook an early warning and the guard
the check that binds, and say that the guard check must be required on the hosting
service.

#### Scenario: The texts
- GIVEN `README.md` and `CLAUDE.md`
- WHEN they are read
- THEN each names `pull_request_target` or the base branch for the guard, the owner-step findings, the hook failing closed, `PowerShell`, the early warning and the required check
- CHECK: `npx vitest run tests/guard/docs.test.ts`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`
