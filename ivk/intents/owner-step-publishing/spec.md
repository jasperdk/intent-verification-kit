# Spec: owner-step-publishing

## Criteria

### Criterion: publish.via chooses the route of an owner step
Serves: The publish route is a setting
With `publish.via: none` an owner step SHALL record the decision and print the commands
`--no-pr` prints, naming the setting as the reason. With `publish.via: command` it
SHALL run `publish.command` and SHALL NOT commit, push, call `gh` or change a file after
the record. With `publish.via: github`, or without the key, it SHALL publish as today.
`--no-pr` SHALL print the commands whatever the setting is.

#### Scenario: none prints the commands
- GIVEN two equal projects with an `origin` and a logged-in `gh`, one with `publish.via: none`
- WHEN the owner approves in the first, and approves with `--no-pr` in the second
- THEN both record the approval and print the same lines, except that the first gives `publish.via is none in config.yaml` as the reason, and no branch or pull request is made
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"`

#### Scenario: command runs the publish command
- GIVEN a project with `publish.via: command`, an `origin` and a logged-in `gh`
- WHEN the owner approves
- THEN the command ran, the step prints `Published by "<command>" (exit 0).` and what it printed, `gh` was never called, no branch was made, and the written file stays in the checkout
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"`

#### Scenario: github is what a project without the setting gets
- GIVEN a project with `publish.via: github`
- WHEN the owner approves
- THEN a branch with the record is pushed and a pull request with the label `owner-step` is opened
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"`
- BASELINE: this is the only route before this change; the check guards that naming it keeps it

#### Scenario: --no-pr wins over every setting
- GIVEN a project with `publish.via: command`
- WHEN the owner approves with `--no-pr`, and another such project is approved without it
- THEN the first prints the commands with the reason `--no-pr was given` and the command did not run; in the second it ran
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"`

#### Scenario: A project outside git
- GIVEN a project that is not in a git repository with `publish.via: command`
- WHEN the owner approves
- THEN the command ran with the written file and the branch name in its payload
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"`

#### Scenario: A setting that cannot be used
- GIVEN a project with `publish.via: gitlab`, and one with `publish.via: command` and no `publish.command`
- WHEN the owner approves
- THEN the step exits `2` with the reason `validate` gives, before it asks anything, and records nothing; with `--no-pr` the approval is recorded
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"`

### Criterion: The publish command reads the step as JSON
Serves: A publish command gets the step as JSON on stdin
The publish command SHALL run once per run of an owner step, from the project root, and
read on stdin one JSON object with the keys `version` (`1`), `step`, `changes`, `files`,
`subject`, `body` and `branch`, in that order. `files` SHALL be the files the `github`
route would commit, relative to the project root; `subject`, `body` and `branch` SHALL
be those the `github` route would use. The step SHALL leave the written files as written.

#### Scenario: The payload of an approval
- GIVEN two equal projects in a subfolder of a repository, one that publishes with a command and one with the `github` route
- WHEN the owner approves in both, from a folder below the project root
- THEN the command ran in the project root and read the step, the change and the one written file, and its subject, body and branch are those of the pull request of the other
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"`

#### Scenario: A change new to the default branch
- GIVEN a change whose folder is not on the default branch, with a design in it
- WHEN the owner approves it
- THEN `files` holds its `change.yaml` and its intent file, the body says the change is opened, and the step names the design as not published
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"`

#### Scenario: Every owner step
- GIVEN projects that publish with a command
- WHEN the owner runs `approve --all` for two changes, `accept`, `verdict` and `override`
- THEN each ran the command once, with its own step name, its changes, its written files and its subject
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"`
- BASELINE: each has named itself this way since `publish-providers`; only the removed review left the check

#### Scenario: A branch name already taken
- GIVEN the branch `owner-step/c1-intent` exists
- WHEN the owner approves `c1`
- THEN the payload names `owner-step/c1-intent-2`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"`

### Criterion: The step reports how the publish command ended
Serves: The outcome of a publish command is reported
The step SHALL print the exit code and the last 20 lines of the output of the publish
command. One that exits other than `0`, cannot be started or runs longer than
`verify.timeout_seconds` SHALL be reported as not published, with its output and the
files that hold the decision. The decision SHALL stay recorded and the step SHALL exit
as it does without publishing.

#### Scenario: The command fails
- GIVEN a publish command that prints to stdout and stderr and exits `3`
- WHEN the owner approves
- THEN the step exits `0`, prints `Not published: "<command>" exited 3` with both texts and says the decision is recorded in the written file, and the approval is recorded
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"`

#### Scenario: The program is not there
- GIVEN a publish command that names a program that does not exist
- WHEN the owner approves
- THEN the step exits `0` and says the command exited `127`, and the approval is recorded
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"`

#### Scenario: The command runs out of time
- GIVEN `verify.timeout_seconds: 1` and a command that sleeps longer, and `verify.timeout_seconds: 5` and one that sleeps for half a second
- WHEN the owner approves
- THEN the first is reported as `timed out after 1s` and the approval is recorded; the second is published
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"`

#### Scenario: Long output
- GIVEN one publish command that prints 21 lines and one that prints 20
- WHEN the owner approves
- THEN the step shows lines 2 to 21 of the first, and all 20 of the second
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"`

### Criterion: validate checks the publish map
Serves: The setting is checked
A project-wide `validate` SHALL report as an error with its line a `publish.via` that is
not `github`, `none` or `command`, `via: command` without a `publish.command`, a
`publish.command` that is not a non-empty string, a `publish:` that is not a map, and a
key under `publish:` that is neither `via` nor `command`.

#### Scenario: Values that are refused
- GIVEN configs with `via: gitlab`, `via:` left empty, `via: command` alone, `command: ""`, `command: 5`, a `command` list, and `publish: github`
- WHEN `validate` runs
- THEN each gives exactly one error, on the line of the key it is about
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"`

#### Scenario: A key that is not known
- GIVEN configs with `vai: none`, `comand: x` and `remote: x` under `publish:`, and one with an unknown key under `verify:`
- WHEN `validate` runs
- THEN each of the first three is one error on the key's line, the first two suggesting `via` and `command`, and `validate` exits `1`; the key under `verify:` is still a warning and `validate` exits `0`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"`

#### Scenario: Values that pass
- GIVEN configs with each of the three routes, a `command` kept beside `via: none`, and an empty `publish:`
- WHEN `validate` runs
- THEN none gives an issue
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"`
- BASELINE: these values have passed since `publish-providers`

#### Scenario: The published schema agrees
- GIVEN the configs above that concern `publish:`, the unknown keys included
- WHEN each is given to `validate` and checked against the JSON Schema of `config.yaml`
- THEN the schema refuses exactly those for which `validate` reports an error
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"`

### Criterion: The guard reports a changed route
Serves: An agent cannot change the route, The owner's label stays unforgeable
`guard` SHALL report a finding, waived only by the label `owner-step`, when the head's
`publish.via` or `publish.command` is not the base's, and for each file that was added,
changed or removed and that the `publish.command` of the base or the head names: a word
of the command that is the path of a file in either tree, or `package.json` for
`npm run <script>` and `npm <script>`. No change, risk or other file SHALL waive it.

#### Scenario: The setting changes
- GIVEN a base with a `publish` map
- WHEN the head changes `via`, changes `command`, removes `command`, or removes the map; or a base has none and the head adds one
- THEN each is one finding that names `publish`; a head that changes another key and a comment gives none
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"`

#### Scenario: A file the command names
- GIVEN `publish.command: node scripts/publish.mjs --quiet`
- WHEN the head changes that file, or removes it, or renames the command to a new file it adds
- THEN the file is a finding that names it and the command; a change of another file is not
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"`

#### Scenario: An npm script
- GIVEN `publish.command: npm run publish-step`
- WHEN the head changes only that script in `package.json`
- THEN it is a finding that names `package.json`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"`

#### Scenario: Only the owner's label waives it
- GIVEN a head that changes the route inside an approved high-risk change that covers every zone
- WHEN the guard runs without the label and with it
- THEN without the label it is an error; with it, a notice
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"`

#### Scenario: A config that cannot be read
- GIVEN a base with a `publish` map
- WHEN the head's `config.yaml` is not valid YAML
- THEN it is a finding that the publish route cannot be read
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"`

### Criterion: The documentation describes the routes
Serves: The README has a recipe for one other host
`README.md` SHALL name the `publish:` setting, its three routes, that a command runs with
the owner's permissions and that the guard reports a change of it, and link the
`config.yaml` page, which SHALL describe the routes, the payload with an example, the
report, the guard finding and its limit, the permissions, the label a command adds
itself on GitHub, and a recipe that opens a GitLab merge request with `glab`.

#### Scenario: README and the pages
- GIVEN `README.md`, the `config.yaml` page, and the pages of the owner steps and of `guard`
- WHEN they are read
- THEN each names what is listed above
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"`

#### Scenario: The recipe works
- GIVEN the script of the GitLab recipe as the page prints it, a remote, and a stand-in for `glab` that records its arguments
- WHEN an approval is published with it
- THEN the branch on the remote holds one commit with only the written file, a merge request with the payload's title was asked for, and the checkout is back on its branch
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"`

### Criterion: Nothing is published before a person answered
Serves: Publishing only after a person answered
The publish command SHALL run only at the end of a run in which a person answered at an
interactive terminal and a decision was recorded.

#### Scenario: No terminal, no answer, then an answer
- GIVEN a project that publishes with a command
- WHEN `approve` runs without a terminal, then is answered `Do not approve`, then gets no choice, then is approved
- THEN the command ran once, for the last
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"`

### Criterion: The record is written before the publish command runs
Serves: Records are written before publishing
The publish command SHALL see every record of its step already written.

#### Scenario: The command reads the records
- GIVEN a publish command that copies the records it finds
- WHEN the owner approves two changes with `approve --all`, and accepts a change
- THEN the copies hold both approvals, and the acceptance with its saved files
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"`

### Criterion: A project without the setting is unchanged
Serves: A project without the setting behaves as before
Without a `publish` key every owner step, `--no-pr`, `validate` and `guard` SHALL print
and return what they do on the `github` route as the capability `decision-prompts` describes it.

#### Scenario: The github route and its fallbacks
- GIVEN projects without `publish:`
- WHEN the owner approves with `origin` and `gh`, without `origin`, and with `--no-pr`
- THEN the pull request is opened, or the commands are printed with the same reasons as before
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"`
- BASELINE: these tests describe the route as it was before the setting existed

#### Scenario: Without gh
- GIVEN a project without `publish:`, with `origin` and without `gh`
- WHEN the owner approves
- THEN the step stops before it asks, as `decision-prompts` says
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"`

#### Scenario: validate and the guard
- GIVEN two projects without `publish:`, also one whose `config.yaml` cannot be read
- WHEN `validate` and `guard` run
- THEN neither says anything about publishing
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"`
- BASELINE: nothing reads the key before this change; the check guards that its absence stays silent

### Criterion: An owner step stops on an unknown publish key
Serves: The setting is checked
With a key under `publish:` other than `via` and `command`, an owner step SHALL exit `2`
with the message `validate` gives for it, before it asks anything, and SHALL record and
publish nothing. `--no-pr` SHALL record the decision all the same.

#### Scenario: A misspelled key stops the step
- GIVEN projects with an `origin` and a logged-in `gh`, one with `vai: none` under `publish:`, one with `comand: ./publish` beside `via: none`, and one with a key that resembles neither name
- WHEN the owner approves
- THEN each exits `2` naming the key, the first two with the name that was probably meant, nothing was asked or recorded, and no branch or pull request was made
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"`

#### Scenario: A decision can still be recorded
- GIVEN the same projects
- WHEN the owner approves with `--no-pr`
- THEN the approval is recorded and the commands are printed
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"`
- BASELINE: `--no-pr` does not read the setting today; the check guards that it stays so

### Criterion: Only the github route checks git and gh before asking
Serves: The publish route is a setting
With `publish.via: github`, or without the key, an owner step in a repository with a remote `origin` SHALL stop before it asks when git has no identity or `gh` is missing or not logged in, as the capability `decision-prompts` says. With `publish.via: none` or `command` it SHALL check neither and record and publish as before.

#### Scenario: github named
- GIVEN a project with `publish.via: github`, an `origin`, and git without an identity
- WHEN the owner approves
- THEN it exits `1` before asking, names the identity, and records nothing
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: publish.via github checks before asking"`

#### Scenario: none and command check nothing
- GIVEN a project with `publish.via: none` and one with `publish.via: command`, both with an `origin`, git without an identity and no `gh`
- WHEN the owner approves in each
- THEN the first records the approval and prints the commands, the second runs its command, and both exit `0`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: publish.via none and command check nothing"`
- BASELINE: neither route reads the identity or `gh` today; the check guards that the new check stays off them

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"`
- BASELINE: the two dependencies are the ones the project has; this change adds none

## Assumptions

### Assumption: A setting the step cannot use is refused before asking
The intent says what `validate` reports, not what a step does. A step that asked first
and then could not publish would waste the owner's answer, and one that fell back to
`github` would publish by a route the project did not choose. So the step exits `2`
before asking, as every command does for a config value it cannot use. The same holds
for a `config.yaml` that cannot be read at all: it cannot say which route it names.
`--no-pr` does not read the setting, so the owner can always record a decision.

### Assumption: The command is the one read when the step starts
The setting is read once, before the owner is asked, so a change of `config.yaml` while
the owner answers cannot change what runs.

### Assumption: The files are those the github route would commit
For a change new to the default branch that includes its approved intent files, so a
command publishes the same set as `github`. What the approval does not cover is named
on screen as not published, and is not in the payload.

### Assumption: The command route reads git and changes nothing in it
Whether a change is new and whether a branch name is taken are read from what the
checkout knows of `origin`; nothing is fetched, as a project on this route need not
have a remote that can be reached. Outside git the branch name is the plain one and
`files` holds the written files.

### Assumption: The guard compares the keys as written
Adding `via: github` where there was no `publish:` is a finding too, although the route
stays the same: the intent names the keys, and a rule without exceptions is easier to
trust. Only the owner's label is needed, which the owner adds once.

### Assumption: An empty value is refused
`via:` or `command:` with nothing after it is a setting somebody did not finish, so it
is an error, not the default. An empty `publish:` holds no setting and is the default,
as an empty `verify:` or `loop:` is.

### Assumption: The README names the setting and the page holds the detail
The README is an overview of at most 250 lines whose detail lives under `docs/`
(`documentation`), so the payload example and the recipe are on the `config.yaml` page
the README links to.
