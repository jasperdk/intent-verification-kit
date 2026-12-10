# OpenIntend

OpenIntend helps you and a coding agent agree on what a change should do. You
describe the outcome in a short Markdown file, called an **intent**, and approve
it. The agent turns that intent into examples and runnable checks. The CLI runs
the checks and keeps the results in your repository.

Suppose the next shift needs a note listing unfinished tasks. The agent can test
that an open task appears and a finished one stays off the note. What about a
cancelled task? All the checks can pass while the next shift still needs
information the agent left out. Once people use the note, you can record that it
**partly** met the intent and link a correction to the original change.
[Try the ten-minute handover walkthrough](examples/handover/README.md).

OpenIntend is a tool for intent-driven development, and this repository uses it for its
own development. The approach comes from [Intent-Driven Development](https://intentdrivendevelopment.org) (IDD).

## Documentation

- [The workflow](docs/workflow.md): who writes which files, risk classes, zones and gates.
- [Intents and specs](docs/intents-and-specs.md): intent files, specs, scenarios and deltas.
- [File formats](docs/file-formats.md): the project layout, every file under `openintend/` and the ledger.
- [Commands](docs/commands.md): exit codes, what commands share, and [one page per command](#commands).
- [Library](docs/library.md): what is public, the functions and the JSON Schemas.
- [Running a change as a loop](docs/loops.md): connect an agent, and the limits of the loop.
- [Hooks](docs/hooks.md): keep an agent to the process, and the limits of the hooks.
- [CI](docs/ci.md): what CI runs and the guard workflow.
- [Earlier workflow](docs/earlier-workflow.md) for changes opened under the original rules.
- [Not built yet](docs/not-built-yet.md) for planned features.
- [Development](docs/development.md) for tests, task issues and the evals.

[docs/README.md](docs/README.md) lists every page. See also the
[handover walkthrough](examples/handover/README.md) and the [evals](evals/README.md).

## Install

**1. Install the CLI from source.** You need Node.js 26 or later.

```sh
git clone https://github.com/Simplicitdk/OpenIntend.git
cd OpenIntend
npm ci
npm run build
npm link
```

**2. Open a terminal at the root of the repository where you want to use it.**
Preview the setup, then apply it.

```sh
openintend init --dry-run
openintend init
```

`init` creates the `openintend/` folder and writes the agent's instructions in
`AGENTS.md`. If you need a line in `.gitattributes` or a reference from an
existing `CLAUDE.md`, it prints the text for you to add.

**3. Start your first change.** Give the change a name and identify the part of
the system it affects (its **capability**). In a terminal, `new` asks for the
intent one question at a time. After setup, commands work from any subfolder of
the project.

```sh
openintend new shift-handover --capability shift-handover
openintend status shift-handover
```

## The workflow in brief

Every change `openintend new` starts (`flow: 2`) follows the intent-driven workflow. The workflow was called "intent-first" before; the archive, the ledger and dated documents still use that name.

A person makes three decisions on a change, in this order: **approve** the intent,
before any work is built; **accept** the verified result, before it is archived (only
at `high` risk, and only when a check leaves something to judge); and give a
**verdict** on the archived result once it is in use.
`openintend status <change>` says at any point what is next and whose step it is.

```mermaid
sequenceDiagram
    accTitle: From intent approval to a verdict in use
    accDescr: The owner approves the intent. The agent builds and asks OpenIntend to verify the work. After checks pass and any required acceptance is recorded, the agent archives the change. Later the owner can record a verdict.
    actor Owner
    participant Agent
    participant CLI as OpenIntend CLI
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

- **Before work starts**, you run `openintend approve <change>` in a terminal.
  That approval covers the intent and the change settings that affect the gate.
- **While building**, the agent first runs `openintend verify <change> --red`, before
  writing product code: the checks of each new scenario must be seen failing
  ([red before green](docs/intents-and-specs.md#red-before-green)). Then it runs
  `openintend verify <change>` and reads the results in `fidelity.md`. If the intent leaves a question too important to
  guess, the agent records it with `openintend block` and hands it back to you.
  A harness can use `openintend loop` to decide whether to start another round.
- **Before archive**, a high-risk change needs your acceptance if a row is unchecked or your last answer was
  `fix`. A project can tune this, and the intent sections each risk class requires, with its [risk
  policy](docs/workflow.md#the-risk-policy). You can accept, request a fix, or reopen the intent. `archive` can
  reuse a passing run if the checked files still match. Otherwise it runs the checks again.
- **Closing a change.** The closing pull request (the one that completes the build; for a change with a
  `tasks.md`, that of the last task) ends with `openintend archive <change>`, so merging one pull request
  finishes the change: the code, the spec, the verify run and the archive land together. There are two
  exceptions, and an implementer who leaves the archive out says in the pull request which applies: an
  acceptance is asked (by default `high` risk with an unchecked row, or the last acceptance answered `fix`; the
  risk policy can change when; `accept` works on files on the default branch, so the change is merged, accepted,
  and archived in a second pull request), or the intent gate is closed. A review fix or a merge of the default
  branch after the archive starts with `openintend archive <change> --undo`, then verify and archive again.
- **Outcomes are checkable before the merge.** An outcome must be checkable in the closing pull request. What
  only shows once the work is merged or in use belongs to the verdict or to a later change.
- **After people use the change**, you can record a verdict of `met`, `partly` or `missed`. The ledger keeps that
  judgment alongside the history of the work. For example, start a correction with
  `openintend new handover-fix --capability shift-handover --corrects shift-handover`.

Who writes which files, when a design or a task list is worth writing, the risk
classes, zones and the gates are in [docs/workflow.md](docs/workflow.md).

## Terminology

| Framework term | In OpenIntend | Note |
|---|---|---|
| Intent Specification | An intent file (`intent.md`) and a spec (`spec.md`) | Split in two: the person writes and approves the intent; the agent derives the spec from it, and nobody approves the spec. |
| Intent, Domain Context, Constraints, Ethical Considerations; Out of Scope (OpenIntend's own) | The same headings in `intent.md` | Used as the framework uses them; Out of Scope is not an element of the framework. |
| Success Criteria, Validation | The intent's Outcomes; the spec's criteria, scenarios and `CHECK:` lines | The headings Success Criteria and Validation are used only by the old format of the earlier workflow. |
| Human Gate | A gate, asked with `openintend gate <change> <step>` | A step stays closed until a person's recorded decision opens it. |
| Autonomy Boundary | The owner-only steps `approve`, `accept`, `verdict` and `fidelity --review`, and the zones of `force_high` | See [Zones: the Autonomy Boundary](docs/workflow.md#zones-the-autonomy-boundary). |
| Risk Dial; Red, Amber and Green | Not built | A Risk Dial is not a risk class: `low`, `standard` and `high` decide what an intent must hold and whether an acceptance can be asked, and do not move with the verdicts. Red, Amber and Green are not built. |
| Intent Fidelity | The fidelity report (`fidelity.md`) and the owner's verdict (`met`, `partly`, `missed`) | Not a percentage here: the verdict is a word. The overall score of an earlier-workflow fidelity report is computed from the report's rows, not measured in use. |
| Intent Hierarchy, Intent Promotion, Maturity Model, Human Layer and AI Layer | Not built | OpenIntend has none of these. |

"IDD" and "intent-driven development" also name unrelated things: intent-driven.dev; intent-driven-development.com and
its `intent-cli`; the CircleCI article on intent-driven development; the Medium article "5 IDD architect decisions";
and [ArcBlock/idd](https://github.com/ArcBlock/idd), a Claude Code plugin that writes "Intent Driven Development".
OpenIntend follows only [intentdrivendevelopment.org](https://intentdrivendevelopment.org) and takes no terms from the others.

## Commands

Every command exits `0` on success, `1` when the workflow refuses or a check fails, and
`2` for wrong usage or a project file it cannot use; for [`loop`](docs/commands/loop.md)
the exit code is the answer. Every option is on its command's page; what they share is in [docs/commands.md](docs/commands.md).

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
| [`show`](docs/commands/show.md) | Outline a change or a capability | anyone |
| [`approve`](docs/commands/approve.md) | Approve the intent, before any work is built; [`--all`](docs/commands/approve.md#openintend-approve---all---no-pr) every intent that waits | a person |
| [`verify`](docs/commands/verify.md) | Run the checks, or `--list` them | anyone |
| [`accept`](docs/commands/accept.md) | Accept the verified result of a `high` change, before it is archived, when a row is unchecked | a person |
| [`archive`](docs/commands/archive.md) | Publish on the latest passing run, or run the checks again first; `--undo` takes back an unmerged archive | anyone |
| [`verdict`](docs/commands/verdict.md) | Judge an archived result in use | a person |
| [`ledger`](docs/commands/ledger.md) | List archived changes, verdicts and corrections per risk class; `--check` the chain and the canonical files | anyone |
| [`hooks install`](docs/commands/hooks.md#openintend-hooks-install), [`hooks status`](docs/commands/hooks.md#openintend-hooks-status---json) | Install the hooks that keep agents to the process, or show their state | anyone |
| [`skills install`](docs/commands/skills.md#openintend-skills-install---dry-run), [`skills status`](docs/commands/skills.md#openintend-skills-status) | Install the skill that leads an agent to the spec instructions (its effect is not measured yet), or show its state | anyone |
| [`hook`](docs/commands/hook.md) | Answer a harness's hook (run by the harness) | a harness |
| [`guard`](docs/commands/guard.md) | Report every way a branch breaks a process rule | anyone, CI |
| [`override`](docs/commands/override.md) | Write the owner's own edit of an approved file a hook refuses | a person |
| [`fidelity`](docs/earlier-workflow.md) | Prepare and review the fidelity report; belongs to the earlier workflow | anyone; `--review` a person |

The commands a person runs, `approve`, `accept`, `verdict` and `fidelity --review`, commit what they recorded and
open a pull request for it: see [An owner step opens its own pull request](docs/commands.md#an-owner-step-opens-its-own-pull-request). `publish:` in `config.yaml` sets another route than `github`: `none`, or a `command` of your own,
run with your permissions and reported by the guard when changed ([details and a GitLab recipe](docs/file-formats.md#publishing-owner-steps)). A project can replace the templates, in
`openintend/templates/`, and add rules, in `openintend/instructions/`: see [Project guidance](docs/commands/instructions.md#project-guidance).

**Use from code.** The public interface is the CLI (commands, options, exit codes, `--json` output), the library and
the JSON Schemas in `schemas/` of every file format and `--json` output.
`import { parseIntentFile } from 'openintend'` also gives `validateIntentFile`, `parseSpec`, `validateSpec`,
`parseDelta`, `checkDelta` and `loadChange`, with their types. Everything else may change in any release: see
[docs/library.md](docs/library.md).

## Event commands

An `on:` map in `config.yaml` names shell commands to run after a change is `approved`, `verified`, `blocked`,
`accepted` or `archived` ([details](docs/file-formats.md#event-commands)). They run with the permissions of
whoever runs the step; what they send leaves the project. The guard sees only the files an `approved` or
`accepted` command names, not what they import or call: use a program outside the repository or a self-contained
file that imports nothing else from it.

## Limits

- **A spec is a script.** `verify` and `archive` run commands taken from files in the
  repository, with the permissions of whoever runs them. Read a spec before you run
  it, as you would a script.
- **A change after an acceptance is recorded and shown, not refused.** It does not close the `accept` gate or ask
  anyone again: code changed after an acceptance is archived when its checks pass. A line that says nothing changed
  says only that the person saw the files that were published, not that the result is right; one that says files
  changed (other merged work counts too) does not say it is wrong: see [its page](docs/commands/archive.md#files-changed-after-an-acceptance).
- **A `high` change whose checks all pass is archived with nobody looking.** The agent
  that did the work also wrote the checks, and a person is asked only about what the
  spec declares unchecked. Work that is wrong in a way its own checks do not see goes
  through; the verdict is where that is found out. A ledger line with `"review":null`
  at `high` says nobody was asked to accept the result.
- **A passing check proves only what the command tests.** The agent writes both the scenario and the check, so
  `verify` cannot show that the intent was met. A command that matches no test, such as a mistyped test name, can
  still exit `0` and pass; for a change with `red: required` such a check passes in the red run too, so it is never
  seen red and the change does not verify. The verdict is the measurement.
- **A red run is a record, not proof of order.** `verify.yaml` is a file an agent can
  write, like every other record here, and a red run written by hand is not detected.
  Red is bound to the spec's text and commands, not to the files a command runs: a test
  file weakened after its red run, with the command unchanged, is not seen.
- **What counts as red.** A test selection is red only when its report lists a failed test; when a test file did not
  load, its report could not be read, or no test failed, that is an error, not red. Any other command is judged by
  its exit code alone, where `126` and `127` (not found or not executable) are errors. A red check is no proof that it
  tests the missing behaviour: see [the red run](docs/commands/verify.md#record-a-red-run---red).
- **An approval, an acceptance and a verdict are records, not proof.** The commands that
  record them refuse to run without an interactive terminal, but anyone who can write
  to the repository, including an agent with shell access, can edit `change.yaml` or
  the ledger directly. The gates govern what the CLI will do; they do not make the
  files tamper-proof.
- **A loop has limits of its own.** The round count is a record, the agent writes the checks it loops against, and a
  block can be lifted by the agent: see [Limits of the loop](docs/loops.md#limits-of-the-loop).
- **Which failures the layers catch.** The CLI, the Claude Code hook and the CI guard
  each catch some failures and miss others; [`evals/GUARDS.md`](evals/GUARDS.md) is the
  table, generated from scenarios that `npm test` runs, misses included.
- **Line endings count.** An approval is a hash of file content, byte for byte. If git
  rewrites line endings on checkout (`core.autocrlf` on Windows), every approval reads
  `stale` there. Keep the project's files the same on every platform with a line in
  `.gitattributes`: `openintend/** text eol=lf`.
- **Archive is not safe against interruption or concurrent use.** If it is killed
  part-way, check by hand that the canonical intent and spec are the new ones, that
  the change folder is under `changes/archive/`, and that the ledger has one line for
  the change. Do not run two archives in one project at once.
- **The hooks have limits of their own.** They bound an agent that cooperates with its harness and are not a
  security boundary: see [Limits of the hooks](docs/hooks.md#limits-of-the-hooks).

## Contributing

See [docs/development.md](docs/development.md), and [CLAUDE.md](CLAUDE.md) for the rules
for people and agents working on OpenIntend itself.

## License

MIT, see [LICENSE](LICENSE).
