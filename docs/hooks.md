# Hooks

The rules an agent never breaks (no approval, acceptance, review or verdict
recorded by an agent; no edit of an approved file, the ledger, a canonical intent or
spec, the archive, a `loop.yaml` or a `refused.yaml`) hold only where something checks them. Intent Verification Kit
ships the checks, and one command puts them in a project:

| Hook | Where | What it does |
|---|---|---|
| `claude-code pre-tool-use` | `.claude/settings.json`, `PreToolUse` | Before each shell command (`Bash`, `PowerShell`, `Monitor`) and file edit (`Edit`, `Write`, `MultiEdit`, `NotebookEdit`) of a Claude Code agent: refuses one that breaks a rule, and tells the agent why |
| `claude-code stop` | `.claude/settings.json`, `Stop` | When the agent tries to end its session: keeps it working while `ivk loop` says continue (only when `IVK_CHANGE` names a change) |
| `codex pre-tool-use` | `.codex/hooks.json`, `PreToolUse` | Before each shell command (`Bash`) and patch (`apply_patch`) of a Codex agent, in a project that chooses Codex: refuses one that breaks a rule, and tells the agent why |
| `codex stop` | `.codex/hooks.json`, `Stop` | As `claude-code stop`, for a Codex agent |
| `pi pre-tool-use` | `.pi/extensions/ivk.js`, `tool_call` | Before each shell command (`bash`, `powershell`) and file edit (`edit`, `write`) of a Pi agent, in a project that chooses Pi: blocks one that breaks a rule, and tells the agent why |
| `pi stop` | `.pi/extensions/ivk.js`, `agent_before_settle` | As `claude-code stop`, for a Pi agent: asks Pi for one more turn with the loop's next step |
| `opencode pre-tool-use` | `.opencode/plugins/ivk.js` | Before each tool call of an opencode agent, for a project that chooses `opencode`: refuses a shell command, edit, write or patch that breaks a rule, and any tool call that names a protected file, and tells the agent why |
| `ci guard workflow` | `.github/workflows/ivk-guard.yml` | On every pull request: runs the base branch's `ivk guard` on the pull request and fails it on a finding |
| `git pre-push` (optional) | the clone's `.git/hooks/pre-push` | Before every push: runs `ivk guard` |

### The owner's commands

The tool-call hook of every harness refuses an agent's shell command that runs `ivk approve`,
`ivk accept`, `ivk verdict` or `ivk override`: they record the owner's decision.
The help of an owner command (`ivk <command> --help`, also `-h` and `ivk help <command>`, for `approve`, `accept`, `verdict` and `override`) may be run and records nothing; every other call of one is the owner's.
An agent that prepares an owner step reads the command's options there and names the exact
command for the owner. A refusal of an owner command names its help call.

The help passes only when it is the whole call:

- the words the CLI gets are the command and `--help` or `-h`, or `help` and the command, and
  nothing more: no change, step, other option, value or `--`;
- the CLI is started by its name or path (`ivk`, `./node_modules/.bin/ivk`), by `node` with no
  option and the CLI's path (`node bin/ivk.js`), or by a package runner with no option and the
  CLI's name (`npx ivk`; `npm exec` reads `--help` and `-h` itself and prints its own usage,
  so there the spelling is `npm exec ivk help <command>`), with no assignment (`FOO=1`), wrapper (`sudo`, `env`,
  `timeout`) or keyword before it;
- it is written as plain words on one line, with no quote, escape or line continuation, which
  the shells a harness runs may read differently, and no redirect: pipe it instead
  (`ivk override --help | head -40`);
- it stands on the line itself, between the line's ends, a newline, `;`, `|`, `&&` or `||`, not
  in a text another program has a shell run (`bash -c`, `eval`, `$(…)`), and not after a
  character one shell reads as joining it to the command before: a backtick anywhere before it,
  a `^` straight before the separator, or `--%` on its line.

Anything else gets the answer every other call of the command gets, with the same reason, so
the rule never judges what the rest of a call, or the program that starts the CLI, would do.
Every other command on the same line is judged on its own. The two commands only
[older versions](earlier-workflow.md#commands-that-are-gone) have stay refused whatever their
words. A rule that refuses every call refuses the help too: before a build, where
`ivk` is missing, and while [a hook file reads weaker](#a-weakened-hook-file).

### Install the hooks

First [install the CLI in the project](#install-the-cli-in-a-project), so that the hooks and CI find it. Then:

```sh
npx ivk hooks install
npx ivk hooks status
```

`install` writes the hooks of the [chosen harnesses](#choose-the-harnesses) (Claude Code when none is
named) and the CI guard workflow; with `--pre-push` it also
writes a git pre-push hook in this clone. `status` says whether each one is there and current,
and both say when `ivk` is only on this machine: the project does not list it among its packages,
so a teammate's agent and CI lack it.

The Claude Code hooks run a launcher, `.claude/ivk-hook.mjs`, that finds `ivk` in the project's
own packages or on the path and never asks a package registry. Where `ivk` is missing, as in a
teammate's fresh clone before `npm ci`, it refuses every command and edit of the agent and says what
to install, instead of letting the agent work unchecked; only `npm ci` passes. The pre-push hook
looks `ivk` up the same way and stops the push without it.

A shell command writes a file through an output redirect in more forms than the plain one, and
the hook reads each of them as a write to the file it names: the plain and appending redirects,
the redirects of both outputs (with the ampersand before the sign or after it, also with a
leading descriptor, and in zsh's appending and clobbering spellings), and the clobber redirects
(with a bar or, in zsh, an exclamation mark, also appending). A rule that refuses the plain
redirect into a file refuses each of these into it, with the same reason, in every harness and
shell tool. A redirect that duplicates or closes a descriptor names no file.

## Branch protection and the Actions policy

Commit `.claude/settings.json`, `.claude/ivk-hook.mjs` and the workflow. Then, in the hosting service's branch
protection for the default branch:

- make the `guard` check a required check: a workflow that is not required can fail and
  still be merged, and none of what follows holds without it;
- turn on "Require branches to be up to date before merging", so that what is merged is
  what the guard judged;
- and make `.github/workflows/**` a zone under `force_high`: another workflow can name a
  job `guard` too, and only a zone makes adding one a finding.

**A public repository on GitHub also needs an Actions policy.** GitHub restricts
`pull_request_target` on public repositories by default: without a policy that allows it, every
run of the guard workflow ends in `startup_failure` after 0 seconds, the required `guard` check
never reports, and no pull request can be merged. A private repository needs none. Create the
policy in the repository's Settings, Actions, Policies: it targets actions, is active, includes
only the workflow path `.github/workflows/ivk-guard.yml`, and restricts events to
`pull_request_target`. `ivk hooks install` and `ivk hooks status` print a note about it wherever
the guard workflow is there; they cannot tell whether a repository is public or already has the
policy, since only GitHub knows.

The same policy through the API, `POST /repos/{owner}/{repo}/actions/policies`, with the body of
the policy this repository uses:

```json
{
  "name": "Guard may use pull_request_target",
  "target": "actions",
  "enforcement": "active",
  "conditions": { "workflow_path": { "include": [".github/workflows/ivk-guard.yml"], "exclude": [] } },
  "rules": [{ "type": "restrict_action_events", "parameters": { "allowed_events": ["pull_request_target"] } }]
}
```

GitHub's REST reference names `target` only in the response; the body with it is the one known to
work. The policy includes only the guard workflow and allows only `pull_request_target`, the one
event it runs on: a rule that restricts events is an allow list for the workflows it targets, so a
wider path would block other workflows' events.

## The guard workflow

The workflow runs on `pull_request_target` for `opened`, `edited`, `synchronize`,
`reopened`, `labeled` and `unlabeled`. GitHub reports a pull request pointed at another
branch as `edited`, so the guard judges it again against the new target.

**Updating the workflow.** The base branch's guard accepts a changed guard workflow only
when it knows the text. A version that changes the text is installed in two steps: update
the tool and merge, then run `ivk hooks install` and merge. The other way round, the guard
reports the new workflow as changed.

**A pull request from a fork.** The guard workflow fetches the pull request also when it
comes from a fork (`allow-unsafe-pr-checkout: true`, on that step only), and only after the
base branch's packages are installed, so no file of a stranger is there while they are. It
then moves the pull request's folder out of the judge's folder, to `$RUNNER_TEMP/ivk-pr`,
outside the judge's folder, and the guard only reads it there. A stranger's files are safe
to fetch here: the guard, its packages and its build come from the base branch; the job may
only read the repository, keeps no credentials and names no secret; and the one program
started in the fetched folder is `git`, which takes no hooks or commands from a repository.
What stays a risk is a mistake in the guard's own parsers, the same ones it runs on every
other pull request. The workflow uses version 7 of `actions/checkout` and
`actions/setup-node`; a project with its own runners needs runner 2.327.1 or later.

**What binds.** The tool-call hook is an early warning: it stops an agent before a
broken rule reaches a commit, and it sees only the agent's tool calls. The guard in CI
is the check that binds: it compares what a pull request would merge with its base,
however the files were written. It runs from the base branch
(`pull_request_target`): the workflow, the guard and the CLI build that judge a pull
request are the base branch's, and the pull request is checked out beside them only to
be read, never installed, built or run. A pull request that edits the guard, the gate
code or the workflow is still judged by the versions on the base branch. The label
`owner-step` covers only the findings an owner step causes; every other finding fails
with or without it. Where the project names its owners (`owners` in `config.yaml`), the
label counts only from a named owner, as GitHub records it
([Owners](commands/guard.md#owners-who-may-make-an-owner-step)); the guard workflow
`ivk hooks install` writes then also has `pull-requests: read`, and its token goes to the
guard step only. Where a class also requires a request (`risk.<class>.request: required`), it
has `issues: read` as well ([Requests](commands/guard.md#requests-what-an-owner-asked-for)). Where
owners are named and `owner_file_review: true`, it also runs on the end of the review relay
(`Review event`) and holds a second job, `rejudge`, with only `actions: write`, which re-runs the
pull request's guard run when a review is given ([the archive job](ci.md#the-archive-job)). The
guard reads the workflow with and without that access as current.

**Harnesses.** Claude Code is covered through its project settings, Codex, in a
project that chooses it, through `.codex/hooks.json` ([below](#codex)), and Pi, in a project
that chooses it, through the extension `.pi/extensions/ivk.js` ([below](#pi)). Every harness is
covered through the pre-push hook and the CI guard, which see the files an agent
wrote, however it wrote them. The rules themselves do not depend on Claude Code: they
take a shell command, or a file and the text it would be left with, and answer allow
or refuse with a reason. Another harness is added as an adapter for
`ivk hook <harness> <event>`, without touching the rules. An adapter is a
folder in the package's `adapters/` (the Claude Code one is `adapters/claude-code/`),
outside the product's own code: nothing in `src/` names a harness, so the loop and
every other command are the same whatever the harness, and a test holds `src/` to
that.

**Claude Code.** The hook judges an edit at the file Claude Code would write: it reads the
path the way Claude Code does before any rule sees it, and refuses a path it cannot read as
one. It checks every built-in tool that runs a shell command; a hook entry installed before
a tool was added reads as `out of date` until `ivk hooks install` runs again. It reads the
project settings the way Claude Code loads them: a settings file Claude Code would skip as
invalid, a hook entry of a shape it would not run, or a setting that turns hooks off or keeps
only managed hooks, makes the hooks `disabled` in `hooks status`, a refused edit and a guard
finding. A setting Intent Verification Kit does not know leaves them as they are read. The
hook also refuses an agent's edit or command that adds another hook that could change a call
after ours (under any hook event but a few that cannot), turns on a plugin, or adds a source
of plugins, in either project settings file; the owner adds those by hand. The shared rules
make this check, so the Codex, opencode and Pi hooks refuse the same edits of those two files.

**Letter case, for every harness.** On a file system that ignores letter case, as macOS and
Windows do by default, a protected file named in another case is that file.

## A weakened hook file

The hooks protect a hook file by noticing its change, not by reading every way a command
could name it. Before the tool-call hook of each harness judges a call, it compares the
project's hook files with the same files in the commit the branch shares with the default
branch (`origin/HEAD`, else a local `main` or `master`; without one, `HEAD`), with the guard's
own reading of a weakened hook: removed, emptied, its entry removed or altered, or turned off.
Compared are the hooks of the [chosen harnesses](#choose-the-harnesses) and the guard workflow;
the pre-push hook is not committed and is not compared. It reads the files, not the command, so
it sees a hook file weakened in any way: a shell command in any spelling, a program the shell
runs, an edit.

While a hook file reads weaker, every shell command and edit is refused, in Claude Code,
Codex, opencode and Pi alike, except:

- `ivk hooks install` and `ivk hooks status`, run as the project's own CLI (`ivk`,
  `npx --no-install ivk`, `node_modules/.bin/ivk`, or `node` with `bin/ivk.js` of the repository
  or of `node_modules/ivk`);
- `git status` and `git diff`;
- git restoring exactly the weakened files from `HEAD` or the commit compared with
  (`git checkout <commit> -- <file>`, `git restore [--source=<commit>] <file>`);
- removing a weakened file the commit does not have (`rm [-f] <file>`), such as a second guard
  workflow;
- an edit that leaves a weakened file reading no weaker.

The refusal names the file, the hooks it weakens, the git command that restores it and
`ivk hooks install` (for a file the commit does not have, such as a settings file that turns the
hooks off, an edit or removing it; for a second guard workflow, removing it). A guard workflow the
commit has only under its earlier name is named, and restored, under that name. The stop hooks of Claude Code, Codex and Pi keep the agent working with
the same message meanwhile, with or without a change named in `IVK_CHANGE`. A change of the
hooks that is meant is the owner's: on the default branch, and merged into the branch, it is
what the check compares with.

There is one guard workflow: a second one added under the other name beside the one the
commit has is held whatever it holds, as the guard reads it, and removing it (or
`ivk hooks install`) restores.

The shell rules still refuse what they refused before: a plain command that removes or
writes a hook file is refused before it runs, in any folder but for one case,
[a scratch copy in the temporary folder](#a-scratch-copy-in-the-temporary-folder). The check
is for every other way, one call later.
Honest changes of hook files pass: `ivk hooks install` bringing them up to date, a setting
added beside the installed entries, a hook file as another branch has it, and the guard
workflow moved from its earlier name, read as a rename as the guard reads it. A project folder
with no repository or no commit is judged as without the check; a branch with no commit yet is
compared with the default branch. Where git fails while the check reads the commit, the call is
refused with a message that says the hook failed. That includes a checkout git does not trust as
another user's (as a container's mounted folder can be): every call is refused until the person
runs the command the message names, `git config --global --add safe.directory <folder>`, which the
hooks do not let the agent run.

## One budget per call

All the work of one tool-call hook call (reading it, the shell rules and the hook-file check)
shares one budget of 2 seconds, well under the shortest installed hook timeout (Claude Code's
10 seconds). A call that does not fit in it is refused with a message that says the hook ran
out of time: it is never let through and never judged in part. The hook reads its input
whole, up to 1 MiB; a larger input is refused as too large, not cut. An edit's input counts too,
whatever file it writes. Split a long command into smaller calls; write a large file in parts, or
long text to a file with an edit before a command reads it.

Contexts (`ivk/contexts/`, see [contexts](contexts.md)) are protected as the flat layout
is: an edit of any file under `ivk/contexts/` is refused by rule 4, and an edit of a
change's `contexts/<context>/context.md` once the change is approved by rule 2. A
[decision record](decisions.md) under `ivk/decisions/` is refused by rule 4 too, and so is an edit
of `ivk/README.md`, the [project README](file-formats.md#the-project-readme), which only `ivk init`
and `ivk archive` write.

## Choose the harnesses

A project names the harnesses its agents run under `harnesses` in `ivk/config.yaml`, by
adapter name, so that a teammate and CI see the same choice:

```yaml
harnesses:
  - claude-code
```

`hooks install`, `hooks status`, `skills install`, `skills status`, the notes `init` prints
and the hook warnings of `validate` cover the chosen harnesses and no other. The CI guard
workflow and the pre-push hook are the same whatever the choice.

- **No choice.** A project whose `config.yaml` names no harness (no key, no value or an
  empty list) gets the adapters' default, which is Claude Code alone: the same files, output
  and exit codes as before the choice existed. Updating the tool adds no file to a project
  that did not ask.
- **What the others rely on.** With a choice, `hooks status` names the chosen harnesses and
  says that an agent of any other harness is checked only by the pre-push hook and the CI
  guard. A teammate who runs a harness nobody chose has no tool-call hook.
- **A name the package has no adapter for** is an error of `validate`
  (`config-invalid-value`, with the names the package has), and the four commands above
  exit `2` on it without writing anything.
- **A file two harnesses share,** such as a skill file several of them read, is written
  once and listed once, naming every chosen harness that reads it.
- **Dropping a harness is never quiet.** The tool-call hook refuses an agent's edit of the
  project's own `config.yaml` that takes a harness out of the choice (no choice counts as the
  default), an edit that leaves it unparsable, and a shell command that writes the file, since
  what it leaves cannot be told. A fixture repository's `config.yaml` is not judged: see
  [A test's fixture repository](#a-tests-fixture-repository). The guard reports a pull request that takes one out; only the owner's
  label `owner-step` turns that into a notice.
- **The approver is any agent to the hook.** Where the risk policy hands a step to
  [an approver](ci.md#an-approvers-reviews), the hook still refuses `ivk approve` and `ivk accept` under Rule 1, and
  the refusal says that the step is the approver's and names `ivk block <change>` as the way to hand the change back,
  not a command to give the answer with. It refuses an edit that adds, changes or removes an `approver:` record of a
  `change.yaml` (Rule 1), protects the approved files of a change whose record says `approved` as it does after a
  person's approval (Rule 2), and refuses an edit of `ivk/config.yaml` that changes the names under `approvers`. An
  approving review is refused as below, whoever would give it.
- **An agent gives no approving review.** Where `approve_by_review` is on, an owner's approving
  review that names a change records its intent approval
  ([the review-approval job](ci.md#the-review-approval-job)). The tool-call hook refuses a shell
  command that gives a pull request an approving review and one that starts
  `scripts/review-approval.mjs`, under Rule 1. A review that only comments, such as a review
  verdict, passes. It reads the options as `gh` does, as it reads the label `owner-step`:
  `gh pr review` with `--approve` in any spelling (`--approve=true`, `-a`, `-a` among other short
  options), and `gh api` with the field `event=APPROVE` on any path, `event=APPROVE` in a path's
  query, a review body or field read from a file or stdin, or a GraphQL mutation that adds or
  submits a review, unless its query gives a comment or a change request as the event and no
  field says `APPROVE`. One review read from stdin passes, since a review with inline comments
  can only be posted as JSON: `--input -` fed by one here-document with a quoted delimiter
  (`<<'JSON'`), with nothing else redirected to stdin and no field read from a file, whose text
  is a JSON object that says `"event"` once, as `COMMENT` or `REQUEST_CHANGES`. On a project where agents act through an owner's account this is
  the only check against an agent that approves in the owner's name; an approval whose text was
  edited names nothing, so editing one in that account gains nothing. It also refuses defining or
  importing a `gh` alias (`gh alias set`, `gh alias import`), which could otherwise give an
  approving review or add the label under another name; listing and deleting aliases passes.
  Not covered ([#761](https://github.com/jasperdk/intent-verification-kit/issues/761)): an
  approving review given other than through `gh`, and arguments that reach `gh` from standard
  input. Starting the recording script in other ways than `node <path>` is not refused either;
  the guard fails any approval it would write in a pull request.
- **The risk policy is never lowered by an agent.** The tool-call hook also refuses an edit
  of `config.yaml` that makes the [risk policy](workflow.md#person-steps-and-a-lights-off-project)
  weaker: a section no longer required, an acceptance asked less often, or `intent: policy`
  where a person was asked. The guard's finding H, which only the owner's label waives, is the
  check that binds.
- **Nothing is deleted.** A harness taken out of the choice keeps its files until a person
  removes them, and those files stay protected by the hook and the guard as before.

The choice is made only in `config.yaml`; no command option names a harness. It does not
find out which harnesses are installed on a machine, and it does not read settings outside
the project, except the machine's settings of a harness whose adapter reads them (today Claude
Code): see [Hooks from the machine](#hooks-from-the-machine) below.

## Hooks from the machine

Where agents run on a managed machine, a harness's hooks can be installed once on the machine,
in the harness's own settings outside the project, for every repository it works in. A project
says so under `machine_hooks` in `ivk/config.yaml`, by adapter name; each must be a chosen
harness whose adapter reads a machine's settings (today Claude Code):

```yaml
machine_hooks:
  - claude-code
```

- **What changes.** `hooks install` writes no hook file of these harnesses into the project and
  prints the entry to put on the machine. For Claude Code that is, in `~/.claude/settings.json`
  (or `$CLAUDE_CONFIG_DIR/settings.json`), or better in its managed settings, outside an agent's
  reach:

  ```json
  {"hooks":{"PreToolUse":[{"matcher":"Bash|PowerShell|Monitor|Edit|Write|MultiEdit|NotebookEdit","hooks":[{"type":"command","command":"ivk hook claude-code pre-tool-use","timeout":10}]}],"Stop":[{"hooks":[{"type":"command","command":"ivk hook claude-code stop"}]}]}}
  ```

  The guard no longer reports their hook files in the project as missing or removed, judged by
  the base branch's list. The CI guard workflow and the pre-push hook stay the project's, and
  the guard still reports any change to them.
- **Only the owner switches it on, or off.** The tool-call hook refuses an agent's edit that adds a
  harness to `machine_hooks` or takes one off it (while a harness is listed, the hook protects its
  entry on the machine; in git, a list in the last commit or the default branch counts too, so
  moving the folder or checking out an older commit does not end it), and the guard reports a pull request that adds one; only the
  owner's label `owner-step` turns that into a notice. Because the guard judges which hook files
  may go by the base branch's list, the files are removed in a later pull request. Taking a
  harness off the list is no finding.
- **`hooks status` reads the machine.** It reports each hook of such a harness from the
  machine's settings, as current, out of date, missing or turned off, with the exit code a
  project hook in that state gets, and `--json` gives each hook's `place` (`project` or
  `machine`). On a machine without the hook, such as a teammate's own, it says that the project
  expects the hook from the machine, that agents there are checked only by the guard on their
  pull request, and the entry to put where. `validate` reads no machine: it gives no warning
  about a machine's hook, so it answers the same on every machine and in CI.
- **The repository's `ivk` judges every call.** `ivk hook`, in a project that lists `ivk` among
  its packages, hands each call to the version the project installed when it is another version
  than its own (compared without a build suffix: `0.1.0+<commit>` is `0.1.0`). Where the
  project's own is not installed, every call is refused except `npm ci`, and a project `ivk`
  that fails to answer refuses the call. The machine needs an `ivk` of this version or later for
  this: an older one has no hand-over and judges by its own rules. In a project with
  `machine_hooks`, and in every folder on a machine whose settings hold the installed entry,
  whatever `package.json` lists, the tool-call hook refuses an agent's edit or shell write of a
  file in these folders, and a shell command that copies, moves or links into `node_modules`
  itself (also with `-t` or `--target-directory`):

  - `node_modules/ivk`, and the folder it links to (pnpm's layout, a `file:` install);
  - the folder of that package's `bin`;
  - the folder of each package it imports at run time: the `dependencies` of the installed
    package's own `package.json`, and theirs, looked up from the importing package's folder in
    the `node_modules` folders up from it, as Node's two lookups do (its ESM resolver tries every
    folder; `require` skips one that is itself named `node_modules`); with every place either
    looks at before the one it finds, every place when none is installed, and the place a link
    points to when it dangles.

  A shell command that copies, moves or links onto a folder that holds one of these, or into
  one, is refused too. So in an ivk project on a machine whose settings hold the entry, a copy,
  move or link onto the project folder or a folder above it (for example `cp x .` or `mv f ..`)
  is refused, because that folder holds a protected place. This is an owner-accepted limit, the
  first item of follow-up #729.

  With the machine's settings and their entry (below), that is the whole list. What does not
  hold, owner-accepted limits taken up by follow-up #729: the Node.js runtime itself is not
  protected, nor are environment keys, nor anything else the run loads that is not on this list. Removing `node_modules`, or moving it away, is refused only in a
  project with `machine_hooks` or one that lists `ivk` among its packages; any other project,
  also a folder with no `ivk/`, may do that as before. A package install that replaces it (`npm i`) is a program the hook does not see, and the guard
  judges what the pull request then holds. With `machine_hooks` and no `ivk` in `package.json`,
  `hooks status` and `validate` (`machine-hooks-no-package`) say so.
- **The project's settings cannot undo the machine's hook.** For a harness under `machine_hooks`,
  an edit of the project's own settings that turns hooks off (`disableAllHooks`,
  `allowManagedHooksOnly`) is refused by the tool-call hook and reported by the guard. On a machine
  whose settings hold the installed entry, the tool-call hook refuses it in every folder, by the
  owner's decision: in `.claude/settings.json` and `.claude/settings.local.json`, by an edit or a
  shell write, with or without `machine_hooks`, `ivk` among the packages or `ivk/`, since it would
  turn the machine's entry off there (the guard judges by the list only). A tool-call hook added to the project's settings is refused as a second hook
  in every project.
- **The machine's entry is protected.** For these harnesses, and on any machine whose settings
  hold the installed entry, the tool-call hook refuses, in every folder where it runs (with or
  without `machine_hooks`, with or without `ivk/`), an agent's edit of the machine's settings that removes, changes or turns off the installed entry, or
  adds a hook or plugin beside it, and a shell command that writes, removes or moves that file or
  the folder that holds it, by its path, under `~` or through a variable of the hook's
  environment. Other edits of it pass. As for project files, a shell command that names the file
  only relative to a folder it moves into, or through a variable of its own, is not seen. The
  entry, which only a person installs, protects itself whatever the project lists, in its working
  tree or in git, and wherever the hook runs on such a machine an agent cannot add its own hook
  beside the entry either. This reaches past the harnesses on the list, by the owner's decision.
- **What the hooks do not judge.** The `env` setting of the project's settings and of the machine's
  applies to the commands Claude Code runs, hooks included, so a project's environment keys can
  decide which program the machine's entry runs, in every project; neither the hook nor the guard
  judges it. This is an owner-accepted limit, the second item of follow-up #729. Nor is the machine's own install of `ivk`, which judges where the project's is of the
  same version; removing a folder above the machine's settings folder; or an archive tool that
  unpacks into `node_modules`. On
  the machine, `hooks status` reads an entry with any command prefix but the project's launcher as
  current: it cannot tell `ivk` from another program of that name.

**What is given up.** The guard cannot see a machine. Nothing in the repository shows that an
agent's machine had the hook, had it current, or had it on, and an agent on a machine without it
works unchecked until the guard judges its pull request. What stands in: the guard in CI, which
judges every pull request whatever ran on the machine and must stay a required check;
`hooks status` on each machine; the repository's `ivk` judging every call; and the owner's step
to switch the setting on or off. The judge is the project's own `ivk`: managed settings keep the
entry out of an agent's reach, not the project's packages, so a change to those on the machine is
caught only by the guard on the pull request.

## A test's fixture repository

A fixture repository is a project a test builds or keeps to run the tool on, with its own
`ivk/` folder; it is never the project itself. A project's tests may give one settings of
their own, such as a harness dropped, a wider exemption or a weaker risk policy, to test how
the guard treats a pull request that changes them. Only the project's own `ivk/config.yaml`
is judged: the tool-call hooks and the guard judge no fixture's `config.yaml`, and no
command run on the project, and no gate, reads it.

- **At run time.** A test builds a fixture with other settings at run time in the system
  temporary folder, as this repository's tests do (`tests/helpers/project.ts`). A test that
  writes a fixture's `config.yaml` that way is no way around the hook: the fixture governs
  only itself.
- **Committed.** A fixture committed inside the project is prepared by file edit, which
  passes for any `ivk/config.yaml` but the project's own. The guard reports nothing for it.
- **The one shell case.** A shell command passes when every place it writes, removes, checks
  out, moves, copies or links from, and every other word that names a config file, is a
  literal absolute path inside the system temporary folder and is not the project's own
  `config.yaml`, nor a folder that holds it. That covers the writers the hook knows: a
  redirect, `tee`, `sed -i`, `truncate`, `dd`, `cp`, `mv`, `ln`, `install`, `rsync`, `rm`,
  `unlink`, `shred`, `chmod`, and `git rm`, `mv`, `checkout` (with `--`) and `restore`.
  The case holds only on a command line that the hook can read whole: a line that also makes
  a link, moves or copies (`ln`, `mv`, `cp`, `install`, `rsync` or `git` beside another
  command), runs a program it cannot read (an interpreter's code, `perl -i` among them, an
  archive, a script, `source`, a function or an alias, a program named by its path, `sed`
  with a script that runs a command or writes a file), or sets `PATH`, is refused as before,
  since a link made earlier on the line could take a later write to the project's file. The temporary folder is the one the hook's own process reports, real path
  resolved; a command cannot name another. Sameness is judged by the file's identity, so a
  hard link to the project's file, or a path to it through a symlinked folder, is refused,
  and so is a place whose identity cannot be told. A relative path, `~`, `$HOME`, a
  variable, a pattern, a `.` or `..` segment, a wrapper such as `xargs`, and an option the
  hook does not place (a target folder, a script file) leave the command refused as before,
  and that refusal names this case. A copy's source counts as a place too, so copying a
  `config.yaml` in from outside the temporary folder stays refused; write that fixture's
  file by file edit instead. A redirect to or from `/dev/null` may stand beside the write, to
  silence a command or keep it from reading its input (`rm -f <fixture>/ivk/config.yaml
  2>/dev/null`, `>/dev/null 2>&1`, `&>/dev/null`, `</dev/null`): it counts as no place when
  `/dev/null` is the null device itself, a character device and not a link. Spelled
  otherwise, or named as a word of the command (`cp /dev/null …`, a second file of `tee`), it
  is a place outside the temporary folder, and no other device file (`/dev/stdout`,
  `/dev/stderr`, `/dev/fd/<n>`, `/dev/tty`, `/dev/zero`) counts as no place. A redirect that
  duplicates or closes a descriptor (`2>&1`, `>&2`, `2>&-`) names no place; `&>` and `&>>`
  send both outputs to their target, which is a place, and may stand only after the
  command's words with nothing but the target after them. A quoted or escaped word is never
  read as a redirect. A redirect of both outputs whose ampersand follows the sign and names a
  file, and a clobber redirect in any spelling, leave the command refused. A fixture outside the
  temporary folder, also a committed one, is written by file edit.
- **What the hook does not see.** It reads a command's words, not what runs. It does not see
  a program that writes the project's `config.yaml` (a script or a test the command starts),
  a link made or swapped by a program or between calls, a known writer that copies, syncs,
  moves, removes or checks out a whole folder that holds it, or a file edit of another
  checkout's or clone's `config.yaml`, which is not this project's file. The guard reports
  each once it is committed.

## A scratch copy in the temporary folder

The shell rule knows a hook file by the end of its path: a harness's project settings and the
other files its adapter owns, a pre-push hook, the CI guard workflow, the archive job's files,
and the folders that hold them (`.claude`, `.github`, `.github/workflows`, `.git/hooks` and the
like). It refuses a shell command that writes, removes, moves or checks out one in any folder,
because it cannot tell from a path's end whose file it is. A reviewer who puts a clone back to
the code from before a fix, or a builder who tries a weakened workflow in a throwaway clone,
writes such files without touching the project. One case passes for that.

- **The one shell case.** A shell command that writes a hook file or a hook folder passes when
  every place it names that is a hook file, a hook folder or any other folder is a literal
  absolute path inside the system temporary folder, and no place it names is or holds one of
  the project's own hook files. The places are each one the command writes, edits, removes or
  checks out, a copy's or move's source and a link's original; a folder destination also counts
  as that folder joined with each source's file name. A plain file beside them (a template a
  `cp` reads) may lie anywhere, by an absolute path. The writers are the ones the
  [fixture case](#a-tests-fixture-repository) reads: a redirect, `tee`, `sed -i`, `truncate`,
  `dd`, `cp`, `mv`, `ln`, `install`, `rsync`, `rm`, `rmdir`, `unlink`, `shred`, `chmod`, and
  `git rm`, `mv`, `checkout` (with `--`) and `restore`. It is the same in every harness and
  shell tool.
- **The project's hook files.** For this case the project's hook files are those in the project
  folder (each harness's, the guard workflow under either of its names, the archive job's, and
  the ones an adapter owns in any folder of the project), the pre-push hook git runs for the
  project wherever its git data sits, which another worktree of the same repository shares, and
  the settings a harness reads for the project from outside it, where its adapter finds them
  from the hook's own environment: Claude Code's user and managed settings, and so the
  [machine's entry](#hooks-from-the-machine). Sameness is judged by where a path really lands
  and by identity: a path through a symlinked folder (also to a hook file that is not there yet)
  and a folder above one are the project's, and so is a place whose identity cannot be told,
  which includes a file with a second name (a hard link) and any folder inside the project
  folder.
- **git.** git passes only where it finds its repository from the folder it starts in, also
  by `-C <folder>`, and every path is absolute: `git -C <clone> checkout <commit> -- <clone>/scripts/archive-job.mjs`,
  or the same after `cd <clone> &&`. An option or a variable that names its work tree or its
  git data (`--git-dir`, `--work-tree`, `-c`, any `GIT_…=` on the line) leaves the command
  refused.
- **A line the hook can read whole.** As for a fixture, the case holds only on a command line
  that makes no link, move or copy beside another command (a `cd` before the one writer is
  fine here), runs no program the hook cannot read, and does not set `PATH`. The temporary
  folder is the one the hook's own process reports, real path resolved; a command cannot name
  another. A relative path, `~`, `$HOME`, a variable, a pattern, a `.` or `..` segment, a
  wrapper such as `xargs`, an option the hook does not place, a hook file copied in from
  outside the temporary folder, and a clone outside the temporary folder leave the command
  refused as before. So does a place with any character but letters, digits and
  `. _ / - @ + : % =` (a comma, a bracket, `#`, `!`, a letter outside ASCII), and a `<` or `>`
  anywhere on the command but in a redirect the hook reads: glued to a path or an option, the
  shell or PowerShell could read it as a second place the hook never sees. As in the fixture
  case, a redirect of both outputs whose ampersand follows the sign and names a file, and a
  clobber redirect in any spelling, leave the command refused.
- **The refusal says what passes.** Every refusal of a shell write to a hook file names this
  case and the temporary folder. For a relative path it also names the absolute path that
  passes (`Written that way, .claude/settings.json is /tmp/…/clone/.claude/settings.json.`),
  resolved against the folder the harness says the call starts in, or a `cd` on the line. Only
  the wording uses that folder: the decision is the same wherever a call starts. It names no
  path that is one of the project's hook files, or whose identity it cannot tell.
- **Nothing else is loosened.** The owner commands, the label `owner-step`,
  `git push --no-verify` and setting `core.hooksPath` are refused wherever a call runs, a
  clone in the temporary folder included, and so is every write to the project's own hook
  files, ledger, canonical files, archive, loop records and approved files. A file edit is
  judged as before, and a weakened hook file of the project still
  [stops the next call](#a-weakened-hook-file). Work in a scratch copy reaches the project only
  through a push or a pull request the guard judges.
- **What the hook does not see.** It reads a command's words, not what runs. It does not see a
  program that writes a hook file (a script or a test the command starts), a link made or
  swapped by a program or between calls, a known writer that copies, syncs or checks out a
  whole folder or work tree into the project, or a file edit outside the project, which is not
  this project's file. The guard reports each once it is committed.

## Codex

A project that chooses Codex gets the same rules for a Codex agent: `hooks install` writes
`codex pre-tool-use` and `codex stop` into `.codex/hooks.json` and the launcher
`.codex/ivk-hook.mjs`, and `skills install` writes the spec skill to
`.agents/skills/ivk-spec/SKILL.md`. The adapter was written against Codex CLI 0.177 (its
hooks and skills pages, read on 2026-12-15) and tried with Codex CLI 0.166.0.

- **Trust it.** Codex runs a project's hooks only once the person has trusted them, and
  trusts a hook by its hash: a new or changed hook is skipped until it is trusted again. After
  `hooks install` adds or updates a Codex hook, start Codex in the project, run `/hooks`, and
  review and trust both. `hooks status` cannot see whether they are trusted.
- **Where the project is.** Codex names no project folder and can run a hook in a subfolder.
  Each entry `hooks install` writes is a POSIX `sh -c` wrapper that walks up to the nearest
  folder holding `ivk/` and `.codex/hooks.json`, without asking git, and hands it to the hook in
  `IVK_PROJECT_DIR`. The hook judges every path against that folder, so a folder an agent creates
  below it (with its own repository or its own `ivk/`) does not move it. Where the wrapper finds
  no project or cannot start the hook, it refuses the call (exit `2`) and names
  `ivk hooks install`, rather than let Codex run it. The same entry works in every clone and in a
  project below the top of its repository.
- **What it reads.** A shell command (`Bash`) is checked as Claude Code's is. A patch
  (`apply_patch`) is checked file by file, with the text each file would hold afterwards; a
  patch the hook cannot read is refused as a failing hook. A shell command that runs Codex's
  patch tool is judged as the same patch; one that runs it in any form but the tool alone with
  its patch in one here-document or one quoted argument is refused as a failing hook.
- **What it protects.** `.codex/hooks.json`, `.codex/config.toml` (whose `[features]
  hooks = false` turns hooks off) and the launcher are protected as `.claude/settings.json`
  is: by the tool-call hooks and the guard, whether or not the project still chooses Codex. Codex
  also reads the `.codex/` folder of each folder between the project and the one a session starts
  in, so a `config.toml` in any subfolder is read and protected the same way, and adding a
  `.codex/hooks.json` or `.codex/ivk-hook.mjs` below the project folder is refused and reported.
  The settings are read as Codex reads them, in every form of key, table and string; a text the
  reader cannot read exactly as Codex does counts as turning hooks off, and the refusal and the
  report say that a plain form can be read.

## Pi

A project that chooses Pi gets the same rules for a Pi agent: `hooks install` writes the
extension `.pi/extensions/ivk.js`, which holds `pi pre-tool-use` and `pi stop`, and
`skills install` writes the spec skill to `.agents/skills/ivk-spec/SKILL.md`, where Pi reads
project skills. The adapter was written against Pi 1.10.0 (`earendil-works/pi`, its extension,
settings, skills and security pages and source, read on 2026-12-15).

Pi has no hooks of its own: it runs extensions in its own process. The extension holds no rule.
Before each tool call it asks `ivk hook pi pre-tool-use` and blocks the call when the answer is
a refusal; when the agent is about to finish and `IVK_CHANGE` names a change, it asks
`ivk hook pi stop` and, while `ivk loop` says continue, asks Pi for one more turn with the
loop's next step.

- **Trust the project.** Pi loads a project's extensions only after the person has trusted the
  project: start `pi` in it and trust it when asked, or use `/trust`. A run without a terminal
  (`pi -p`, `--mode json` or `rpc`) skips them unless it is started with `--approve` (or the
  global `defaultProjectTrust` is `always`). `hooks install` says so whenever it adds or updates
  the extension; `hooks status` cannot see whether the project is trusted.
- **What it reads.** A shell command (`bash`, `powershell`) is checked as Claude Code's is. An
  `edit` or `write` is checked with the text the file would hold afterwards, on the file Pi's
  tools resolve its path to, in every form Pi 1.10 accepts (on Windows also the Git Bash, MSYS,
  Cygwin and WSL drive forms Pi converts there); a path it cannot resolve as Pi does is refused
  as a hook failure. Pi's other tools
  (`read`, `grep`, `find`, `ls`) and tools of other extensions or MCP servers are not checked,
  as Claude Code's hook checks only its shell and edit tools. A command the person types into Pi
  (`!` or `!!`) is not checked, as their own shell is not.
- **It fails closed.** A call the extension cannot read, an `ivk` it cannot find or start, or an
  answer it cannot read blocks the call with the message of a hook that failed. Where `ivk` is
  not found at all, only `npm ci` passes. A stop check that gets no answer keeps the agent
  working and says so, at most three times in a row; the fourth lets the agent stop and says
  that too, since without `ivk` nobody can count the loop's rounds.
- **What it protects.** `.pi/extensions/ivk.js`, and `.pi/settings.json`, whose `extensions`
  list can turn the extension off (`"!ivk.js"`, `"-extensions/ivk.js"`), are protected as
  `.claude/settings.json` is: by the tool-call hooks and the guard, whether or not the project
  still chooses Pi. An edit of the settings that leaves the extension on passes. Each entry is
  read after the normalisation Pi applies before it matches; an entry whose form or separators
  the reader cannot match exactly as Pi does counts as turning the extension off.

## opencode

For a project that names `opencode` under `harnesses:` in `ivk/config.yaml`, `hooks install`
writes the plugin `.opencode/plugins/ivk.js`. The adapter was written against opencode
`v2.5.1` (opencode 2; opencode 1 is not covered). opencode loads the plugin by itself; it holds
no rule. Before each tool call it hands the call to `ivk hook opencode pre-tool-use`, from the
project's own packages or the path like the Claude Code launcher, and rejects the call when
`ivk` refuses it. The agent sees the same reason a Claude Code agent would. When `ivk` cannot be
started, does not answer within 30 seconds or gives no answer it can read, the plugin rejects
the call as a failing hook; without `ivk` only `npm ci` passes.

- `shell` is judged as a command, `edit`, `write` and `patch` by every file they touch and the
  text they leave in it. Any other tool (an MCP tool, another plugin's) is judged by each path
  its input names, as a write the hook cannot see the text of, so it is refused when that path
  is protected, even to read it. The read-only built-ins (`read`, `glob`, `grep`, …) pass.
- A path is read where opencode puts it: `~` and `~/` are the home folder, and `local:` before
  a rooted path is this machine. A path with another machine's or environment's prefix
  (`<name>:/…`) is refused as one the hook cannot tell where it lands.
- Where the rules need a file's text (the hook files and an open change's `change.yaml`) and an
  `edit` does not match exactly once, the hook cannot tell what opencode's looser matching
  would leave, and refuses it as a failing hook: give the exact text.
- `hooks status` lists one opencode hook, `opencode pre-tool-use`: `disabled` when
  `opencode.json(c)` or `.opencode/opencode.json(c)` turns the plugin
  `intent-verification-kit` off under `plugins`. opencode reads these files in every folder
  from the session's up, so a config in any folder of the project counts. It reads as
  `disabled`, too, where what a config does cannot be told: an environment substitution
  (`{env:…}`) anywhere in it, a file substitution (`{file:…}`) in a `plugins` entry or a
  top-level key, an object `plugins` entry that names the plugin or its file, or `policies`
  about plugins. Another plugin file that declares the plugin's id, in a `plugin/` or
  `plugins/` folder of any `.opencode/` folder, reads as `disabled`: opencode keeps one of two
  plugins with one id. Removing or changing the plugin file, or an edit that brings any of
  these about, in any folder, is refused by the hooks and reported by the guard.
- `skills install` writes the spec skill to `.agents/skills/ivk-spec/SKILL.md`. opencode also
  reads `.claude/skills/`; a skill's id is its folder's name, so it sees one `ivk-spec`.

## Install the CLI in a project

<!-- not-on-npm: when `ivk` is published, replace this section with `npm install --save-dev ivk`, and remove every other `not-on-npm` note under docs/. -->

`ivk` is not on npm yet. Do not install it from there by name: a package with that name
would not be this one. Until it is published, pack it from source and keep the packed file in your project.

In a clone of Intent Verification Kit that is built as in the [README](../README.md#install), write
the package into your project:

```sh
npm run pack -- /path/to/your-project/vendor
```

The pack command builds the kit from the clone as it is, in a copy outside the clone, and
changes no file of the clone. It stamps the version with the commit the kit was built from:
the file is `ivk-0.1.0+<commit>.tgz`, where `<commit>` is the first 12 characters of the
commit, followed by `.modified` when the clone had changes: a tracked file that differs from
the commit, an untracked file that would end up in the package, or a file the package is
built from whose bytes, mode or presence differ from the commit's, which it reads from the
files themselves because `git status` does not show every such difference (a sparse
checkout, for one). The line it prints names the file and the full commit. Outside a git
checkout of its own the pack still succeeds, unstamped, as `ivk-0.1.0.tgz`; git variables in
the environment that point at another repository, as inside a git hook, do not count. It
exits `0` when it packed, `1` when the build or the pack failed and `2` without exactly one
folder. A pack stopped by a signal (Ctrl-C, `SIGTERM`) stops its build, writes no kit and
does not exit `0`.

Then, at the root of your project, install the file the pack command named:

```sh
npm install --save-dev ./vendor/ivk-0.1.0+<commit>.tgz
```

Commit the file in `vendor/`, `package.json` and `package-lock.json`. The guard workflow needs all
three on the base branch: it runs `npm ci` there and then the CLI that installed. `npm link`
from the README's install steps reaches only your own machine, not CI.

**Which kit a project runs.** `npm ls ivk` and `package-lock.json` show the stamped version.
`npx ivk --version` prints it, and `npx ivk --version --json` gives the version, the full
commit and whether the tree was modified:

```json
{
  "version": "0.1.0+4f2c9a1b7d3e",
  "commit": "4f2c9a1b7d3e8a6f0c5b2d9e1a7f3c8b6d4e2a0f",
  "modified": false
}
```

A kit without a stamp, packed by plain `npm pack` or outside git, prints the plain version
and gives `commit` and `modified` as `null`. `ivk` reads this from its own files and runs no
`git` to answer; no hook, gate or guard decision depends on it, and every comparison of
versions reads the plain version.

**Upgrading.** Pack the new kit, remove the old file from `vendor/`, install the new one with
the command above and commit all three files. Each pack has its own name, so a project that
keeps the old file keeps both.

**What the identity does not say.**

- A clone run as `node bin/ivk.js` answers with the commit it was last built from, not the one checked out: run `npm run build` after a checkout.
- A pack in a pull-request run of CI stamps a merge commit that exists nowhere else: pack from a commit of a branch.
- The identity is a claim by whoever packed the kit, not a proof: anyone who packs can write any commit into the stamp. It tells honest builds apart; it does not show where a file came from.
- Two packs of one commit are not the same bytes, so `package-lock.json` gets a new integrity for each pack.
- A clone on Windows that converts line endings (`core.autocrlf`) is stamped `.modified`: its files differ from the commit's bytes, and the pack compares bytes rather than trust git's conversion. Clone with `core.autocrlf=false` to pack a clean stamp there.

## Limits of the hooks

- **A policy edit only the guard judges.** The hook refuses an edit of `config.yaml` that
  weakens the risk policy, but not a raise of `default_risk` to a class whose rules are looser.
  The guard reports it: it is the check that binds.
- **The local view of the default branch is guarded only against the plain edits.** `gate`
  reads the risk policy from the default branch as the checkout's git has it (`origin/HEAD`
  and the branch it names). The hook refuses an agent's git command that edits the local view
  of the default branch: `git remote set-head origin` with a branch, `-d` or `--delete`;
  `git symbolic-ref` or `git update-ref` that writes or deletes a ref under
  `refs/remotes/origin/`, and `git update-ref --stdin`, whose refs it does not read;
  `git branch -r -d origin/…`; and creating, moving or renaming a local branch or tag named
  `origin/…` or `remotes/origin/…` (`git branch`, `git tag`, `git checkout -b`, `git switch -c`,
  `git worktree add -b`), which git reads before the remote-tracking ref of that name. `git fetch origin`
  brings the view up to date; it, `git pull`, `git remote set-head origin --auto`
  and the commands that only read the view pass. The hook does not see a fetch or push whose
  refspec writes under `refs/remotes/origin/` from another source, a change of the
  `origin` remote itself (`git remote set-url`, `rename`, `remove` or `add`), a write of a file under
  `.git/` (`refs/remotes/`, `packed-refs`), or a program the agent runs that edits a ref. The
  guard, which reads the base branch, is the check that binds.
- **A hook sees an agent's tool calls, not every file a program writes.** A script the
  agent runs (`node -e`, `python`) can write a protected file without a tool call the
  hook can see. The pre-push hook and the guard in CI catch such writes afterwards;
  they are why both exist.
- **A weakened hook file is noticed at the next call, not before.** The hooks protect a hook
  file by noticing its change ([above](#a-weakened-hook-file)), so what is not promised is:
  - the call that weakens a hook file runs; the refusal comes at the next call;
  - rewriting the launcher or other code the hook runs ends the check for that session;
  - a session that ends before a stop hook answers, as any opencode session can (opencode has
    no stop hook), leaves the file weakened, and the next session may start without the removed hook;
  - a command that also moves the commit it compares with (by a commit, a fetch or a branch
    of its own) can make the weakened file the one compared with;
  - a command that removes the repository, or the commits compared with, turns the check off, as
    a project without that commit (no repository, or one without any commit) is judged without it;
  - while a hook file is held, the project's own CLI path (`node bin/ivk.js`,
    `node_modules/.bin/ivk`) runs whatever file is there, so a program the weakening call put
    there runs too, as any program that call ran could;
  - a git that fails while the check reads the commit refuses every call, also where nothing is
    weakened: a checkout git does not trust as another user's stays refused until the person runs
    `git config --global --add safe.directory <folder>`.

  The guard in CI binds in each case: it reports a weakened hook file in the pull request.
- **Claude Code, Codex, opencode and Pi have a tool-call hook today.** Other harnesses rely on the
  pre-push hook and CI until an adapter is added for them.
- **Codex lets a call run when its hook fails.** Unlike Claude Code, Codex runs the call when
  the hook crashes before it answers or times out. The installed entry turns a missing project
  folder, a missing launcher or `node`, and a crashing hook into a refusal, so a Codex hook fails
  closed wherever its wrapper runs. A hook the person has not
  trusted, or that changed since, is skipped. And some tool paths run no hook: input sent
  to a command that already passed (`write_stdin`), hosted tools such as web search, calls
  from MCP apps, and the tools Codex can turn on that run code, `js_repl` and the code mode
  tools, which a setting in `config.toml` turns on. The guard in CI is the check that binds.
- **Codex's hooks need a POSIX shell.** Each entry is an `sh -c` wrapper; where there is no
  `sh` (Windows without one), the hook cannot run and Codex lets the call run.
- **A Codex session inside a nested repository.** Codex may not read the project's hooks at all
  in a session started inside a git repository nested in the project, so no hook of the project
  runs there. The guard in CI still binds.
- **Only the Codex hook judges Codex's patch tool.** A shell command that runs `apply_patch`
  is judged as a patch by the Codex hook only; the Claude Code and Pi hooks read it as an
  ordinary command. The tool is normally on the path only inside a Codex session.
- **Pi loads the checks only when asked to.** Pi runs no extension of a project nobody
  trusted, nor any with `--no-extensions` (`-ne`), and the person who starts Pi chooses both.
  Pi has no sandbox: a program the agent runs can write any file, which the extension cannot
  see. Pi loads every extension under `.pi/extensions/`, so one the agent adds there runs from
  Pi's next start. The guard in CI is the check that binds.
- **opencode has no stop check.** opencode has no event that keeps an agent from ending
  its turn, so there is no `opencode stop` hook and nothing prompts the agent again after
  its turn. A loop there rests on the agent running `ivk loop` as `AGENTS.md` tells it.
- **opencode's `execute` tool is not judged as a whole.** It runs a program that calls other
  tools; each of those calls is checked as a direct one, but the program itself is not, as a
  script an agent runs from the shell is not.
- **opencode can be started without the plugin.** A `"-intent-verification-kit"` or `"-*"`
  entry under `plugins` in opencode's global, system or managed config, or in a config in a
  folder above the project, turns the plugin off, and `hooks status` cannot see it. Which `opencode` flags start it
  without project plugins is recorded in the change's trial.
- **Another opencode plugin can change a call.** opencode runs every plugin's check in
  order, and a later plugin can change the call Intent Verification Kit's plugin judged.
- **An opencode plugin that fails to load is not run.** According to opencode's source,
  opencode logs a plugin file that fails to load and does not run it, so calls then go
  unchecked; a plugin that loads and fails while checking rejects the call.
- **The hooks do not hold back product code while the intent gate is closed.** They refuse
  edits of protected files only. Rule 3 in `AGENTS.md` asks the agent to check the gate before it
  builds; nothing checks that it did, except the guard for a path in a `force_high` zone, and
  for every path outside `ivk/` when the project switches on the
  [coverage rule](workflow.md#coverage-no-work-without-an-intent) (`require_intent`).
- **The choice covers what is installed, not who runs.** `harnesses` decides which hooks are
  written and reported; an agent of a harness that is not chosen still runs, checked only by
  the pre-push hook and CI.
- **Settings outside the project can turn hooks off.** Claude Code's user settings and
  managed settings, Codex's user, system and managed settings, and Pi's global settings, can disable hooks; `hooks status` reads only the project's own,
  except for a harness under [`machine_hooks`](#hooks-from-the-machine), whose machine settings it reads and the hook protects.
  The hooks do not refuse an agent's edit of them where its harness lets it write them, except
  Claude Code's user and managed settings once they hold the installed entry, which the hook then
  protects in every folder on that machine ([Hooks from the machine](#hooks-from-the-machine));
  Claude Code asks the person before it writes its user settings.
- **A second hook or plugin in a pull request is not a finding.** The Claude Code hook
  refuses an agent adding one, but the guard does not report a pull request that adds
  another hook or a plugin beside the installed ones: read such a change yourself.
- **Other harnesses accept a second hook, plugin or extension.** Codex, opencode and Pi do
  not refuse an agent adding a hook, plugin or extension of its own beside the installed
  one, which can change a call after ours judged it.
- **A hook that a skill or an agent definition declares for itself** is not in a settings file, and
  the hooks do not read it.
- **Windows path forms are covered only as far as tested.** A path is read as the file
  system reads it, but no test runs on Windows, so none of its own path forms is shown:
  drive letters (also as `/c/` in a POSIX shell), backslash separators, UNC and device paths
  (`\\server\share`, `\\?\` and `\\.\`), short (8.3) names, trailing dots and spaces, and
  alternate data streams (`file:stream`).
- **The guard binds only as a required check.** It runs from the base branch, so a
  pull request cannot change its own judge, but a check that is not required can fail
  and still be merged. Making it required is the owner's setting on the hosting
  service; Intent Verification Kit cannot read it from the project. The pull request that first
  switches a project to the base-branch workflow is judged by neither workflow on
  GitHub; read it yourself.
- **A hook that fails closed refuses work the rules allow** until it is fixed. Its
  message says the hook failed, not a rule; the owner can make the change in their own
  shell or with `ivk override` meanwhile.
- **The pre-push hook lives in one clone and can be skipped.** It is not committed,
  and `git push --no-verify` skips it; the tool-call hook refuses that to an agent,
  and CI does not depend on it.
- **The hooks bound an agent that cooperates with its harness.** They are not a
  security boundary, and an approval is still a record, not proof that a person acted.
- **The label covers what is pushed after it.** The guard decides when it runs, so a
  commit pushed after the owner added `owner-step` is covered too. Its notices name each
  added record, who it says made it and the approved files changed beside it: read them
  before merging. Where the project names its owners, a push by anyone else after the
  label ends it ([Owners](commands/guard.md#owners-who-may-make-an-owner-step)).
- **Look-alike letters are shown as they are.** A prompt marks hidden characters, not a
  letter of another script that looks like a Latin one.
