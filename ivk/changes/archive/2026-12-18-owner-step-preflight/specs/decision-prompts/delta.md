# Spec delta: decision-prompts

## REMOVED Criteria

### Criterion: Without git, a remote or gh the commands are printed
Split in two: "Without git or a remote the commands are printed" keeps the routes that still print, and "A step that cannot publish stops before it asks" takes the missing `gh`, which now stops the step when `origin` is there; a failure part-way is "A publish that fails before the push takes the record back".

## ADDED Criteria

### Criterion: Without git or a remote the commands are printed
Serves: Git and gh stay optional
When the project is not in a git repository, the command SHALL record the decision and name the files written, and run no git or `gh` command that writes. When there is no remote `origin`, or `--no-pr` is given, it SHALL record the decision, make no branch, commit or push, leave the written files as written, and print the git and `gh` commands that publish it, with the branch, files, subject and label filled in, whether or not git has an identity and `gh` is there. The exit code SHALL be the one the decision gives.

#### Scenario: Not a git repository
- GIVEN a project outside any git repository
- WHEN the person approves a change
- THEN the approval is recorded, the output names `change.yaml`, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"`
- BASELINE: unchanged since `owner-step-pr`

#### Scenario: No remote, or --no-pr
- GIVEN a git repository without a remote, and one with a remote and `gh`, run with `--no-pr`
- WHEN the person approves a change in each
- THEN the approval is recorded and stays in `change.yaml`, no branch or commit is made, and the output prints `git switch`, `git add`, `git commit`, `git push` and `gh pr create … --label owner-step` with the values filled in
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"`
- BASELINE: the two routes print as before; only the case without `gh` left this test

#### Scenario: The local route needs no identity
- GIVEN a repository without a remote, and one with a remote run with `--no-pr`, both where git has no identity and `gh` is not installed
- WHEN the person approves a change in each
- THEN the approval is recorded, the commands are printed, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"`
- BASELINE: neither route reads the identity or `gh` today; the check guards that the new check stays off them

### Criterion: A step that cannot publish stops before it asks
Serves: A step that cannot publish asks nothing, Git and gh stay optional
On the `github` route in a git repository with a remote `origin` and without `--no-pr`, `approve`, `approve --all`, `accept`, `verdict` and `override` SHALL, before they show or ask anything, check that git has an author and a committer identity and that `gh` is installed and logged in. When one is missing, the step SHALL name each missing thing with the command that fixes it (`git config --global user.name`, `git config --global user.email`, installing `gh`, `gh auth login`), name `--no-pr` and `publish.via` as the ways to record without publishing, ask nothing, write nothing, run no git or `gh` command that writes, and exit `1`. The check SHALL run after the check for an interactive terminal: without a terminal the step SHALL exit `2` as before, check nothing and call no `gh`.

#### Scenario: No git identity
- GIVEN a clone with `origin` and a logged-in `gh`, where git has no identity, and a change waiting for approval, one waiting for acceptance, an archived one and a proposed replacement of an approved file
- WHEN the person runs `approve`, `accept`, `verdict` and `override`
- THEN each exits `1`, its output names the missing identity and `git config --global user.name` and `user.email`, nothing was asked, the change's files and the ledger are as before, and no branch exists here or on `origin`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"`

#### Scenario: Without a terminal nothing is checked
- GIVEN a clone with `origin`, where git has no identity and `gh` is not logged in
- WHEN `approve`, `approve --all`, `accept` and `verdict` are run with piped input
- THEN each exits `2` for the missing terminal, `gh` is never called, and nothing is recorded
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"`
- BASELINE: the terminal check comes first today; the check guards that the new check keeps that order

#### Scenario: Half an identity
- GIVEN a clone where git has a name and no email
- WHEN the person approves
- THEN it exits `1` and names the email, not the name
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"`

#### Scenario: No gh, or gh not logged in
- GIVEN a clone with `origin` and an identity, one without `gh` on `PATH` and one whose `gh` is not logged in
- WHEN the person approves in each
- THEN each exits `1` before asking, names `gh` as not installed or `gh auth login`, and records nothing
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"`

#### Scenario: Everything missing at once
- GIVEN a clone with `origin`, no identity and no `gh`
- WHEN the person approves
- THEN the one message names the identity and `gh`, `--no-pr` and `publish.via`, and it exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"`

#### Scenario: Approve all
- GIVEN two changes waiting for approval in a clone without an identity
- WHEN the person runs `approve --all`
- THEN it exits `1` before listing or asking about either, and records nothing
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"`

### Criterion: A publish that fails before the push takes the record back
Serves: A failed publish records nothing, The checkout is left as it was once the pull request is open
When a git command of the `github` route fails after the person answered and before the branch is on `origin` (the fetch, building the commit, creating the branch, the push), the step SHALL put back each file it wrote that still holds exactly what it wrote, remove each file it created, remove the branch it created here, say what failed, that nothing was recorded and to run the step again, and exit `1`. A file changed since SHALL be left and named, as when a pull request opens. When the branch is on `origin` and the label or the pull request then fails, the decision SHALL stay recorded, and the output SHALL say that it is recorded only in this checkout until the pull request is merged and print the commands that remain; the exit code SHALL be the decision's.

#### Scenario: The push is refused
- GIVEN a remote that rejects the push
- WHEN an approval, and in another clone a verdict, is published
- THEN `change.yaml` and the ledger are as before the step, no `owner-step/` branch is left here, the output says the push failed and that nothing was recorded, and each exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"`

#### Scenario: The fetch fails
- GIVEN a clone whose `origin` cannot be reached
- WHEN the person approves
- THEN the approval is not in `change.yaml`, the output says the fetch failed and nothing was recorded, and it exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"`

#### Scenario: After the push
- GIVEN a `gh` stub that pushes fine and fails `gh pr create`
- WHEN the person approves
- THEN the approval stays in `change.yaml`, the output says it is recorded only in this checkout until the pull request is merged and prints `gh pr create`, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"`

### Criterion: A take-back that cannot put a file back says the decision is still there
Serves: A failed publish records nothing, The checkout is left as it was once the pull request is open
When publishing fails before the push and a file the step wrote changed after the step wrote it, the step SHALL leave that file as it is, SHALL NOT say that nothing was recorded, SHALL say that the decision is still in the named file or files and is not published, SHALL print the command that takes it back, and SHALL exit `1`.

#### Scenario: The record changed before the take-back
- GIVEN a remote that refuses the push and, while it refuses it, edits the change's `change.yaml` in the clone
- WHEN the person approves
- THEN `change.yaml` keeps the approval and the edit, the output names it, says the decision is still in it and is not published, prints the `cp` command that takes it back, does not say that nothing was recorded, and it exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"`

### Criterion: The documentation covers a sole code owner
Serves: A sole code owner merges their own step
The documentation page on owner steps SHALL say that where the default branch requires a code owner's review and the owner is the only code owner, GitHub does not let the owner approve their own `owner-step` pull request, that this is expected, and that the owner merges it as an administrator (`gh pr merge --admin`, or the bypass in the merge box) or lets the owner's role bypass the rule.

#### Scenario: The page says it
- GIVEN the documentation pages
- WHEN the page on owner steps is read
- THEN it names the case, says it is expected and gives `gh pr merge --admin`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"`

## ADDED Assumptions

### Assumption: Nothing was recorded only when every file was put back
"A publish that fails before the push takes the record back" asks both that a file changed since is left and named and that the step says nothing was recorded. When the file left is the one that holds the record, both cannot hold. The intent's outcome "A failed publish records nothing" does not say what happens to such a file, and its *My call* rules out a record nobody else sees that reads as a decision that counts. So "says nothing was recorded" holds when every file was put back; otherwise the criterion "A take-back that cannot put a file back says the decision is still there" decides what is said.

### Assumption: An identity is what git would commit with
The identity counts as there when `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` both succeed in the repository, so the environment variables, the repository's and the global config all count, and git's guess from the host name counts only where git itself would accept it.

### Assumption: A refusal for an unready computer exits 1
Exit `2` is for wrong usage or a broken project file. The project files are sound here; the step refuses until the computer can publish, so it exits `1`, like the open owner-step pull request that stops a step before it asks.

### Assumption: A host other than GitHub sets its route
With an `origin` on another host and no `gh`, the step now stops where it printed commands before. The message names `publish.via` (`none` or `command`), which such a project sets once, and `--no-pr` for one run.

### Assumption: A step taken back exits 1
A step whose record was taken back recorded no decision, so it exits `1`, as a refusal does, whatever the answer was.
