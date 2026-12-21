# Spec: guard-coverage

## Criteria

### Criterion: The installed workflow lets the guard judge a fork
Serves: A pull request from a fork is judged
The guard workflow `ivk hooks install` writes SHALL fetch the pull request also when it comes from a fork, and the guard SHALL judge a commit that is on no branch of the project as it judges any other.

#### Scenario: The pull request of a fork is asked for
- GIVEN the guard workflow the tool writes
- WHEN its steps are read
- THEN the step that fetches the pull request says that a fork's files are wanted, the step that fetches the project does not, and both use an action version that knows the setting
- CHECK: `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"`

#### Scenario: This repository has the same workflow
- GIVEN this repository
- WHEN the state of its hooks is asked for
- THEN its guard workflow is current
- BASELINE: the workflow is what the tool writes before this change and after it
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"`

#### Scenario: A commit from a fork breaks a rule
- GIVEN a fork's commit that edits an approved intent, fetched beside the project's own checkout
- WHEN the guard judges it
- THEN it reports the closed gate, and nothing for a fork's commit that keeps the rules
- BASELINE: the guard compares folders and never asked where a commit came from; only fetching it failed
- CHECK: `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"`

#### Scenario: A project with the workflow from before
- GIVEN a project whose guard workflow was written by the version before this change
- WHEN its state is asked for and the hooks are installed once
- THEN it is out of date, then current, and the command it runs is the same
- CHECK: `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"`

### Criterion: The guard's job runs nothing from the pull request
Serves: A stranger's code is read, never run
The workflow SHALL install packages and start the guard from the project's own checkout only, before and beside the fetched files; SHALL have no right but to read the repository; SHALL name no secret; and SHALL leave no credentials in either checkout.

#### Scenario: The steps of the job
- GIVEN the guard workflow the tool writes
- WHEN its steps and rights are read
- THEN packages are installed before the pull request is fetched, no step runs in its folder, the one right is to read the contents, no secret is named and neither checkout keeps credentials
- CHECK: `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"`

#### Scenario: A pull request that brings its own programs
- GIVEN a pull request that replaces the guard, the CLI, its packages' programs and the workflow, each leaving a mark when it runs
- WHEN the guard judges it
- THEN no mark is left and the replaced workflow is reported
- BASELINE: the guard ran the base branch's program before this change too
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"`

### Criterion: Dropping an approved change is a finding the label covers
Serves: Dropping an approved change is a visible decision
The guard SHALL report an open change of the base that holds a recorded approval or acceptance and that the pull request neither keeps open nor archives. The finding SHALL name the change and SHALL be one the label `owner-step` covers.

#### Scenario: The whole change, and only its main file
- GIVEN an approved open change
- WHEN a pull request deletes its folder, and another deletes only its `change.yaml`
- THEN each fails with a finding that names the change and says who may drop it, and with the label each passes with a notice
- CHECK: `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"`

#### Scenario: An approval that is no longer current
- GIVEN an open change whose intent was edited after its approval
- WHEN a pull request deletes it
- THEN it is reported in the same way
- CHECK: `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"`

#### Scenario: Dropped under another name
- GIVEN an approved open change
- WHEN a pull request moves its folder to another name
- THEN the old name is reported as dropped
- CHECK: `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"`

#### Scenario: Deletions that are free
- GIVEN an open change nobody approved, and an approved one that the pull request archives
- WHEN the guard judges each pull request
- THEN it reports no dropped change
- BASELINE: neither was a finding before
- CHECK: `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"`

### Criterion: A double of a protected path is a finding
Serves: No protected path has a double
The guard SHALL fail, with or without the label, when a pull request adds a path that differs from a protected path, or from a folder on the way to one, only in upper and lower case or in Unicode form. Only a folder or file name that is not on the base SHALL make a path a double. The finding SHALL say which two paths are meant. Protected are everything under `ivk/`, the zones, and the files that wire the hooks.

#### Scenario: Doubles in each protected place
- GIVEN a project with zones, hooks and canonical intents
- WHEN a pull request adds a second ledger, a second folder of intents, a file in a second folder beside a zone, and a second settings file of a harness, each under a name in other case
- THEN each is reported with the path it doubles
- CHECK: `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"`

#### Scenario: The same letters, stored another way
- GIVEN a capability whose name has an accent
- WHEN a pull request adds the same name in the other Unicode form
- THEN it is reported
- CHECK: `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"`

#### Scenario: A zone that holds no file yet
- GIVEN a zone whose folder does not exist
- WHEN a pull request adds a file in that folder under a name in other case
- THEN the guard fails, with and without the label
- CHECK: `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"`

#### Scenario: Names that are no double
- GIVEN a pull request that adds two names differing only in case outside every protected place, one that adds a new name beside a protected file, one that leaves an old double as it is, and one that adds a file to the rightly named folder beside an old double
- WHEN the guard judges them
- THEN it reports none of them
- CHECK: `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"`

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

### Criterion: The loop record is compared when its change is archived
Serves: An archived loop record is complete
When a pull request archives a change, the guard SHALL fail, with or without the label, unless the loop record in the archive starts with every event the base branch holds for that change, unaltered.

#### Scenario: An event gone, altered, or the whole record
- GIVEN a change whose loop record on the base branch holds rounds and a block
- WHEN a pull request archives it and one event is taken out, one is altered, or the record is missing
- THEN the guard fails each time and names the record
- CHECK: `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"`

#### Scenario: A record that only grew
- GIVEN the same change with rounds added before the archive, and a change that never had a record
- WHEN the guard judges them
- THEN it reports nothing
- BASELINE: an untouched record was no finding before
- CHECK: `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"`

### Criterion: A package address is read as the CLI
Serves: A package address hides no command
The hook SHALL refuse an owner-only command when a package runner is given an address where that runner takes a package, not where it runs a project's script or file: a repository with or without a branch, a git or web address, a file or folder, alone or after a name, also one whose name is not the tool's. The command SHALL be the first word after it, or after the program's name.

#### Scenario: Every kind of address
- GIVEN each owner-only command and each runner
- WHEN the package is given as a repository of this project, of a copy under another name, as a git address, as a web address of a package file, as a path, and as a name followed by an address
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"`

#### Scenario: Addresses that are used for something else
- GIVEN the agent's own commands through an address, installing a package from one, another tool from an address with its own command, a scoped package, a web address that is only an argument, and a project's script with a colon in its name and a script file, each run by `yarn`, `pnpm` or `bun`, also through `exec`, with a word after it that is also an owner-only command
- WHEN the hook is asked about them
- THEN it lets each through
- BASELINE: the hook let them through before and must go on doing so
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"`

### Criterion: The runner's options and text are read
Serves: A runner's wording hides no command
The hook SHALL refuse an owner-only command also when options, with or without a separate value, stand before or after the runner's own word, and when the command is the text of the runner's `-c` or `--call` option.

#### Scenario: Options in every place
- GIVEN each runner with options before its own word, after it, and with the package named by an option
- WHEN an owner-only command follows
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"`

#### Scenario: The command as text
- GIVEN an owner-only command as the text of `-c` and of `--call`, as the next word and after an equals sign, also inside another shell
- WHEN the hook is asked about each
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"`

#### Scenario: Text that is no command
- GIVEN a test run whose title pattern holds an owner-only command, a configuration option that is also called `-c`, and a commit message
- WHEN the hook is asked about them
- THEN it lets each through
- BASELINE: the hook let them through before and must go on doing so
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"`

### Criterion: The documentation says what is new
Serves: A pull request from a fork is judged, Dropping an approved change is a visible decision, Nothing gets weaker
The pages of the guard, the hook and CI SHALL name the new findings and which of them the label covers, what the hook reads of a runner's command, why a fork's files are fetched, the order in which a project updates the tool and its workflow, and what still gets through.

#### Scenario: The pages
- GIVEN the documentation of the guard, the hook, the hooks' installation and CI
- WHEN it is read
- THEN each of these points is on the page it belongs to
- CHECK: `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"`

### Criterion: The word after a renamed program is the command
Serves: A renamed program is read by its place
When a package runner is given an address, the hook SHALL take the first word after the program as the command, also when the program has a name other than the tool's.

#### Scenario: A program under another name
- GIVEN each runner given an address and a program whose name is not the tool's
- WHEN an owner-only command is the next word
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"`

### Criterion: A bare dot is a path
Serves: A bare folder is an address
The hook SHALL count a package given as `.` or `..` as a path address.

#### Scenario: The current and the parent folder
- GIVEN each runner given `.` and `..` as the package
- WHEN an owner-only command follows
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"`

### Criterion: No filter of the machine runs on the head
Serves: The guard's git starts nothing else
The guard SHALL run git on the pull request's checkout so that no filter from the system's or the user's git configuration applies.

#### Scenario: A filter in the user's configuration
- GIVEN a git configuration outside the project that defines a filter which leaves a mark when it runs, and a pull request whose files ask for that filter
- WHEN the guard judges the pull request
- THEN the filter has left no mark
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"`

### Criterion: The hook reads a runner's line to its end
Serves: A runner's line is read to its end
The tool-call hook SHALL refuse an owner-only command given to a package runner however
the line separates the package from the command, and when the program is named like one
of the runner's own words, for each runner it knows and for a package given by name or by
address. A command of the CLI that is not owner-only, through the same lines, SHALL pass.

#### Scenario: A separator before the command
- GIVEN runner lines for each known runner in which an end-of-options marker stands between the package and an owner-only command, with and without options before the runner's own word
- WHEN the hook is asked about each through a shell call
- THEN each is refused, and the same lines with `status` instead of the owner-only command pass
- CHECK: `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"`

#### Scenario: A program named like a runner's word
- GIVEN runner lines whose package is an address and whose program is named like one of the runner's own words, followed by an owner-only command
- WHEN the hook is asked about each
- THEN each is refused, and the same lines with `status` pass
- CHECK: `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"`

#### Scenario: What was refused stays refused
- GIVEN the runner lines of #410 and #414: a version after the name, an address with a branch, another repository or a git URL, options before the runner's own word, and a command passed as text
- WHEN the hook is asked about each
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"`
- BASELINE: #410 and #414 made the hook refuse these lines before this change; the check keeps them refused beside the new readings

### Criterion: A queued archive is judged with the base ledger
Serves: A queued archive is judged with the base ledger, Honest work passes as before
When a pull request adds or changes a change's `queued.yaml`, the guard SHALL judge the change on a bench that holds the base branch's ledger, as for an archive in the pull request.

#### Scenario: A queued correction
- GIVEN an approved change that corrects a change archived on the base branch and records decisions, queued as `archive --queue` queues it
- WHEN the guard judges the pull request
- THEN it reports nothing
- BASELINE: passes today, as the queued bench works out no line and asks no refusal beyond the gates; the check keeps it passing once it does
- CHECK: `npx vitest run tests/guard/archive-line.test.ts -t "a queued correction is judged with the base ledger"`

### Criterion: A pull request leaves the refusal record alone
Serves: The job's refusal record is the job's
The guard SHALL report a finding, with or without the label `owner-step`, when a pull request adds, alters or removes a change's `refused.yaml`, matching the file name in any letter case or Unicode form.

#### Scenario: A record altered or removed
- GIVEN a change with a `refused.yaml` on the base branch, queued or not
- WHEN a pull request, with or without the label `owner-step`, alters or removes that record
- THEN the guard fails and names the record as the archive job's
- AND dropping the change folder as a whole is judged as before, with no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that alters or removes refused.yaml is a finding the label does not cover"`

#### Scenario: A record added
- GIVEN a change with no `refused.yaml` on the base branch, queued or not, or a change folder the pull request adds
- WHEN the pull request adds a `refused.yaml` to it
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that adds refused.yaml is a finding"`

#### Scenario: A record under a look-alike name
- GIVEN a change with no `refused.yaml` on the base branch
- WHEN a pull request adds a file whose name is the record's in another letter case or Unicode form, or alters or removes one on the base branch
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml under a look-alike name is a finding"`

### Criterion: The archive carries the record unchanged
Serves: The job's own moves still pass
The guard SHALL report no finding for a `refused.yaml` that `ivk archive` moves with its change folder exactly as the base branch holds it, or that a re-queue leaves as it is, and SHALL report a finding when the archived record differs from the base branch's or the base branch held none.

#### Scenario: The archive moves the record
- GIVEN a change with a `refused.yaml` on the base branch
- WHEN a pull request archives the change with `ivk archive`
- THEN the guard reports no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml moved unchanged by archive passes"`
- BASELINE: the guard has no rule on the record before this change, so the move passes already; the check holds that the new rule keeps the job's own moves passing

#### Scenario: A re-queue leaves the record
- GIVEN a change with a `refused.yaml` on the base branch
- WHEN a pull request queues the change again
- THEN the guard reports no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml left by a re-queue passes"`
- BASELINE: the guard has no rule on the record before this change, so a re-queue passes already; the check holds that the new rule leaves a re-queue without a finding

#### Scenario: The archive alters the record
- GIVEN a change on the base branch, with or without a `refused.yaml`
- WHEN a pull request archives the change and the archived folder holds a record other than the base branch's, or none where the base branch held one
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an archive that alters or adds refused.yaml is a finding"`

### Criterion: The documentation names the record
Serves: The job's refusal record is the job's
`docs/commands/guard.md`, `docs/ci.md` and `docs/file-formats.md` SHALL say that the guard fails a pull request that adds, alters or removes a change's `refused.yaml`; CLAUDE.md, where it lists what the guard fails, and the README, where it describes closing a change, SHALL name the record too.

#### Scenario: The pages name the record
- GIVEN the documentation pages, CLAUDE.md and the README
- WHEN a reader looks up what the guard fails
- THEN each of the three pages, CLAUDE.md and the README name the refusal record as the archive job's
- CHECK: `npx vitest run tests/docs.test.ts -t "the guard pages name refused.yaml as the archive job's"`

## Constraint Checks

### Constraint: Honest work passes as before
- BASELINE: the pull requests these tests judge passed before and must go on passing
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions`

### Constraint: Nothing gets weaker
- BASELINE: every finding and refusal these tests ask for was there before; they are not changed
- CHECK: `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts`

## Assumptions

### Assumption: Holding an approval means having one on record
The intent speaks of a change that holds the owner's approval. A change counts when its record has an approval or an acceptance, also when an edit has made it stale. What is to be visible is that the owner's decision disappears.

### Assumption: Two names are the same when they fold to the same
Macs and Windows do not agree in every detail on which names are one. The guard folds case and uses one Unicode form, which covers what both do for letters. A trailing dot or space, which Windows also drops, is left out: the design names it as a limit.

### Assumption: The double rule is tested on lists of names
A disk that ignores case cannot hold two such names, and the tests run on such disks too. So the rule takes lists of paths, and one scenario uses a name the disk can hold.

### Assumption: An unknown key in a ledger line is no finding
A pull request is judged by the guard from before it. If an unknown key failed, no pull request could ever add a ledger field and archive itself.

### Assumption: A path counts as an address
A runner also takes a folder or a package file. What it runs is as unknown as with a web address.

### Assumption: A real fork is tried after the repository is public
That GitHub then lets the job fetch a fork's files follows from its source and cannot be tested here. An outcome is checked in the pull request that closes the change, so the spec holds what can be: what the workflow asks for, and that the guard judges such a commit.

### Assumption: The base is where the branch started
Once `untrusted-pull-requests` is on `main`, the guard knows where a branch started and the tip of the base branch. Here "the base" and "the base branch" are where the branch started, as for the rules before; the protected places are the zones as that change computes them, from both.

### Assumption: The workflow keeps the trigger it has
The guard workflow this change writes starts from the one `untrusted-pull-requests` leaves, with `edited` among the events of its trigger, and keeps it.
