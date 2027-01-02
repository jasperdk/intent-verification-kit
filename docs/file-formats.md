# File formats

Each format here has a JSON Schema in the package: see [library.md](library.md#file-formats).

## Project layout

Read `ivk/changes/<change>/` to see work in progress. Read
`ivk/intents/<capability>/` to see the published intent and spec.
When the agent archives a change, the CLI updates the published files, moves
the change folder into the archive and appends a line to the ledger.

```
ivk/
  config.yaml                       project settings
  README.md                         the project overview, written only by ivk (see The project README)
  templates/<artefact>.md           optional: the project's own template for intent, delta, spec, design or tasks
  instructions/<artefact>.md        optional: the project's own rules, printed after the built-in ones
  ledger.jsonl                      one line per archived change and per verdict; append-only
  intents/
    <capability>/intent.md          the source of truth: what a person asked for
    <capability>/spec.md            what the agent derived from it; replaced at archive
    <capability>/capability.yaml    the risk the capability is stored at
    <capability>/items.yaml         optional: the ids and states of its items, written by archive once needed
  contexts/                         optional: capabilities grouped by area (see contexts.md)
    <context>/context.md            the context's purpose, language and paths
    <context>/intents/<capability>/ a capability in the context: intent.md, spec.md, capability.yaml
    <context>/decisions/<slug>.md   a decision record of the context (see decisions.md)
  decisions/<slug>.md               a decision record of the project, written by archive (see decisions.md)
  changes/
    <change>/
      change.yaml                   ID, risk, flow, implementer, corrects, approvals, acceptances (key reviews:)
      intents/<capability>/intent.md   the intent as this change wants it, or
      intents/<capability>/delta.md    what changes in an existing capability's intent
      specs/<capability>/spec.md       the spec as this change wants it, or
      specs/<capability>/delta.md      what changes in an existing capability's spec
      contexts/<context>/context.md    optional: a context file this change creates or replaces; approved
      design.md                     optional: how the change will be built, and its decisions; not approved
      tasks.md                      optional: the tasks of a change that is split; not approved
      progress.md                   optional: which of those tasks are done; not approved
      issues.yaml                   optional: per-task issue data; not approved
      verify.yaml                   every verify run, written by verify and archive
      loop.yaml                     the rounds, stops and blocks of the change's loop
      fidelity.md                   the report written by the last verify run
      queued.yaml                   the queue record, written by archive --queue
      refused.yaml                  why the archive job refused the queued change
      reviews/01/, 02/, ...         what was shown, per acceptance (high risk), and
                                    files.txt: the path and hash of each accepted file
    archive/YYYY-MM-DD-<change>/    finished changes, moved here whole
```

A **change folder** is a plain folder directly under `ivk/changes/`, other than `archive`, with a
`change.yaml`. An entry there that is a link is no change folder, wherever it leads: `status`,
`verify`, `validate`, the request check and the guard read one list of open changes, which leaves
it out; a command that names it (`status`, `gate`, `verify`, `loop`, `block`, `archive`) exits `2`,
saying the change folder is a link and to put the folder itself there; and `validate` reports it
as the error `change-folder-link`. The guard fails a pull request that makes the project folder,
or anything in it, a link ([guard](commands/guard.md)).

A **capability** is one thing the system can do, named by its folder path under
`intents/`. Nested folders such as `billing/invoices` are allowed. No segment of a
capability path may be `intent.md`, `delta.md`, `spec.md` or `capability.yaml`, in
any case (`Intent.md` too), the files Intent Verification Kit reads or writes in a capability
folder: `new` refuses such a path, `validate` reports it as
`reserved-capability-name` and `archive` refuses a change that touches one. A project
that already has such a capability must rename it. A capability may also live in a
**context**, `ivk/contexts/<context>/intents/<capability>/`; it keeps its name there, and
a name exists once in a project ([contexts.md](contexts.md)). A **rule set** is a canonical
intent and spec of constraints only, at `ivk/rules/` for the project and
`ivk/contexts/<context>/rules/` for a context; `rules` and `rules/…` are reserved for
them ([rules.md](rules.md)). A **change** is a folder under
`changes/` that is not in `archive/`.

`config.yaml`:

```yaml
version: 1
project: my-app            # a label for people; not read
default_risk: standard    # low, standard or high; standard when omitted
verify:
  timeout_seconds: 600    # time limit per check command for verify and archive; 600 when omitted
  test_runners: []        # test runners besides Vitest whose checks are test selections; none when omitted
  test_paths:             # the test side of a replay: globs of the files that are tests; none when omitted
    - "tests/**"
  replay_setup: 'ln -s "$IVK_CHECKOUT/node_modules" node_modules'   # run in each temporary checkout of a replay first
  replay_required: false  # true: archive asks for a passing replay; false when omitted
loop:
  max_rounds: 3           # the round budget `new` gives a change; 3 when omitted
  no_progress_rounds: 3   # rounds with the same failing checks before the loop stops; 3 when omitted
force_high:               # zones: paths only a change at high risk may touch; none when omitted
  - "src/auth/**"
require_intent: false     # true: every file outside ivk/ needs a change with an approved intent; false when omitted
intent_exempt:            # paths the coverage rule leaves out; none when omitted
  - "docs/**"
owners: [your-login]      # GitHub logins whose label owner-step the guard counts; anyone's when omitted
approvers: ["your-approver[bot]"]   # app accounts whose review answers a step handed to an approver; none when omitted
approve_by_review: false  # true: an owner's approving review that names a change approves its intent; false when omitted
owner_file_review: false  # true: an owner's approving review at the head lets a change of the archive job's script through the guard; false when omitted
risk:                     # the risk policy per class; today's rules when omitted
  high:
    sections: [Intent, Domain Context, Outcomes, Constraints, Out of Scope, Ethical Considerations, Security]
    acceptance: when-unchecked   # never, when-unchecked or always
    intent: person               # person (ivk approve), approver or policy; read from the default branch
    accept_by: person            # person (ivk accept) or approver: who answers an acceptance that is asked
    request: required            # only for a change that names an owner's request; needs owners; off when omitted
on:                       # event commands: shell commands run after a step; none when omitted
  verified: ./scripts/notify-chat.sh
  archived:
    - ./scripts/notify-chat.sh
    - ./scripts/move-ticket.sh
publish:                  # how an owner step publishes its record; github when omitted
  via: command            # github, none or command
  command: node scripts/publish-gitlab.mjs
```

`capability.yaml` holds one key, `risk`, and is written by `archive`. Do not edit
`intents/`, `ledger.jsonl` or `changes/archive/` by hand.

### Config keys

Every key `config.yaml` may hold. A key under `verify:` or `loop:` is written here as a
dotted path.

| Key | What it does | Default | Accepted values | Read by |
|---|---|---|---|---|
| `version` | The config format | `1` | `1` | nobody; `validate` warns about another value |
| `project` | A label for people | none | any text | nobody |
| `default_risk` | The risk of a change or canonical capability that declares none, and the class `ivk new` writes without `--risk`, which it reads [from the default branch](commands/new.md#the-default-class) | `standard` | `low`, `standard`, `high` | `new`, `validate`, `status`, `verify`, `archive` and every command that loads a change |
| `verify.timeout_seconds` | The time limit per check command; `verify: <seconds>` is a short form | `600` | a number above zero | `verify`, `archive` |
| `verify.test_runners` | [Test runners](commands/verify.md#other-test-runners) besides Vitest whose checks are test selections | none | a list of runner settings | `verify`, `archive` |
| `verify.test_paths` | The test side of a [replay](commands/verify.md#replay-a-red-run---replay): every other file comes from the red commit | none | a list of path patterns | `verify --replay`, `gate`, `status`, `archive` |
| `verify.replay_setup` | The command a replay runs in each temporary checkout before its checks, with the path of the starting checkout in `IVK_CHECKOUT` | none | a command | `verify --replay` |
| `verify.replay_required` | Whether `archive` asks for a [passing replay](commands/verify.md#replay-a-red-run---replay) of every red and of the test files, intent and spec as they are; asks nothing without `verify.test_paths`, outside a git repository, or of a change with no red to replay | `false` | `true`, `false` | `gate`, `status`, `loop`, `archive` |
| `loop.max_rounds` | The round budget `new` gives a change | `3` | a whole number above zero | `new` |
| `loop.no_progress_rounds` | Rounds in a row with the same failing checks before the loop stops | `3` | a whole number above zero | `loop`, `status` |
| `force_high` | The [zones](workflow.md#zones-the-autonomy-boundary): paths only a change at high risk may touch | no zones | a list of path patterns | `guard`, `validate` |
| `require_intent` | The [coverage rule](workflow.md#coverage-no-work-without-an-intent): every file outside `ivk/` and the exempt paths needs a change with an open intent gate, at any risk | `false` | `true`, `false` | `guard`, `validate`, the hooks |
| `intent_exempt` | The paths the [coverage rule](workflow.md#coverage-no-work-without-an-intent) leaves out | none | a list of path patterns | `guard`, `validate`, the hooks |
| `owners` | The owners' GitHub logins: where the base branch names them, the guard counts the label `owner-step` only when GitHub says a named owner opened the pull request, added the label and made every push after it ([Owners](commands/guard.md#owners-who-may-make-an-owner-step)); `hooks install` then gives the guard workflow read access to pull requests | none: the label counts as before | a list of GitHub logins; an empty list names no one, as does a key with no value, which `validate` warns about | `guard`, `validate`, `hooks install` |
| `approvers` | The approvers' GitHub logins, with or without the ending `[bot]`: the app accounts whose pull request review answers a step the risk policy hands to an approver (`risk.<class>.intent: approver`, `risk.<class>.accept_by: approver`). An approver is matched by the account id GitHub gives for the login, must be an app's account, and counts only while it has done nothing else in the repository ([An approver's reviews](ci.md#an-approvers-reviews)). Read from the default branch. A login also under `owners` is an error (`approver-is-owner`) and counts as no approver. The guard reports a pull request that changes the names; only a named owner's label covers it | none | a list of GitHub logins | `gate`, `status`, `validate`, `guard`, the review-approval job, the tool-call hook |
| `approve_by_review` | The [review route](ci.md#the-review-approval-job): an approving review by a login in `owners`, whose first line is `Approve intent: <change-id>`, of a pull request that adds or changes that change's `intents/`, records the intent approval on the default branch after the merge. An approval by review proves that a login named in `owners` gave it at that commit; it also covers the change's `change.yaml` and `contexts/` the diff may not show. Where agents act through an owner's account it proves no more than the label `owner-step`, and only the tool-call hook stands in the way; give agents their own GitHub identity before turning it on. Read from the default branch before the merge; changing it is a guard finding only the owner's label covers | `false` | `true`, `false` | the review-approval job, `validate`, `guard` |
| `owner_file_review` | The [route for the archive job's script](ci.md#the-archive-job): an owner's approving review of the pull request at its head commit lets a change of `scripts/archive-job.mjs` through the guard, where a worker login opened the pull request and made every push, nothing else changes, and the default branch requires a branch to be up to date. `.github/workflows/archive.yml` is never on the route. It proves nothing where an agent acts through an owner's account. Read from the base branch; with it on, `ivk hooks install` adds the guard workflow's job `rejudge`; changing it is a guard finding only the owner's label covers | `false` | `true`, `false` | `guard`, `hooks install`, `validate` |
| `risk` | The [risk policy](workflow.md#the-risk-policy): per class `low`, `standard`, `high`, the required intent `sections`, the `acceptance` rule, who opens the `intent` gate ([person steps](workflow.md#person-steps-and-a-lights-off-project)) and whether an opener other than a person needs an owner's request (`risk.<class>.request`, [only work an owner asked for](workflow.md#only-work-an-owner-asked-for)) | today's rules | a map of classes, each with `sections` (a list of names), `acceptance` (`never`, `when-unchecked`, `always`), `intent` (`person`, `approver`, `policy`; `intent: approver` needs `owners` and `approvers`), `accept_by` (`person`, `approver`, which needs both too) and `request` (`required`, which needs `owners`) | `validate`, `new`, `show`, `approve`, `status`, `gate`, `accept`, `archive`, `guard` |
| `on.approved` | [Event commands](#event-commands) run after `approve` records an approval, once per change | none | a command or a list of commands | `approve`, `guard` |
| `on.verified` | Event commands run after `verify <change>` records a passing run | none | a command or a list of commands | `verify` |
| `on.blocked` | Event commands run after `block` records a block | none | a command or a list of commands | `block` |
| `on.accepted` | Event commands run after `accept` records an acceptance | none | a command or a list of commands | `accept`, `guard` |
| `on.archived` | Event commands run after `archive` publishes a change | none | a command or a list of commands | `archive` |
| `publish.via` | The route an owner step [publishes](#publishing-owner-steps) by | `github` | `github`, `none`, `command` | `approve`, `accept`, `verdict`, `override`, `guard` |
| `publish.command` | The command of the route `command` | none | a non-empty command | `approve`, `accept`, `verdict`, `override`, `guard` |
| `machine_hooks` | The chosen harnesses whose hooks the machine provides, in the harness's settings outside the project ([Hooks from the machine](hooks.md#hooks-from-the-machine)): no hook file of theirs is written or required in the project | none | a list of chosen harnesses whose adapter reads a machine's settings (`claude-code`); only the owner adds one | `hooks install`, `hooks status`, `validate`, the tool-call hook, `guard` |
| `harnesses` | The [harnesses](hooks.md#choose-the-harnesses) the project's agents run, by adapter name: the hooks, the skill and the notes are written and reported for these only | the adapters' default: `claude-code` | a list of adapter names the package ships; an empty list is no choice | `hooks install`, `hooks status`, `skills install`, `skills status`, `init`, `validate`, the tool-call hook, `guard` |

A command that reads a key refuses a value it does not accept as a broken project file
(exit `2`). A project-wide `validate` checks the whole config first: a key that is not
in the table is the warning `config-unknown-key`, naming the nearest key when one is
spelled close to it (`did you mean "max_rounds"?`); a value a command would refuse is
the error `config-invalid-value`, with that command's message; a `version` other than
`1` is the warning `config-unknown-version`. A key that is designed but not read by
this version would be the warning `config-not-read`; no key is in that state now.
Unknown keys are warnings, not errors, so a config written for a newer version still
works with an older one. There are two exceptions, where `config-unknown-key` is an error:
a key under `on:` that is not one of the five events, which would be a command that never
runs, and a key under `publish:` other than `via` and `command`, because an owner step
would then publish by a route the project did not choose.

### Event commands

The `on:` map names shell commands that run when a step has recorded its result, so a
project can post to its chat, move a ticket or feed a dashboard without polling the
ledger. There is no plugin interface: an event command is a shell command, like a
check. Without an `on:` map nothing runs and every command behaves as it does without
one.

| Event | Fired by | What the payload adds |
|---|---|---|
| `approved` | `approve`, once for each change it recorded an approval for (`approve --all` too) | `steps`: the steps approved; `by`: the name given |
| `verified` | `verify <change>` that records a passing run; not a failing run, a red run or a project-wide `verify` | `run`: `{ "n", "checks", "passed", "failed", "unchecked" }` |
| `blocked` | `block <change> --reason`; not `--lift` | `reason`, and `item` when given |
| `accepted` | `accept` | `answer` (`accept`, `accept-with-gaps`, `fix` or `revise-intent`) and `reason` (`null` when none) |
| `archived` | `archive` that publishes; not `--undo` or an archive of an archived change | `ledger`: the archive line as written to the ledger |

Each event holds one command or a list. The commands run one at a time in the order
listed, from the project root, after the step has written everything it records (and,
for `approve` and `accept`, after it has opened its pull request). Each reads the event
as one line of JSON on stdin:

```json
{"version":1,"event":"blocked","change":"shift-handover","risk":"high","at":"2026-12-09T10:00:00.000Z","reason":"the intent is silent on retries"}
```

`version` is `1`; a later shape gets a new version. `risk` is the change's risk as
`change.yaml` declares it. `at` is the time the step recorded.

An event command informs; it never changes the step. A command that exits other than
`0`, cannot be started or runs out of time is a warning on stderr,
`event <event>: "<command>" exited <code>` (or `timed out after <n>s`,
`was ended by <signal>` or `could not start`), followed by the last 20 lines of its output; the next command still
runs, and the step's own output and exit code stand. A command that exits `0` prints
nothing. A command has the time limit of a check, `verify.timeout_seconds`: past it, the
command and every process it started are stopped. An `on:` map a step cannot use (a
value that is not a command) runs nothing and is one warning; `validate` reports it as
an error with its line. `verify <change> --json` and `archive --json` list the commands
that ran under `events`, each `{ "event", "command", "exitCode", "timedOut" }`
(`exitCode` is `null` for a command stopped, ended by a signal or never started); the
key is there only when `config.yaml` has an `on:` map. `approve`, `accept` and `block` have no `--json`.

**Permissions.** An event command runs as whoever ran the step, with that person's or
agent's environment and permissions, as a check does. Commands under `approved` and
`accepted` run on the owner's machine when the owner approves or accepts. Whatever a
command sends, a block's reason or a change's ID, leaves the project: choose where it
goes.

**The guard.** Because a command under `approved` or `accepted` (an owner event) runs
with the owner's permissions, the [guard](commands/guard.md) reports finding **I** when
a pull request adds or changes such a command, or adds, changes or removes a file such a
command names on the base or the head; only the label `owner-step` waives it. A file is
named when a word of the command is the path of a file in the repository, relative to
the project root; a command that runs `npm` (`npm run <script>`, `npm <script>`) names
`package.json`. Removing or reordering commands is not a finding, and commands under
`verified`, `blocked` and `archived` are not either: those steps are run by the agent,
so a command there gives it nothing it could not run itself. The guard does not follow
what a named file imports or calls: a command under an owner event should be a program
outside the repository or a self-contained file that imports nothing else from it.

### Publishing owner steps

An owner step (`approve`, `accept`, `verdict`, `override`) records
a decision and then publishes what it wrote. `publish.via` names the route:

| `publish.via` | What the step does after it has recorded the decision |
|---|---|
| `github`, or no `publish:` | [Opens a pull request](commands.md#an-owner-step-opens-its-own-pull-request) with `gh`, labelled `owner-step`; prints the commands without git or `origin`; with `origin`, stops before it asks when git has no identity or `gh` is missing or not logged in |
| `none` | Prints those commands and runs none of them |
| `command` | Runs `publish.command` and reports how it ended |

`--no-pr` prints the commands for one run, whatever the setting. A setting a step cannot
use (another `via`, `command` without a `publish.command`, or a key under `publish:` that
is neither, such as `vai`) stops it before it asks anything (exit `2`); `--no-pr` does not read the setting. `validate` reports the same
mistakes with their line. The label `owner-step` and the branch prefix `owner-step/` are
not settings: the guard matches the label by name.

**The payload.** The command runs once per run, through the shell, from the project
root, after every record is written. It reads the step as one line of JSON on stdin:

```json
{"version":1,"step":"approve","changes":["shift-handover"],"files":["ivk/changes/shift-handover/change.yaml"],"subject":"change: approve shift-handover","body":"The owner's approval of the intent of `shift-handover`. …","branch":"owner-step/shift-handover-intent"}
```

| Key | What it holds |
|---|---|
| `version` | `1`; a later shape gets a new version |
| `step` | `approve`, `accept`, `verdict` or `override` |
| `changes` | The changes the step recorded on; several for `approve --all` and for `approve` with several named changes |
| `files` | The files to publish, relative to the project root: those the step wrote and, for a change new to the default branch, its approved intent files |
| `subject`, `body` | The commit subject and body the route `github` would use |
| `branch` | The branch name that route would use, with `-2`, `-3` … added when the checkout knows the name is taken |

The files stay in your checkout as written: the step neither commits, restores nor
removes them, and the command decides what to do with them. The step reads git to tell
whether the change is new and the branch name free, and fetches nothing. It does not wait
for an open owner-step pull request either, nor lay the record onto the default branch's
version of a file: records are numbered as your checkout holds them, so publish one step
before you run the next from an up-to-date checkout.

**The report.** The step prints `Published by "<command>" (exit 0).`, or `Not published:
"<command>" exited <code>` (or `timed out after <n>s`, `was ended by <signal>` or `could not start`), each
followed by the last 20 lines of the command's output. The command has the time limit of
a check, `verify.timeout_seconds`. Whatever it does, the decision stays recorded in the
written files and the step's exit code is the decision's. A failed command is not run
again: publish the files by hand.

**Permissions.** A publish command runs with the owner's permissions and environment, on
the owner's machine, at the moment the owner decides. It runs only at the end of a run in
which a person answered at an interactive terminal; no command or option runs it alone.

**The guard.** The [guard](commands/guard.md) reports finding **J** when a pull request
adds, changes or removes `publish.via` or `publish.command`, or a file the command of the
base or the head names, by the rule of [event commands](#event-commands): a word of the
command that is the path of a file, or `package.json` for an `npm` script. Only the label
`owner-step` waives it. The guard does not follow what a named file imports or calls, so
keep a publish command self-contained. A `command` that opens a pull request on GitHub
adds the label `owner-step` itself (`gh pr create --label owner-step`); without it the
guard reports the owner's own records in that pull request.

**Recipe: a GitLab merge request.** With `publish.command: node scripts/publish-gitlab.mjs`
and [`glab`](https://gitlab.com/gitlab-org/cli) logged in, this script commits the files on
a branch cut from `main`, pushes it and opens the merge request. Your branch is checked out
again at the end; the record arrives with the merge:

```js
// scripts/publish-gitlab.mjs: imports nothing from the repository, so the guard sees all of it.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { files, subject, body, branch } = JSON.parse(readFileSync(0, 'utf8'));
const run = (program, ...args) => execFileSync(program, args, { stdio: ['ignore', 'inherit', 'inherit'] });

run('git', 'fetch', '--quiet', 'origin');
run('git', 'switch', '--quiet', '--no-track', '-c', branch, 'origin/main');
run('git', 'add', '--', ...files);
run('git', 'commit', '--quiet', '-m', subject, '-m', body, '--', ...files);
run('git', 'push', '--quiet', 'origin', branch);
run('glab', 'mr', 'create', '--source-branch', branch, '--target-branch', 'main', '--title', subject, '--description', body, '--yes');
run('git', 'switch', '--quiet', '-');
```

It stops at the first command that fails, which the step then reports, and may leave you
on the new branch. The guard workflow Intent Verification Kit installs is for GitHub Actions only.

## `items.yaml`

The ids and states of a capability's items
([intents-and-specs.md](intents-and-specs.md#ids-and-states)); decision records have none,
their ids follow the ledger. Only `ivk archive` writes
it; the hooks and the guard protect it as they protect a canonical spec. A capability
without one takes its ids from the order of its items. One entry per item ever published:

```yaml
- id: O1
  kind: outcome
  name: The next shift knows what is left
  state: superseded
  ended_by: handover-reasons
  successor: O3
  text: Someone coming on shift sees what still has to be done.
- id: O3
  kind: outcome
  name: The next shift sees what is left, and why
  state: active
  since: handover-reasons
```

| Key | Meaning |
|---|---|
| `id` | `O<n>`, `C<n>` or `R<n>`; never given again |
| `kind` | `outcome`, `constraint` or `criterion` |
| `name` | the item's name now, or when it ended |
| `state` | `active`, `superseded` or `removed`; `proposed` is never stored |
| `since` | the change that published it; absent for an id the order gave |
| `ended_by` | the change that superseded or removed it |
| `successor` | the id of the item that superseded it |
| `text` | its last text, for an ended outcome, constraint or criterion |

An entry that has ended never changes again. `Supersedes:` and `Id:` lines of a delta
name these ids; `items.supersede` and `items.remove` in `change.yaml` name them in full.

## The project README

`ivk/README.md` is an overview of the project for a newcomer and for an agent starting a
change. It is written only by Intent Verification Kit, from the canonical files, and holds no
text of its own: it is never a source, and no command takes anything from it but its format
line. Each line links to the file it comes from; the linked files are what counts.

It holds, in this order:

- **Purpose**: the `## Intent` section of the project rule set, `ivk/rules/intent.md`, as
  written. The owner approves it as any rule set is approved. A project without a project rule
  set gets a sentence that says where the purpose is written.
- **Rules**: for each [rule set](rules.md), each rule's name and the first sentence of its text.
- **Capabilities**: each [context](contexts.md) with the first sentence of its purpose and its
  capabilities, then the capabilities of the flat layout under "Not in a context". A
  capability's line is the first sentence of the `## Intent` section of its intent.
- **Decisions**: each current [decision record](decisions.md): its name, where it applies and
  the first sentence of what was chosen. A superseded or removed one is not listed.

A first sentence ends at the first `.`, `!` or `?` followed by a space, outside code; one over
200 characters is cut at a word and ends in `…`. The text depends only on the canonical files:
no date, no open change and nothing of the machine, so every checkout writes the same bytes.

**Who writes it.** `ivk init` creates it and rewrites it when it is stale; `ivk archive` and
`ivk archive --undo` rewrite it from the canonical files they leave. Nobody edits it by hand:
the hooks refuse an edit, and the guard fails a pull request that changes it to anything other
than what the base branch's `ivk` writes from the pull request's canonical files. A README
without the format line was not written by ivk, and `init` and `archive` leave it as it is.

**The format line.** Its first line names its format:

```
<!-- ivk:readme format 1: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->
```

A version of `ivk` that writes the README differently has a higher format. `archive` rewrites
only a README in its own format and leaves one of another format as it is, saying so: the guard
runs the base branch's `ivk`, which could not write the new format, so a change to the format,
or an upgrade of `ivk`, archives with the README left as it was. Once it is merged, `ivk status`
tells the agent of the next change to run `ivk init` and commit the README in its pull request,
and `ivk validate` warns `readme-format-old` until then.

**Merges.** Every archive rewrites the README, so two archives conflict on it. With this line in
`.gitattributes`, which `init` prints when it is missing, a merge leaves a stale README rather
than conflict markers, and `ivk archive <change>`, run again after the merge, rewrites it:

```
ivk/README.md merge=union
```

`ivk validate` warns `readme-missing`, `readme-stale` or `readme-format-old` when the README is
not what the tool writes; these are warnings and never fail it.

## Line endings

An approval is a hash of file content, byte for byte. If git rewrites line endings on
checkout (`core.autocrlf` on Windows), every approval reads `stale` there. Keep the
project's files the same on every platform with a line in `.gitattributes`:
`ivk/** text eol=lf`.

## `change.yaml`

`change.yaml` is written by `ivk new` and by the CLI after that:

```yaml
id: shift-handover            # must equal the folder name
risk: standard
flow: 2                       # always 2: written by new
loop:
  max_rounds: 3               # optional: how many rounds the change's loop gets
red: required                 # written by new: red before green binds the change
implementer: agent:claude     # "human" or "agent:<name>", never a person's name
created: 2026-12-01
corrects: [shift-handover-old] # optional: archived changes this change corrects
capabilities: [reports]       # optional: capabilities touched beyond intents/ and specs/
place:                        # optional: where capabilities live after the archive (approved with it)
  invoices: billing           #   a context name, or null for the flat layout; see contexts.md
decisions:                    # optional: decisions this change reverses (approved with it); see decisions.md
  supersede: [Parse YAML by hand] #   current decisions a decision of design.md supersedes
  remove: [Keep a changelog]    #   current decisions it removes without a successor
items:                        # optional: outcomes and constraints this change ends (approved with it); see intents-and-specs.md
  supersede: [reports#O1]     #   active items a MODIFIED item with "Supersedes: O1" replaces
  remove: [reports#C2]        #   active items a REMOVED item takes out
request: 12                   # optional: the issue number of the owner's request, where risk.<class>.request is required
risk_statements:              # optional: stored risks this change sets (approved with it)
  - capability: reports
    from: high
    to: standard
    reason: "Text only; the tests check every page."
performers:                   # optional; who did each step
  intent: human
  spec: agent:claude
  implement: agent:claude
approvals: []                 # written by `ivk approve`
reviews: []                   # acceptances, written by `ivk accept`
policy:                       # written by `ivk verify`: the gates the risk policy opened instead of a person
  - { step: intent, key: risk.standard.intent, value: policy, commit: 3f2a9c… }
approver:                     # written by the review-approval job on the default branch: an approver's answers
  - step: intent              # intent or accept; at most one entry per step
    answer: approved          # approved or refused
    login: your-approver[bot] # the approver's login as GitHub gives it
    account_id: 9001          # the id GitHub gives the account
    digest: 5b1e…             # what the answer was given on
    review: { id: 501, url: "https://github.com/…/pull/7#pullrequestreview-501", commit: 3f2a9c… }
    at: 2026-12-20T11:00:00Z  # when the review was given, as GitHub says
    reason: null              # null for a yes; the review's text for a refusal
```

- `request` names the issue an owner marked as the request for this change (risk-policy-origin):
  a whole number above zero, such as `request: 12`. It counts only where `risk.<class>.request` is
  `required` at the change's class, and there the policy opens the `intent` gate only for a change
  that names one no other change names ([Only work an owner asked for](workflow.md#only-work-an-owner-asked-for)).
  It is not approved by hash. `validate` reports a value that is no issue number (`request-invalid`)
  and two changes naming one request (`request-twice`).
- `policy` is written only by `ivk verify`: a list of records with exactly `step`
  (`intent` or `accept`), `key` (`risk.<class>.intent` or `risk.<class>.acceptance`),
  `value` and `commit` (the default branch's full commit hash, or `null` where no default
  branch was read), and nothing else, no name; an `intent` record also holds `request`, the
  issue number, where `risk.<class>.request` was required. A step has at most one record.
  `validate` reports any other shape, a step recorded twice included (`policy-record-invalid`),
  and so does the guard's rule S.
- `approver:` is written only by the [review-approval job](ci.md#an-approvers-reviews), on the default branch, from the
  review GitHub shows: a list of records with exactly `step`, `answer`, `login`, `account_id`, `digest`,
  `review` (`id`, `url`, `commit`), `at` and `reason`, and nothing else. A step has at most one record, and not one
  under `policy:` as well. A record with `answer: approved` opens its step where the default branch hands the step to an
  approver (`intent: approver` at the change's class for the intent, `accept_by` for an acceptance that is asked), holds
  the same record, still names the login under `approvers`, and the digest is the one the files give now: for the intent
  the approval digest `ivk approve` would record, for an acceptance the digest of the accepted state and its verify run.
  A record with `answer: refused` closes the step until a person answers with `ivk approve` or `ivk accept`. The approver
  gives its answer as a pull request review whose first line is `Approve intent: <change-id>` or
  `Accept change: <change-id>`; a review that asks for changes refuses (`Refuse intent: <change-id>` or
  `Refuse acceptance: <change-id>` names the step, and without such a line it refuses the intents the pull request
  shows). No command and no pull request writes a record: `validate` reports any other shape
  (`approver-record-invalid`), the guard fails a pull request that adds, changes or removes one, with the label as
  without, and the tool-call hook refuses the edit. An approver record proves which account reviewed, at which commit and on which text, and that the account did nothing else in the repository: it opened no pull request, pushed to no branch and authored no commit GitHub attributes to it. It does not prove who holds the approver's credentials, nor that the approver judged at all, nor that it treated the intent text the builder wrote as data and not as instructions. Its approving review may count toward the hosting service's required reviews, so give the approver a role whose reviews do not. An ask that never reached a pull request is not seen by it. Where builders push as an owner's account, the record does not prove who named the approver or turned the setting on. Any person-approved change a pull request builds covers a protected path or a zone for the whole pull request, not only for its own files. Keep the approver's credentials where no event a builder controls reaches them: in the service that runs the approver, never as a secret a workflow of the repository can read.
- A change ID starts with a letter or digit and may contain letters, digits, `.`, `_`
  and `-`. `archive` is not allowed as an ID.
- `implementer` and each performer is exactly `human` or `agent:<name>`: nothing
  before or after it, and no space or line break in the name. People are never named
  here or in the ledger; approvals and acceptances record a name, because accountability
  is their purpose.
- `loop.max_rounds` is the round budget of the change's loop: a whole number above
  zero. A change without the key has no budget. Any other value, or a `loop:` that is
  not a map, is a broken project file (exit `2`). The key is approved with the intent, and
  [`ivk loop`](commands/loop.md) counts the rounds against it.
- `red: required` binds a change to [red before green](intents-and-specs.md#red-before-green).
  `new` writes it into every change it creates; without the key the change is unbound. Any other value is a `validate`
  error (`red-unknown`) on `change.yaml`.
- `flow` must be `2`. An open change where it is missing or `1` belongs to the
  [earlier workflow](earlier-workflow.md), which is removed: every command refuses it. It
  stays in the file because it tells the two kinds of change apart in the archive.
- An `approvals:` entry of a change with a `delta.md` records, beside `seq`, `step`, `by`,
  `at`, `digest` and `base`, its `bound` hashes of each canonical item the delta names and
  `bound_ids`, the id each of those outcomes and constraints had then (by the same key, such
  as `'handover: Outcome "The note lists open tasks"': O2`; `{}` when none had an id, as for an
  item the change only adds), so that a later supersede of
  that id closes the `intent` gate ([workflow](workflow.md#changes-and-gates)).
- An `approvals:` entry the [review-approval job](ci.md#the-review-approval-job) recorded
  holds every key `ivk approve` writes, with `by` the owner's GitHub login and `at` the time
  of the review, and adds `via: review`, `review_id` (GitHub's id of the review),
  `review_url` and `reviewed_commit` (the commit the review was given at). No hash reads
  them; `status` and `gate` show the approval as `approved by <login> by review <link>`.
- `corrects` must be a list of change IDs, `capabilities` a list of capability paths,
  and every `reviews:` entry a complete acceptance record (`seq`, `n`, `by`, `at`,
  `decision`, `intent`, `spec`, and optionally `reason`, `run`, a positive whole
  number, `state`, a hash, `files`, `verified`, `changed` or `unknown`, and `bound`, what
  the acceptance was made on: hashes of the change's own files (`own`), of each canonical item
  they name, such as `'handover: Criterion "The note lists open tasks"'` (`null` when there was
  none), and of each unchecked row, `'unchecked: handover: Constraint "Read only"'`); `decision` is an answer, `accept`, `accept-with-gaps`, `fix` or
  `revise-intent`, or one of the earlier words `accept-deviation`, `correct` and
  `reopen`, read as before. Anything else is a broken project file: every command that reads the change
  exits `2`.
- `risk_statements` is a list of [risk statements](workflow.md#lowering-a-stored-risk),
  each with `capability` (a capability with a canonical intent), `from` (its stored risk
  now), `to` (`low`, `standard` or `high`, no higher than `from`) and a `reason` that is
  not empty, one per capability. `archive` stores each named capability at `to`. The
  approval covers the list; without it, or with an empty list, a change hashes as before.
  `validate` reports a malformed list or entry (`risk-statement-invalid`) and a `to`
  above `from` (`risk-statement-raises`) as errors, and a `from` that is no longer the
  stored risk (`risk-statement-moved`) or a capability with no canonical intent
  (`risk-statement-unknown`) as warnings, because another change's archive can cause them.
  A change may hold only risk statements.
- A change may hold only `specs/` and no `intents/`: the agent derives the spec again
  from an unchanged intent, for instance to correct an assumption. It still takes one
  approval, which covers `change.yaml`, and its `change.yaml` lists the capabilities it
  touches under `capabilities:`.

## The fidelity report and `verify.yaml`

Open `ivk/changes/<change>/fidelity.md` to see what supports each
outcome. In the handover example, you can trace one row back to a test.

```text
Outcome     The next shift knows what is left.
  └─ Criterion  The note lists open tasks.
       └─ Scenario  One task is open and one is done.
            └─ Check  Run the “open tasks” test in handover.test.js.
```

If the check fails, follow its output under **Failures**. If it passes and the
note still leaves out something important, look at the scenario and the
assumptions. Here the agent assumed it could leave off cancelled tasks.

Each verification run rewrites the report, including when `archive` runs the
checks itself. The same change keeps its run history in `verify.yaml`.

```markdown
# Fidelity: shift-handover

Verified: run 2 at 2026-12-04T09:50:08.902Z, 2 of 2 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| shift-handover | outcome | The next shift knows what is left | The note lists open tasks | passed | yes |  |  |
| shift-handover | criterion | The note lists open tasks | One task open, one done | passed | yes |  |  |
| shift-handover | scenario | One task open, one done | `node --test --test-name-pattern="open tasks" handover.test.js` | passed | yes | new | run 1 |
| shift-handover | constraint | Read only | `node --test --test-name-pattern="leaves the tasks unchanged" handover.test.js` | passed | yes | baseline | baseline |
| shift-handover | assumption | Cancelled tasks are left off |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- shift-handover / constraint / Read only: the note never wrote to the task list; the test predates this change

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `node --test --test-name-pattern="open tasks" handover.test.js` | passed | 0 | 212 ms | - |
| `node --test --test-name-pattern="leaves the tasks unchanged" handover.test.js` | passed | 0 | 198 ms | - |

## Dropped checks

None.

## Failures

None.
```

- There is one row per outcome, criterion, scenario, constraint and assumption of
  every merged capability the change touches.
- A scenario takes the worst status of its checks (`timed out`, then `failed`, then
  `no tests`, then `passed`); a criterion the worst of its scenarios; an outcome the worst of the
  criteria serving it, `unchecked` when none does; a constraint the worst of the
  criteria serving it and its own checks, `unchecked` when all it has is
  `CHECK: none (<reason>)`. An assumption has no status.
- `Changed` is `yes` for an item that is new or whose text differs from the canonical
  file (blank lines and trailing whitespace do not count).
- `Class` is the [class](intents-and-specs.md#scenario-classes) of a scenario, or of a constraint's
  constraint check entry: `new`, `baseline` or `regression`. Other rows, and a
  constraint with no constraint check entry, have none.
- `Red` says, for each row with a class, what the red runs show (see
  [Red before green](intents-and-specs.md#red-before-green)): `run <n>` for a new item seen red in red run
  `n` (the latest), `stale` when its text or `CHECK` lines changed since, `error` when
  the latest red run of its present text saw its checks fail only as errors (see
  [what counts as red](commands/verify.md#record-a-red-run---red)), `no red` when
  it was never seen red, and `baseline` or `regression`, which need none. It is `-` for
  a new item with nothing to run (`CHECK: none`), and on every row of a change without
  `red: required` that has no red run. For a bound change, or one with a red run, a line
  under the table says that a red run is a record the agent writes, not proof that it
  came before the code. After `run <n>` comes what is known of its
  [replay](commands/verify.md#replay-a-red-run---replay): `run <n>, replayed`, `run <n>, replay failed`,
  `run <n>, cannot replay`, or `run <n>, not replayed: <reason>` for an item with a
  `REPLAY: none` line; `run <n>` alone was never replayed.
- `## Baselines` lists each baseline as `<capability> / <kind> / <item>: <reason>`, or
  `None.`
- **Removed items.** Every criterion, scenario and constraint check that a canonical
  spec holds and the change's merged spec does not gets a row of its own after the
  others, with the status `removed` and the checks it had (a removed criterion is
  served by its scenarios, each a removed row too). `Removed:` under `Verified:` counts
  them, or says `none`. A removed item is shown only: it is not `unchecked`, refuses
  nothing and asks nobody for an acceptance.
- `## Checks` has one row per distinct check of the run: its status, exit code (`-`
  when it was stopped, ended by a signal or never started), duration and the number of tests it ran,
  `-` when that is not known (every check that is not a test selection). When a check
  ran fewer tests than in the run before, the earlier number follows:
  `2 (5 in run 1)`. A test count says that tests ran, not how good they are.
- `## Dropped checks` lists each command an earlier run of the change ran and this run
  did not, with the last run that ran it and how it ended there
  (``- `<command>`: last run in run 1, passed``), or `None.` Runs recorded before
  check results existed are passed over.
- `## Failures` holds each command that did not pass with the last 20 lines of its
  output (stdout, then stderr), or `None.`

`verify.yaml` keeps every run, in order:

```yaml
runs:
  - n: 1
    at: 2026-12-04T09:50:08.902Z
    by: verify                # or archive
    intent: f504ee0e…         # hash of the merged intent it ran against
    spec: 1b33486c…           # hash of the merged spec it ran against
    state: 9c41d0aa…          # the checked state it was made of; see below
    checks: 2
    passed: 2
    failed: 0
    unchecked: 0
    ok: true
    results:                  # one entry per distinct check, in the order they ran
      - command: npx vitest run tests/handover.test.ts -t "open tasks"
        status: passed        # passed, failed, timed out or no tests
        exit_code: 0          # null when the command was stopped, ended by a signal or never started
        duration_ms: 1840
        tests: 3              # tests a test selection ran; null when not known
published: 1                  # written by archive: the run the change was published on
```

`results` holds no output of a check: `verify.yaml` is committed, and what a command
prints can hold tokens or paths. A run recorded before check results existed has no
`results` and is read as before; `status --json` shows it as `"results": null`.
`tests` is never `0` for "not known": `0` means a selection ran no test (`no tests`).

`gate <change> archive`, `status` and `accept` read the latest run. A run made
against other merged files than the current ones does not count.

A **red run** (`verify <change> --red`) is recorded in the same list with `kind: red`
and `items`, one entry per new and baseline item it ran:

```yaml
  - n: 1
    kind: red                 # absent on a passing or failing run; replay on a replay
    commit: 1d959eb0…         # in a git repository: the commit checked out when it started
    clean: true               # and whether nothing was changed or untracked then
    at: 2026-12-04T09:41:12.004Z
    by: verify
    intent: f504ee0e…
    spec: 1b33486c…
    checks: 2
    passed: 1
    failed: 1
    unchecked: 0
    ok: true                  # every item did what its class says
    results:                  # as on any run, and:
      - command: npx vitest run tests/handover.test.ts
        status: failed
        exit_code: 1
        duration_ms: 812
        tests: 0
        not_red: load failure # a new item's check that is not red: why
    items:
      - capability: shift-handover
        kind: scenario        # or constraint
        criterion: The note lists open tasks   # null for a constraint
        name: One task open, one done
        class: new            # new or baseline
        hash: 3e1f9a…         # the item's text and CHECK lines, BASELINE and REPLAY lines left out
        red: true             # new: every check failed; baseline: every check passed
```

A red run is never the latest run, a passing run or a run to compare with: `gate`,
`status`, `accept`, `archive`'s reuse of a passing run, and the dropped-check and
fewer-test comparisons read only the other runs, and `verify_runs`, `failed_runs` and
`spec_versions` in the ledger count only those. A run without `kind` is not a red run,
so every `verify.yaml` written before red runs existed reads as before.

A **replay** (`verify <change> --replay`) is recorded in the same list with `kind:
replay` and one entry per item with a red. It is left out wherever a red run is.

```yaml
  - n: 3
    kind: replay
    # at, by, intent, spec, the counts and results as on any run
    test_side: 77b0c1…        # hash of the test files and replay settings it ran; left out when they changed meanwhile
    ok: true                  # no item failed and none could not be replayed
    items:
      - capability: shift-handover
        kind: scenario
        criterion: The note lists open tasks
        name: One task open, one done
        class: new
        hash: 3e1f9a…
        red_run: 1            # the red run whose commit it was replayed at
        commit: 1d959eb0…     # null when that run names none
        replay: passed        # passed, failed, not replayed or cannot replay
        reason: …             # for every result but passed; holds no output of a check
```

A command that ran at two red commits has two entries in `results`.

On a red run, each entry of `results` that belongs to a new item and is not red has
`not_red`, one of `passed`, `timed out`, `no tests`, `no failed test`, `not runnable`,
`load failure` and `no report`; a red check and a check run only for a baseline have
none. A red run recorded before `not_red` existed has none, and its items are read as
recorded.

`verify.yaml` is read strictly. Every field of every run must be there with its type:
`n` a whole number above zero; `at`, `intent` and `spec` text; `by` `verify` or
`archive`; `checks`, `passed`, `failed` and `unchecked` whole numbers of zero or more;
`ok` true or false; `state`, when present, text; `rules`, when present, a map from each
[rule set](rules.md) in scope to a hash of its intent and spec; `kind`, when present, `red` or
`replay`; `commit`, a full commit id, and `clean`, true or false, only on a red run and only together; `test_side`, when present, text, only on a replay. A run must agree with itself:
`passed` and `failed` add up to `checks`, and `ok` is true exactly when at least one
check ran and none failed. On a red run `ok` is true exactly when every entry of
`items` has `red: true`, and `items` is a non-empty list whose entries each have
`capability`, `kind`, `criterion`, `name`, `class`, `hash` and `red`. On a replay the
entries have `red_run`, `commit` and `replay` instead of `red`, and a `reason` unless
`replay` is `passed`; `ok` is true exactly when each is `passed` or `not replayed`. Only
a red run and a replay have `items`. `results`, when present, holds one whole entry per check
(`command`, `status`, `exit_code`, `duration_ms`, `tests`), and as many of them did not
pass as `failed` says. `not_red`, when present, is on a red run and is one of the
reasons above. `published`, when present, names a recorded run. Keys it does
not know are left alone. A run that breaks any of these makes the file broken: every
command that reads it (`gate`, `status`, `loop`, `accept`, `verify`, `archive`) exits
`2` with `Cannot read ivk/changes/<id>/verify.yaml: run <n>: <what is wrong>`,
for example `run 2: ok is true but 1 of 2 checks failed`, and writes nothing. Every
`verify.yaml` Intent Verification Kit has written, before and after check results, is read as
before.

The CLI writes its records, `change.yaml`, `verify.yaml`, `loop.yaml` and
`ivk/ledger.jsonl`, atomically: to a temporary file beside the record, flushed
to disk and renamed over it. A command that is killed or fails while writing leaves
the record as it was; it never leaves half a file. The ledger keeps its earlier bytes
unchanged and gains one line.

### The checked state

A run's `state` is one hash of everything a check command could read when the run was
made: every file under the project root, by path and content. Left out are `.git` and
`node_modules` at any depth, and what the workflow itself writes in the change's own
folder: `change.yaml`, `verify.yaml`, `fidelity.md`, `loop.yaml`, `reviews/`,
`queued.yaml` and `refused.yaml`. An
approval or an acceptance recorded after a run therefore leaves its state as it was; an
edit to any other file, `design.md` and `tasks.md` of the change included, gives
another state.

`archive` publishes on the latest run without running a check only when that run
passed and its `state` is the state of the files now. A run has no `state` when a
file changed while its checks ran, when a file could not be read, and when it was
recorded before runs had one. Such a run opens the gates as before and is never
reused: `archive` runs the checks. Build output that a check rewrites with other
bytes on every run, in a folder other than `node_modules`, has the same effect.

### `queued.yaml` and `refused.yaml`

`ivk archive <change> --queue` writes `ivk/changes/<change>/queued.yaml` in the closing pull
request ([archive-after-merge](ci.md#the-archive-job)):

```yaml
run: 4                 # the passing run archive would publish on
intent: <hash>         # the change's intent and spec hashes at queue time
spec: <hash>
queued_on: <commit>    # HEAD when --queue ran
```

`queued_on` makes every queuing a change to the file, so a re-queue on a new branch always
makes a new queuing commit. Nothing reads the values to decide: the guard and the archive job
work everything out again from the change folder.

When the archive job cannot archive a queued change whose queuing commit it knows, it commits
`ivk/changes/<change>/refused.yaml`:

```yaml
queued_at: "<queuing commit>"   # the commit the job took its tool from
reason: "<the refusal, as archive, the guard or the job printed it>"
check: "<test selection>"       # optional: the canonical check that fails on the archive commit
left_out: true                  # optional: its archive commit was made, tested and left out
waits_for: "<change>"           # optional: the open change the archive waits for
error: "<file>:<line> <code> <message>"   # with waits_for: the error the archive would cause there
```

`check` names the canonical check that fails once the change is archived. `left_out` marks a
refusal of an archive commit the job made and then left out (a failing check, a `validate`
error, or a guard, ledger or tool finding on that commit): the job does not archive or test the
change again until it is queued again, so it holds up no change queued after it. `waits_for` marks an archive
that waits for another open change (archive-keeps-main-green): the archive would make that change
report `error`, which its owner can correct first. The job tries a waiting change again on
every run, and `ivk status` of the other change says that it holds the archive back.

It is a file of its own, never a key of `queued.yaml`: the job's commit must never be the
newest one that changed `queued.yaml`, or the pin would move past the pull request that queued
the change. The same refusal of the same queuing commit writes the same bytes, so the job
commits nothing new. `ivk status` shows the record only while `queued_at` is the change's
current queuing commit. `archive` moves both files with the change folder. Neither is an
approved file.

`refused.yaml` is the archive job's alone: the [guard](commands/guard.md) fails a pull request
that adds, alters or removes it, in any letter case or Unicode form of its name, and the label
`owner-step` does not cover that finding; an archive that moves it unchanged passes. The
Claude Code hook refuses an agent's edit of it. A refused change is corrected and queued again,
which leaves the record as it is: it stops counting once `queued_at` is no longer the current
queuing commit.

### `loop.yaml`

`loop.yaml` keeps what happened in a change's loop, in order. It is written only by
the CLI and never edited by hand, is not covered by any approval, and is committed with the change like
`verify.yaml`. A change has one loop, so the file has one writer at a time.

```yaml
events:
  - n: 1
    at: 2026-12-04T10:00:00.000Z
    type: round          # the loop was asked and told to continue
    run: 3               # the latest verify run when asked, or null
    failing:             # the checks that run did not pass; [] when it passed
      - npx vitest run tests/handover.test.ts
    spec: 9f2c41…        # the hash of the merged spec that run checked
  - n: 2
    at: 2026-12-04T10:20:00.000Z
    type: stop           # the loop was asked and told it may stop
    reason: budget       # archived, owner, budget, blocked or no-progress
  - n: 3
    at: 2026-12-04T10:25:00.000Z
    type: block          # the agent cannot go on without the owner
    reason: "The check for Read only fails because the intent also asks for…"
    item: "Read only"    # optional: the outcome, constraint, criterion or scenario it is about
  - n: 4
    at: 2026-12-04T11:00:00.000Z
    type: lift           # the block was ended without a new approval
```

A round holds `failing` and `spec` when its run recorded check results; a check fails
when its status is anything but `passed` (`failed`, `timed out`, `no tests`). A round
without a run, a round whose run has no check results, and a round written before
rounds held these keys have neither: they are read as before and never count as rounds
without progress.

Events are numbered from `1`. A file that is missing or empty holds no events. A file
whose `events` is not a list, or that holds an event with a missing or wrong field (no
`n` or `at`, an unknown `type`, a `round` without `run`, a `round` whose `failing` is
not a list of commands or whose `spec` is not text, a `stop` with another `reason`, a
`block` without a `reason`), is a broken project file: exit `2`, naming
the file.

[`ivk loop`](commands/loop.md) writes the rounds and the stops,
[`ivk block`](commands/block.md) the blocks and the lifts.

## The ledger

`ivk/ledger.jsonl` gets one JSON line per archived change and one per verdict.
Lines are only ever appended.

```json
{"v":3,"type":"archive","id":"shift-handover","date":"2026-12-01","risk":"standard","implementer":"agent:claude","performers":{"intent":"human","spec":"agent:claude","implement":"agent:claude"},"outcomes":1,"criteria":1,"checks":2,"unchecked":0,"assumptions":1,"baselines":0,"verify_runs":3,"failed_runs":2,"rounds":7,"approvals":2,"blocks":1,"spec_versions":2,"review":null,"corrects":[],"run":3,"run_by":"verify","removed":0,"no_progress_stops":1,"content":{"shift-handover":{"intent":"9f2c…","spec":"41ab…"}},"prev":null}
{"v":3,"type":"verdict","id":"shift-handover","date":"2026-12-09","verdict":"partly","note":"Cancelled tasks should have been listed.","prev":"d07e…"}
```

(The hashes are cut short here; on disk each is 64 hexadecimal characters.)

- `risk` is the effective risk: the higher of the change's and the stored risk of every
  capability it touches.
- `outcomes`, `criteria`, `checks`, `unchecked` and `assumptions` count only what the
  change added or modified.
- `baselines` counts the items (scenarios and constraint check entries) the change
  declared [baselines](intents-and-specs.md#scenario-classes). A line written before the key existed has
  none: its count is unknown, and `ledger` shows `-`, not `0`.
- `verify_runs` counts every recorded verify run, the one `archive` made when it ran
  the checks included; `failed_runs` those that did not pass. Red runs are not counted
  in either.
- `run` is the number of the verify run the change was published on, and `run_by` who
  made it: `verify` when `archive` reused a passing run and ran no check, `archive`
  when it ran the checks itself. An archive line written before these keys existed has
  neither; `archive` ran the checks for it.
- `rounds`, `approvals`, `blocks` and `spec_versions` say what the change's loop cost:
  every round recorded in [`loop.yaml`](#loopyaml), the approvals of the change, every
  block recorded, and the number of different versions of the spec among the verify
  runs. A change that never ran as a loop has `0` rounds and blocks. An archive line
  written before these keys existed has none of them: its rounds are unknown, and
  `ledger` shows `-`, not `0`.
- `removed`, written after `run_by`, counts the criteria, scenarios and constraint checks of the
  canonical specs that the change removed (the rows marked `removed` in its
  `fidelity.md`). A line written before it was counted has no `removed`: unknown,
  shown as `-`, not `0`. It counts items, never people.
- `no_progress_stops`, written after `removed`, counts how many times the change's loop
  stopped for [no progress](commands/loop.md): the `stop` events with
  reason `no-progress` in its `loop.yaml`. A line written before it was counted has
  none: unknown, shown as `-`, not `0`.
- `red`, written after `no_progress_stops`, counts the new items
  [seen red](intents-and-specs.md#red-before-green) for the text they were published with, and
  `red_to_baseline` the items a red run held as `new` that were archived as baselines:
  a new check that passed before the code, or an item edited after its red, turned into
  a baseline with a reason. `ledger` shows them as `red <n>` and `red to baseline <n>`.
  A line written before they were counted has neither: unknown, shown as `-`, not `0`.
- `review` (the key keeps its earlier name) is `null` when no person accepted the
  result: at a class whose acceptance rule in the [risk policy](workflow.md#the-risk-policy)
  is `never` (by default every class below `high`), and wherever no acceptance was asked. When an acceptance
  opened the `accept` gate it holds that answer and the number of acceptances:
  `{"decision":"accept-with-gaps","revisions":1,"changed_after":true,"changed_files":3}`.
  Lines written before these words say `accept-deviation` and are read the same way.
  `changed_after` says whether files changed between the acceptance's accepted state
  and the files `archive` published, and `changed_files` how many (see
  [Files changed after an acceptance](commands/archive.md#files-changed-after-an-acceptance)).
  `changed_after` is `null` when the acceptance holds no accepted state or a file could
  not be read, and `changed_files` is `null` when the files cannot be named. A line
  written before the keys existed has neither: unknown, never `false` or `0`. They hold
  a count, never a name, and are not a mark against whoever accepted.
- `corrects` lists the archived changes this change corrects.
- A verdict line is written by `ivk verdict`. The latest verdict for an ID is
  the one `ivk ledger` uses; earlier ones stay in the file. It records no name.
- `carried`, written after `red_to_baseline` and only when there is one, lists the edits of
  other archives the change's intent carried, which kept its approval
  ([Carried edits](workflow.md#carried-edits)): one `{"from","capability","item"}` per archived
  change, capability and item, where `item` is `Outcome "<name>"`, `Constraint "<name>"` or
  `intent.md`. A line without it carried nothing, or was written before edits could be carried.
- `policy`, written after `red_to_baseline` and before `carried`, only when the risk policy
  opened a gate of the change instead of a person
  ([Person steps](workflow.md#person-steps-and-a-lights-off-project)): one
  `{"step","key","value","commit"}` per gate, `step` `intent` or `accept`, `key` the setting
  (`risk.<class>.intent` or `risk.<class>.acceptance`), `value` its value and `commit` the default
  branch's commit it was read from, or `null` without git. An `intent` record also has
  `"request"`, the issue number, where `risk.<class>.request` was required. The guard works it out again without
  the commit.
- `contexts` and `moves`, written after `carried` and only when not empty, record
  what the archive did to [contexts](contexts.md): `contexts` the SHA-256 of each context
  file it wrote, by context, and `moves` each capability it moved, as
  `{"from": <context or null>, "to": <context or null>}` (`null` is the flat layout). Under
  `content`, a capability that lives in a context has `"context": "<context>"` beside its
  hashes. A line without these keys is read as before: the flat layout, no context file.
- `decisions`, written after `moves` and only when the archive wrote or marked a
  [decision record](decisions.md), holds the SHA-256 of each such record by its project path.
  A line without it published no decision.
- `content`, on an archive line, names what the change published: for each capability,
  the SHA-256 of the canonical `intent.md` (`null` when the capability has none) and
  of `spec.md`, as they stand once `archive` wrote them.
- `prev`, the last key of every line the CLI appends (archive and verdict lines), is
  the SHA-256 of the line before it: the previous non-blank line's text, without its
  line ending. It is `null` when no line comes before. So an edit to any line is found
  from the line after it, and the chain starts at the first line that carries `prev`.
  A verdict published as a pull request is chained to the last line on the default
  branch, not to the owner's possibly older copy.

### What the chain proves

[`ivk ledger --check`](commands/ledger.md) shows that the ledger
and the canonical files agree with each other: no chained line was edited, removed or
reordered, and every capability's canonical files are the ones its latest archive line
published. It does not show who wrote a line, and it is not tamper-proof. Anyone who
can write to the repository, an agent with shell access included, can rewrite the
ledger and the canonical files together so that they agree again; no key or signature
stops that. The check is evidence against a later edit only when
something the editor cannot reach runs it on a version they cannot change, such as CI on the base branch,
or a copy of the ledger's last line kept elsewhere. Run in the same place, by the same
agent that could have edited the files, it shows only that they are consistent.

To run it in your own project's CI, add a step after `npm ci` (or wherever Intent Verification Kit is
installed), for example in a GitHub Actions job that runs on pull requests and on your
default branch:

```yaml
      - run: npx ivk ledger --check
```

<!-- not-on-npm -->
`ivk` is not on npm yet, so `npx ivk` works in CI only when the project
[installs it from a packed file](hooks.md#install-the-cli-in-a-project).

This repository runs `node bin/ivk.js ledger --check` in `.github/workflows/ci.yml`.

**Two archives that race.** Each line's `prev` names the line that was last when it was
written. If two archive pull requests are opened from the same default branch, the one
merged second no longer chains, and `ledger --check` fails on it. No command repairs a
line: drop the archive commit, merge the default branch and run `ivk archive`
again.

Lines with `v` 1 or 2, written by [the workflow before this one](earlier-workflow.md#old-ledger-lines),
stay readable and appear in `ledger` with their old scores and no verdict. A verdict
or an unknown line never makes an ID archived: `new` and `archive` look only at
archive lines (`v` 1 and 2 lines, `v` 3 lines with `type: archive`, and the
unversioned lines written before `archive` existed). A `v` 3 line of any other type is
kept and read as unknown.

The ledger records who did the work as `human` or `agent:<name>`, never a person's
name, so it cannot serve as a per-person performance record.
