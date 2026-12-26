# Commands

Every command exits `0` on success, `1` when the workflow refuses or a check fails,
and `2` for wrong usage, a broken project file, or when no project is found. Wrong usage
includes what the command line parser finds before a command runs: no command, an unknown
command or option, a missing or extra argument, or an option without its value. The parser's
message comes first on stderr, then a line that names `ivk <command> --help`; with `--json`
stdout holds the same `error` object as for a command's own usage error. `--help` and
`--version` exit `0`. For [`loop`](commands/loop.md) the exit code is the answer: `0` stop, `1`
continue, so a mistyped `loop` exits `2` and never reads as continue. A project
file that is there but cannot be read, such as a canonical `intent.md` without read
permission, is a broken project file: the command prints one line,
`Cannot read <path>: <reason>`, and writes nothing. So is an open change of the
[earlier workflow](earlier-workflow.md#an-open-change-of-it), which is removed: every
command given one refuses it with the same message. In a project of a version before the
rename, every command but `hook` and `guard` exits `2`, writes nothing and says how to move
it ([An old project](old-project.md)).

`ivk --version` prints the version and exits `0`. A kit the pack command packed
(`npm run pack -- <folder>`) or a clone after `npm run build` prints it with the commit it was
built from: `0.1.0+<first 12 characters of the commit>`, followed by `.modified` when that tree
had changes. `ivk --version --json` prints one object, `{ "version", "commit", "modified" }`,
with the full commit; `commit` and `modified` are `null` for a kit without a stamp. See
[Install the CLI in a project](hooks.md#install-the-cli-in-a-project).

Every refusal and usage error ends with a fix hint, a line that says what to do next
and whose step it is:

```
$ ivk gate shift-handover implement
Unknown step "implement": use intent, accept or archive
Next (agent): ask for one of the steps intent, accept or archive
```

`Next (agent): …` is a step the agent (or whoever ran the command) takes.
`Next (owner): <command>. An agent stops here and says so.` is the owner's: an owner
command, or an edit of a file only the owner changes (an approved file of an open
change, `change.yaml` included, a canonical file, the ledger, a loop record). No agent
hint names an owner command or tells the agent to edit such a file. Each issue
`validate` reports carries a hint the same way (see [its table of codes](commands/validate.md)), and so does
each finding of [`guard`](commands/guard.md) and each call the
[hook](commands/hook.md) refuses. A hint is fixed text with names and paths
filled in from the files: the same state gives the same hint. With `--json`, a refusal
or usage error that prints nothing else on stdout prints
`{ "error": { "exitCode", "message", "hint" } }` there; its text on stderr is as
without `--json`. Where a command's JSON already describes the refusal (`gate`,
`archive`, `verify`), it gains a field `hint`. The `--json` output of every command has a JSON Schema in the
package: see [library.md](library.md#--json-output).

| Command | What it does | Who |
|---|---|---|
| [`init`](commands/init.md) | Make a folder a project and tell its agents the rules | anyone |
| [`new`](commands/new.md) | Start a change | anyone |
| [`validate`](commands/validate.md) | Check intents, specs and deltas | anyone |
| [`gate`](commands/gate.md) | Is a step open? | anyone |
| [`status`](commands/status.md) | Where a change stands and what is next | anyone |
| [`loop`](commands/loop.md) | May the agent stop? Exit `0` stop, `1` continue | anyone |
| [`block`](commands/block.md) | Hand a change back to the owner, or lift that block | anyone |
| [`instructions`](commands/instructions.md) | Explain a file and print its template | anyone |
| [`show`](commands/show.md) | Outline a change or a capability | anyone |
| [`approve`](commands/approve.md) | Approve the intent, before any work is built; [`<change> <change>...`](commands/approve.md#ivk-approve-change-change---no-pr) several named changes in one run and one pull request, for several drafts ready at once, each read in full; [`--all`](commands/approve.md#ivk-approve---all---no-pr) every intent that waits | a person |
| [`verify`](commands/verify.md) | Run the checks, or `--list` them | anyone |
| [`accept`](commands/accept.md) | Accept the verified result of a `high` change, before it is archived, when a row is unchecked | a person |
| [`archive`](commands/archive.md) | Publish on the latest passing run, or run the checks again first; `--undo` takes back an unmerged archive | anyone |
| [`verdict`](commands/verdict.md) | Judge an archived result in use | a person |
| [`decisions`](commands/decisions.md) | List the current decisions of the project, a context or a change | anyone |
| [`ledger`](commands/ledger.md) | List archived changes, verdicts and corrections per risk class; `--check` the chain and the canonical files | anyone |
| [`hooks install`](commands/hooks.md#ivk-hooks-install), [`hooks status`](commands/hooks.md#ivk-hooks-status---json) | Install the hooks that keep agents to the process, or show their state | anyone |
| [`skills install`](commands/skills.md#ivk-skills-install---dry-run), [`skills status`](commands/skills.md#ivk-skills-status) | Install the skill that leads an agent to the spec instructions (its effect is not measured yet), or show its state | anyone |
| [`hook`](commands/hook.md) | Answer a harness's hook (run by the harness) | a harness |
| [`guard`](commands/guard.md) | Report every way a branch breaks a process rule | anyone, CI |
| [`override`](commands/override.md) | Write the owner's own edit of an approved file a hook refuses | a person |

The commands a person runs, `approve`, `accept` and `verdict`,
commit what they recorded and open a pull request for it: see
[An owner step opens its own pull request](#an-owner-step-opens-its-own-pull-request).

A command that makes folders in the system's temporary folder removes them before it ends,
however it ends, and first sweeps ivk's own leftovers older than a day; hooks and commands that
create no temporary folder never sweep. See [Temporary folders](temp-folders.md).

## An owner step opens its own pull request

After `approve` (with `--all` or several named changes too), `accept` or `verdict` has
recorded your decision, it publishes it, so that you no longer create a branch,
commit, push, open a pull request or add a label by hand. This is the route `github`,
the default; `publish.via` in `config.yaml` can name another, for a project on another
host: see [Publishing owner steps](file-formats.md#publishing-owner-steps).

1. It fetches `origin` and cuts the branch `owner-step/<change>-<step>` from the tip
   of the default branch that `origin/HEAD` names, never from your current branch.
   `<step>` is `intent` for `approve`, and `accept` or `verdict`. When the
   name is taken, `-2`, `-3` … is added.
2. It commits on that branch only what the step recorded (and, for a change new to
   the default branch, the files you approved; see below), laid onto the default
   branch's version of each file it writes: the approval or acceptance entry is added to
   that `change.yaml`, numbered after its last entry; the verdict line is appended to
   that ledger; files the step creates, such as `reviews/<nn>/`, are added. An
   `override` is not a record: the file it wrote, `change.yaml` too, is committed
   exactly as written, and only when the default branch's file is the one you were
   shown (see below). The subject
   is `change: approve <change>`, `change: accept <change>` or
   `change: verdict <change>`. The commit is built in a separate index:
   your branch, `HEAD`, index and every other file, staged or not, stay as they were.
   Nothing is stashed or reset.
3. It pushes the branch, opens a pull request against the default branch with the
   label `owner-step`, and prints its link. It never merges it.
4. It puts the files the step wrote in your checkout back as they were before the
   step, and removes the files it created, so that pulling the default branch after
   the merge does not trip over the same edit. A file changed since the step wrote it
   is left as it is and named, with the `cp` command that puts it back. Until the
   merge, the decision is in the pull request, not in your checkout.

```text
shift-handover intent: approved by A. Reviewer at 2026-12-07T12:00:00.000Z
Written: ivk/changes/shift-handover/change.yaml
Committed 3f2a9c1d0b7e on the branch owner-step/shift-handover-intent, cut from origin/main.
Pushed owner-step/shift-handover-intent to origin.
Opened the pull request https://github.com/acme/app/pull/42 (label owner-step). Merging it is yours.
Your checkout is as it was before the step: the record arrives with the merge of the pull request.
```

**A change that is new to the default branch.** When no file of an intent-driven
change's folder is on the default branch yet, `approve` (with `--all` too; a run with
several named changes stops before it asks and names the change) publishes
the change together with your approval, so a drafted change no longer needs a pull
request of its own before it can be approved. The commit adds the change's
`change.yaml`, with the approval, and the `intent.md` or `delta.md` of each capability
under its `intents/`, exactly as the prompt showed them; the approval covers them by
hash. Nothing else from the folder is published: a `specs/` file, a `design.md`, or any
other file, under `intents/` too, stays in your checkout and is named. The branch, the subject and the label are those of any approval, and the
pull request's body says that it opens the change as well as approving it. Once the
pull request is open, the published files are removed from your checkout where git
does not track them, so that pulling the merge does not stop on untracked files: they
arrive with the merge. A published file you edited after the step is left as it is and
named with the `rm` command to run before pulling. The prompt,
its choices and what is recorded are the same as for any approval. A change that is
partly on the default branch, such as its `change.yaml` without its intent, is not
treated this way: it is not published (see below). With `--no-pr` the printed commands
name the same files:

```text
shift-handover intent: approved by A. Reviewer at 2026-12-07T12:00:00.000Z
Written: ivk/changes/shift-handover/change.yaml
Not published, as the approval does not cover them; they stay in your checkout: ivk/changes/shift-handover/design.md
Not published: --no-pr was given.
The decision already counts in this project folder: the agent can start here. To commit it:
  git add -- ivk/changes/shift-handover/change.yaml ivk/changes/shift-handover/intents/handover/intent.md
  git commit -m 'change: approve shift-handover' -- ivk/changes/shift-handover/change.yaml ivk/changes/shift-handover/intents/handover/intent.md
For a pull request on GitHub instead:
  git switch -c owner-step/shift-handover-intent origin/main
  git add -- ivk/changes/shift-handover/change.yaml ivk/changes/shift-handover/intents/handover/intent.md
  git commit -m 'change: approve shift-handover' -m 'This pull request also opens the change `shift-handover`, new to the default branch: it adds its `change.yaml` and the intent files under `intents/`, as the owner approved them.

The owner'\''s approval of the intent of `shift-handover`.

Recorded by `ivk approve shift-handover` from a person'\''s answers at an interactive terminal, and published by it. This pull request holds only the files that step wrote and the files it approved. Merging it is the owner'\''s.' -- ivk/changes/shift-handover/change.yaml ivk/changes/shift-handover/intents/handover/intent.md
  git push -u origin owner-step/shift-handover-intent
  gh pr create --base main --head owner-step/shift-handover-intent --title 'change: approve shift-handover' --body 'This pull request also opens the change `shift-handover`, new to the default branch: it adds its `change.yaml` and the intent files under `intents/`, as the owner approved them.

The owner'\''s approval of the intent of `shift-handover`.

Recorded by `ivk approve shift-handover` from a person'\''s answers at an interactive terminal, and published by it. This pull request holds only the files that step wrote and the files it approved. Merging it is the owner'\''s.' --label owner-step
```

It refuses, before asking anything and recording nothing (exit `1`), while an open
pull request labelled `owner-step` changes a file the step would write, the change's
`change.yaml` or, for `verdict`, the ledger: it names that pull request and says to
merge it first and run the step again. Two such pull requests would otherwise number
their entries the same.

**A computer that cannot publish.** With a remote `origin`, `approve` (with `--all`
too), `accept`, `verdict` and `override` check before they show or ask anything that
git has an identity to commit with (`git var GIT_AUTHOR_IDENT` and
`GIT_COMMITTER_IDENT` succeed) and that `gh` is installed and logged in. When one is
missing the step asks nothing, records nothing and exits `1`, naming each missing thing
with what fixes it, and the ways to record without publishing:

```text
Cannot publish this step on GitHub from here, so nothing was asked or recorded:
  - git has no user.email: git config --global user.email "you@example.com"
  - gh is not logged in: gh auth login
To record it without publishing: run the step again with --no-pr, or set publish.via in ivk/config.yaml to none or command.
```

Without a terminal the step exits `2` first, as before, and checks nothing. A project
on another host sets `publish.via` once (see
[Publishing owner steps](file-formats.md#publishing-owner-steps)); `--no-pr` records one
step and prints the commands. Without `origin`, with `--no-pr` and with `publish.via`
`none` or `command` nothing is checked.

It publishes nothing, leaves the written files as written, says why and prints the
`git switch`, `git add`, `git commit`, `git push` and `gh pr create … --label
owner-step` commands with the branch, files, subject and label filled in, when what
follows holds. In the first two cases it says first that the decision already counts in
the project folder, so the agent can start there, and prints the two commands that commit
it on your current branch (`git add` and `git commit`, with the subject only), before the
commands for a pull request, under `For a pull request on GitHub instead:`. Those
commands are for when:

- `--no-pr` is given, or `publish.via` in `config.yaml` is `none`, for a project that
  does not want pull requests;
- git has no remote `origin`;
- a file the decision was made on is not the same on the default branch (the intent,
  and for `accept` the spec, `fidelity.md` and `verify.yaml`; and the canonical `ivk/intents/<cap>/`
  of every capability the change touches, whose text the approval or acceptance is
  bound to), or a file the step creates already
  exists there: an approval of text that is not on the default branch would not be
  current there. A change partly on the default branch is such a case: its missing
  intent file is named. For `approve --all` one such file stops the whole run's pull
  request; for `approve` with [several named changes](commands/approve.md#ivk-approve-change-change---no-pr)
  it also takes every approval of the run back, and the step exits `1`;
- for `override`, the file it wrote is not the same on the default branch as the one
  the diff was shown against.

**The label.** Before it opens the pull request, the step asks `gh label list` whether the
repository has the label `owner-step`, and creates it with `gh label create owner-step`
when it has not: `gh pr create` refuses a label the repository lacks. When it cannot
create it, as without the right to, it opens nothing and prints that command, then the
`gh pr create` command. Only a step a person answered does this; the hook refuses an
agent's command that creates the label.

**What comes next.** `approve` says before it asks what follows on this route: a pull
request to merge and pull, the folder where the decision already counts, or the
`publish.command` that publishes it. After it opened a pull request it ends with
`Next: merge <url>, then git pull. Then the agent can start.`

When the commit would change nothing on the default branch, as when what the step
wrote is already there, it makes no branch, pushes nothing, opens no pull request and
leaves the written files as they are in your checkout:
`Nothing published: the commit would change nothing on origin/main.` No owner step
opens an empty pull request.

The printed `git commit` names its files after `--`, so running the commands as
printed commits those files and nothing else, whatever else is staged in your
checkout; a file you had staged stays staged.

Outside a git repository it only names the files it wrote.

**A publish that fails.** When a git command fails after you answered and before the
branch is on `origin` (the fetch, `origin/HEAD` naming no default branch, building the
commit, creating the branch, or a push the remote refuses), the step takes the record
back: it removes the branch it made here, puts each file it wrote back as it was, says
what failed and that nothing was recorded, and exits `1`. A file that changed after the
step wrote it is left as it is: then the step says instead that the decision is still in
that file and is not published, and prints the `cp` command that takes it back. Run it again once that
is fixed (`git remote set-head origin --auto` sets `origin/HEAD`). Once the branch is
pushed, a label that cannot be created or a `gh pr create` that fails leaves the
decision recorded: the step says that it is recorded only in this checkout until the
pull request is merged, prints the commands that remain, and exits `0`. Otherwise the
exit code is the decision's: a decision that was recorded exits `0`.

**The only code owner.** Where the default branch requires a review from a code owner
and you are the only code owner, GitHub does not let you approve your own `owner-step`
pull request, since nobody approves their own pull request. That is expected: the
decision in it is already yours. Merge it as an administrator, with
`gh pr merge --admin <number>` or the bypass box in the merge button, or let your
role bypass the rule in the branch protection or ruleset.

Publishing happens only at the end of a run in which a person answered at an
interactive terminal; no command or option publishes on its own. Git and `gh` are
programs Intent Verification Kit runs when they are there, not dependencies.
