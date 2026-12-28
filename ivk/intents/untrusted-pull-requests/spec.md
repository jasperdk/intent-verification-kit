# Spec: untrusted-pull-requests

Every scenario below rebuilds one finding of the owner's security check in a temporary project, and the CI layout where it matters: the pull request checked out in a folder inside the judge's checkout. Folder names are written as "the project folder", which is `ivk/` once `full-rename` is built.

## Criteria

### Criterion: The rules of the base branch's tip apply
Serves: Today's rules count
The guard SHALL judge the files a pull request changes by the zones, owner-event commands, publish route, risk policy, default risk, replay settings and installed hooks of the base branch's tip as well as those of the commit the branch started from. Where the two differ, the stricter one counts. A setting in the project's config (zones, risk policy, default risk, replay settings, owner-event commands, publish route) counts as weakened only when the pull request changed it, meaning its head differs from the start; only then is it compared with the stricter of the start and the tip.

#### Scenario: A branch from before the rules
- GIVEN a default branch that added a zone, a publish command and the hooks after an older commit
- WHEN a pull request cut from that older commit edits the zone's file and the command's file, and turns the hooks off
- THEN each is reported as it is for a branch cut from the tip, and the label covers the zone and the command as it does today
- CHECK: `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"`

#### Scenario: A change the tip approved
- GIVEN a default branch that approved a change after an older commit
- WHEN a pull request cut from that commit edits the change's intent files or its change file
- THEN it is reported, with and without the label
- CHECK: `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"`

#### Scenario: A branch that is only behind
- GIVEN the same default branch, which also raised the default risk, made the risk policy stricter and turned the replay requirement on, and a pull request cut from the older commit that changes none of those files and not the config
- WHEN the guard judges it
- THEN it reports nothing
- BASELINE: a branch that is behind and touches nothing protected passed before
- CHECK: `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"`

#### Scenario: The tip is the less strict one
- GIVEN a default branch that removed a zone after the commit a pull request started from
- WHEN the pull request edits a file of that zone
- THEN it is reported, as it was before the zone was removed
- BASELINE: the guard has always read the zones of the commit the branch started from
- CHECK: `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"`

### Criterion: What the guard cannot read is a finding
Serves: Nothing protected is out of sight
The guard SHALL fail, with or without the label, when the project folder, anything in it, a hook's file, a zone path or a file an owner's step runs, or any folder above one of them, is a link that leads out of the project on the pull request and was not on the base; when the guard workflow, or a folder above it, is a link of any kind; and when the project folder is, or holds, a submodule. In a zone, a submodule and a committed file in a package folder SHALL count as changed files.

#### Scenario: Links out, at every level
- GIVEN the judge's checkout with the pull request inside it, as in CI
- WHEN a pull request turns the project folder, its intents folder, its ledger, its config, an approved change's folder, its change file, a hook's settings file, a folder above a zone path and the folder of a publish script, each in turn, into a link to the judge's own copy
- THEN each is reported with the path and where it leads, with and without the label
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"`

#### Scenario: Two steps to another intent
- GIVEN a first pull request that adds a copy of the canonical intents under a folder named like the clone, merged
- WHEN a second links the canonical intents to that copy and adds other text where a clone of that name would read it
- THEN the second is reported
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"`

#### Scenario: The guard workflow as a link
- GIVEN a project with the guard workflow
- WHEN a pull request replaces it with a link to a file of the same text inside the project, and another links the workflows folder
- THEN each is reported
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"`

#### Scenario: Submodules
- GIVEN a project with a zone
- WHEN a pull request adds a submodule under the canonical intents, one that replaces the project folder, and one in the zone
- THEN the first two fail with and without the label, and the third is a zone finding the label covers
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"`

#### Scenario: A package folder in a zone
- GIVEN a zone
- WHEN a pull request commits a file inside a package folder there, and a project has such a folder installed but not committed
- THEN the committed file is a zone finding, and the installed one is not
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"`

#### Scenario: Two paths that land on one
- GIVEN a head whose project or guard workflow is under both names, so that two of its paths would be judged as one
- WHEN the guard makes its copy of the head
- THEN it refuses with a finding that names both paths, and judges nothing from the copy
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"`

#### Scenario: Two project folders, and no favourite
- GIVEN a project with a folder under each name
- WHEN the guard judges a pull request, and a command runs there
- THEN both name the two folders and say to compare each with the default branch, without telling which one to keep
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"`

#### Scenario: Links that stay
- GIVEN a change folder that is a link inside the project, a zone file that links to another file of the project, and a link out of the project that the base already had
- WHEN a pull request keeps each, and edits the target of the first two
- THEN nothing new is reported, and the edits are reported as before
- BASELINE: links inside the project were judged by their content before
- CHECK: `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"`

### Criterion: A new target branch is judged again
Serves: Another target means another judgement
The guard workflow `hooks install` writes SHALL run the guard again when the pull request's target branch changes.

#### Scenario: The trigger
- GIVEN the guard workflow the tool writes
- WHEN the events it runs on are read
- THEN they hold the change of a pull request's details, which a new target is, beside those of today
- CHECK: `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"`

#### Scenario: Judged against the new target
- GIVEN a pull request judged against a branch that already holds its commits, which passes
- WHEN it is judged against the default branch
- THEN the edit of a canonical intent in it is reported
- BASELINE: the guard always judged against the branch it was given
- CHECK: `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"`

#### Scenario: The update in two steps
- GIVEN a project with the guard workflow of the version before this change
- WHEN the guard judges a pull request that updates it to the new text, and its state is asked for and the hooks are installed
- THEN the update passes, the old text is out of date and then current, and its command is the same
- CHECK: `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"`

### Criterion: Prompts show what text hides
Serves: The prompt hides nothing, The words stay the author's
Every decision prompt (`approve`, `approve --all`, `accept`, `verdict`) SHALL show each control character, terminal code, invisible character and character that changes the direction of text as a visible mark naming it, and nothing else differently. `approve` SHALL say where an intent of a new capability holds a comment that is not shown.

#### Scenario: Codes in an intent
- GIVEN a new capability whose outcomes hold codes that hide text, clear the screen and turn text around, and a false first line of a prompt
- WHEN `approve` and `approve --all` show it
- THEN each code is a visible mark, no code reaches the terminal, and the rest of the words are the file's own
- CHECK: `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"`

#### Scenario: Codes in what an acceptance and a verdict show
- GIVEN an unchecked row, an assumption and an archived outcome whose text holds the same codes
- WHEN `accept` and `verdict` show them
- THEN each code is a visible mark
- CHECK: `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"`

#### Scenario: A comment in a new capability
- GIVEN a new capability whose outcome holds a comment
- WHEN `approve` shows it
- THEN the prompt says that the outcome holds a comment that is not shown, and the approval covers the same files as before
- CHECK: `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"`

#### Scenario: Text in other scripts and plain text
- GIVEN intents in plain English, with accents, in Arabic and Hebrew letters and with emoji
- WHEN `approve` shows them
- THEN the prompt is what it was before this change
- BASELINE: no mark is added to text without such characters
- CHECK: `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"`

### Criterion: Every line of the guard is the guard's
Serves: The guard's output is its own
Each finding and notice SHALL be one line, in CI and at a terminal. Text from the pull request in it SHALL have its line breaks, control characters and the characters GitHub reads as commands shown escaped.

#### Scenario: A command with line breaks, and a file name
- GIVEN a pull request whose owner-event command and whose file name hold line breaks, workflow commands, the guard's own last line and terminal codes
- WHEN the guard runs, in CI and at a terminal, with and without the label
- THEN every line it prints starts as the guard starts its lines, no workflow command starts a line, and the exit code is as before
- CHECK: `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"`

### Criterion: A notice names what the label covered
Serves: A notice says what the label covered
A notice for an added approval or acceptance SHALL name each added record, who it says made it and when, and each approved file of that change that differs from the base branch.

#### Scenario: A labelled pull request, then a push
- GIVEN a labelled pull request with the owner's approval of one change
- WHEN a commit is pushed that edits another approved intent and adds an approval for it
- THEN the guard still passes, and its notice for the second change names the added approval, its name and time, and the intent file that changed
- CHECK: `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"`

### Criterion: Weaker defaults are findings the label covers
Serves: Weaker defaults are visible
The guard SHALL report a pull request that lowers `default_risk`, or that ends a replay requirement (`verify.replay_required` from true, or its test paths taken away), as a finding the label covers.

#### Scenario: Lowered and switched off
- GIVEN a project with `default_risk: high` and a replay requirement
- WHEN pull requests lower the default risk one class, take it out, turn the requirement off, and remove its test paths
- THEN each is a finding that names the setting with both values, and with the label each is a notice
- CHECK: `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"`

#### Scenario: Raised, or the same
- GIVEN the same project
- WHEN a pull request raises the default risk, writes the same values in another form, or turns the requirement on
- THEN nothing is reported
- BASELINE: the guard never reported these settings
- CHECK: `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"`

### Criterion: The hook reads the common disguises
Serves: The hook sees through common disguises
The tool-call hook SHALL refuse an edit of a protected file named in other capitals; an owner-only command started through `timeout`, `nice`, `ionice`, `stdbuf`, `setsid`, `script`, `eval`, `env -S`, `doas` or `watch`, or inside `$(…)` or backticks within double quotes, or in a here-string given to a shell; adding the label with `gh` options before the command, the `new` alias, attached field values or `--input`; and setting git's hooks folder through `--config-env` or `GIT_CONFIG_*` variables; and an edit that adds a second guard workflow beside the one there. It SHALL let through a path that only begins like a protected one. Its page SHALL promise no more than it reads.

#### Scenario: Other capitals
- GIVEN a project with the ledger, a canonical intent, an approved change and the hook settings
- WHEN an agent edits each under a name in other capitals, and writes the hook settings in other capitals by a shell redirection
- THEN each is refused, also on a disk that tells the names apart
- CHECK: `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"`

#### Scenario: Common programs and quoted text
- GIVEN each owner-only command
- WHEN it is started through each listed program, inside `$(…)` and backticks within double quotes, and in a here-string
- THEN each is refused
- CHECK: `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"`

#### Scenario: The label and git's hooks folder
- GIVEN each listed way to add the label and to set git's hooks folder
- WHEN the hook is asked
- THEN each is refused
- CHECK: `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"`

#### Scenario: A second guard workflow
- GIVEN a project with its guard workflow under either name
- WHEN an agent writes a guard workflow under the other name
- THEN it is refused
- CHECK: `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"`

#### Scenario: A path that only looks like the project's
- GIVEN files outside the project folder whose paths end like protected ones, such as a loop record or a ledger in another folder
- WHEN an agent edits them
- THEN each edit is let through
- CHECK: `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"`

#### Scenario: What still passes
- GIVEN `timeout 60 npm test`, `nice git commit -m "approve the plan"`, `echo "$(date)"`, `gh pr list --label owner-step` and `git push --dry-run`
- WHEN the hook is asked
- THEN each is let through
- BASELINE: the hook let these through before
- CHECK: `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"`

#### Scenario: The page
- GIVEN the page of the hook
- WHEN it is read
- THEN it names what the hook reads and says that it does not follow scripts, aliases, variables or settings, and promises no route beyond those
- CHECK: `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"`

### Criterion: Honest history passes
Serves: Honest work passes as before
The new rules SHALL report nothing for any pull request merged into this repository's default branch before this change, the finding for a link in the project folder included.

#### Scenario: Every merged pull request
- GIVEN every merge on the default branch's first-parent line, with the commit it started from and the tip it was merged into
- WHEN the new rules judge each: the tip's zones, commands, publish route, hooks and defaults, links (also links inside the project in the project folder), submodules and package folders, and the characters a prompt marks in each version of the project folder's text
- THEN none of them reports anything
- BASELINE: these pull requests were merged with no finding
- CHECK: `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"`

### Criterion: The guard opens to forks only with these rules
Serves: Forks wait for this
A guard workflow that fetches the files of a fork's pull request SHALL also run on a new target, which this change adds.

#### Scenario: Any workflow text the tool writes
- GIVEN the guard workflow the tool writes
- WHEN it asks for a fork's files
- THEN it also runs again on a new target
- CHECK: `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"`

### Criterion: The documentation says what binds and what to set
Serves: Today's rules count, Nothing protected is out of sight, Another target means another judgement, The guard's output is its own, Weaker defaults are visible
The pages of the guard, the hooks and CI SHALL name the new findings and which of them the label covers, and SHALL say that the guard binds only as a required check, that "Require branches to be up to date" is recommended, and that the workflows folder belongs in a zone, since another workflow may use the guard's name.

#### Scenario: The pages
- GIVEN the documentation of the guard, the hooks, CI and the zones
- WHEN it is read
- THEN each of these points is on the page it belongs to, and the guide for an old project says that a folder named `ivk/` that holds no project stops every pull request until it is renamed
- CHECK: `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"`

### Criterion: The guard's job gains read access to pull requests only
Serves: Nothing gets weaker
The guard workflow the tool writes SHALL ask for no permission other than reading the repository's contents, and, only where the project names owners, reading pull requests. It SHALL write nothing, keep no credential in a checkout, and hand the job's token to no step that runs before the pull request is read or that the pull request's files can start.

#### Scenario: The rights of the guard's job
- GIVEN the guard workflow the tool writes with and without owners named
- WHEN its permissions and steps are read
- THEN neither asks to write anything, both keep no credentials in a checkout, only the one with owners asks to read pull requests, and only its guard step gets the token
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the guard's job gains no other right"`

### Criterion: A linked change folder is no change
Serves: A change folder is a plain folder
Every list of open changes (`ivk status`, `ivk verify`, `ivk validate`, the request check and the guard) SHALL leave out an entry directly under `ivk/changes/`, other than `archive`, that is a link, and they SHALL list the same open changes. A command that names such an entry SHALL exit `2`, saying the change folder is a link. `validate` SHALL report it as an error.

#### Scenario: The lists agree
- GIVEN a project with one plain change folder and one change folder that is a link to a folder inside the project, both naming a request
- WHEN `status`, `verify`, `validate`, the request check and the guard list the open changes
- THEN each lists the plain change only, and `validate` reports the link as an error
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "every list leaves out a linked change folder"`

#### Scenario: A command that names it
- GIVEN the same project
- WHEN `status`, `gate`, `verify`, `loop`, `block` and `archive` name the linked change
- THEN each exits `2`, saying the change folder is a link and to put the folder itself there
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a command that names a linked change folder exits 2"`

### Criterion: A link the pull request adds in the project folder is a finding
Serves: Nothing in the project folder is a link
The guard SHALL fail, with or without the label, when the pull request makes the project folder, or any folder or file in it, a link the base did not have, also one that leads inside the project to the same contents. It SHALL leave a link the base already holds as today.

#### Scenario: A change folder replaced by a link to the same contents
- GIVEN an open change, with and without an approval
- WHEN a pull request moves its folder elsewhere inside the project and puts a link in its place, changing no file
- THEN the guard reports the link with its path, with and without the label
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a change folder replaced by a link inside the project is a finding"`

#### Scenario: A link with an edit behind it
- GIVEN an approved open change with a loop record
- WHEN a pull request puts a link in place of its folder and edits an approved file, `loop.yaml` or `refused.yaml` behind it
- THEN the guard reports the link beside the finding of the edit, and the label covers neither the link nor an edit of a record
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link beside an edit behind it"`

#### Scenario: At every level of the project folder
- GIVEN a project
- WHEN a pull request turns the project folder, `ivk/changes`, a canonical intent's folder and a file inside a change folder, each in turn, into a link inside the project
- THEN each is reported, with and without the label
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link inside the project is reported at every level of the project folder"`

#### Scenario: A link the base holds
- GIVEN a base whose change folder is already a link inside the project
- WHEN a pull request changes a file elsewhere
- THEN the guard reports no link finding, and `validate` on the head reports the linked change folder
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link the base already holds is left to validate"`

#### Scenario: A request behind a link the base holds
- GIVEN a base whose change folder is already a link inside the project, under a policy that requires a request, and a zone
- WHEN a pull request names a request in the change.yaml behind the link that does not count, and edits code in the zone
- THEN the guard reports that the request does not count, and the zone work as covered by no change
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a request behind a link the base holds is still judged"`

## Constraint Checks

### Constraint: Nothing gets weaker
- BASELINE: every finding and refusal these tests ask for was there before; they are not changed
- CHECK: `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts`

### Constraint: Findings behind a link stay
- BASELINE: an edit of `refused.yaml`, `loop.yaml` or an approved file through a linked change folder is a finding today; the `refused.yaml` tests in `tests/ci-guard.test.ts` are not changed
- The guard SHALL judge these files by their paths under `ivk/changes/<id>/`, read through the link, not only for the changes in its list of open changes, which leaves a linked change folder out
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "findings behind a linked change folder stay"`

## Assumptions

### Assumption: One project, one guard workflow
The outcome "Nothing protected is out of sight" names links and submodules. Two names for the project folder or the guard workflow hide a protected file in the same way: where the head holds both, the guard's copy can judge one and merge the other. The intent's purpose, that a green guard means what the owner reads, decides it: a head with both names, or two paths that land on one in the copy, is a finding the label does not cover. The repository's history never held both names.

### Assumption: Stricter of the start and the tip
The intent says today's rules count. Taking only the tip would let a pull request undo a zone the tip removed by mistake, and taking only the start is today's gap. The stricter of the two needs no new label and adds no finding to history. It applies to what the pull request itself changes: a config the branch left as it started is no weakening, however much stricter the tip has become since.

### Assumption: Only links new on the pull request fail
A link out of the project that the base already had is not the pull request's doing. It stays compared by where it points, as today, so an old project is not stuck.

### Assumption: Committed, not installed
The guard also runs at a terminal on a working tree, where installed packages are not part of the change. Only files git tracks count in a package folder.

### Assumption: Every edit of a pull request's details runs the guard
GitHub sends a new target as an edit of the pull request. A job that skipped other edits would report its check as passed, so the guard runs on every edit. The cost is a run when a title changes.

### Assumption: Marks, not refusals
A prompt that refused text with such characters would stop honest text in other scripts. A visible mark lets the owner see it and decide.

### Assumption: Pushing with --dry-run skips nothing
The security check listed `git push -n`. That is `--dry-run`, which pushes nothing, so it is not a way to skip the pre-push check.
