# Spec: first-run

## Criteria

### Criterion: A missing tool refuses the agent's call
Serves: A missing tool stops the agent
Where the CLI is not installed, the installed agent hook SHALL refuse every command and edit with exit `2`, say that the CLI is missing and what to install, and say that the hook failed, not a rule. A shell command that is exactly `npm ci` SHALL pass. The stop hook SHALL let the agent stop and say the same. Where the CLI is installed in the project or on the machine, the hook SHALL answer as the CLI does.

#### Scenario: An edit where the tool is missing
- GIVEN a project whose hooks are installed, on a machine without the CLI
- WHEN the agent edits a file, and runs a shell command
- THEN both are refused with exit 2, naming the missing CLI and how to install it
- CHECK: `npx vitest run tests/first-run/launcher.test.ts -t "a missing tool refuses an edit and a command"`

#### Scenario: Installing passes
- GIVEN the same project
- WHEN the agent runs `npm ci`, and then `npm ci && rm -rf src`
- THEN the first passes and the second is refused
- CHECK: `npx vitest run tests/first-run/launcher.test.ts -t "only npm ci passes while the tool is missing"`

#### Scenario: The agent may stop
- GIVEN the same project
- WHEN the agent ends its session
- THEN it may stop, and is told that the CLI is missing
- CHECK: `npx vitest run tests/first-run/launcher.test.ts -t "the stop hook lets the agent stop when the tool is missing"`

#### Scenario: The tool installed in the project or on the machine
- GIVEN the project with the CLI in its own packages, and then only on the machine's path
- WHEN the agent edits the ledger, and edits a source file
- THEN the ledger edit is refused with the rule and the source edit passes, both times as the CLI answers
- CHECK: `npx vitest run tests/first-run/launcher.test.ts -t "an installed tool answers through the launcher"`

#### Scenario: Older installs are brought up to date
- GIVEN a project whose hooks were installed with the earlier command
- WHEN the person reads the hooks' status, installs again, and the guard compares the two branches
- THEN the status says out of date, the install replaces it, and the guard reports nothing for that replacement but still reports any other edit
- CHECK: `npx vitest run tests/first-run/launcher.test.ts -t "the earlier command is out of date and its replacement is no finding"`

### Criterion: Hooks that work only here say so
Serves: Hooks say when they work only here
`hooks install` and `hooks status` SHALL say, when the project does not list the CLI among its packages, that it works only on this machine, who is left out, and where the fix is, and SHALL keep their exit codes. `--json` SHALL say it as `localOnly`.

#### Scenario: A project that does not bring the tool
- GIVEN a project with no package list, and one whose package list lacks the CLI
- WHEN the person installs the hooks and reads their status
- THEN both say that the hooks work only on this machine, name teammates and CI, link the fix, and exit as before
- CHECK: `npx vitest run tests/first-run/local-only.test.ts -t "hooks name a tool that is only on this machine"`

#### Scenario: A project that brings it
- GIVEN a project that lists the CLI among its development packages
- WHEN the person reads the hooks' status
- THEN there is no such note, and the JSON says it is not local only
- CHECK: `npx vitest run tests/first-run/local-only.test.ts -t "a project that brings the tool gets no note"`

#### Scenario: A hook that runs a removed command
- GIVEN a pre-push hook and agent hooks whose command runs the CLI by a name it no longer has
- WHEN the person reads the hooks' status
- THEN each is out of date, so that installing again replaces it, and the same hooks with the present name are current
- CHECK: `npx vitest run tests/first-run/local-only.test.ts -t "a hook that runs a removed command is out of date"`

### Criterion: Approve says what happens next
Serves: After approving, you know what comes next
`approve` and `approve --all` SHALL say, before the name is asked, what happens after the approval on the project's route, and SHALL say after publishing on GitHub to merge the pull request and pull, after which the agent can start. The README SHALL say the same where it first names `approve`.

#### Scenario: Before and after on GitHub
- GIVEN a project that publishes on GitHub
- WHEN the owner approves
- THEN the prompt says before the name that a pull request opens and must be merged and pulled, and the output ends with the pull request's link, merge, pull, and that the agent can start
- CHECK: `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on github"`

#### Scenario: Other routes
- GIVEN a project without a remote, and one with its own publish command
- WHEN the owner approves
- THEN the first is told that the decision counts in the project folder, the second which command publishes it and when the agent can start
- CHECK: `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on the other routes"`

#### Scenario: The README
- GIVEN the README
- WHEN its workflow is read
- THEN where it first names the approval it says: merge the pull request, pull, then the agent can start
- CHECK: `npx vitest run tests/first-run/docs.test.ts -t "the readme says what follows an approval"`

### Criterion: The label is made by the owner's step
Serves: A missing label does not stop an approval
When the repository has no label `owner-step`, a publishing owner step SHALL create it before it opens the pull request; when it cannot, it SHALL print the exact command that creates it before the commands that remain. The hook SHALL refuse an agent's command that creates that label.

#### Scenario: A repository without the label
- GIVEN a repository on GitHub without the label
- WHEN the owner approves
- THEN the label is created, then the pull request opens with it
- CHECK: `npx vitest run tests/first-run/label.test.ts -t "a missing label is created by the owner step"`

#### Scenario: A label that cannot be created
- GIVEN a repository without the label, where creating one is refused
- WHEN the owner approves
- THEN the approval stands, and the output gives the exact command that creates the label and then the one that opens the pull request
- CHECK: `npx vitest run tests/first-run/label.test.ts -t "a label that cannot be created is printed"`

#### Scenario: A repository with the label
- GIVEN a repository that has the label
- WHEN the owner approves
- THEN no label is created
- CHECK: `npx vitest run tests/first-run/label.test.ts -t "an existing label is left alone"`
- BASELINE: no owner step creates a label today; the check guards that one that exists is not created again

#### Scenario: An agent cannot make it
- GIVEN an agent's shell command that creates the label, directly or through the API
- WHEN the hook reads it
- THEN it is refused; creating another label passes
- CHECK: `npx vitest run tests/first-run/label.test.ts -t "the hook refuses an agent that creates the label"`

### Criterion: The decision counts without GitHub
Serves: A project without GitHub can go on
When an owner step prints its commands instead of publishing, it SHALL first say that the decision already counts in the project folder and that the agent can start there, then the commands that commit it on the current branch, then the commands for a pull request, marked as for GitHub only.

#### Scenario: No remote
- GIVEN a project in a repository without a remote
- WHEN the owner approves
- THEN the output says the decision counts here, gives the commands that commit it here and then those for GitHub, and the intent gate is open in the folder
- CHECK: `npx vitest run tests/first-run/local-route.test.ts -t "without a remote the decision counts in the folder"`

#### Scenario: The printed commit holds only the step's files
- GIVEN the printed commands that commit it here, with another file staged
- WHEN they are run as printed
- THEN the commit holds only the files the step wrote
- CHECK: `npx vitest run tests/first-run/local-route.test.ts -t "the local commit holds only the named files"`

### Criterion: Claude Code is pointed to the rules
Serves: Claude Code finds the rules
`init` SHALL tell how to point Claude Code to `AGENTS.md` when `CLAUDE.md` is missing, as it does when `CLAUDE.md` lacks the pointer. A refusal SHALL name a rules file that exists in the project.

#### Scenario: No CLAUDE.md
- GIVEN a folder without a `CLAUDE.md`
- WHEN the person runs init
- THEN it says Claude Code reads `CLAUDE.md` and gives the line that points it to `AGENTS.md`
- CHECK: `npx vitest run tests/first-run/rules-file.test.ts -t "init points claude code to agents.md without a claude.md"`

#### Scenario: The file a refusal names
- GIVEN a project with only the instructions in `AGENTS.md`, one with only a `CLAUDE.md`, and one with neither
- WHEN the agent's edit of the ledger is refused in each
- THEN the refusal names `AGENTS.md`, `CLAUDE.md`, and the rules init writes, in that order
- CHECK: `npx vitest run tests/first-run/rules-file.test.ts -t "a refusal names a rules file that exists"`

### Criterion: The instructions say how to start
Serves: An agent knows how to start
The instructions block SHALL say, before how to work on a change, that a request for new behaviour that no open change covers starts with opening a change, writing the intent from the person's answers by the interview's instructions, and stopping for the approval. The README SHALL hold one prompt to paste.

#### Scenario: The instructions block
- GIVEN a project after init
- WHEN its instructions are read
- THEN they say to open a change with a capability, follow the interview instructions, validate, and stop for the owner's approval
- CHECK: `npx vitest run tests/first-run/start.test.ts -t "the instructions say how to start a change"`

#### Scenario: The prompt
- GIVEN the README
- WHEN its install steps are read
- THEN one prompt asks the agent to read the instructions, open a change, write the intent with the person and stop for the approval
- CHECK: `npx vitest run tests/first-run/start.test.ts -t "the readme has one prompt to paste"`

### Criterion: An empty change is reported
Serves: An empty change does not look ready
A change with no intent, no spec, no named capability and no risk statement SHALL be an error in `validate`; `status` SHALL name writing an intent as the next step and not an approval; `approve` SHALL refuse it with exit 1 and ask nothing, and `approve --all` SHALL list it as skipped. A change with any one of them SHALL be judged as before. The next step `init` prints SHALL include a capability.

#### Scenario: A change with nothing in it
- GIVEN a change with only its `change.yaml`
- WHEN the person validates, reads its status and approves it
- THEN validate reports an error for it, status names an intent as the next step, and approve refuses without asking
- CHECK: `npx vitest run tests/first-run/empty.test.ts -t "an empty change is reported, not offered for approval"`

#### Scenario: Approving everything
- GIVEN an empty change beside one waiting for approval
- WHEN the owner approves all
- THEN the empty one is listed as skipped with the reason and only the other is asked about
- CHECK: `npx vitest run tests/first-run/empty.test.ts -t "approve all skips an empty change"`

#### Scenario: Changes that are not empty
- GIVEN a change of only a spec of an existing capability, one that only names a capability, and one that holds only a risk statement
- WHEN the person validates them and reads their status
- THEN neither is reported as empty, and each is judged as before
- CHECK: `npx vitest run tests/first-run/empty.test.ts -t "a change of only a spec or a named capability is not empty"`
- BASELINE: nothing reports a change as empty today; the check guards that these three stay valid

#### Scenario: init names a capability
- GIVEN a folder made a project by init
- WHEN its next steps are read
- THEN the command that opens a first change includes a capability
- CHECK: `npx vitest run tests/first-run/empty.test.ts -t "init suggests a change with a capability"`

### Criterion: Hooks name the policy a public repository needs
Serves: A public repository is told what lets the guard start
`hooks install` and `hooks status` SHALL, when the project holds the guard workflow after the command, say that a public repository on GitHub needs an Actions policy that allows `pull_request_target` for `.github/workflows/ivk-guard.yml`, that a private repository needs none, where the policy is created (Settings, Actions, Policies), and link the section of the hooks documentation that holds it. They SHALL keep their exit codes, and SHALL say nothing of it where the project holds no guard workflow.

#### Scenario: The guard workflow is installed
- GIVEN a project
- WHEN the person installs the hooks and reads their status
- THEN both name the Actions policy, `pull_request_target`, the guard workflow's path, a public repository, where to create the policy and the documentation's section, and exit as before
- CHECK: `npx vitest run tests/first-run/actions-policy.test.ts -t "hooks name the actions policy a public repository needs"`

#### Scenario: No guard workflow
- GIVEN a project whose hooks are installed and whose guard workflow is then removed
- WHEN the person reads the hooks' status
- THEN it reports the workflow as missing and says nothing of the Actions policy
- CHECK: `npx vitest run tests/first-run/actions-policy.test.ts -t "no guard workflow, no policy note"`

### Criterion: The hooks page lists the policy beside branch protection
Serves: A public repository is told what lets the guard start
The hooks documentation SHALL, in the steps that follow installing the hooks and beside the branch protection steps, say that a public repository needs the policy and a private one does not, name where it is created in the settings, and give the API request that creates it: `POST /repos/{owner}/{repo}/actions/policies` with `"target": "actions"`, the guard workflow as the only included path and a `restrict_action_events` rule that allows `pull_request_target`, as in the policy this repository uses. The README's limit on the required check SHALL name the policy, and the README stays within its line limit.

#### Scenario: The pages
- GIVEN the hooks documentation, the `hooks` command page and the README
- WHEN they are read
- THEN the hooks page holds the policy beside the branch protection steps, with the settings path and the request body, the command page names the note, and the README's limit names the policy
- CHECK: `npx vitest run tests/first-run/actions-policy.test.ts -t "the hooks page lists the actions policy"`

## Constraint Checks

### Constraint: No local hook goes online for the tool
- CHECK: `npx vitest run tests/first-run/launcher.test.ts -t "no local hook asks a registry"`

### Constraint: Nothing gets weaker
- CHECK: `npx vitest run tests/hooks tests/claude-hook.test.ts tests/ci-guard.test.ts`
- BASELINE: the hook's refusals and the guard's findings exist already; these suites keep them as they are
- REPLAY: none (the build edits these suites where they spell out the earlier default hook command or the rules file a refusal names, so on the code at red they expect what only the new code writes)

### Constraint: The README stays an overview
- CHECK: `npx vitest run tests/docs.test.ts -t "the README is no longer than 250 lines"`
- BASELINE: the README is under 250 lines already; the check keeps it there with the added text

## Assumptions

### Assumption: Missing means neither in the project nor on the path
The intent says where the CLI is missing. The launcher looks in the project's own packages, then on the machine's path. A CLI anywhere else, such as in another project, counts as missing.

### Assumption: A hook that runs a removed name is out of date
The intent asks the hooks to say when they do not work for others. A hook whose command runs the CLI by a name it no longer has does not work for anyone, yet `hooks status` called it current, so every push failed until `hooks install` ran again (found by another session after the rename). Such a hook is out of date, and `hooks install` writes it with the present name.

### Assumption: Risk statements make a change not empty
`stored-risk` lets a change hold only risk statements, and the owner approves them. Such a change is not empty, whether or not the capabilities it names exist.

### Assumption: Only the approval says what comes next
The intent names `approve`. `accept` and `verdict` are left as they are: neither starts the agent.

### Assumption: The body of the policy that works
The documentation prints the body of this repository's working policy, as issue #574 gives it, `"target": "actions"` included, and says that it follows that policy. GitHub's REST reference for creating a repository policy documents `name`, `enforcement`, `conditions` and `rules`, and names `target` only in the response; the body with it is the one form known to work.

### Assumption: Only the guard workflow is allowed the event
The policy includes only `.github/workflows/ivk-guard.yml` and allows only `pull_request_target`, the one event that workflow runs on. A rule that restricts events is an allow list for the workflows it targets, so a wider path would block other events of other workflows, and a wider event list would allow more than the guard needs.

### Assumption: The note does not ask GitHub
Whether a repository is public, or already has the policy, is known only to GitHub, and `hooks status` reads only the project's files. The note is printed wherever the guard workflow is there, worded for a public repository, and `--json` gains no field for it: it is the same for every project.
