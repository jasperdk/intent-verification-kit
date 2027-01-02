# Intent Verification Kit

Intent Verification Kit helps you and a coding agent agree on what a change should do. You describe the outcome in a short Markdown
file, called an **intent**, and approve it. The agent turns that intent into examples and runnable checks. The CLI
runs the checks and keeps the results in your repository.

Suppose the next shift needs a note listing unfinished tasks. The agent can test that an open task appears and a
finished one stays off the note. What about a cancelled task? All the checks can pass while the next shift still needs
information the agent left out. Once people use the note, you can record that it **partly** met the intent and link a
correction to the original change. [Try the ten-minute handover walkthrough](examples/handover/README.md).

Intent Verification Kit is a tool for intent-driven development, and this repository uses it for its
own development. The approach comes from [Intent-Driven Development](https://intentdrivendevelopment.org) (IDD).

It was called OpenIntend before, and older records still use that name; to move a project of that version, see [An old project](docs/old-project.md).
Its command is `ivk`, and a project keeps its files in `ivk/`.

## Documentation

- [The workflow](docs/workflow.md): who writes which files, risk classes, zones and gates.
- [Intents and specs](docs/intents-and-specs.md): intent files, specs, scenarios and deltas.
- [File formats](docs/file-formats.md): the project layout, every file under `ivk/` and the ledger.
- [Commands](docs/commands.md): exit codes, what commands share, and [one page per command](#commands).
- [Library](docs/library.md): what is public, the functions and the JSON Schemas.
- [Running a change as a loop](docs/loops.md): connect an agent, and the limits of the loop.
- [Hooks](docs/hooks.md): keep an agent to the process, and the limits of the hooks.
- [CI](docs/ci.md), [Development](docs/development.md): what CI runs (and [what it skips](docs/ci.md#the-class-of-a-run) for a pull request that changes no code), the guard workflow, this repository's [review check](docs/ci.md#the-review-check), tests, task issues and the evals.
- [Earlier workflow](docs/earlier-workflow.md), [Not built yet](docs/not-built-yet.md): how to read what the workflow before this one recorded, and planned features.

[docs/README.md](docs/README.md) lists every page. See also the
[handover walkthrough](examples/handover/README.md) and the [evals](evals/README.md).

## Install

**1. Install the CLI from source.** You need Node.js 26 or later.

```sh
git clone https://github.com/jasperdk/intent-verification-kit.git
cd intent-verification-kit
npm ci
npm run build
npm link
```

**2. Open a terminal at the root of the repository where you want to use it.**
Preview the setup, then apply it.

```sh
ivk init --dry-run
ivk init
```

`init` creates the `ivk/` folder and writes the agent's instructions in `AGENTS.md`. It also writes `ivk/README.md`, an overview of the project. If you need a line in `.gitattributes` or in `CLAUDE.md`, it prints the text for you to add. For your team and CI, the project has to bring `ivk` itself: see [Install the CLI in a project](docs/hooks.md#install-the-cli-in-a-project). From the clone, `npm run pack -- /path/to/your-project/vendor` writes the kit there as `ivk-0.1.0+<commit>.tgz`, named after the commit it was built from (`.modified` when the clone had changes), and `ivk --version` (`--version --json` for the full commit) says which kit a project runs. On an upgrade, remove the old file from `vendor/` before you install the new one. The stamp is a claim by whoever packed, not a proof of where the file came from; a clone answers with the commit it was last built from, not the one checked out, and a pull-request run of CI stamps a merge commit that exists nowhere else.
The hooks read every form of output redirect that names a file (the plain and appending ones, the redirects of both outputs and the clobber redirects, in bash's and zsh's spellings) as a write to that file. The hooks cover Claude Code unless you choose otherwise. For Codex, opencode or Pi, name them under `harnesses:` in `ivk/config.yaml`, then run `ivk hooks install`: see [Choose the harnesses](docs/hooks.md#choose-the-harnesses). Where the machine the agents run on provides the hooks, the owner names the harness under `machine_hooks:` instead: see [Hooks from the machine](docs/hooks.md#hooks-from-the-machine), and what the guard then cannot see. A test may give a fixture repository settings of its own ([A test's fixture repository](docs/hooks.md#a-tests-fixture-repository)): it builds the fixture at run time in the system temporary folder, or keeps it committed and prepares it by file edit; by shell only a write whose every path is an absolute path inside the system temporary folder and not the project's own `config.yaml` passes (a redirect to or from `/dev/null` aside; a clobber redirect, or a redirect of both outputs whose ampersand follows the sign, stays refused), on a line that makes no link, move or copy beside it and runs no program the hook cannot read. The hook does not see a program that writes the project's `config.yaml`, a link made or swapped by a program or between calls, a known writer that acts on a whole folder that holds it, or a file edit of another checkout's or clone's `config.yaml`; the guard reports each once it is committed. A reviewer or a builder may change hook files in a scratch copy ([A scratch copy in the temporary folder](docs/hooks.md#a-scratch-copy-in-the-temporary-folder)), such as a fresh clone put back to an older archive script or given a weakened workflow: by shell a write to a hook file or a hook folder passes only when every such place is an absolute path inside the system temporary folder and none is or holds one of the project's own, on a line that makes no link, move or copy beside it and runs no program the hook cannot read. The project's hook files are those in the project folder, the pre-push hook git runs for the project wherever its git data sits, and the settings a harness reads for it from outside the project. Every other such write is refused as before, and the refusal names the path that passes; scratch work reaches the project only through a push or a pull request the guard judges. The hook does not see a program that writes a hook file, a link made or swapped by a program or between calls, a known writer that copies, syncs or checks out a whole folder or work tree into the project, or a file edit outside the project; the guard reports each once it is committed.

**3. Start your first change.** Give the change a name and identify the part of the system it affects (its
**capability**). In a terminal, `new` asks for the intent one question at a time. It probes answers that leave something open, and without `--capability` it first shows the project's capabilities and helps you choose. After setup, commands work from any
subfolder of the project.

```sh
ivk new shift-handover --capability shift-handover
ivk status shift-handover
```

Or let your agent start it. Paste this, with the behaviour you want:

```text
Read AGENTS.md. I want <the behaviour>. Open an ivk change for it, write the intent with me, and stop when it is
ready for my approval.
```

## The workflow in brief

Every change follows the intent-driven workflow. The workflow was called "intent-first" before; the archive, the ledger and dated documents still use that name.

A person makes three decisions on a change, in this order: **approve** the intent,
before any work is built; **accept** the verified result, before it is archived (only
at `high` risk, and only when a check leaves something to judge); and give a
**verdict** on the archived result once it is in use.
`ivk status <change>` says at any point what is next and whose step it is. A project can hand the first two to its risk policy per class (`risk.<class>.intent` and `risk.<class>.acceptance` in `ivk/config.yaml`), up to a lights-off project where a change goes from request to archive with nobody present: the setting counts from the default branch, the checks still decide, a zone path still needs a change of risk `high` (the guard's check, which `gate` names where the policy opens a change below `high`), and the record says the policy opened the gate, never a person ([Person steps and a lights-off project](docs/workflow.md#person-steps-and-a-lights-off-project)). With `risk.<class>.request: required` the policy covers only work an owner asked for: a change names an issue whose title starts with its id and that a named owner labelled `ivk-request`, and the guard asks GitHub whether that holds. A request proves an owner asked for a change by that name, not that its intent matches; the guard sees an edit made after its last run only on the next pull request on the change; and where owner and agents share one GitHub account it proves nothing about who asked ([Only work an owner asked for](docs/workflow.md#only-work-an-owner-asked-for)).

```mermaid
sequenceDiagram
    accTitle: From intent approval to a verdict in use
    accDescr: The owner approves the intent. The agent builds and asks Intent Verification Kit to verify the work. After checks pass and any required acceptance is recorded, the agent archives the change. Later the owner can record a verdict.
    actor Owner
    participant Agent
    participant CLI as Intent Verification Kit CLI
    Owner->>CLI: Approve the intent
    loop While work is needed
        Agent->>Agent: Write or revise the spec, tests and code
        Agent->>CLI: Verify the change
        CLI-->>Agent: Check results and fidelity report
    end
    opt High risk and acceptance required
        Owner->>CLI: Accept the verified result
    end
    Agent->>CLI: Archive the passing change
    opt After people use the change
        Owner->>CLI: Record a verdict
    end
```

- **Before work starts**, you run `ivk approve <change>` in a terminal. It opens a pull request. Merge it and pull:
  then the agent can start. That approval covers the intent and the change settings that affect the gate. When another change's archive edits the text it was written
  against and the agent takes that edit over word for word, the approval is kept and you are not asked
  again: `status` names each [carried edit](docs/workflow.md#carried-edits). Before it asks for review of a draft, the agent runs `ivk validate` and `ivk status <change>`. `validate` names each [draft finding](docs/commands/validate.md#draft-findings) as a warning: an outcome that names nothing observable, a vague word, a result that shows only after the merge, and a zone path in a draft that is not at `high` risk. `status` lists the [changes in flight](docs/commands/status.md#changes-in-flight), the other open changes that share a capability or a zone. Neither changes an exit code or a gate. A draft with no finding is not a reviewed draft: no fixed rule tells whether a promise can be kept (as the packing step in #702 could not), whether two changes really conflict, or whether an outcome can be evaded. A check that finds nothing may also mean only that the text was worded around its rules. An intent can be drafted and approved without a spec: `validate` asks for the spec of what a change adds or modifies only once the change writes one, and `verify` and `archive` still refuse a build without it ([the intent-only state](docs/intents-and-specs.md#the-intent-only-state)).
- **While building**, the agent first runs `ivk verify <change> --red`, before writing product code: the checks
  of each new scenario must be seen failing ([red before green](docs/intents-and-specs.md#red-before-green)). Then it
  runs `ivk verify <change>` and reads the results in `fidelity.md`. If the intent leaves a question too
  important to guess, the agent records it with `ivk block` and hands it back to you. A harness uses `ivk loop`
  to decide whether to start another round: 3 rounds unless [set otherwise](docs/loops.md), and you approve the number. After `ivk archive <change> --queue` it answers `stop (queued)` and writes nothing.
- **Before archive**, a high-risk change needs your acceptance if a row is unchecked or your last answer was
  `fix`. A project can tune this, and the intent sections each risk class requires, with its [risk
  policy](docs/workflow.md#the-risk-policy). A capability's stored risk only rises, unless an approved change lowers it with a
  [risk statement](docs/workflow.md#lowering-a-stored-risk). You can accept, request a fix, or send the intent back to be revised. `archive` can
  reuse a passing run if the checked files still match. Otherwise it runs the checks again.
- **Closing a change.** The closing pull request ends with `ivk archive <change> --queue`; after the merge the [archive job](docs/ci.md#the-archive-job) archives it, also once you accept, and two closing pull requests do not conflict. The job tests each archive commit first and pushes none that would turn `main` red: an archive that breaks a check stays queued with the implementer's step, and one that breaks another open change waits for its correction. A failure of the job's own environment (a tool that does not build, a check that does not run, a cancelled run) refuses no change: it stays queued for the next run. When `main` moves while the job runs, the same run follows a moving default branch up to three times, archiving again on the new tip and testing it all again; after that it gives up, fails and names the tips it tested and the queue, oldest first. A busy branch can still hold the queue. Every failed run names a cause. A refusal is recorded in `refused.yaml`, which only the archive job writes: the guard fails a pull request that adds, alters or removes it. The archive job itself changes only by the owner: a pull request that changes its workflow or script fails the guard. With `owner_file_review: true` and `owners` in `ivk/config.yaml` on the base branch, a pull request that changes `scripts/archive-job.mjs` passes the guard when an owner gives an approving review of the pull request at its head commit: the same review a merge needs, with no special text, and no ruleset bypass. It passes only when a worker login (one not in `owners`) opened the pull request and made every push to it, the script is the only file it changes, the base branch did not change the script since the branch started, and the default branch has an active rule that requires a branch to be up to date before it merges. A push after the review, an owner's request for changes, a dismissed later review or an approval edited by another login keeps the finding, and so does anything GitHub does not tell. The guard names the review, its commit and the file in a notice. The proof is the owner's review on GitHub, never a commit's author, a label or a file, and the pull request still needs its review verdict. `.github/workflows/archive.yml` is never on the route, and a pull request an owner opened or pushed to never takes it: for those the owner still commits the change by hand and merges past the failing guard with a ruleset bypass. The route rests on the workers having a GitHub identity of their own and never holding an owner's token: it proves nothing where an agent acts through an owner's account. It is off by default, and turning it on or off is an owner step. With it on, `ivk hooks install` adds the job `rejudge` to the guard workflow: when a review is given, edited or dismissed (through the review relay `Review event`), it re-runs the pull request's guard run for the reviewed commit, with no right but to re-run workflows.
  Without the job it ends with `ivk archive <change>`, unless an acceptance is asked or the intent gate is closed, and `ivk archive <change> --undo`
  comes before a later fix. An outcome must be checkable in that pull request: see [Closing a change](docs/workflow.md#closing-a-change).
- **After people use the change**, you can record a verdict of `met`, `partly` or `missed`. The ledger keeps that
  judgment alongside the history of the work. After a week in use a change without one is named at the end
  of `ivk status`, and `ivk verdict --all` asks about each in one sitting and one pull request. For example, start a correction with
  `ivk new handover-fix --capability shift-handover --corrects shift-handover`.
  A correction [shows the fault first](docs/intents-and-specs.md#a-correction-reproduces-the-fault-first).

Who writes which files, when a design or a task list is worth writing, the risk classes, zones, the [coverage rule](docs/workflow.md#coverage-no-work-without-an-intent) (`require_intent` and `intent_exempt` in `config.yaml`: no file outside `ivk/` changes without a change whose intent is approved) and the gates are in [docs/workflow.md](docs/workflow.md). Once the basics work, these build on them, each on its own page:

- **Contexts and rules**: capabilities can be grouped into contexts, `ivk/contexts/<context>/` ([docs/contexts.md](docs/contexts.md)), and a rule stated once in a rule set, `ivk/rules/`, binds every change it applies to ([docs/rules.md](docs/rules.md)).
- **Decisions** about how something is built: `### Decision: <name>` in `design.md`, published under `ivk/decisions/` and listed by `ivk decisions` ([docs/decisions.md](docs/decisions.md)).
- **Ids and states**: every outcome, constraint, criterion and decision has an id that never changes (`<capability>#O3`, `D<n>`), kept in `items.yaml`, and a state: `proposed`, `active`, `superseded` or `removed`. A `MODIFIED` item with `Supersedes: <id>` replaces one, which the owner approves under `items.supersede` in `change.yaml`; it closes the intent gate of every open change that names the item, also under the same name and text. Only a criterion leaves its `Serves:` and check lines out of what it promises, and a `Serves:` line names only its own capability's items ([Ids and states](docs/intents-and-specs.md#ids-and-states)).
- **A security promise**: an intent may hold two more elements, `## What Is Protected` and `## What Is Not Protected`; writing either one marks it as making a security promise. One asset, file or path the promise covers, or one limit it has, per list line. At `high`, `validate` then requires both and checks list lines only, at least one, none ending open (`security-list-missing`, `security-list-empty`, `security-list-not-a-list`, `security-list-open`: errors in an open change, warnings in a canonical intent); below `high` they are not checked, and an intent with neither gets no issue. At `high`, `new` writes both headings into its templates and, at a terminal, asks what the change protects and what it does not. The cost: high-risk intents get longer for the owner to read, and a list of what is protected reads as complete, which is why the list of what is not protected goes with it. `validate` checks the lists' form, not that each line names a real asset ([A security promise](docs/intents-and-specs.md#a-security-promise)).

## Terminology

| Framework term | In Intent Verification Kit | Note |
|---|---|---|
| Intent Specification | An intent file (`intent.md`) and a spec (`spec.md`) | Split in two: the person writes and approves the intent; the agent derives the spec from it, and nobody approves the spec. |
| Intent, Domain Context, Constraints, Ethical Considerations; Out of Scope (Intent Verification Kit's own) | The same headings in `intent.md` | Used as the framework uses them; Out of Scope is not an element of the framework. |
| Success Criteria, Validation | The intent's Outcomes; the spec's criteria, scenarios and `CHECK:` lines | The headings Success Criteria and Validation are used only by an [older intent format](docs/earlier-workflow.md#old-format-intents). |
| Human Gate | A gate, asked with `ivk gate <change> <step>` | A step stays closed until a person's recorded decision opens it. |
| Autonomy Boundary | The owner-only steps `approve`, `accept` and `verdict`, and the zones of `force_high` | See [Zones: the Autonomy Boundary](docs/workflow.md#zones-the-autonomy-boundary). A zone may name a path that does not exist yet: `validate` warns and the agent goes on and names it; a pull request that empties a zone is the owner's guard finding. |
| Risk Dial; Red, Amber and Green | Not built | A Risk Dial is not a risk class: `low`, `standard` and `high` decide what an intent must hold and whether an acceptance can be asked, and do not move with the verdicts. Red, Amber and Green are not built. |
| Intent Fidelity | The fidelity report (`fidelity.md`) and the owner's verdict (`met`, `partly`, `missed`) | Not a percentage here: the verdict is a word. The score on the ledger's [oldest lines](docs/earlier-workflow.md#old-ledger-lines) is computed from a report's rows, not measured in use. |
| Intent Hierarchy, Intent Promotion, Maturity Model, Human Layer and AI Layer | Not built | Intent Verification Kit has none of these. |

"IDD" and "intent-driven development" also name unrelated things: intent-driven.dev; intent-driven-development.com and
its `intent-cli`; the CircleCI article on intent-driven development; the Medium article "5 IDD architect decisions";
and [ArcBlock/idd](https://github.com/ArcBlock/idd), a Claude Code plugin that writes "Intent Driven Development".
Intent Verification Kit follows only [intentdrivendevelopment.org](https://intentdrivendevelopment.org) and takes no terms from the others.

## Commands

Every command exits `0` on success, `1` when the workflow refuses or a check fails, and `2` for wrong usage or a project file it cannot use.
Wrong usage includes what the command line parser finds: an unknown command or option, a missing or extra argument, or an option without its value.
For [`loop`](docs/commands/loop.md) the exit code is the answer, so a typo never reads as "keep working". Every option is on its command's page; what they share is in [docs/commands.md](docs/commands.md).

| Command | What it does | Who |
|---|---|---|
| [`init`](docs/commands/init.md) | Make a folder a project and tell its agents the rules | anyone |
| [`new`](docs/commands/new.md) | Start a change | anyone |
| [`validate`](docs/commands/validate.md) | Check intents, specs and deltas | anyone |
| [`gate`](docs/commands/gate.md) | Is a step open? | anyone |
| [`status`](docs/commands/status.md) | Where a change stands and what is next | anyone |
| [`loop`](docs/commands/loop.md) | May the agent stop? Exit `0` stop, `1` continue | anyone |
| [`block`](docs/commands/block.md) | Hand a change back to the owner, or lift that block | anyone |
| [`instructions`](docs/commands/instructions.md) | Explain a file and print its template | anyone |
| [`show`](docs/commands/show.md) | Outline a change or a capability; with `--prompt`, print what `approve`, `accept` or `verdict` would show and offer the owner, as text or JSON, recording nothing | anyone |
| [`approve`](docs/commands/approve.md) | Approve the intent, before any work is built; [`<change> <change>...`](docs/commands/approve.md#ivk-approve-change-change---no-pr) several named changes in one run and one pull request, for several drafts ready at once, each read in full; [`--all`](docs/commands/approve.md#ivk-approve---all---no-pr) every intent that waits | a person |
| [`verify`](docs/commands/verify.md) | Run the checks, or `--list` them | anyone |
| [`accept`](docs/commands/accept.md) | Accept the verified result of a `high` change, before it is archived, when a row is unchecked | a person |
| [`archive`](docs/commands/archive.md) | Publish on the latest passing run, or run the checks again first; `--queue` leaves the archive to the archive job after the merge; `--undo` takes back an unmerged archive | anyone |
| [`verdict`](docs/commands/verdict.md) | Judge an archived result in use; `--all` asks about each waiting one in one sitting | a person |
| [`decisions`](docs/commands/decisions.md) | List the current decisions of the project, a context or a change | anyone |
| [`ledger`](docs/commands/ledger.md) | List archived changes, verdicts and corrections per risk class; `--check` the chain and the canonical files | anyone |
| [`hooks install`](docs/commands/hooks.md#ivk-hooks-install), [`hooks status`](docs/commands/hooks.md#ivk-hooks-status---json) | Install the hooks that keep agents to the process, or show their state | anyone |
| [`skills install`](docs/commands/skills.md#ivk-skills-install---dry-run), [`skills status`](docs/commands/skills.md#ivk-skills-status) | Install the skill that leads an agent to the spec instructions (its effect is not measured yet), or show its state | anyone |
| [`hook`](docs/commands/hook.md) | Answer a harness's hook, run by the harness: Claude Code, Codex, opencode ([no stop check](docs/hooks.md#opencode)) or Pi | a harness |
| [`guard`](docs/commands/guard.md) | Report every way a branch breaks a process rule | anyone, CI |
| [`override`](docs/commands/override.md) | Write the owner's own edit of an approved file a hook refuses, and name where it leaves intent and spec disagreeing; the agent's spec edit may share its pull request | a person |

The [hooks](docs/hooks.md#the-owners-commands) refuse an agent's call of `approve`, `accept`, `verdict` and `override`. The help of an owner command (`ivk <command> --help`, also `-h` and `ivk help <command>`, for `approve`, `accept`, `verdict` and `override`) may be run and records nothing; every other call of one is the owner's: the help passes only as the whole call, in plain words. The commands a person runs, `approve`, `accept` and `verdict`, commit what they recorded and
open a pull request for it: see [An owner step opens its own pull request](docs/commands.md#an-owner-step-opens-its-own-pull-request). With a remote `origin` a step first checks that git has an identity and `gh` is logged in, and asks and records nothing when it could not publish; where you are the only code owner, you merge its pull request as an administrator ([why](docs/commands.md#an-owner-step-opens-its-own-pull-request)). `publish:` in `config.yaml` sets another route than `github`: `none`, or a `command` of your own,
run with your permissions and reported by the guard when changed ([details and a GitLab recipe](docs/file-formats.md#publishing-owner-steps)). `owners` in `config.yaml` names the owners' GitHub logins: the guard then counts the label `owner-step` only when GitHub says a named owner opened the pull request, added the label and made every push after it, and fails when it cannot find out ([Owners](docs/commands/guard.md#owners-who-may-make-an-owner-step)). A project can replace the templates, in
`ivk/templates/`, and add rules, in `ivk/instructions/`: see [Project guidance](docs/commands/instructions.md#project-guidance). **An approver that is not a person** is off by default. Where the owner names `approvers` beside `owners` in `config.yaml` and sets `risk.<class>.intent: approver` or `risk.<class>.accept_by: approver`, a named app account answers that step with a pull request review whose first line is `Approve intent: <change-id>` or `Accept change: <change-id>`; a review that asks for changes refuses, and the refusal goes to the owner with its reason. After the merge the [review-approval job](docs/ci.md#an-approvers-reviews) records the answer as `approver:` in the change's `change.yaml`, never as a person's approval, and `status` and `ledger` show it apart. An approver record proves which account reviewed, at which commit and on which text, and that the account did nothing else in the repository: it opened no pull request, pushed to no branch and authored no commit GitHub attributes to it. It does not prove who holds the approver's credentials, nor that the approver judged at all, nor that it treated the intent text the builder wrote as data and not as instructions. Its approving review may count toward the hosting service's required reviews, so give the approver a role whose reviews do not. An ask that never reached a pull request is not seen by it. Where builders push as an owner's account, the record does not prove who named the approver or turned the setting on. Any person-approved change a pull request builds covers a protected path or a zone for the whole pull request, not only for its own files. Keep the approver's credentials where no event a builder controls reaches them: in the service that runs the approver, never as a secret a workflow of the repository can read. **Approving by review** is off by default. With `approve_by_review: true` and `owners` in `config.yaml`, an owner approves an intent from the GitHub web or mobile app. They give an approving review to the pull request that adds or changes the change's `intents/`, with `Approve intent: <change-id>` as the review's first line. After the merge, the [review-approval job](docs/ci.md#the-review-approval-job) records the approval on `main`, bound to the text the review saw, and `status` shows it as given by review. An approving review without that line records nothing. An approval by review proves that a login named in `owners` gave it at that commit. It also covers the change's `change.yaml` and `contexts/`, which the diff may not show. Where agents act through an owner's account, it proves no more than the label `owner-step`, and only the tool-call hook stands in the way of an agent that approves in the owner's name. Before you turn the route on, give your agents their own GitHub identity, so that only an owner can give the review: GitHub does not let a pull request's author approve it, so where the owner's account opens the pull requests the route cannot be used at all. This repository keeps the route off until then ([#31](https://github.com/jasperdk/intent-verification-kit/issues/31)). Turning it on or off is an owner step: the guard fails any other pull request that changes it.

**Use from code.** The public interface is the CLI (commands, options, exit codes, `--json` output), the library and
the JSON Schemas in `schemas/` of every file format and `--json` output.
`import { parseIntentFile } from 'ivk'` also gives `validateIntentFile`, `parseSpec`, `validateSpec`,
`parseDelta`, `checkDelta` and `loadChange`, with their types. Everything else may change in any release: see
[docs/library.md](docs/library.md).

## Event commands

An `on:` map in `config.yaml` names shell commands to run after a change is `approved`, `verified`, `blocked`,
`accepted` or `archived` ([details](docs/file-formats.md#event-commands)). They run with the permissions of
whoever runs the step; what they send leaves the project. The guard sees only the files an `approved` or
`accepted` command names, not what they import or call: use a program outside the repository or a self-contained
file that imports nothing else from it.

## Limits

- **A spec is a script.** `verify` and `archive` run commands taken from files in the repository, with the permissions
  of whoever runs them. Read a spec before you run it, as you would a script.
- **A change after an acceptance is recorded and shown, not refused.** It does not close the `accept` gate or ask
  anyone again: code changed after an acceptance is archived when its checks pass. A line that says nothing changed
  says only that the person saw the files that were published, not that the result is right; one that says files
  changed (other merged work counts too) does not say it is wrong: see [its page](docs/commands/archive.md#files-changed-after-an-acceptance).
- **A `high` change whose checks all pass is archived with nobody looking.** The agent that did the work also wrote
  the checks, and a person is asked only about what the spec declares unchecked. Work that is wrong in a way its own
  checks do not see goes through; the verdict is where that is found out. A ledger line with `"review":null` at `high`
  says nobody was asked to accept the result. Where the risk policy also opens the `intent` gate (lights-off), nobody reads the intent either: `ivk ledger` marks those archives `by policy` and counts their verdicts apart.
- **A passing check proves only what the command tests.** The agent writes both the scenario and the check, so
  `verify` cannot show that the intent was met. A command that matches no test, such as a mistyped test name, can
  still exit `0` and pass; for a change with `red: required` such a check passes in the red run too, so it is never
  seen red and the change does not verify. The verdict is the measurement.
- **A red run is a record, not proof of order.** One written by hand, or a test file weakened after it, shows only where
  CI [replays](docs/commands/verify.md#replay-a-red-run---replay) it, and a replay does not show that a test is good.
- **What counts as red.** A test selection is red only when its report lists a failed test; when a test file did not
  load, its report could not be read, or no test failed, that is an error, not red. Any other command is judged by
  its exit code alone, where `126` and `127` (not found or not executable) are errors. A red check is no proof that it
  tests the missing behaviour: see [the red run](docs/commands/verify.md#record-a-red-run---red).
- **An approval, an acceptance and a verdict are records, not proof.** The commands that record them refuse to run
  without an interactive terminal, but anyone who can write to the repository, including an agent with shell access,
  can edit `change.yaml` or the ledger directly. The gates govern what the CLI will do; they do not make the files
  tamper-proof. An approval by review proves only that a login named in `owners` approved at that commit; where agents act through an owner's account it proves no more than the label `owner-step`, and only the tool-call hook stands in the way: give agents their own GitHub identity before you set `approve_by_review: true` ([the review-approval job](docs/ci.md#the-review-approval-job)).
- **A loop has limits of its own.** The round count is a record, the agent writes the checks it loops against, and a block can be lifted by the agent: see [Limits of the loop](docs/loops.md#limits-of-the-loop).
- **Which failures the layers catch.** The CLI, the Claude Code hook and the CI guard each catch some failures and
  miss others; [`evals/GUARDS.md`](evals/GUARDS.md) is the table, generated from scenarios that `npm test` runs,
  misses included.
- **Line endings count.** An approval is a hash of the file's bytes, so a checkout that rewrites line endings makes every
  approval read `stale`: see [Line endings](docs/file-formats.md#line-endings).
- **A killed run can leave a temporary folder.** A command removes what it created in the temp folder before it ends, also on an error, SIGINT or SIGTERM, but for the owner step's copy `ivk-before-`, which it prints; SIGKILL, a machine that stops or an eval workspace the system will not let go of can leave `ivk-` folders until the next sweep, which removes ivk's own leftovers older than a day: see [Temporary folders](docs/temp-folders.md).
- **Archive is not safe against interruption or concurrent use.** Do not run two archives in one project at once, and
  check one that was killed part-way by hand: see [An interrupted archive](docs/commands/archive.md#an-interrupted-archive).
- **The hooks have limits of their own.** They bound a cooperating agent of a [chosen harness](docs/hooks.md#choose-the-harnesses) (`harnesses`; none named: Claude Code) and are not a security boundary: see [Limits of the hooks](docs/hooks.md#limits-of-the-hooks). They do not hold back product code while the intent gate is closed: rule 3 in `AGENTS.md` asks the agent to wait for the approval, and outside a zone nothing checks it. Among them: settings outside the project can turn hooks off, and an agent's edit can reach them where its harness lets it, but for Claude Code's machine settings once they hold the installed entry, where the hook also refuses turning hooks off in any project's settings; a project's `env` setting can decide which program the machine's entry runs; on a machine whose settings hold the installed entry, a copy, move or link onto an ivk project's folder or a folder above it (`cp x .`) is refused; a second hook or plugin added in a pull request is not a guard finding; Codex, opencode and Pi accept a second hook, plugin or extension an agent adds; a hook that a skill or an agent definition declares for itself is not read; and Windows path forms are covered only as far as tested. A raise of `default_risk` to a looser class is judged only by the guard. The hook refuses an agent's edit of the local view of the default branch, which `gate` reads the risk policy from: `git remote set-head origin` with a branch or `-d`, `git symbolic-ref` or `git update-ref` that writes or deletes a ref under `refs/remotes/origin/` (and `git update-ref --stdin`), `git branch -r -d origin/…`, and a local branch or tag named `origin/…`; `git fetch origin` brings the view up to date and is never refused. It does not see a fetch or push whose refspec writes under `refs/remotes/origin/` from another source, a change of the `origin` remote itself, a write of a file under `.git/`, or a program that edits a ref; the guard, which reads the base branch, is the check that binds.
- **A weakened hook file is noticed one call later.** The hooks protect a hook file by noticing its change: while one reads weaker than in the commit the branch shares with the default branch, every shell command and edit is refused but restoring and reading, in every harness ([details](docs/hooks.md#a-weakened-hook-file)). Not promised: the call that weakens a hook file runs; rewriting the launcher or other code the hook runs ends the check for that session; a session that ends before a stop hook answers (opencode has none) leaves it weakened for the next; a command that also moves the commit it compares with can hide the change; a command that removes the repository or the commits compared with turns the check off, as a project without that commit has none; while held, the project's own CLI path runs whatever file is there. A git that fails refuses every call: in a checkout git does not trust, the person runs `git config --global --add safe.directory <folder>`. The guard in CI binds in each case.
- **The guard binds only as a required check, and the label covers what is pushed after it.** Make `guard`
  required, turn on "Require branches to be up to date", and make `.github/workflows/**` a zone; a public
  repository also needs an Actions policy that allows `pull_request_target` for the guard workflow, or the
  check never reports: see [Hooks](docs/hooks.md#branch-protection-and-the-actions-policy). A notice the label turns a finding into names who each added record says made it; read it before merging. The guard judges a pull request from a fork; no real one has been seen yet. `gate` reads the [risk policy](docs/workflow.md#person-steps-and-a-lights-off-project) from the default branch as the checkout's git has it, so a stale or locally changed copy can open a gate by a policy the default branch does not hold; the guard, which reads the base branch, is the check that binds. A change folder is a plain folder: one that is a link is in no list of open changes, a command that names it exits `2`, `validate` reports it, and the [guard](docs/commands/guard.md) fails a pull request that makes the project folder, or anything in it, a link.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and [CLAUDE.md](CLAUDE.md) for the rules for people and agents working on Intent Verification Kit itself. A [review verdict](docs/ci.md#the-review-check) carries over a clean merge of `main` and nothing else: a rebase never carries,
a merge of `main` pushed with a fix needs a new verdict, and CI, not a reviewer, judged the code with `main`. A verdict counts from an account with write access, or from a named reviewer that did not write the pull request, also as a comment on a commit of the pull request; merging stays the owner's. Report a security problem as [SECURITY.md](SECURITY.md) says, not in an issue.

## License

MIT, see [LICENSE](LICENSE).
