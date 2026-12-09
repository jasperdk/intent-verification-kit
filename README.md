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

This repository uses OpenIntend for its own development. The approach comes from
[Intent-Driven Development](https://intentdrivendevelopment.org).

## Contents

**Using OpenIntend**

- [Install](#install) and [follow your first change](#the-workflow-in-brief).
- [Project layout](#project-layout) shows where to find [intents](#intent-files), [specs](#specs) and [deltas](#deltas).
- [Risk classes](#risk-classes) and [gates](#changes-and-gates) explain when the owner needs to act.
- [Commands](#commands) lists the CLI commands and who can run them.
- [Running a change as a loop](#running-a-change-as-a-loop) shows how to connect an agent.
- [Hooks](#hooks) keep an agent to the process: install them, check that they are current, and the owner's way through.
- [Fidelity reports](#the-fidelity-report-and-verifyyaml), [the ledger](#the-ledger) and [limits](#limits) explain what the results tell you.

**Working on OpenIntend**

- [Earlier workflow](#changes-opened-before-the-intent-first-workflow) for changes opened under the original rules
- [Not built yet](#not-built-yet) for planned features
- [Development](#development) for tests, CI and contributing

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
- **While building**, the agent runs `openintend verify <change>` and reads the
  results in `fidelity.md`. If the intent leaves a question too important to
  guess, the agent records it with `openintend block` and hands it back to you.
  A harness can use `openintend loop` to decide whether to start another round.
- **Before archive**, a high-risk change needs your acceptance if a row is
  unchecked or your last answer was `fix`. You can accept, request a fix, or
  reopen the intent. `archive` can reuse a passing run if the checked files still
  match. Otherwise it runs the checks again.
- **Closing a change.** The closing pull request (the one that completes the build;
  for a change with a `tasks.md`, that of the last task) ends with
  `openintend archive <change>`, so merging one pull request finishes the change: the
  code, the spec, the verify run and the archive land together. There are two
  exceptions, and an implementer who leaves the archive out says in the pull request
  which applies: an acceptance is asked (`high` risk with an unchecked row, or the last
  acceptance answered `fix`; `accept` works on files on the default branch, so the
  change is merged, accepted, and archived in a second pull request), or the intent
  gate is closed. A review fix or a merge of the default branch after the archive
  starts with `openintend archive <change> --undo`, then verify and archive again.
- **Outcomes are checkable before the merge.** An outcome must be checkable in the
  closing pull request. What only shows once the work is merged or in use belongs to
  the verdict or to a later change.
- **After people use the change**, you can record a verdict of `met`, `partly`
  or `missed`. The ledger keeps that judgment alongside the history of the work.
  For example, start a correction with
  `openintend new handover-fix --capability shift-handover --corrects shift-handover`.

### Who writes which files?

| Author | Files | What they tell you |
|---|---|---|
| You, or an agent drafting for you | `intents/<capability>/intent.md` (or `delta.md`) | What should be true for the people using the capability, and which constraints must hold |
| The CLI | `change.yaml` | Which change this is, its risk and the owner's recorded decisions |
| The agent | `specs/<capability>/spec.md` (or `delta.md`) | Which examples and commands check the intent, and what the agent assumed |
| The CLI | `fidelity.md`, `verify.yaml`, `loop.yaml` | The latest results, the verification history and the rounds or blocks in the loop |

A small change can be built from its intent and spec. A design is optional and
depends on the size of the change and its risk. Write `design.md` for a change
that spans several modules, introduces an interface, file format or exit code,
or carries a decision a reader would have to guess. Write one at high risk
unless the change is trivial. If a task description differs from it, the design wins.

A task list is optional. Use `tasks.md` to split work across several pull requests
or workers that run in parallel, and record completed tasks in `progress.md`.
`openintend new` writes neither the design nor the task list. Tasks are not a step of the workflow.
The agent can print either template with `openintend instructions design` or
`openintend instructions tasks`. [Creating issues from a task list](#task-issues).

## Project layout

Read `openintend/changes/<change>/` to see work in progress. Read
`openintend/intents/<capability>/` to see the published intent and spec.
When the agent archives a change, the CLI updates the published files, moves
the change folder into the archive and appends a line to the ledger.

```
openintend/
  config.yaml                       project settings
  ledger.jsonl                      one line per archived change and per verdict; append-only
  intents/
    <capability>/intent.md          the source of truth: what a person asked for
    <capability>/spec.md            what the agent derived from it; replaced at archive
    <capability>/capability.yaml    the risk the capability is stored at
  changes/
    <change>/
      change.yaml                   ID, risk, flow, implementer, corrects, approvals, acceptances (key reviews:)
      intents/<capability>/intent.md   the intent as this change wants it, or
      intents/<capability>/delta.md    what changes in an existing capability's intent
      specs/<capability>/spec.md       the spec as this change wants it, or
      specs/<capability>/delta.md      what changes in an existing capability's spec
      design.md                     optional: how the change will be built; not approved
      tasks.md                      optional: the tasks of a change that is split; not approved
      progress.md                   optional: which of those tasks are done; not approved
      issues.yaml                   optional: per-task issue data; not approved
      verify.yaml                   every verify run, written by verify and archive
      loop.yaml                     the rounds, stops and blocks of the change's loop
      fidelity.md                   the report written by the last verify run
      reviews/01/, 02/, ...         what was shown, per acceptance (high risk), and
                                    files.txt: the path and hash of each accepted file
    archive/YYYY-MM-DD-<change>/    finished changes, moved here whole
```

A **capability** is one thing the system can do, named by its folder path under
`intents/`. Nested folders such as `billing/invoices` are allowed. No segment of a
capability path may be `intent.md`, `delta.md`, `spec.md` or `capability.yaml`, in
any case (`Intent.md` too), the files OpenIntend reads or writes in a capability
folder: `new` refuses such a path, `validate` reports it as
`reserved-capability-name` and `archive` refuses a change that touches one. A project
that already has such a capability must rename it. A **change** is a folder under
`changes/` that is not in `archive/`.

`config.yaml`:

```yaml
version: 1
project: my-app            # a label for people; not read
default_risk: standard    # low, standard or high; standard when omitted
verify:
  timeout_seconds: 600    # time limit per check command for verify and archive; 600 when omitted
loop:
  max_rounds: 20          # the round budget `new` gives a change; 20 when omitted
  no_progress_rounds: 3   # rounds with the same failing checks before the loop stops; 3 when omitted
force_high:               # zones: paths only a change at high risk may touch; none when omitted
  - "src/auth/**"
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
| `default_risk` | The risk of a change or canonical capability that declares none | `standard` | `low`, `standard`, `high` | `new`, `validate`, `status`, `verify`, `archive` and every command that loads a change |
| `verify.timeout_seconds` | The time limit per check command; `verify: <seconds>` is a short form | `600` | a number above zero | `verify`, `archive` |
| `loop.max_rounds` | The round budget `new` gives a change | `20` | a whole number above zero | `new` |
| `loop.no_progress_rounds` | Rounds in a row with the same failing checks before the loop stops | `3` | a whole number above zero | `loop`, `status` |
| `force_high` | The [zones](#zones-the-autonomy-boundary): paths only a change at high risk may touch | no zones | a list of path patterns | `guard`, `validate` |

A command that reads a key refuses a value it does not accept as a broken project file
(exit `2`). A project-wide `validate` checks the whole config first: a key that is not
in the table is the warning `config-unknown-key`, naming the nearest key when one is
spelled close to it (`did you mean "max_rounds"?`); a value a command would refuse is
the error `config-invalid-value`, with that command's message; a `version` other than
`1` is the warning `config-unknown-version`. A key that is designed but not read by
this version would be the warning `config-not-read`; no key is in that state now.
Unknown keys are warnings, not errors, so a config written for a newer version still
works with an older one.

## Intent files

An intent says why a capability exists and what must be true once it is built, in
the language of the people it serves. It holds no scenarios and no checks. It has a
title and up to six second-level headings, spelled as here (case does not matter):

```markdown
# Shift handover

## Intent
Why this exists, the problem, and what success looks like for the people it serves.

## Domain Context
Terms and entities, in the project's own language.

## Outcomes

### Outcome: The next shift knows what is left
Someone coming on shift can see what still has to be done without asking anyone.

## Constraints

### Constraint: Read only
The handover never changes the task list.

## Out of Scope
What this deliberately does not do.

## Ethical Considerations
Who is affected, what harm could arise, whether this should exist.
```

- Outcomes are `### Outcome: <name>` under Outcomes: one or two sentences about what
  is true for a person or a system once the work is done. Constraints are
  `### Constraint: <name>` under Constraints. The other four elements are prose.
- An intent holds no scenarios: a `#### Scenario:` heading or a `GIVEN`, `WHEN` or
  `THEN` list line is the error `scenario-in-intent`. They belong in the spec.
- Names must be unique within an intent, compared without regard to case.
- Headings inside fenced code blocks are ignored.
- An element that holds only an HTML comment counts as empty.

Which elements a file needs depends on its risk; see [Risk classes](#risk-classes).

## Specs

The agent writes the spec after the intent is approved
(`openintend instructions spec` explains it). It lives at
`specs/<capability>/spec.md` in the change, and at `spec.md` beside the canonical
`intent.md` once archived:

```markdown
# Spec: shift-handover

## Criteria

### Criterion: The note lists outstanding tasks
Serves: The next shift knows what is left
The handover SHALL list the title of every task that is not done.

#### Scenario: One task done, one open
- GIVEN two tasks, one of them done
- WHEN the handover is printed
- THEN only the open task's title appears
- CHECK: `npx vitest run tests/handover.test.ts -t "one done, one open"`

## Constraint Checks

### Constraint: Read only
- CHECK: `npx vitest run tests/handover.test.ts -t "does not write"`

## Assumptions

### Assumption: Cancelled tasks count as done
The intent does not mention them; nobody has to act on them.
```

- The title starts `Spec:`.
- A criterion has a `Serves:` line naming one or more outcomes or constraints of the
  intent, separated by commas. A name that itself holds a comma is written as the
  intent writes it: the line is matched against the intent's outcome and constraint
  names before it is split, the longest name first, so
  `Serves: A reason is picked, not composed, No ratings` names two outcomes. Double
  quotes (`Serves: "A reason is picked, not composed", No ratings`) still mark one
  name. Every name must exist in the intent. A criterion
  should say `SHALL` or `MUST` (a warning if not).
- At `standard` and `high`, every outcome is served by at least one criterion.
- Every criterion has a scenario with `WHEN` and `THEN`, and every scenario has at
  least one `CHECK:` line holding one shell command in backticks. The command runs
  from the project root; exit code `0` means it passed.
- Every constraint of the intent is served by a criterion or listed under Constraint
  Checks. A constraint no command can check says `- CHECK: none (reason)`; a scenario
  may not use `none`.
- An assumption records a decision the agent made where the intent was silent, using
  the intent's purpose to decide instead of guessing unseen.
- Names are unique, compared without regard to case.

### Finding the scenarios

For each criterion, look for places where the answer could change. Check the
edges of a range, times and time zones, repeated requests, errors, quantities
and units, identity and permissions. Give quality requirements a number and a
unit. At each limit, write an example exactly at the limit and one just outside.

| When a question comes up | What the agent records |
|---|---|
| The intent answers it | A scenario showing what a person or another system can observe |
| The intent is silent, but its purpose supports an answer | A named `### Assumption:` in the spec |
| The choice is too important to assume | A block with the question for the owner |

Use the domain's words in `THEN`. For a handover note, “the note lists Restock
gloves” is something the next shift can check. A call to `saveInvoice()` or a
reference to a source file describes the implementation.

`openintend instructions spec` prints this guidance for any harness. The agent
chooses the boundary cases. `validate` warns with `then-names-code` when a
`THEN` names a source file or a code-shaped call. Examples include `.ts` or
`.py` files, `store.save(order)` and `send_reminder(user)`. A one-letter
extension such as `.c` needs a stem of at least two characters. Text such as
`9 a.m.`, `row(s)` and `change.yaml` passes this check. The warning leaves the
exit code unchanged.

### Scenario classes

Every scenario, and the checks listed for each constraint under Constraint Checks,
is an *item*, and each item of a `flow: 2` change has one class:

| Class | When |
|---|---|
| `regression` | its text, its `CHECK` lines included, is the same as in the canonical spec (blank lines, trailing whitespace and `BASELINE` lines do not count) |
| `baseline` | it is not a regression and holds a `- BASELINE: <reason>` line: the agent declares that the code already behaves this way, and says why |
| `new` | everything else |

```markdown
#### Scenario: An empty list
- WHEN the note is written with no tasks
- THEN it says "nothing open"
- CHECK: `npx vitest run tests/note.test.ts -t "nothing open"`
- BASELINE: the note has said this since 0.3; this change only adds a heading
```

A passing check on a regression or a baseline says nothing about what the change
built; a new item's check is the one that shows the work. A capability with no
canonical spec (archived for the first time, or old-format) has no regressions, so
its existing tests can be taken in as baselines instead of being presented as new.

The `BASELINE` line goes beside the item's `CHECK` lines. `validate` reports a line
without a reason (`baseline-without-reason`), a second one in one item
(`baseline-repeated`), one outside a scenario or constraint check entry
(`baseline-misplaced`), and one on an item that is otherwise unchanged from the
canonical spec (`baseline-on-regression`), each with its line. `archive` publishes the
line with the spec; in the canonical spec it is a record, and an unchanged copy of it
in a later change is not reported. Apart from [red before green](#red-before-green),
which asks for a red run of each `new` item, classes change nothing about what
`verify`, `gate`, `accept` and `archive` accept: they are shown in
[`fidelity.md`](#the-fidelity-report-and-verifyyaml), `show`, `status` and the
[ledger](#the-ledger).

A missing spec is not an error for `validate`; `verify` and `archive` refuse a
capability that has an intent and no spec.

### Red before green

A check counts when it exits `0`, and on its own nothing shows that it could ever have
failed: a command that matches no test passes, and a check written after the code can
be fitted to it. So each `new` item's checks are seen failing before the code exists,
then seen passing.

1. Once the spec covers the change, and **before writing product code**, the agent runs
   [`openintend verify <change> --red`](#record-a-red-run---red). It runs the checks of
   the change's `new` and `baseline` items: each check of a new item must fail, each
   check of a baseline must pass. The run is recorded in `verify.yaml` as a red run.
2. The agent writes the code and runs `openintend verify <change>`, as before.

A new item is **seen red** when every one of its checks ended `failed` in one red run,
recorded against a hash of its text and `CHECK` lines (`BASELINE` lines left out). A
check that timed out, or a test selection that ran no test, is not red. A new check that
passes in a red run is a finding: the behaviour exists already (declare the item a
baseline with a reason) or the check tests nothing (a mistyped test name, a missing
assertion). A baseline whose check fails in a red run is not a baseline.

**Which changes it binds.** `openintend new` writes `red: required` into every
`change.yaml` it creates; the intent approval covers it, so removing or changing it
closes the `intent` gate. For such a *bound* change:

- `verify <change>` still runs every check, records the run and writes `fidelity.md`,
  but exits `1` while a new item is not seen red, naming each (`<capability> > <item>:
  new, no red on record`) and `openintend verify <change> --red`;
- `gate <change> archive` is closed with `no red: <n> new item(s)`, and `archive`
  refuses before any check runs, naming the same items;
- `status` and `loop` name `openintend verify <change> --red` as the implementer's next
  step, with the note `before writing product code`.

**An edit after red takes it away.** When a new item's text or `CHECK` lines change
after it was seen red, its red is *stale* and it counts as not seen red
(`<capability> > <item>: new, its red is stale: its text or a CHECK line changed after
red run <n>`). Before the code, run the red run again. Once the code passes, a check
cannot be shown failing any more: revert the edit, or declare the item a baseline with
a reason, which the owner reads. The ledger counts the items that ended that way.

Regressions and baselines never need a failing run; a red run does not run a
regression, and an item whose only check is `CHECK: none (<reason>)` has nothing to
run. The rule binds at every risk, and adds no step for a person. A change without
`red: required` (every change opened before the rule existed, and every change without
`flow: 2`) verifies, gates and archives as before; `verify --red` may be run on it and
is recorded and shown, but nothing requires it. A red run is a record the agent writes,
not proof that it came before the code: see [Limits](#limits).

### Change coverage

A change that alters what a capability must do has to bring the spec for it. `verify`
and `archive` refuse a `flow: 2` change, before any check runs and without writing
anything, while an outcome or a constraint it adds or modifies is not covered by the
change's own spec:

- **What counts as changed:** every outcome and constraint of a complete `intent.md`
  in the change, and the items under `ADDED` and `MODIFIED` of an intent delta.
  Removed items and `REPLACED` elements do not count.
- **The change's own spec:** a complete `specs/<capability>/spec.md` in the change, or
  the criteria and constraint checks under `ADDED` and `MODIFIED` of its
  `specs/<capability>/delta.md`. The canonical spec is not the change's own.
- **Covered:** an outcome is covered when a criterion of the change's own spec names
  it in `Serves:`; a constraint when such a criterion serves it or the change's own
  spec has a constraint check for it. Names compare without regard to case.

Where the old criterion still fits a modified outcome, restate it under `MODIFIED
Criteria`: that puts the judgement on record. The rule holds at every risk class. It
does not judge whether the criterion is a good test of the outcome. A change that adds
and modifies no outcome and no constraint is unaffected, and unchanged items are still
checked through the canonical spec.

## Deltas

For a capability that already has a canonical intent, a change may hold a `delta.md`
in place of the whole file, for the intent, the spec or both. A delta names only what
changes:

```markdown
# Delta: shift-handover

## MODIFIED Outcomes

### Outcome: The next shift knows what is left
Someone coming on shift sees what still has to be done, and what was cancelled.

## REMOVED Constraints

### Constraint: Read only
Why it is removed.

## REPLACED Out of Scope
The whole element as it should now read.
```

| Delta | Title | Operations |
|---|---|---|
| Intent (`intents/<capability>/delta.md`) | `# Delta: <capability>` | `ADDED`, `MODIFIED`, `REMOVED` Outcomes or Constraints; `REPLACED` Intent, Domain Context, Out of Scope or Ethical Considerations |
| Spec (`specs/<capability>/delta.md`) | `# Delta: <capability>` or `# Spec delta: <capability>` | `ADDED`, `MODIFIED`, `REMOVED` Criteria, Constraint Checks or Assumptions |

- `ADDED` names an item the canonical file lacks; `MODIFIED` and `REMOVED` one it has.
  A `MODIFIED` item is the whole item as it should now read (a criterion with its
  `Serves:` line and all its scenarios). A `REMOVED` item gives a reason.
- Between the title and the first operation a delta may hold only HTML comments, as
  the template does. Any other text there, any text under an operation that no item
  holds, and any heading outside every operation and item would not be applied, so
  `validate` reports it (`mislevelled-heading`).
- A capability folder holds an `intent.md` or a `delta.md`, never both.
- The merged file is the canonical file with the delta applied. `validate`, `show`,
  `verify`, the approval hash and `archive` read the merged files.

A canonical intent in the old format (with `Success Criteria`) cannot take a delta: a
change to it supplies a complete `intent.md` and a complete `spec.md`
(`delta-against-old-format`, `old-format-needs-complete-files`).

## Risk classes

Every change declares `risk: low | standard | high` in `change.yaml` (the project's
`default_risk` when omitted). Risk decides how much the intent must contain, and
whether a person accepts the result before it is archived:

| Risk | Elements `validate` requires in an intent | Asked of a person |
|---|---|---|
| `low` | Intent, and at least one outcome or one constraint | approve the intent |
| `standard` | plus Domain Context, at least one outcome | approve the intent |
| `high` | all six; Ethical Considerations and Out of Scope must not be empty | approve the intent; accept the verified result only when a row is unchecked |

An acceptance is asked only when there is something for a person to decide: at `high`
effective risk, when a row is `unchecked` or the latest acceptance answered `fix`. A row
is `unchecked` when nothing shows that it holds: a constraint whose only check is
`CHECK: none (reason)`, or an outcome or constraint that nothing in the spec serves. A
`high` change in which every row is checked is archived when its checks pass, with
nobody asked, and its ledger line says so (`"review":null`). Failed checks are never
a person's choice: a change whose checks do not all pass is not archived, whatever
anyone answers.

A capability keeps the risk it was archived with in `capability.yaml`. Archiving a
later change never lowers it: the stored risk becomes the higher of the two. A
change's **effective risk** is the higher of its own risk and the stored risk of every
capability it touches; it decides the elements `validate` requires, whether an acceptance
is asked, and the `risk` in the ledger. `approve` and `status` show it when it is
higher than the change's.

## Zones: the Autonomy Boundary

Some decisions and actions are never delegated to an agent alone. Intent-driven
development calls that line the
[Autonomy Boundary](https://intentdrivendevelopment.org/concepts/autonomy-boundary/).
In OpenIntend it has two parts. The owner-only steps, `approve`, `accept` and
`verdict`, bound the decisions: an agent never records one. **Zones** bound places in
the code: paths where a mistake is costly, which an agent changes only as part of a
change whose intent the owner approved at `high` risk.

The owner names the zones once, under `force_high` in `config.yaml`:

```yaml
force_high:
  - "src/auth/**"             # security: sign-in, sessions, permissions
  - "src/billing/tax/**"      # compliance: rules a regulator checks
  - ".github/workflows/**"    # what runs the checks
```

Good zones are security and compliance paths, and the code that enforces your own
process. Keep the list short: a zone makes every change that touches it `high`, and a
list that covers most of the code brings back the uniform review that risk classes
exist to remove. Outside the zones nothing changes, and nobody is asked anything new.

A pattern is a path relative to the project root, with `/` between segments:

- `*` matches any characters within one segment, and `?` one character other than `/`;
- `**` as a whole segment matches any number of segments, none included
  (`src/**/keys.ts` matches `src/keys.ts` and `src/a/b/keys.ts`); elsewhere it matches
  any characters;
- a pattern also matches every file under a folder it matches: `src/auth` and
  `src/auth/**` are the same zone;
- matching is case-sensitive, and decided by the path and the patterns alone.

A missing `force_high`, an empty one and `[]` mean no zones. `validate` reports a
`force_high` that is not a list of patterns, or a pattern that starts with `/`, holds
a backslash, an empty segment or a `.` or `..` segment, as `force-high-invalid`
(error), and a pattern that matches no file of the project as `force-high-no-match`
(warning).

The [guard](#openintend-guard-base---head-dir) enforces the zones on every pull request:

- **A zone path needs a covering change.** Each file the pull request adds, changes or
  removes in a zone (of the base branch or of the pull request) is a finding unless a
  change with `flow: 2`, `risk: high` and an approved intent covers the pull request:
  one that is open and that the pull request works on (it changes a file in the
  change's folder, such as its spec or `verify.yaml`), or one the pull request
  archives. One covering change covers every zone path of the pull request. The
  finding names the path and the zone:

  ```
  src/auth/session.ts: in the zone "src/auth/**" (force_high in openintend/config.yaml), and no change at high risk with an approved intent covers this pull request. Do this work in a change with "flow: 2" and "risk: high"; raising a change's risk to high is an edit of its change.yaml that the owner approves.
  ```

  To resolve it, do the work in a `high` change: start one with
  `openintend new <id> --risk high`, or set `risk: high` in the change's `change.yaml`,
  which closes its intent gate until the owner runs `openintend approve <id>` again.
- **The zones cannot be shrunk unnoticed.** Removing a zone, narrowing it
  (`src/**` to `src/api/**`), or removing `force_high` is a finding:
  `openintend/config.yaml: the zone "src/**" was removed or narrowed.` Adding a zone
  or widening one is not. Whether a new pattern covers an old one is decided from the
  two patterns; where the guard cannot show it, it reports.

Only the owner's label `owner-step` turns these findings into notices. No option,
environment variable or file an agent can set waives them. Changes archived before a
zone existed are never reported: the guard looks only at what a pull request changes.

## Changes and gates

`change.yaml` is written by `openintend new` and by the CLI after that:

```yaml
id: shift-handover            # must equal the folder name
risk: standard
flow: 2                       # every change new writes has it
loop:
  max_rounds: 20              # optional: how many rounds the change's loop gets
red: required                 # written by new: red before green binds the change
implementer: agent:claude     # "human" or "agent:<name>", never a person's name
created: 2026-12-01
corrects: [shift-handover-old] # optional: archived changes this change corrects
capabilities: [reports]       # optional: capabilities touched beyond intents/ and specs/
performers:                   # optional; who did each step
  intent: human
  spec: agent:claude
  implement: agent:claude
approvals: []                 # written by `openintend approve`
reviews: []                   # acceptances, written by `openintend accept`
```

- A change ID starts with a letter or digit and may contain letters, digits, `.`, `_`
  and `-`. `archive` is not allowed as an ID.
- `implementer` and each performer is exactly `human` or `agent:<name>`: nothing
  before or after it, and no space or line break in the name. People are never named
  here or in the ledger; approvals and acceptances record a name, because accountability
  is their purpose.
- `loop.max_rounds` is the round budget of the change's loop: a whole number above
  zero. A change without the key has no budget. Any other value, or a `loop:` that is
  not a map, is a broken project file (exit `2`). It is read only for a change with
  `flow: 2`. The key is approved with the intent, and
  [`openintend loop`](#openintend-loop-change---json) counts the rounds against it.
- `red: required` binds a `flow: 2` change to [red before green](#red-before-green).
  `new` writes it into every change it creates. It is read only for a change with
  `flow: 2`; without the key the change is unbound. Any other value is a `validate`
  error (`red-unknown`) on `change.yaml`.
- `flow` may only be `1` or `2`; a change without `flow: 2` follows
  [the earlier workflow](#changes-opened-before-the-intent-first-workflow).
  `corrects` must be a list of change IDs, `capabilities` a list of capability paths,
  and every `reviews:` entry a complete acceptance record (`seq`, `n`, `by`, `at`,
  `decision`, `intent`, `spec`, and optionally `reason`, `run`, a positive whole
  number, `state`, a hash, and `files`, `verified`, `changed` or `unknown`); `decision` is an answer, `accept`, `accept-with-gaps`, `fix` or
  `revise-intent`, or one of the earlier words `accept-deviation`, `correct` and
  `reopen`, read as before. Anything else is a broken project file: every command that reads the change
  exits `2`. For a change without `flow: 2` a `reviews:` entry must at least be a map
  with a numbered `seq`; one that is not is a broken project file too.
- A change may hold only `specs/` and no `intents/`: the agent derives the spec again
  from an unchanged intent, for instance to correct an assumption. It still takes one
  approval, which covers `change.yaml`, and its `change.yaml` lists the capabilities it
  touches under `capabilities:`.

A change has three gates:

| Gate | What opens it | `low` | `standard` | `high` |
|---|---|---|---|---|
| `intent` | `openintend approve <change>` by a person | asked | asked | asked |
| (derive and implement) | the `intent` gate being open | | | |
| `accept` | `openintend accept <change>` by a person, after a passing verify | | | asked when a row is unchecked |
| `archive` | the latest run passed and no file has changed since, or every check passes when `archive` runs them; for a change with `red: required`, every new item was also [seen red](#red-before-green) | | | |

- The approval covers `change.yaml` (its `id`, `risk`, `corrects` and `capabilities`,
  not `implementer` or `performers`) and every file under the change's `intents/`, by
  hash. An edit to either closes the `intent` gate (`stale`).
- It also covers the round budget, `loop.max_rounds`, of a change that has one. So the
  budget is the owner's: an agent that changes it closes the gate. A change without
  the key hashes as it did before the key existed, so approvals recorded earlier hold.
  The same holds for `red: required`: removing or changing it closes the gate, and a
  change without it hashes as before.
- The approval also records the hash of each canonical intent the change touches, as
  it was when approved (`base`). A capability the change supplies a complete
  `intent.md` for is bound to that whole canonical intent: if it changes, the gate is
  closed (`canonical changed`) and the person approves again.
- A capability the change alters with a `delta.md` is bound only to the delta's
  *named items*: each outcome or constraint it lists under `MODIFIED` or `REMOVED`,
  and each name it lists under `ADDED`. The approval records, under `bound:`, a hash
  of each named item's text in the canonical intent (`null` when there is none). The
  archive of another change that alters the canonical intent without touching a named
  item is unrelated, and the gate stays open: the owner is not asked to approve the
  same delta again. When another archive alters or removes a named item, or adds one
  under a name the change adds, the gate closes and the reason names the item:
  `canonical changed: <capability>: <Kind> "<name>" altered by another archive`
  (`removed`, `added`). A `REPLACED` section names no item. An approval recorded
  before `bound:` existed is bound the same way: the canonical intents it was made on
  are found in the git history by their `base` hash; without git or that history it
  closes on any change, as before.
- Edits to the spec, `design.md` or `tasks.md` close nothing.
- There is no separate approval of the archive at any risk.

## Commands

Every command exits `0` on success, `1` when the workflow refuses or a check fails,
and `2` for wrong usage, a broken project file, or when no project is found. For
[`loop`](#openintend-loop-change---json) the exit code is the answer: `0` stop, `1`
continue. A project
file that is there but cannot be read, such as a canonical `intent.md` without read
permission, is a broken project file: the command prints one line,
`Cannot read <path>: <reason>`, and writes nothing.

| Command | What it does | Who |
|---|---|---|
| [`init`](#openintend-init---risk-class---dry-run---json) | Make a folder a project and tell its agents the rules | anyone |
| [`new`](#openintend-new-id---risk-class---implementer-who---capability-path---corrects-change---max-rounds-n---no-guide) | Start a change | anyone |
| [`validate`](#openintend-validate-path---risk-class---json) | Check intents, specs and deltas | anyone |
| [`gate`](#openintend-gate-change-step---json) | Is a step open? | anyone |
| [`status`](#openintend-status-change---json) | Where a change stands and what is next | anyone |
| [`loop`](#openintend-loop-change---json) | May the agent stop? Exit `0` stop, `1` continue | anyone |
| [`block`](#openintend-block-change---reason-text---item-name-openintend-block-change---lift) | Hand a change back to the owner, or lift that block | anyone |
| [`instructions`](#openintend-instructions-artefact---json) | Explain a file and print its template | anyone |
| [`show`](#openintend-show-name---json) | Outline a change or a capability | anyone |
| [`approve`](#openintend-approve-change-step) | Approve the intent, before any work is built; [`--all`](#openintend-approve---all---no-pr) every intent that waits | a person |
| [`verify`](#openintend-verify-change---json---results-path-openintend-verify-change---list---json) | Run the checks, or `--list` them | anyone |
| [`accept`](#openintend-accept-change) | Accept the verified result of a `high` change, before it is archived, when a row is unchecked | a person |
| [`archive`](#openintend-archive-change---fresh---undo---json) | Publish on the latest passing run, or run the checks again first; `--undo` takes back an unmerged archive | anyone |
| [`verdict`](#openintend-verdict-change-metpartlymissed) | Judge an archived result in use | a person |
| [`ledger`](#openintend-ledger---check---json) | List archived changes, verdicts and corrections per risk class; `--check` the chain and the canonical files | anyone |
| [`hooks install`](#openintend-hooks-install), [`hooks status`](#openintend-hooks-status---json) | Install the hooks that keep agents to the process, or show their state | anyone |
| [`hook`](#openintend-hook-harness-event) | Answer a harness's hook (run by the harness) | a harness |
| [`guard`](#openintend-guard-base---head-dir) | Report every way a branch breaks a process rule | anyone, CI |
| [`override`](#openintend-override-change-file---from-path---no-pr) | Write the owner's own edit of an approved file a hook refuses | a person |

`fidelity` belongs to [the earlier workflow](#changes-opened-before-the-intent-first-workflow).

The commands a person runs, `approve`, `accept`, `verdict` and `fidelity --review`,
commit what they recorded and open a pull request for it: see
[An owner step opens its own pull request](#an-owner-step-opens-its-own-pull-request).

### `openintend init [--risk <class>] [--dry-run] [--json]`

Makes the current folder an OpenIntend project, or brings one up to date. It creates
what is missing of:

- `openintend/config.yaml`, with `version: 1` and `default_risk: <class>`
  (`--risk`, default `standard`);
- an empty `openintend/ledger.jsonl`;
- the folders `openintend/intents/` and `openintend/changes/`;
- the instructions block in `AGENTS.md`, creating the file when there is none.

The instructions block is OpenIntend's text for the agents of the project, between two
marker lines:

```
<!-- openintend:begin (written by "openintend init", which replaces the text between these markers: edit outside them) -->
## OpenIntend
...
<!-- openintend:end -->
```

It states the four rules that are never broken (no approval, acceptance, review or
verdict recorded by an agent; no edit to an approved file of an open change; the gate
checked before implementing; no hand edit to the ledger, canonical intents, the
archive or a `loop.yaml`), the commands an agent runs on a change (`gate`, `status`,
`validate`, `verify`, `loop`, `block`, `archive`), the owner's commands, the
[loop contract](#running-a-change-as-a-loop) as `openintend instructions loop`
prints it, and that `openintend instructions <artefact>` prints how to write each
file. It names no person and nothing of any one repository. The rules keep the
numbers the hooks cite when they refuse a call. The block binds only an agent that
cooperates with it: the hooks and a CI guard, where the project installs them, are
what check the rules, and the block says so.

Run again, `init` creates only what is missing and replaces its block only when the
text of this version differs. It never overwrites `config.yaml` (with `--risk` it
says the option was not applied), the ledger, an intent or a change, and never
changes text outside its markers. In an `AGENTS.md` without markers it appends the
block after the existing text. When nothing needs doing it says so.

It never edits `.gitattributes` or `CLAUDE.md`, and it installs no hooks. Instead it
prints:

- when no line of `.gitattributes` keeps `openintend/**` at `lf` line endings, the
  line `openintend/** text eol=lf` and why: approvals are hashes of file bytes, so a
  checkout that converts line endings reads every approval as stale;
- when a `CLAUDE.md` exists that does not mention `AGENTS.md`, the line `@AGENTS.md`
  to add to it, since Claude Code reads `CLAUDE.md`. This note comes from the
  package's `adapters/claude-code/init.json` (`{ "file", "note", "line" }`): `init`
  reads the `init.json` of every adapter, so nothing under `src/` names a harness;
- after it has written, the next steps: open a first change with
  `openintend new <id>`, and install the hooks with `openintend hooks install` when
  this version of OpenIntend has that command (otherwise it says hooks are not in this
  version).

```
$ openintend init
Created openintend/config.yaml (default risk: standard)
Created openintend/ledger.jsonl
Created openintend/intents/
Created openintend/changes/
Created AGENTS.md (OpenIntend instructions block)

.gitattributes has no line that keeps openintend/** at lf line endings. ...
    openintend/** text eol=lf

Next:
- Open a first change: openintend new <id>
- ...
```

`--dry-run` prints the same list as `Would create ...` and `Would update ...` lines and
writes nothing. `--json`, with or without `--dry-run`, prints
`{ "root", "dryRun", "files": [{ "path", "action" }], "notes", "next" }`, where
`action` is `create` or `update`, `notes` holds the `.gitattributes`, `CLAUDE.md` and
`--risk` notes, and `next` is empty on a dry run or when nothing was written.

Exit codes: `0` when it wrote what was missing, or nothing needed doing; `1` when the
current folder is inside another project (it names that project's folder: run `init`
there); `2` for a `--risk` other than `low`, `standard` or `high`, a file it cannot
read (`Cannot read <path>: <reason>`), an adapter's `init.json` it cannot parse, an `AGENTS.md` whose markers are damaged (one
marker without the other, a marker twice, or the end before the begin), or an
`openintend/config.yaml` that is not a file. Every problem is found before anything is
written, so a run that exits `2` writes nothing.

### `openintend new <id> [--risk <class>] [--implementer <who>] [--capability <path>]... [--corrects <change>]... [--max-rounds <n>] [--no-guide]`

Starts a change in `openintend/changes/<id>/` and prints the files it created, one per
line. Every change it creates has `flow: 2`.

- `change.yaml` with `id`, `risk` (default: the project's `default_risk`), `flow: 2`,
  `loop.max_rounds` (the round budget: `--max-rounds <n>`, otherwise `loop.max_rounds`
  in `config.yaml`, otherwise `20`), `red: required` (the change is bound to
  [red before green](#red-before-green); no option turns it off),
  `implementer` (default `human`; otherwise `agent:<name>` with no space in the name,
  never a person's name), `created` (today's date), `corrects` when given, and
  `approvals: []`. Every value is written quoted, so an ID such as `123` or `true`
  stays a string.
- No `design.md`, `tasks.md` or `progress.md`: a design and a task list are optional.
  The agent writes a design when the change calls for one, and creates the task list
  and the progress file when it splits the work.
- For each `--capability`: `intents/<capability>/delta.md` when the capability has a
  canonical intent in the intent-first format, otherwise a complete
  `intents/<capability>/intent.md`: for a new capability, and for one whose canonical
  intent is in the old format (`Success Criteria`), which a delta cannot apply to. A
  capability path may be nested (`billing/invoices`); repeating one creates it once. No
  segment may be `intent.md`, `delta.md`, `spec.md` or `capability.yaml`.
- No `specs/` folder: the agent writes the spec once the intent is approved
  (`openintend instructions spec`).
- `--corrects <change>` (repeatable) names an archived change this one corrects. Each
  must have an archive line in the ledger; otherwise `new` exits `1` with
  `"<change>" is not an archived change` and writes nothing.

The templates hold guidance in HTML comments, which `validate` treats as empty, so a
fresh change fails `validate` (`empty-element` for an intent template, `delta-empty`
for a delta template) until the templates are filled in. The intent template carries
one `### Outcome: <name>` heading to rename. For a capability whose canonical intent
is in the old format, `validate` also reports `old-format-needs-complete-files` until
the change holds a complete `specs/<capability>/spec.md`.

`new` only creates a folder that did not exist. It exits `1` and writes nothing when
the ID is already an open change, has an archive line in the ledger, or has an archive
folder `openintend/changes/archive/<date>-<id>`. An invalid ID, risk, implementer,
capability path or `--corrects` ID exits `2` and writes nothing, and so does a
`--max-rounds`, or a `loop.max_rounds` in `config.yaml`, that is not a whole number
above zero. It records no
approval.

#### The guided dialogue

When standard input and standard output are both a terminal, `new` leads the person
through each complete `intent.md` it writes, one question at a time. The questions
are fixed text in OpenIntend: no model is asked and nothing goes over the network.

1. **Capability.** Without `--capability`, the first question asks for the
   capability's name.
   - An invalid name is explained and asked again (at most three times).
   - An empty name means no capability, as without the dialogue.
2. **Elements.** Each element of the intent template is asked about in the template's
   order. Each question names its element, says when the change's risk requires it,
   and shows where you are (`3/6 Outcomes (required at risk standard)`).
3. **Outcomes and constraints.** These are asked for one at a time: a name, then the
   text. An empty name ends the list.
4. **Follow-ups.** After a non-empty answer, fixed follow-up questions ask you to look
   further: "How would we know this is met?" after an outcome, "What must never
   happen?" after a constraint, and "Who is affected?" under Ethical Considerations.
   They never suggest an answer.

How answers become the file:

| You type | What happens |
|---|---|
| An answer | Written as given, under the element or item it answers. A follow-up's answer becomes its own paragraph after it. The tool adds only headings and the names you gave; it does not reword or add content. |
| Several lines | One answer. An empty line ends it; surrounding whitespace is trimmed. |
| An empty answer | Skips the question. The element keeps the template's text. After the file paths, `new` prints `Still empty, required at risk <risk>: <elements>`, the required elements that got no answer. Rely on that line: `validate` reports an empty required element, but an unanswered Outcomes keeps the template's placeholder `### Outcome: <name>`, which `validate` counts as an outcome and does not report. |
| Ctrl+C, or end of input | Stops the dialogue. Nothing is written and no change folder is created; `new` prints `Interrupted: nothing was written` and exits `1`. |

Every check that can refuse `new` (the ID, the options, an ID already used) runs
before the first question, so you never answer questions for a change that is then
refused.

The dialogue does not run:

- when standard input or standard output is not a terminal (agents, scripts and CI);
- with `--no-guide`;
- for a capability that gets a `delta.md`.

In those cases `new` asks nothing and writes the same files and output as before.

An agent that starts a change for a person runs the same dialogue itself:
`openintend instructions elicit` tells it how (see `instructions`).

### `openintend validate [path] [--risk <class>] [--json]`

Checks intents, specs and deltas against the rules above and the elements their risk
requires.

- Without `path`: every intent and spec under `openintend/intents/` and every open
  change, including each `delta.md` in a change's `intents/` or `specs/` folder. A
  `delta.md` anywhere else is ignored. `config.yaml` is checked too, every
  [key](#config-keys) and the [zones](#zones-the-autonomy-boundary) under
  `force_high`, reported against `openintend/config.yaml`. A `default_risk` that is
  not a risk class stops the run there: only the config is reported, the summary ends
  `intent files not checked: fix default_risk first`, `--json` adds
  `"skipped": "default_risk"`, and `validate` exits `1`.
- With `path`: that file, or every `intent.md`, `spec.md`, change `delta.md` and change
  `change.yaml` under that folder.
- In a change, the intent and the spec are checked merged with the canonical files, at
  the change's effective risk. The spec is checked against the merged intent. Issues
  are reported against the change's file; issues of the merged file have no line and
  end `(in the merged intent)` or `(in the merged spec)`. A change that alters the
  intent but keeps the canonical spec has that spec checked against the changed
  intent, and its issues are reported against the change's intent file. A change that
  keeps the canonical intent (a spec-only change, or a capability named only under
  `capabilities:`) has that intent checked at the same risk; for a capability with no
  file in the change, the issues go against `change.yaml`, and only when `change.yaml`
  is validated: project-wide, or a folder or path that holds it.
- A canonical intent is checked at its stored risk, or the project default.
- A canonical intent with `Success Criteria` or `Validation` is old-format: it is
  checked by the old rules and gets the warning `old-format`. One with `Outcomes` or
  `Out of Scope`, or with a `spec.md` beside it, is checked by the new rules, and so is
  that `spec.md`. One with neither is checked by the old rules, without the warning.
- `--risk` checks everything at the given class instead. It is a diagnostic; it does
  not change what `verify` or `archive` require.

Output is one line per issue, `path:line level code message`, then a summary. Exit `1`
if there is any error; warnings do not fail. `--json` prints
`{ "files": [{ "path", "risk", "issues" }], "errors", "warnings" }`.

| Code | Level | Meaning |
|---|---|---|
| `missing-title` | error | No `# <Capability>` or `# Spec: <capability>` title |
| `missing-element` | error | A required element is absent |
| `empty-element` | error | A required element has no content |
| `duplicate-element` | error | An element heading appears twice |
| `duplicate-item` | error | Two items of one kind share a name |
| `unknown-heading` | warning | A `##` heading that is not one of the elements |
| `mislevelled-heading` | error | An item heading at the wrong level or place; in a delta, also any heading whose text would not be applied (an extra `#` title, or a heading outside every operation and item), any text under an operation that no item holds, and any text between the title and the first operation other than HTML comments |
| `scenario-in-intent` | error | A scenario heading or a `GIVEN`/`WHEN`/`THEN` line in an intent |
| `no-outcome`, `no-outcome-or-constraint` | error | The intent has no outcome (standard, high), or neither an outcome nor a constraint (low) |
| `criterion-without-serves` | error | A criterion without a `Serves:` line |
| `unknown-serves`, `unknown-constraint` | error | A `Serves:` name, or a Constraint Checks item, that the intent lacks |
| `outcome-not-served`, `constraint-not-covered` | error | An outcome no criterion serves (standard, high); a constraint neither served nor listed |
| `criterion-without-scenario`, `scenario-not-testable` | error | A criterion without a scenario; a scenario without `WHEN` or `THEN` |
| `scenario-without-check`, `constraint-without-check` | error | A scenario, or a Constraint Checks item, without a `CHECK:` line |
| `check-malformed`, `scenario-check-none` | error | A `CHECK:` line that is neither one command in backticks nor `none (reason)`; `none` in a scenario |
| `baseline-without-reason`, `baseline-repeated` | error | A `BASELINE:` line with no reason; a second one in one item (`flow: 2` changes only; in a `delta.md` the line is the delta's) |
| `baseline-misplaced` | error | A `BASELINE:` line outside a scenario and a constraint check entry |
| `baseline-on-regression` | error | A `BASELINE:` line on an item that is otherwise the same as in the canonical spec, and not the canonical item's own line |
| `criterion-not-normative` | warning | A criterion says neither `SHALL` nor `MUST` |
| `then-names-code` | warning | A scenario's `THEN` line names a source file or a code-shaped call instead of what can be observed |
| `spec-without-intent` | error | A spec, or a capability under `capabilities:`, with no intent in the change or under `openintend/intents`; a capability with no file in the change is reported against `change.yaml` |
| `delta-item-exists` | error | ADDED names an item the canonical file already has |
| `delta-item-missing` | error | MODIFIED or REMOVED names an item the canonical file lacks |
| `delta-removal-without-reason` | error | A REMOVED item has no reason |
| `delta-unknown-operation` | error | A `##` heading in a delta that is not an operation |
| `delta-replace-not-allowed` | error | REPLACED names an element that is not a prose element |
| `delta-empty` | error | A delta with no operations, or an operation with nothing in it |
| `delta-duplicate-operation` | error | An operation heading appears twice |
| `delta-for-new-capability` | error | A delta for a capability with no canonical file: use the complete file |
| `intent-and-delta` | error | A capability folder holds both a complete file and `delta.md` |
| `force-high-invalid` | error | `force_high` in `config.yaml` is not a list of path patterns, or an entry is not a valid pattern (empty, starts with `/`, holds a backslash, an empty segment or a `.` or `..` segment) |
| `force-high-no-match` | warning | A pattern under `force_high` matches no file of the project |
| `config-unknown-key` | warning | A key of `config.yaml` that is not a [known key](#config-keys), at the top level or under `verify:` or `loop:`; names the nearest known key when one is within two edits |
| `config-invalid-value` | error | A value of a key in `config.yaml` that the command reading it refuses, with that command's message |
| `config-not-read` | warning | A key of `config.yaml` that is designed but not read by this version |
| `config-unknown-version` | warning | `version` in `config.yaml` is not `1` |
| `reserved-capability-name` | error | A capability path, in a change (`intents/`, `specs/` or `capabilities:`, reported against `change.yaml`) or under `openintend/intents`, has a segment named `intent.md`, `delta.md`, `spec.md` or `capability.yaml` |
| `old-format` | warning | A canonical intent in the old format; the next change to it must supply a complete `intent.md` and `spec.md` |
| `delta-against-old-format` | error | A delta for a capability whose canonical intent is old-format |
| `old-format-needs-complete-files` | error | A change touches an old-format capability without a complete `intent.md` and `spec.md` |
| `wrong-format-for-flow` | error | An old-format intent in a `flow: 2` change; an intent-first intent, a spec or a spec delta in a change without `flow: 2`; a canonical spec beside an old-format intent |

Old-format intents and changes without `flow: 2` also get the codes listed under
[the earlier workflow](#changes-opened-before-the-intent-first-workflow).

### `openintend gate <change> <step> [--json]`

Reports whether a step is open. `step` is `intent`, `accept` or `archive`; `design`
and `tasks` answer as `intent`, so instructions that call them still hold, and
`fidelity` exits `2`. `review`, the old name of `accept`, exits `2` with a line naming
`accept`. Exit `0` when open, `1` when closed. Agents call it before
starting work and stop when it exits `1`.

```
$ openintend gate shift-handover intent
shift-handover intent: closed (no approval)
```

| Step | Open when | Closed reasons |
|---|---|---|
| `intent` | The latest intent approval matches `change.yaml` and `intents/` as they are now, the canonical intents it was made against have not changed, and no later acceptance answered `revise-intent` | `no approval`, `stale`, `canonical changed`, `canonical changed: <capability>: <Kind> "<name>" altered by another archive` (or `removed`, `added`; see [Changes and gates](#changes-and-gates)), `superseded by revise-intent` |
| `accept` | Below `high` effective risk: always (`not asked at this risk`). At `high`: the latest acceptance answered `accept` or `accept-with-gaps` on the current merged intent and spec, or no acceptance is asked because no row is `unchecked` and the latest acceptance did not answer `fix` (`not asked: every row is checked`) | `intent closed`, `no acceptance`, `stale`, `answered <answer>` |
| `archive` | `intent` and `accept` are open and the latest run in `verify.yaml` passed on the current merged intent and spec | the first closed gate's reason, `no verify run`, `last verify run failed`, `verified against other files` |

An open gate prints what opened it. An edit that changes the merged spec makes an
earlier `high` acceptance `stale`, and `archive` needs a new passing run on it.
`gate <change> archive` reports the last recorded run; `archive` publishes on that run
only when no file has changed since it was made, and otherwise runs the checks again
itself.

`--json` prints `{ "change", "step", "open": true, "by", "at", "note"? }` or
`{ "change", "step", "open": false, "reason" }`.

### `openintend status [change] [--json]`

Run `openintend status` for an overview of open changes. Add a change ID for
details. Read the `Next` line first. It tells you who acts next and which command
to run. You can check status as often as you like without recording a workflow step.

```
$ openintend status shift-handover
shift-handover (risk high, flow 2)
  intent: open (approved by A. Reviewer at 2026-12-01T09:00:00.000Z)
  accept: closed (no acceptance)
  archive: closed (no acceptance)
Run 2: passed at 2026-12-01T11:00:00.000Z (2 check(s): 2 passed, 0 failed, 1 unchecked)
Accept: asked: 1 row(s) not shown by any check
Classes: 1 new, 0 baseline, 0 regression
Loop: round 4 of 20
Tasks done: 2
Next (owner): openintend accept shift-handover
```

The `Classes:` line counts the [classes](#scenario-classes) of the items of the
merged specs; a change without a spec yet has none, and no line. For a change with
`red: required`, or one with a red run on record, a `Red:` line follows:
`Red: <n> of <m> new item(s) seen red`, with `; stale: <capability> > <item>, …` when a
red is stale (see [Red before green](#red-before-green)).

At `high` effective risk the `Accept:` line says whether a person will be asked to
accept: `asked only if the spec leaves a row unchecked` before there is a spec,
`asked: <n> row(s) not shown by any check`, `asked: the last acceptance answered
fix`, or `not asked: every row is checked`. Below `high` there is no such line.

At `high` effective risk, when the latest acceptance answered `accept` or
`accept-with-gaps`, the next line says whether the files now are those it was made on,
before `archive` runs: one of the lines in
[Files changed after an acceptance](#files-changed-after-an-acceptance), followed by
`: <path>, ...` naming up to five changed files and `, and <k> more (status --json
names them)` for the rest.

The output is the three gates, the last verify run, the accept line, the loop, the number of `- ` lines in
`progress.md`, then `Next (<who>): <command>`, sometimes with `Then (<who>): …` and a
`Note:` line. The `Tasks done:` line is shown only when the change has a
`progress.md`: a change that was never split into tasks says nothing about tasks. The `Loop:` line
says how many rounds [`loop`](#openintend-loop-change---json) has recorded since the
owner's latest approval or acceptance, `of` the budget when the change has one
(`Loop: round 4` without), followed by `; blocked` while a block stands,
`; budget spent` when the rounds are used up and `; no progress at rounds 2-4: <check>, …`
while the loop is stopped for no progress. It is `Loop: round 0 of 20` before the
first round. A change without `flow: 2` has no such line. `who` is `owner` or `implementer`; approvals, acceptances and verdicts are
always the owner's. The first line adds `effective <risk>` when a capability the
change touches is stored at a higher risk than the change's. The run line ends with
`; made against other files` when the merged intent or spec has changed since the run,
and reads `Run: none` before the first run. The next step is the first of these that
applies:

| State | Next step | Whose |
|---|---|---|
| A file of the change has validation errors | `openintend validate` | implementer |
| The latest acceptance answered `revise-intent` and the `intent` gate is closed | `revise the intent`, then `openintend approve <id>`; the note is the acceptance's reason | implementer, then owner |
| The `intent` gate is closed | `openintend approve <id>` | owner |
| A block is recorded and not ended | `read the block, then openintend approve <id> or openintend block <id> --lift`; the note is the block's reason | owner |
| A capability with an intent has no spec, or the change's own spec does not cover an outcome or constraint the change adds or modifies | `write the spec for what the change alters, then openintend verify <id>`; the note lists the uncovered items as `<capability>: <kind> "<name>"` | implementer |
| The latest acceptance answered `fix` and no verify run is newer | `fix the implementation, then openintend verify <id>`; the note is the acceptance's reason | implementer |
| The change has `red: required` and a new item is not seen red (no red, or a stale one) | `openintend verify <id> --red`; the note starts `before writing product code` and names the items | implementer |
| No verify run, or the last one failed or was made against other files | `openintend verify <id>` | implementer |
| The `accept` gate is closed (effective risk `high`, and a row is unchecked or the latest acceptance answered `fix`) | `openintend accept <id>` | owner |
| Everything current | `openintend archive <id>` | implementer |

One rule is applied after the table. When the change's round budget is spent and the
step found is the implementer's, with no owner's step after it, and is not the
archive, the next step is `openintend approve <id>`, the owner's: approving again
grants the rounds anew. A change whose latest run passed on the files as they are is
never stopped this way; it goes on to the acceptance or the archive whatever the count.
Under the same rule a loop that made no progress (see
[`loop`](#openintend-loop-change---json)) makes the next step `openintend approve <id>`,
the owner's, with a note naming the rounds, the checks that kept failing and
`openintend block <id> --reason "<text>"`; a spent budget comes first.

A block ends with a lift or with any later record of the owner, an approval or an
acceptance. Rounds are counted since the owner's latest record. These two rules
read the change's [`loop.yaml`](#loopyaml), so `status` and
[`loop`](#openintend-loop-change---json) always name the same next step. `status` only
reads the file. A block is recorded with [`openintend block`](#openintend-block-change---reason-text---item-name-openintend-block-change---lift).

Without `change` it lists every open change, sorted by ID, as
`<id>  <risk>  <who>: <command>`, or prints `No open changes.` A change whose
`change.yaml` cannot be read is listed as
`<id>  unreadable  implementer: fix openintend/changes/<id>/change.yaml, then openintend status (<error>)`
instead of stopping the list; any other broken project file still exits `2`. A change
that is not open but is in the ledger prints `<id>: archived on <date>` and exits `0`.
An unknown change exits `2`.

`--json` prints `{ "change", "risk", "flow", "gates", "run", "removed", "dropped",
"fewer_tests", "decision", "accepted_files", "loop", "classes", "red", "progress", "next" }`: `gates` is `{ "intent", "accept", "archive" }`, each
`{ "open": true, "by"?, "at"?, "note"? }` or `{ "open": false, "reason" }`; `run` is
the last verify run as recorded in `verify.yaml` plus `"current"`, or `null`, with
`results` `null` for a run recorded before check results existed; `removed`,
`dropped` and `fewer_tests` are as in `verify --json`, computed from the change's
merged spec and its runs;
`decision` is the latest acceptance, `{ "n", "decision", "reason"?, "by", "at", "run"? }`
with `decision` the answer in the current words (an earlier `correct` shows as `fix`), or `null`;
`accepted_files` is `{ "n", "state", "changed", "files" }` as in
[Files changed after an acceptance](#files-changed-after-an-acceptance) when that line
is shown, or `null`;
`loop` is `{ "round", "max_rounds", "blocked", "budget_spent", "no_progress" }`, with `max_rounds`
`null` for a change without a budget, `blocked` and `budget_spent` `true` or `false`, and
`no_progress` `{ "rounds", "from", "to", "checks" }` while the loop is stopped for no
progress, otherwise `null`;
`classes` lists every item of the merged specs as `{ "capability", "kind", "criterion",
"name", "class", "reason" }`, with `kind` `scenario` or `constraint`, `criterion`
`null` for a constraint check entry and `reason` `null` except for a baseline, and
`red` as the fidelity report's `Red` column says it;
`red` is `{ "bound", "seen", "missing", "red_to_baseline" }`;
`progress` is the list of tasks done, or `null` when the change has no `progress.md`;
`next` is `{ "command", "who", "then"?, "note"?, "stop"? }`, where `stop` is `blocked`,
`budget` or `no-progress` when one of the loop rules made the step the owner's.
Without `change`: `{ "changes": [{ "change", "risk", "next" }] }`, where `risk` is
`null` for an unreadable `change.yaml` and `next.note` holds the error; for an
archived change: `{ "change", "archived": true, "date" }`.

### `openintend loop <change> [--json]`

Says whether the agent working on a `flow: 2` change may stop. It is made for a
harness that keeps an agent working until a condition holds: the answer is the exit
code.

| Exit | Answer | Printed |
|---|---|---|
| `0` | stop | one line on stdout, with the reason and the owner's command |
| `1` | continue | one line on stderr, with the round and the next step |
| `2` | no answer | wrong usage or a broken project file |

```text
$ openintend loop shift-handover
shift-handover: continue (round 4 of 20). Next (implementer): openintend verify shift-handover
$ echo $?
1

$ openintend loop shift-handover
shift-handover: stop (budget: 20 of 20 rounds used). Next (owner): openintend approve shift-handover
$ echo $?
0
```

The answer follows from the change's files and the ledger, with the same next step as
[`status`](#openintend-status-change---json); nothing on the command line changes it.
The agent may stop for one of four reasons, and at no other time: the change is
archived, the next step is the owner's, the budget is spent, or a block stands. A stop
for no progress is the owner's step with a reason of its own:

| Reason | When | Line |
|---|---|---|
| `archived` | the change is in the ledger | `<id>: stop (archived)` |
| `owner` | the next step, or the step after it, is the owner's | `<id>: stop (owner). Next (owner): <command>` |
| `budget` | the round budget is spent and there is work left | `<id>: stop (budget: <n> of <n> rounds used). Next (owner): openintend approve <id>` |
| `blocked` | a block stands | `<id>: stop (blocked). Next (owner): …` |
| `no-progress` | the latest run failed the same checks at the last rounds, and there is work left | `<id>: stop (no progress: the same checks failed at rounds <a>-<b>: <check>, …). Next (owner): openintend approve <id>. The agent may say why: openintend block <id> --reason "<text>"` |

Otherwise the answer is `<id>: continue (round <n> of <max>). Next (implementer): <command>`,
without `of <max>` for a change with no budget. When the step is followed by another,
as after a `revise-intent`, the line ends with `. Then (<who>): <command>`: the agent revises
the intent and then waits for the approval. When the step has a note, it follows in
parentheses: `Next (implementer): openintend verify <id> --red (before writing product
code; no red: <capability> > <item>)`. A change whose latest run passed on the
files as they are is never stopped for its budget: the answer is `continue` with
`openintend archive <id>`, or `stop (owner)` with the acceptance.

Each answer is recorded in the change's [`loop.yaml`](#loopyaml) before it is given: a
`round` on continue, with the number of the latest verify run, and a `stop` on stop. A
stop that repeats the previous event is not recorded again, so the file does not grow
while a harness waits for the owner. For an archived change nothing is written. Rounds
are counted since the owner's latest approval or acceptance, so approving again
grants the rounds anew. An edit of `loop.max_rounds` closes the `intent` gate like any
other edit of `change.yaml`: an agent that raises its own budget gets `stop (owner)`.

**No progress.** A round also records which checks the latest verify run failed and
the spec it ran on. When the latest run at each of the last `loop.no_progress_rounds`
rounds (in `config.yaml`, `3` when omitted) failed the same checks on the same spec,
and the latest run still does, the answer is `stop (no progress)`:

```text
$ openintend loop shift-handover
shift-handover: stop (no progress: the same checks failed at rounds 4-6: npx vitest run tests/handover.test.ts). Next (owner): openintend approve shift-handover. The agent may say why: openintend block shift-handover --reason "<text>"
```

Only rounds since the owner's latest approval or acceptance count, and only rounds
whose run recorded check results: a round before the first verify run, and a round
recorded before rounds held what was failing, end the count. The stop stands while the
latest run still fails the same checks on the same spec. It ends by itself when a later
run passes or fails other checks, or the owner approves again, and the rounds without
progress are then counted afresh. The agent should stop and say why with
`openintend block <id> --reason "<text>"`. Changing a check to get past it is not a way
out: a run on another spec ends the count, but each round records the spec, and the
owner reads it. A stop for no progress is a signal about the loop, not a gate: `gate`,
`verify` and `archive` do not read it, and a change whose latest run passed goes on to
the archive whatever the rounds before.

`--json` prints the answer on stdout for both exit codes:

```json
{
  "change": "shift-handover",
  "answer": "continue",
  "reason": null,
  "round": 4,
  "max_rounds": 20,
  "next": { "command": "openintend verify shift-handover", "who": "implementer" }
}
```

`answer` is `continue` or `stop`; `reason` is `null` when continuing, and otherwise
`owner`, `budget`, `blocked`, `no-progress` or `archived`; a stop for no progress adds a
seventh key, `no_progress`, as in `status --json`; `round` is the
round just recorded, or the rounds used when stopping; `max_rounds` is `null` without
a budget; `next` is as in `status --json`. For an archived change `round`,
`max_rounds` and `next` are `null`.

An unknown change, a change without `flow: 2` and a `loop.yaml` that cannot be read
exit `2` and record nothing.

### `openintend block <change> --reason <text> [--item <name>]`, `openintend block <change> --lift`

Records that the agent cannot go on without the owner. It is the agent's statement,
not a decision, so an agent may run it and it needs no interactive terminal. It is for
three cases:

- a check and the intent conflict, so that passing the check would work against an
  outcome or a constraint;
- two parts of the intent cannot both hold;
- the intent is silent on something too large to settle as an assumption in the spec.

```text
$ openintend block shift-handover --reason "Read only and One click to hand over cannot both hold" --item "Read only"
shift-handover: blocked. Next (owner): read the block, then openintend approve shift-handover or openintend block shift-handover --lift
```

`--reason` is required and says what the owner must decide. `--item` names the
outcome, constraint, criterion or scenario the block is about. The block is recorded
in the change's [`loop.yaml`](#loopyaml). While it stands,
[`loop`](#openintend-loop-change---json) answers `stop (blocked)` and `status` gives
the step above to the owner, with the reason as the note.

A block ends in one of two ways:

- The owner approves again with `openintend approve <change>`, after changing the
  intent or without changing it, to say "go on". An acceptance ends it too.
- `openintend block <change> --lift` prints `<change>: block lifted`. An agent may run
  it: it is for the case where the owner answered in conversation.

A block is a signal about the loop, not a gate: `gate`, `verify` and `archive` behave
the same with and without one, and with and without a spent budget.

| Exit | When |
|---|---|
| `0` | The block, or the lift, was recorded |
| `1` | A block already stands, or `--lift` with no block standing; nothing is recorded |
| `2` | No `--reason` and no `--lift`; an empty reason or item; `--lift` together with `--reason` or `--item`; an unknown change, a change without `flow: 2` or an archived change |

### `openintend instructions <artefact> [--json]`

Prints what an artefact is for, what a good one contains, the rules `validate` and the
gates apply to it, and its template. `artefact` is `intent`, `delta`, `spec`,
`design`, `tasks`, `fidelity`, `loop` or `elicit`. The `intent` and `delta` templates are the ones
`openintend new` writes, `spec` is the one the agent fills in after the intent is
approved, `design` the one it fills in when the change calls for a design, and `tasks`
the one it fills in if it splits the work, with
`<capability>` or `<id>` in place of the name. `fidelity`
shows the report `openintend verify` writes. It writes nothing.

```
$ openintend instructions spec
A spec says how the agent will show that an approved intent is met: ...

A good one contains:
- A title "# Spec: <capability>".
...

Rules:
- Every Serves: name exists in the intent (unknown-serves); ...
...

Template:

# Spec: <capability>
...
```

The `spec` rules explain `Serves:`, `CHECK:` lines, `CHECK: none (<reason>)` under
Constraint Checks (a scenario may not use `none`) and Assumptions, and say not to
remove or weaken a check to get a pass. The `delta` rules
name every operation, for intent and spec deltas, and every `delta-*` issue code
`validate` reports. An unknown artefact, or running outside a project, exits `2`.

`loop` is not a file: `openintend instructions loop` prints the contract for an agent
that works on a change in a loop, the same text for every harness. It has no
template, and its list is headed `Each round:`.

```
$ openintend instructions loop
The contract for an agent that works on a change in a loop, whatever runs the loop. ...

Each round:
- Read progress.md, if the change has one, and fidelity.md: ...
- Do one piece of work.
- Run "openintend verify <change>".
- Note what you did in progress.md, when the change has one.

Rules:
- The spec is yours and may change, but a check exists to show that an outcome or a constraint holds. Do not remove or weaken a check to get a pass.
- When you think you are done, or want to stop, run "openintend loop <change>". Exit 1 means keep working: ...
- Run "openintend block <change> --reason <text>" ... and stop, when a check and the intent conflict, ...
...
```

`elicit` is not a file either: `openintend instructions elicit` tells an agent how to
lead a person through the intent of a change they start through it. Its list, headed
`The questions, in order:`, is the guided dialogue of `new`, rendered from the same
questions and follow-ups. Its rules tell the agent to:

- ask one question at a time and wait for each answer;
- write `intent.md` only from the user's answers, as given;
- ask instead of filling a gap;
- not ask again what the user's own words in the request already answer, and say
  which words it used;
- create the change with `openintend new <id> --no-guide`, so the command itself asks
  nothing;
- leave approving the intent to the user.

`--json` prints `{ "artefact", "purpose", "contains", "rules", "template" }` in that
order; `contains` and `rules` are lists of strings, and `template` is `""` for `loop`
and `elicit`.

### `openintend show <name> [--json]`

Prints an intent and its spec in outline. It writes nothing.

`name` is an open change or a capability path. For a capability it shows the
canonical files: each outcome, each constraint, then each criterion of the spec with
what it serves and its scenarios:

```
$ openintend show shift-handover
shift-handover
  Outcome: The next shift knows what is left
  Constraint: Read only
  Criterion: The note lists outstanding tasks → The next shift knows what is left
    Scenario: One task done, one open
```

For a change it shows, for each capability the change touches, the files as they will
be once the change is archived, marked against the canonical intent and spec in the
first column:

| Marker | Meaning |
|---|---|
| `+` | added: not in the canonical file |
| `~` | modified: a criterion whose statement (with its `Serves:` line) or any scenario differs, or an outcome, constraint or scenario whose text differs |
| `-` | removed: listed from the canonical file, after the items of its kind that remain |
| blank | unchanged |

For a `flow: 2` change with a spec, each scenario and each constraint with a
constraint check entry ends with its [class](#scenario-classes): `[new]`,
`[regression]` or `[baseline: <reason>]`; a removed item has none. For a change with
`red: required`, or one with a red run, a new item also says what the red runs show:
`[new, red in run 1]`, `[new, red stale]` or `[new, no red]` (`red` in `--json`):

```
$ openintend show handover-totals
shift-handover
  Outcome: The next shift knows what is left
  Constraint: Read only  [regression]
~ Criterion: The note lists outstanding tasks → The next shift knows what is left
    Scenario: One task done, one open  [regression]
+   Scenario: An empty list  [baseline: the note has said this since 0.3]
```

Differences in trailing whitespace and blank lines do not count as changes. A
capability with no canonical intent shows every item as `+`, and so does a change to
an old-format capability. A change without a spec yet shows its intent only. A
scenario is listed under the criterion it sits in, so a misplaced scenario is easy to
spot.

`show` lists the issues of both files that stop it from working out the merged files,
in the format `validate` uses, and still exits `0`. When the intent has errors it
shows the canonical outline unmarked; when only the spec has errors, or there is no
spec yet, it shows the marked intent without criteria. It does not validate the
result: run `openintend validate` for that. An old-format capability, and a change
without `flow: 2`, are outlined as criteria with their scenarios, then constraints.

An open change wins over a capability of the same name; the first line then says
`"<name>" is both a change and a capability; showing the change.` A name that is
neither, or running outside a project, exits `2`.

`--json` prints `{ "kind", "name", "capabilities" }`, with `kind` `"change"` or
`"capability"`. For a `flow: 2` change each entry of `capabilities` is
`{ "capability", "intent", "spec", "items" }`, where `intent` and `spec` are
`{ "source", "file", "issues" }` (`source` is `file`, `delta`, `canonical` or
`none`). Each item is `{ "marker", "kind", "name", "serves", "scenarios" }` with
`kind` `outcome`, `constraint` or `criterion`; `serves` and `scenarios` are empty
except for a criterion, each scenario is `{ "marker", "name" }`, and an unchanged
item's marker is `""`. In a change, a scenario and a constraint with a class also
have `"class"`, and a baseline `"reason"`. For an old-format capability or a change without `flow: 2`,
each entry is `{ "capability", "source"?, "issues"?, "items" }` and each item
`{ "marker", "kind", "name", "scenarios" }` with `kind` `criterion` or `constraint`.

### `openintend approve <change> [step]`

Records your approval of a change's intent. Needs an interactive terminal; there is no
option to skip that. `step` may be left out or be `intent`; any other step exits `2`.

The prompt is a summary you can decide on without opening a file. For each capability
whose intent the change holds it shows whether the capability is new or changes the
canonical intent, then under the headings `Purpose`, `Outcomes` and `Constraints`: the
purpose (the first paragraph of the Intent element), and every outcome and constraint,
numbered, with its name (marked `[new]` or `[changed]` against the canonical intent) on
one line and its whole statement below it, a blank line between items. What the change
removes is named after the sections, then the path to the full text. A delta is shown
as the intent it results in.

Every word of the summary is from the files; the tool adds only the headings, the
numbers and the layout. Every decision prompt (`approve`, `approve --all`, `accept` and
`verdict`) wraps the text it shows at spaces to the width of the terminal, never wider
than 80 columns and never narrower than 40, and at 80 when standard output is not a
terminal, so the same files always give the same prompt. A word longer than that, such
as a long path, stays whole on a line of its own, and a code span in backticks is not
split when it fits on one line. The numbered choices are not wrapped. The width is read
once, when the prompt is shown: resizing the terminal while you answer does not make
the tool refuse your decision, but an edit to a file shown still does.

```
Approving the intent of "shift-handover" (risk standard).

handover (new)

  Purpose
    The outgoing shift leaves a note the incoming shift can act on.

  Outcomes
    1. The next shift knows what is left
       Someone coming on shift sees what still has to be done without asking
       anyone.

  Constraints
    1. The note is plain text
       It can be read on any terminal.

  Full text: openintend/changes/shift-handover/intents/handover/intent.md

This approval covers:
  - openintend/changes/shift-handover/change.yaml (id "shift-handover", risk
    "standard")
  - openintend/changes/shift-handover/intents/handover/intent.md
You will not be asked again: the change is archived when its checks pass.
Your name [A. Reviewer]:
  1. Approve: the agent may derive the spec and build it
  2. Do not approve: nothing is recorded
Choice (1-2):
```

After the summary it lists what the approval covers, `change.yaml` (ID, risk, the
effective risk when a touched capability is stored higher, `corrects` and
`capabilities`) and each file under `intents/`, then says what you will be asked next:

- at `low` and `standard` effective risk: *You will not be asked again: the change is
  archived when its checks pass.*
- at `high`: *You will be asked once more only if the agent leaves something
  unchecked; otherwise the change is archived when its checks pass.*

It offers your git user name (Enter accepts it, or type another) and two numbered
choices. You answer with a number. Nothing is preselected: an empty answer or anything
that is not a number of the list is explained and asked again, and after three such
answers nothing is recorded (`No approval recorded: no choice was made`, exit `1`).
Choice `2` records nothing (`No approval recorded: not approved`, exit `1`).
A recorded approval is
[published in a pull request](#an-owner-step-opens-its-own-pull-request) labelled
`owner-step`; with `--no-pr` the commands that publish it are printed instead.

For a change with a round budget the prompt also says
*The agent may loop for up to 20 rounds.*: the budget is part of what you approve.

When the `intent` gate is already open there is normally nothing to approve: it prints
`<change>: nothing to approve` and exits `0`. The exception is a stopped
[loop](#openintend-loop-change---json). When the budget is spent with work left, a
block stands, or the loop stopped for no progress, `approve` asks again, and the prompt says why the loop stopped and shows
the latest verify run as `status` prints it:

```text
The agent may loop for up to 20 rounds.
The loop stopped: budget (20 of 20 rounds used).
Run 7: failed at 2026-12-04T10:20:00.000Z (3 check(s): 2 passed, 1 failed, 0 unchecked)
Approving again grants the rounds anew.
```

```text
The loop stopped: blocked.
  Reason: Read only and One click to hand over cannot both hold
  About: Read only
Run 3: failed at 2026-12-04T10:20:00.000Z (3 check(s): 2 passed, 1 failed, 0 unchecked)
Approving again tells the agent to go on with the intent as it is.
```

```text
The loop stopped: no progress (the same checks failed at rounds 4-6: npx vitest run tests/handover.test.ts).
Run 9: failed at 2026-12-04T10:20:00.000Z (3 check(s): 2 passed, 1 failed, 0 unchecked)
Approving again counts the rounds anew.
```

Approving records a new approval of the same content. Rounds are counted since your
latest approval, so the agent gets the same number again, and the block is answered.
You have two other moves: edit `loop.max_rounds` or the intent first and then approve,
or leave the change as it is. `approve` decides this from the state of the change (the
rounds counted against the budget, a block not lifted), not from what `loop` printed,
so it also works when `loop` was never asked. A spent budget on a change whose latest
run passed on the files as they are is not a reason to approve: that change goes on to
the acceptance or the archive, and `approve` prints `nothing to approve`. When the gate is
closed and a block stands, the prompt shows the block, since the approval that opens
the gate answers it too. If the change is edited or the loop moves while you are asked
(a round, a verify run, a lift), nothing is recorded and you are told to run `approve`
again.

### `openintend approve --all [--no-pr]`

Goes through every open intent-first change whose `intent` gate is closed, one after
the other, so that the approvals waiting for you are given in one sitting. Needs an
interactive terminal: without one it exits `2` and writes nothing. It asks your name
once, then for each change shows its ID, its risk, and per capability the purpose
under its heading, the names of its outcomes and constraints numbered under theirs,
and the path to the full text, wrapped as in `approve`, with two numbered choices:

```
2 intent(s) wait for your approval. Each is asked about on its own.
Not asked about:
  old-change: skipped, not an intent-first change: the archive step is approved
  with "openintend approve old-change"
Your name [A. Reviewer]:

[1/2] "shift-handover" (risk standard)
  handover
    Purpose
      The outgoing shift leaves a note the incoming shift can act on.
    Outcomes
      1. The next shift knows what is left
    Constraints
      1. The note is plain text
    Full text: openintend/changes/shift-handover/intents/handover/intent.md
  1. Approve: the agent may derive the spec and build it
  2. Skip: nothing is recorded for this change
Choice (1-2):
```

There is no choice that approves every change: each is answered on its own. Nothing is
preselected. After three invalid answers to any change, or when input ends, nothing is
recorded for any change and it exits `1`. The approvals are recorded together after the
last answer, for the changes answered `1`; if a change answered `1` was edited while
you were asked, nothing is recorded for any change, the change is named, and it exits
`1`.

It does not ask about, and lists as skipped with why:

- a change whose intent does not validate;
- a change without `flow: 2` that has a step to approve, and a change whose
  [loop](#openintend-loop-change---json) stopped: each with the
  `openintend approve <change>` command that asks about it, so their own prompts, such
  as the typed change ID for the archive of a `high` change, still apply;
- a change whose `change.yaml` an open pull request labelled `owner-step` changes
  (see below).

Every approval of the run is published in one pull request, on the branch
`owner-step/approve-all` with the subject `change: approve <n> intents`; a run that
records nothing publishes nothing.

### An owner step opens its own pull request

After `approve` (with `--all` too), `accept`, `verdict` or `fidelity --review` has
recorded your decision, it publishes it, so that you no longer create a branch,
commit, push, open a pull request or add a label by hand:

1. It fetches `origin` and cuts the branch `owner-step/<change>-<step>` from the tip
   of the default branch that `origin/HEAD` names, never from your current branch.
   `<step>` is the approved step for `approve` (`intent`; for a change without
   `flow: 2` `plan`, or the step), and `accept`, `verdict` or `fidelity`. When the
   name is taken, `-2`, `-3` … is added.
2. It commits on that branch only what the step recorded (and, for a change new to
   the default branch, the files you approved; see below), laid onto the default
   branch's version of each file it writes: the approval or review entry is added to
   that `change.yaml`, numbered after its last entry; the verdict line is appended to
   that ledger; files the step creates, such as `reviews/<nn>/`, are added. The subject
   is `change: approve <change>`, `change: accept <change>`, `change: verdict <change>`
   or `change: fidelity review <change>`. The commit is built in a separate index:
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
Written: openintend/changes/shift-handover/change.yaml
Committed 3f2a9c1d0b7e on the branch owner-step/shift-handover-intent, cut from origin/main.
Pushed owner-step/shift-handover-intent to origin.
Opened the pull request https://github.com/acme/app/pull/42 (label owner-step). Merging it is yours.
Your checkout is as it was before the step: the record arrives with the merge of the pull request.
```

**A change that is new to the default branch.** When no file of an intent-first
change's folder is on the default branch yet, `approve` (with `--all` too) publishes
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
Written: openintend/changes/shift-handover/change.yaml
Not published, as the approval does not cover them; they stay in your checkout: openintend/changes/shift-handover/design.md
Not published: --no-pr was given. To publish it:
  git switch -c owner-step/shift-handover-intent origin/main
  git add -- openintend/changes/shift-handover/change.yaml openintend/changes/shift-handover/intents/handover/intent.md
  git commit -m 'change: approve shift-handover' -m 'This pull request also opens the change `shift-handover`, new to the default branch: it adds its `change.yaml` and the intent files under `intents/`, as the owner approved them.

The owner'\''s approval of the intent of `shift-handover`.

Recorded by `openintend approve shift-handover` from a person'\''s answers at an interactive terminal, and published by it. This pull request holds only the files that step wrote and the files it approved. Merging it is the owner'\''s.' -- openintend/changes/shift-handover/change.yaml openintend/changes/shift-handover/intents/handover/intent.md
  git push -u origin owner-step/shift-handover-intent
  gh pr create --base main --head owner-step/shift-handover-intent --title 'change: approve shift-handover' --body 'This pull request also opens the change `shift-handover`, new to the default branch: it adds its `change.yaml` and the intent files under `intents/`, as the owner approved them.

The owner'\''s approval of the intent of `shift-handover`.

Recorded by `openintend approve shift-handover` from a person'\''s answers at an interactive terminal, and published by it. This pull request holds only the files that step wrote and the files it approved. Merging it is the owner'\''s.' --label owner-step
```

It refuses, before asking anything and recording nothing (exit `1`), while an open
pull request labelled `owner-step` changes a file the step would write, the change's
`change.yaml` or, for `verdict`, the ledger: it names that pull request and says to
merge it first and run the step again. Two such pull requests would otherwise number
their entries the same.

It publishes nothing, leaves the written files as written, says why and prints the
`git switch`, `git add`, `git commit`, `git push` and `gh pr create … --label
owner-step` commands with the branch, files, subject and label filled in, when:

- `--no-pr` is given, for a project that does not want pull requests;
- git has no remote `origin`, `gh` is not installed or not logged in, or `origin/HEAD`
  names no default branch (`git remote set-head origin --auto` sets it);
- a file the decision was made on is not the same on the default branch (the intent,
  and for `accept` the spec, `fidelity.md` and `verify.yaml`; for a change without
  `flow: 2` also `design.md` and `tasks.md`; and the canonical `openintend/intents/<cap>/`
  of every capability the change touches, whose text the approval or acceptance is
  bound to), or a file the step creates already
  exists there: an approval of text that is not on the default branch would not be
  current there. A change partly on the default branch is such a case: its missing
  intent file is named. For `approve --all` one such file stops the whole run's pull
  request.

The printed `git commit` names its files after `--`, so running the commands as
printed commits those files and nothing else, whatever else is staged in your
checkout; a file you had staged stays staged.

Outside a git repository it only names the files it wrote. When a git or `gh` command
fails part-way, such as a push the remote refuses, it says what was already done (a
local commit on the branch may stay) and prints the commands that remain. In every
case the exit code is the decision's: a decision that was recorded exits `0`.

Publishing happens only at the end of a run in which a person answered at an
interactive terminal; no command or option publishes on its own. Git and `gh` are
programs OpenIntend runs when they are there, not dependencies.

### `openintend verify [change] [--json] [--results <path>]`, `openintend verify <change> --list [--json]`, `openintend verify <change> --red [--json]`

| What do you want to check? | Command | Where to read the result |
|---|---|---|
| The change you are building | `openintend verify shift-handover` | The change’s `fidelity.md` and `verify.yaml` |
| The published specs across the project | `openintend verify` | A summary in the terminal, grouped by capability |
| The published specs using existing CI reports | `openintend verify --results ./test-results` | The same summary, including how many checks the reports answered |
| Which checks a change would run, without running them | `openintend verify shift-handover --list` | The terminal; nothing is written |
| That the new checks fail before the code exists | `openintend verify shift-handover --red` | The terminal and `verify.yaml`; no `fidelity.md` |

#### Verify an open change

The CLI checks the files before it runs any commands.

1. A change without `flow: 2` is refused (`"<id>" is not an intent-first change: use
   "openintend fidelity <id>"`), exit `1`.
2. A capability with an intent but no spec is refused (`<capability> has an intent but
   no spec: write openintend/changes/<id>/specs/<capability>/spec.md`), exit `1`.
   So is an outcome or a constraint that the change adds or modifies and that the
   change's own spec does not cover, one line per item: `<capability>: outcome
   "<name>" is changed by <id> but no criterion of the change's own spec serves it`
   or `<capability>: constraint "<name>" is changed by <id> but the change's own spec
   has no criterion that serves it and no constraint check for it`, each followed by where the spec belongs. No
   command is run and nothing is written. See [Change coverage](#change-coverage).
3. The change's intents and specs are validated as `validate` does. An error exits `1`
   with the issues listed; **no command is run** and nothing is written.
4. Every distinct `CHECK` command of the merged spec of every capability the change
   touches runs once, one at a time, from the project root, through the shell. For a
   change that uses deltas that is the whole merged spec, so a regression in a
   criterion the change did not touch is caught. Each command has a time limit,
   `verify.timeout_seconds` in `config.yaml` (default 600); a value that is not a
   positive number is exit `2`, before anything runs.

A check **passes** when its command exits `0`. It is `failed` on any other exit and
`timed out` when it is stopped at the time limit or prints more than 16 MiB. A check
that OpenIntend reads as a **test selection** (`npx vitest run [filter…] [-t
<pattern>]`, the shape `--results` reads below) is run with Vitest's json reporter
added (`--reporter=default --reporter=json "--outputFile.json=<file>"`, the file in a
temporary folder outside the project), and the number of tests that ran (passed or
failed; skipped, pending and todo did not run) is recorded. A selection that exits
`0` having run no test is **`no tests`**, which does not pass: a `-t` pattern that
matches nothing, or a renamed test, no longer counts as a green check. A selection
whose report cannot be read is judged by its exit code alone and its count is not
known; every other command, including one that mentions vitest in another shape, is
run as written and judged by its exit code, as before. A check
that is stopped is stopped together with every process it started (the process tree
on Windows, the process group elsewhere), so a hung test runner or server is not left
running.

It then writes `fidelity.md` and appends the run to `verify.yaml`; see
[The fidelity report and `verify.yaml`](#the-fidelity-report-and-verifyyaml). It exits
`0` only when validation has no error, at least one check ran and every check passed:

```
$ openintend verify shift-handover
shift-handover: run 1, 2 of 2 checks passed; wrote openintend/changes/shift-handover/fidelity.md
```

For a change with `red: required` it also exits `1` while a new item is not
[seen red](#red-before-green), after recording the run and writing `fidelity.md`: stderr
names each such item (`<capability> > <item>: new, no red on record`, or `…: new, its
red is stale: …`) and `openintend verify <change> --red`. The run itself is recorded as
what its checks did. Otherwise it exits `1` and prints each failed command with the end of its output
(``` `<command>`: no tests ``` for a selection that ran no test, followed by `ran no
test: the selection exited 0 without running one`), or `no check ran`. `--json` prints
`{ "change", "ok", "run", "rows", "failures", "issues", "removed", "dropped",
"fewer_tests" }`: `run` is the run as recorded, with its `results`; `removed` is a list
of `{ "capability", "kind", "item", "checks", "scenarios"? }`, `dropped` of `{
"command", "run", "status" }` and `fewer_tests` of `{ "command", "run", "before",
"after" }`, as in [the fidelity report](#the-fidelity-report-and-verifyyaml).
`missing_red` lists the new items not seen red of a bound change, each `{ "capability",
"kind", "criterion", "name", "red" }` with `red` `no red` or `stale`; it is empty
otherwise.

#### Record a red run: `--red`

`openintend verify <change> --red` is the step before the code (see
[Red before green](#red-before-green)). It refuses and validates exactly as `verify`
does, then runs each distinct command of the change's `new` and `baseline` items once:
regressions and items whose only check is `none` are not run. Each check of a new item
is expected to end `failed`; each check of a baseline to end `passed`. It appends the
run to `verify.yaml` with `kind: red` and one entry per item, and writes no
`fidelity.md`.

```
$ openintend verify shift-handover --red
shift-handover: run 1 is a red run; 2 of 2 items did what their class says
```

It exits `0` when every item did what its class says and `1` otherwise, with one line
per item and command that did not:

```
shift-handover > One task open, one done: new, but `<command>` passed before the code: the behaviour exists already (declare a baseline with a reason) or the check tests nothing
shift-handover > Read only: baseline, but `<command>` failed: it is not a baseline
```

A new check that timed out says `timed out: a check that timed out is not red`, and a
selection that ran no test `ran no test: the check tests nothing`. A change with no new
or baseline item that has a check is refused (exit `1`) and nothing is recorded.
`--red` with `--list`, with `--results`, or without a change exits `2`. `--json` prints
`{ "change", "ok", "run", "red": { "run", "items" }, "findings", "issues" }`. It works
the same way on a change without `red: required`; nothing there requires it.

#### List a change's checks

`openintend verify <change> --list` prints the check list of a change: every distinct
check command of the merged spec of each capability it touches, in the order `verify`
runs them, each with the scenarios (and their criterion) and constraint checks it
serves. It runs nothing, writes no file, records no run and leaves the loop untouched;
it reads only the specs, so a broken `verify.yaml` does not stop it. It exits `0`.

```
$ openintend verify shift-handover --list
shift-handover: 2 checks, listed and not run
`npx vitest run tests/handover.test.ts -t "one done, one open"`
  shift-handover: scenario One task done, one open (criterion The note lists outstanding tasks)
`npx vitest run tests/handover.test.ts -t "does not write"`
  shift-handover: constraint Read only
```

A spec without a command prints `<id>: no checks`. `--json` prints `{ "change",
"checks": [{ "command", "items": [{ "capability", "kind", "item", "criterion"? }] }]
}`, `kind` being `scenario` or `constraint`. A change without `flow: 2` is refused as
`verify` refuses it (exit `1`); `--list` without a change, or with `--results`, exits
`2`.

#### Read a project-wide result

With no change ID, `verify` looks for drift from the canonical specs in
`openintend/intents/`. It runs each distinct command once with the same time
limit as a change check. It prints the results without writing files. CI runs
this check on pull requests and on `main`.

| Capability status | How to read it |
|---|---|
| `passed` | Every check in the published spec passed. |
| `failed` | At least one check failed and no approved open change covers the capability. Read the command and its output on stderr. |
| `pending <change>[, <change>]` | A check failed, and an open `flow: 2` change with an approved intent touches this capability. Its code and its updated spec can reach the default branch at different times. The CLI names the change and allows the project check to succeed. |
| `skipped (old format)`, `skipped (no spec)` or `skipped (no check)` | The capability still uses the old intent format, has no published spec, or has no check command. |

The summary prints `<passed> of <checks> checks passed`. Read it alongside
the exit code. A successful project run can include pending capabilities.

It exits `1` only when a capability is `failed`. When nothing ran (a new project, or
only skipped capabilities) it prints `Nothing to verify.` and exits `0`: the rule that
at least one check must run applies to a change, not to the project. `--json` prints
`{ "ok", "checks", "capabilities", "failures" }`.

#### Reuse test reports in CI

Pass `--results <path>` to answer test selections from the suite's saved
results. Use a Vitest or Jest JSON report, or a folder containing reports. The
CLI reads every `*.json` file directly inside that folder. A missing path, an
empty report folder, an invalid report or a change ID alongside `--results`
gives exit `2`.

The CLI handles each distinct command as follows.

- a **test selection**, `npx vitest run` followed only by file filters and at most one
  `-t`/`--testNamePattern` pattern, in plain words, `'…'` or `"…"`, is answered from the
  reports. It selects the tests Vitest would: files whose path, relative to the project
  root, contains a filter (case-insensitively), and tests whose name (describe titles
  and title joined by ` > `) matches the pattern. It passes when a selected test passed
  and none failed. It fails when a selected test failed or a selected file failed to
  load, and when no selected test passed: `selects no test of the suite` (a renamed test
  or a removed file, which `vitest run` with `-t` would pass with exit `0`);
- any other command that mentions `vitest` (another option, a `:line` filter, a pipe,
  a variable, a glob, an invalid pattern) **cannot be placed**: it is not run, it fails
  with `cannot be placed: <reason>; it was not run`, and its capability is `failed`
  even when an open change touches it;
- every other command is run as without the option.

The reports are read after the other checks ran, so a check may write one. The run
also fails, with one line each on stderr, when a test is `in more than one test
report` (it ran twice) and when any test in the reports failed or a file failed to
load, as the test run itself would. A failing selection of a pending capability is
`pending`, as above. The summary line becomes `<passed> of <checks> checks passed,
<a> answered from the test results, <r> run`, and `--json` adds `"results": {
"reports", "tests", "answered", "run", "unplaceable", "duplicates", "failedTests" }`.
This repository's CI uses it; see [Development](#development).

`verify` runs commands taken from the spec with your permissions: treat a spec like a
script.

### `openintend accept <change>`

Records your acceptance of a verified change at `high` effective risk that leaves
something for a person to decide: the second of the three decisions, about the result
before it is archived. Needs an interactive terminal. In order, it refuses:

1. without an interactive terminal (`accept needs an interactive terminal: ...`),
   exit `2`, before anything is read;
2. a change without `flow: 2` (`"<id>" is not an intent-first change: use "openintend
   fidelity <id> --review"`);
3. a change whose effective risk is not `high` (`<id>: no acceptance is asked at risk
   "<risk>"`);
4. a closed `intent` gate (`<id>: the intent gate is closed (<reason>): run
   "openintend approve <id>" first`);
5. no verify run, a latest run that failed, or a latest run made against other merged
   files than the current ones (`<id>: <why>: run "openintend verify <id>" first`);
6. a latest acceptance that answered `fix` with no verify run since;
7. a change in which nothing is left to decide: no row is `unchecked` and the latest
   acceptance did not answer `fix` (`<id>: no acceptance is asked: every row is checked`).

Each of these exits `1`, and a broken `verify.yaml` exits `2`. It then shows a summary
you can decide on without opening a file: the latest run, whether the files are those
that run was made on, the counts of what the
change added or modified, every row no check shows with the reason the spec gives,
the assumptions the change's spec adds or modifies, and the path to `fidelity.md` for
every row.

```
Accept "shift-handover"? Verify run 2 passed at 2026-12-01T11:00:00.000Z, 2 of 2
checks passed
Files: the same as verify run 2 was made on
Changed by this change: 1 outcome(s), 1 criterion(s), 2 check(s), 1 unchecked, 1
assumption(s), 0 baseline(s)

Not shown by any check:
  - handover / constraint / The note is plain text: read by hand
The agent assumed:
  - handover / Cancelled tasks: A cancelled task is not left to do.
Every row: openintend/changes/shift-handover/fidelity.md
Your name [A. Reviewer]:
  1. accept-with-gaps: the result may be archived, with the unchecked rows on record as accepted without a check
  2. fix: the work is wrong although its checks pass: it goes back to be fixed and verified again
  3. revise-intent: the intent was wrong: it is revised and approved again before more work
Choice (1-3):
Reasons:
  1. Accepted without a check: constraint "The note is plain text" (read by hand)
  2. Write my own
Reason (numbers, separated by commas):
```

It asks for your name, then offers three numbered answers, each with what it leads
to; you answer with a number. The first is `accept-with-gaps` while a row is
unchecked and `accept` when none is (after a `fix`). For anything but `accept` it then
offers reasons to pick, one or more numbers separated by commas, with `Write my own`
last:

| Answer | Offered reasons |
|---|---|
| `accept-with-gaps` | `Accepted without a check: <kind> "<item>" (<the spec's reason>)` per unchecked row |
| `fix` | `Needs a check: <kind> "<item>"` per unchecked row, `Wrong assumption: "<name>"` per assumption, `Not met although its checks pass: outcome "<name>"` per outcome the change adds or modifies |
| `revise-intent` | `Wrong or incomplete: <kind> "<name>"` per outcome and constraint the change adds or modifies |

The offered reasons are worded by the tool from the intent and the spec; no file
supplies the wording. The reason recorded is the text of what you picked, and what
you wrote, joined with `; `. Nothing is preselected: an empty answer or one that is
not a number of the list is explained and asked again; after three, nothing is
recorded. No prompt asks for a number on a scale.

| Answer | Meaning | What happens next |
|---|---|---|
| `accept` | The result is right. Offered only when no row is `unchecked` | The `accept` gate opens; next is `archive` |
| `accept-with-gaps` | The result is accepted with the unchecked rows as known gaps; needs a reason | The `accept` gate opens; next is `archive` |
| `fix` | The intent is right, the result is not; needs a reason | Fix it, run `verify`, then `accept` again |
| `revise-intent` | The intent itself was wrong; needs a reason | The `intent` gate closes (`superseded by revise-intent`); revise the intent and approve it again |

The acceptance is written to `reviews:` in `change.yaml` (the key keeps its name, which
the earlier workflow shares) with the hashes of the merged intent and spec and the
number of the verify run it was made on, and `fidelity.md` and `verify.yaml` as shown
are copied to `reviews/<nn>/`. An acceptance is tied to the merged intent and spec:
another verify run leaves it current, and an edit to either makes it `stale`. If the
change, its verify runs or `fidelity.md` change while you are being asked, nothing is
recorded.

**What an acceptance covers.** An acceptance also records its **accepted state**
(`state:`), the checked state of every file a check could read when it was recorded:
the same hash a verify run records as its `state` (every file under the project root
but `.git`, `node_modules` and the change's own records). `reviews/<nn>/files.txt`
holds the list that hash is made of, one `<hash> <path>` line per file, so the files
that change later can be named; it holds hashes and paths, never what a file contains.
The `Files:` line says, before you are asked, whether the files are those the run
shown was made on, and the acceptance records the answer as `files:`:

| `Files:` line | `files:` |
|---|---|
| `the same as verify run <n> was made on` | `verified` |
| `changed since verify run <n> was made; an acceptance is recorded on the files as they are now` | `changed` |
| `verify run <n> recorded no state, ...` or `a file cannot be read, ...` | `unknown` |

`accept` refuses nothing here: your checkout may hold other merged work the run did not
see. Files that change after an acceptance do not close the `accept` gate and ask
nobody again; [`status`](#openintend-status-change---json),
[`archive`](#openintend-archive-change---fresh---undo---json), the fidelity report and
[the ledger](#the-ledger) show it (see [Files changed after an acceptance](#files-changed-after-an-acceptance)).
Acceptances recorded before the accepted state existed are read as before, open the
same gates, and are shown as having no accepted state, never as changed.

Acceptances recorded before these words, under `openintend review`, keep their words
and are read as before: `accept-deviation` as `accept-with-gaps`, `correct` as `fix`
and `reopen` as `revise-intent`. They open and close the same gates, and `status` and
`gate` show them in the new words. Nothing is rewritten.

`openintend review <change>`, the old name of `accept`, is not listed. On an
intent-first change it prints one line,
`"openintend review" is now "openintend accept": run "openintend accept <id>"`,
records nothing and exits `2`; on a change without `flow: 2` it says to use
`fidelity --review` and exits `1`.

The rows, their statuses and the counts are worked out again from the merged files the
latest run was made on. Whether that run passed, its number and its time are read from
`verify.yaml`, and the failures section from `fidelity.md`: both are written by
`verify`, and anyone who can write to the repository can edit them.

A recorded acceptance is [published in a pull request](#an-owner-step-opens-its-own-pull-request)
labelled `owner-step`, holding `change.yaml` and `reviews/<nn>/`; with `--no-pr` the
commands that publish it are printed instead.

### `openintend archive <change> [--fresh] [--undo] [--json]`

Publishes a change on passing checks; there is no archive approval. Before running
anything, it collects every reason it cannot go ahead:

- no capability the change touches has a segment named `intent.md`, `delta.md`,
  `spec.md` or `capability.yaml` (`<capability>: "<name>" is a file name OpenIntend
  uses in a capability folder and cannot be a capability name`);
- every delta fits its canonical file (`<capability>: <code>: <message>`), and every
  capability with an intent has a spec;
- nothing that is not a regular file, such as a folder or a link to nothing, stands
  where it will write a capability's `intent.md` (only when the change supplies that
  capability's intent), `spec.md` or `capability.yaml`;
- the capability's folder under `openintend/intents/`, and each folder above it, is
  missing or a folder (a link to a folder counts); a file or a link to nothing there
  is refused;
- archive writes only inside the project: an existing publish target, the
  capability's folder or any folder from `openintend/` down to it that resolves to a
  path outside the project is refused as `<capability>: <path> is a link to a path
  outside the project; archive writes only inside it`. Links that stay inside the
  project keep working, and a project reached through a linked path is not refused;
- it can write each target: an existing one must be writable, and for a missing one
  the nearest existing folder must be;
- `openintend/changes` can be written, `openintend/changes/archive` is missing or is a
  folder (a link to one counts) that can be written, and nothing, not even a link to
  nothing, stands at the archive folder for today;
- the `intent` gate is open, and so is the `accept` gate at `high` effective risk
  (`intent: <reason>`, `accept: <reason>`, as `gate` reports them); the `accept` gate
  is open without an acceptance when none is asked. When a
  capability's `capability.yaml` cannot be read, it is not read: the effective risk
  is the higher of the change's risk and every stored risk that can be read. If that
  is `high`, the acceptance is checked; otherwise it is reported as
  `accept not checked: the risk stored for <capability> cannot be read`;
- `implementer` and the `intent`, `spec` and `implement` performers are exactly
  `human` or `agent:<name>`;
- every ID under `corrects:` is an archived change in the ledger;
- for a change with `red: required`, every new item was [seen red](#red-before-green)
  for its present text: each one that was not is named (`<capability> > <item>: new,
  no red on record`, or `…: its red is stale: …`), with what to do.

If any of these fails it exits `1`, lists every reason, runs nothing and writes
nothing.

Then it decides whether the checks must run. When the latest run in `verify.yaml`
passed on the current merged intent and spec and no file has changed since, it runs no
check and publishes on that run. "No file has changed" means the run's
[checked state](#the-checked-state) is the checked state now. In every other case it
runs every check of the merged spec, as `verify` does, and records the run in
`verify.yaml` and `fidelity.md` with `by: archive`: the latest run failed, a file was
added, removed or changed, or the run records no checked state. A stale `verify.yaml`
therefore never opens the archive. If a check fails, or validation finds an error, it
exits `1` and lists the failures; the run it recorded is the only thing it writes.
`--fresh` runs the checks whatever the earlier runs say.

On a passing run, reused or its own, it makes the checks above again. Archive publishes only what
was approved, verified and, when an acceptance was asked, accepted: if `change.yaml`, the change's intent or spec,
the canonical files or a stored risk changed while the checks ran, it exits `1`
(`the change or its canonical files changed while the checks ran`) and publishes
nothing. Otherwise it:

1. writes each capability's merged `intent.md` (only when the change supplies its
   intent; a spec-only change leaves the canonical `intent.md` as it is), its merged
   `spec.md`, and `capability.yaml` with the risk it is stored with;
2. writes the number of the run it publishes on as `published:` in `verify.yaml`, and
   moves the change folder, with its `verify.yaml`, to
   `openintend/changes/archive/YYYY-MM-DD-<change>/` (the archived folder keeps the
   deltas, not the merged text), with `before.yaml` beside it: the canonical
   `intent.md`, `spec.md` and `capability.yaml` of each capability as they were before
   (`null` for a file that was not there), and `verify.yaml` as it was before
   `published:` was set, for `--undo`;
3. appends one `v` 3 archive line to `openintend/ledger.jsonl`, with that run as `run`
   and who made it as `run_by`, `removed`: how many criteria, scenarios and
   constraint checks of the canonical specs the change removed (a removal is shown,
   never refused and never asks for an acceptance), and `red` and `red_to_baseline`
   (see [the ledger](#the-ledger)). Archive never publishes on a red run.

For a change published with an acceptance (at `high` effective risk, the acceptance
that opened the `accept` gate) it compares, before writing anything, the files now
(the published state) with the acceptance's accepted state. It adds a second line to
its output, a section to `fidelity.md` and two keys to the ledger line, and archives
the change whatever they say (see
[Files changed after an acceptance](#files-changed-after-an-acceptance)).

The output says which of the two happened. After a passing `verify` with nothing
changed:

```
$ openintend archive shift-handover
shift-handover: archived 1 capability(ies) (shift-handover); verify run 2 passed earlier and no file has changed since, so no check was run again; one ledger line written
```

When archive ran the checks itself:

```
$ openintend archive shift-handover --fresh
shift-handover: archived 1 capability(ies) (shift-handover); verify run 3 passed; one ledger line written
```

With an acceptance the output has one more line:

```
shift-handover: archived 1 capability(ies) (shift-handover); verify run 2 passed earlier and no file has changed since, so no check was run again; one ledger line written
Acceptance 1: the files are those it was made on
```

Running it again for an archived change does nothing and exits `0`. `--json` prints
`{ "change", "archived", "capabilities", "event", "run", "reused", "acceptance"? }`, where `run` is
the number of the run the change was published on, `reused` is `true` when no
check was run again, and `acceptance`, only for a change published with an
acceptance, is `{ "n", "state", "changed", "files" }` as described in
[Files changed after an acceptance](#files-changed-after-an-acceptance); or on a refusal
`{ "change", "archived": false, "refusals", "run" }`, where `run` is the run archive
recorded or `null`.

#### Files changed after an acceptance

An acceptance says which state of the files it was made on (its accepted state, see
[`accept`](#openintend-accept-change)). For a change with an acceptance, `archive`,
`status`, the fidelity report and the ledger say whether the files now are those, and
if not, which changed: a file added, changed or removed between the accepted state and
the files now. Nothing is refused and nobody is asked anything: the `accept` gate stays
open and the change is archived when its checks pass, as before. The line is one of:

| `state` | Line |
|---|---|
| `same` | `Acceptance <n>: the files are those it was made on` |
| `changed` | `Acceptance <n>: <k> file(s) changed after it (<a> added, <c> changed, <r> removed)` |
| `changed` | `Acceptance <n>: files changed after it; they cannot be named`, when `reviews/<nn>/files.txt` is missing or does not hash to the accepted state |
| `none` | `Acceptance <n>: no accepted state recorded`: an acceptance recorded before the accepted state existed |
| `unknown` | `Acceptance <n>: whether files changed after it cannot be told: a file cannot be read` |

In `--json` it is `{ "n", "state", "changed", "files" }`: `changed` the number of
changed files (`0` for `same`, `null` when they cannot be named or the state is `none`
or `unknown`) and `files` a list of `{ "path", "change" }`, `change` being `added`,
`changed` or `removed`, or `null` when they cannot be named. `archive` adds
`: see fidelity.md` when it names files and writes the section
`## Changed after acceptance` at the end of the change's `fidelity.md`: the line, then
`- <added|changed|removed>: <path>` per file. The ledger line records
`changed_after` and `changed_files` in its `review` (see [the ledger](#the-ledger)).

What the line says, and what it does not: `the files are those it was made on` says
that the person who accepted saw the files that were published, not that the result is
right. `files changed after it` does not say the result is wrong. The state covers
every file of the project, so other work merged between the acceptance and the archive
shows as changed too; the files are named so that you can tell the change's own files
from other work. A count above zero is not a mark against whoever accepted.

#### Taking back an archive: `--undo`

`openintend archive <change> --undo` takes back an archive that is not on the
default branch yet, so a pull request that archived can still take a review fix or a
merge of the default branch. It puts back every canonical file from `before.yaml`
(removing those that were not there), moves the archive folder back to
`openintend/changes/<change>/` without `before.yaml`, restores `verify.yaml` without
`published:` (a run `archive` made itself stays), and removes the change's ledger
line. The canonical files and the ledger are then as they were before the archive.
Anyone may run it; nothing is asked or recorded about a person.

It exits `1`, says why and writes nothing when:

- the change has no archive line (`<change> is not archived`);
- a later line follows its archive line in the ledger: take back the later archive
  first (only the last line is ever removed, so the lines before it, and any chain
  between them, are untouched);
- its archive folder has no `before.yaml` (archived before `--undo` existed);
- `openintend/changes/<change>/` exists;
- the default branch cannot be read: it is the branch the local `origin/HEAD` names
  (`git remote set-head origin --auto` sets it), and nothing is fetched, so fetch
  first;
- the default branch's ledger has the change's archive line, or the archive folder is
  on the default branch (`<change> is archived on origin/main: a merged archive is
  never taken back`);
- a canonical file it would write over is, as it is now, the default branch's version.

To follow the default branch after archiving:

```
$ openintend archive shift-handover --undo
shift-handover: archive taken back; the change is open again in openintend/changes/shift-handover, the canonical files of shift-handover and the ledger are as they were before it
$ git add -A openintend && git commit -m "take back the archive of shift-handover" && git merge origin/main
$ openintend verify shift-handover && openintend archive shift-handover
```

Stage with `git add -A openintend`, not `git commit -a`: the reopened change folder is
new to git (the archive committed it under `changes/archive/`), and a commit of tracked
files only would leave it out, so a pushed branch would lose the approved change. The
merge has no conflict on the ledger or the canonical files, because the branch's
side of them is the merge base again. `--undo` with `--fresh` exits `2`. `--json`
prints `{ "change", "undone", "capabilities" }`, or on a refusal
`{ "change", "undone": false, "refusals" }`.

### `openintend verdict <change> [met|partly|missed]`

Records your judgement of an archived change: whether the result met the intent. Needs
an interactive terminal. The verdict may be left out; you then pick it from a list.
It refuses:

1. without an interactive terminal (`verdict needs an interactive terminal: ...`),
   exit `2`, before anything is read;
2. a value other than `met`, `partly` or `missed`, exit `2`;
3. a change that is not archived, open changes included (`"<id>" is not an archived
   change`), exit `1`.

It shows the change's row from the ledger, its current verdict, for a change with an
acceptance whether files changed after it (`After the acceptance: no file changed.`,
`<k> file(s) changed.`, `files changed, how many is not known.` or `not known whether
files changed.`), and what the change set out to make true: the outcomes in its folder under `openintend/changes/archive/`
(for a change of the earlier workflow, its criteria), with the path to the full text.

```
Giving a verdict on "shift-handover", archived on 2026-12-01 (standard,
agent:claude): 2 check(s), 0 unchecked, 1 assumption(s), 0 failed verify run(s).
Current verdict: none
It set out to make this true:
  - The next shift knows what is left: Someone coming on shift sees what still
    has to be done without asking anyone.
Full text: openintend/changes/archive/2026-12-01-shift-handover/intents/
The verdict records no name. A later verdict on this change is appended and
replaces it in "openintend ledger".
  1. met: the result does what the intent asked
  2. partly: some of it fell short
  3. missed: it does not do what was asked
Choice (1-3):
```

You answer with a number. For `partly` and `missed` it then offers reasons to pick by
number, `Fell short: "<outcome>"` per outcome and `Write my own` last; the text of
what you picked and wrote, joined with `; `, is the note. `met` asks for no note and
records an empty one. With the verdict given on the command line the list is skipped
and, after the reasons, you confirm with `1. Record "<verdict>"` or
`2. Do not record`. Nothing is preselected: an empty answer or one that is not a
number of the list is asked again, and after three nothing is recorded.

It appends one `v` 3 verdict line to `openintend/ledger.jsonl` and records no
name, and [opens a pull request](#an-owner-step-opens-its-own-pull-request) with that
line (`--no-pr` prints the commands instead). If the change's ledger entry or its archived intent changes while you are being
asked, such as another verdict on it, nothing is recorded. Nothing waits for a verdict and it changes nothing
else. A later verdict on the same change is appended too; `ledger` uses the latest.

To fix what a verdict found, open a correcting change with
`openintend new <id> --corrects <archived-change>`.

### `openintend ledger [--check] [--json]`

Prints one row per archived change, in ledger order, then the totals:

```text
streamlined-approval  2026-11-21  high  agent:claude  overall 98  rounds -  -
shift-handover  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  baselines -  failed runs 2  rounds 7  removed -  no-progress stops -  partly  corrected by shift-handover-fix
shift-handover-fix  2026-12-12  standard  agent:claude  checks 3  unchecked 0  assumptions 1  baselines 1  failed runs 0  rounds 2  removed 1  no-progress stops 0  -
met 0, partly 1, missed 0, no verdict 2, corrected 1
By risk class:
standard: archived 2, corrected 1 (too few for a rate), met 0, partly 1, missed 0, no verdict 1
high: archived 1, corrected 0 (too few for a rate), met 0, partly 0, missed 0, no verdict 1
Verdicts per risk class, against IDD's thresholds (85% over 20, 95% over 50), which OpenIntend does not adopt:
standard: archived 2, verdicts 1, met 0 of 1, corrected 1 of 2, unknown 1; IDD's thresholds: fewer than 20 verdicts, met and not corrected 0 of 1
high: archived 1, verdicts 0, met 0 of 0, corrected 0 of 1, unknown 1; IDD's thresholds: fewer than 20 verdicts, met and not corrected 0 of 0
```

A `v` 3 row shows its checks, unchecked items, assumptions, baselines (`-` on a line
written before baselines were counted, which is unknown and not `0`) and failed
verify runs; a
`v` 1 or 2 row its old `overall` score; an unversioned row neither. Every row then
shows `rounds`, the rounds of the change's [loop](#loopyaml): `-` when the line was
written before rounds were counted, which is unknown and not `0`. A `v` 3 row then
shows `removed`, the items the change removed from canonical specs, `-` on a line
written before they were counted, and `no-progress stops`, the times its loop stopped
for no progress, `-` on a line written before they were counted. A `v` 3 row with an
acceptance then shows `after acceptance` and `unchanged`, `<k> changed`, `changed`
(the files could not be counted) or `-` (unknown: a line written before it was
recorded, or an acceptance without an accepted state); a row without an acceptance
has no such field. With `--json` each
row has `rounds`, `removed` and `noProgressStops`, each a number or `null`, and
`acceptance`, `{ "changed", "files" }` (each `null` when unknown) or `null` without an
acceptance. Then the latest
verdict or `-`, and the archived changes whose `corrects` names it. A verdict for an ID
with no archive line and lines of an unknown type are not shown. An empty ledger prints
`No archived changes.` The figures by risk class and the verdict rates per risk class
follow the totals (see below). `--json` prints `{ "rows": [...], "totals": {...},
"classes": [...], "verdictRates": [...] }`, each row
with `id`, `date`, `v`, `risk`, `implementer`, `checks`, `unchecked`, `assumptions`,
`baselines`, `failedRuns`, `rounds`, `removed`, `noProgressStops`, `acceptance`, `overall`, `verdict`, `verdictNote` and `correctedBy`, and totals `met`,
`partly`, `missed`, `none` and `corrected`. A line that is not JSON exits `2`.

**By risk class** is what you need to see whether a risk class is set right: for each
class (`low`, `standard`, `high`, then any other), how many changes were archived, how
many of them a later change corrected (its `corrects` names them), and the verdicts
recorded for them. The share corrected is printed as a percentage only when the class
has at least 5 archived changes; below that the line says `(too few for a rate)` and
gives the counts. With `--json` the same figures are `classes`, each with `risk`,
`archived`, `corrected`, `rate` (a whole percent or `null`), `met`, `partly`, `missed`
and `none`. The figures are per risk class only, never per implementer or person: they
are there to tune how much oversight a class of change gets, not to rate anyone.
Nothing acts on them; changing a default risk is yours to decide.

**`--check`** checks the ledger against itself and against the canonical files, and
writes nothing:

- every line carrying [`prev`](#the-ledger) whose value is not the hash of the line
  before it (an earlier line was edited, removed or put in another order);
- every line without `prev` after the first line that carries one (the CLI writes
  `prev` on every line, so such a line was not written by it);
- every capability whose canonical `intent.md` or `spec.md` differs from what the
  latest line with [`content`](#the-ledger) for it published, is missing, or exists
  where that line published none.

```text
21 line(s); chained from line 19; 2 capability(ies) checked
lines 1-18 written before the chain: not chained, no content hashes
line 20: prev does not match the hash of line 19
line 21: openintend/intents/shift-handover/spec.md differs from what line 21 published for shift-handover
ledger: 2 problem(s)
```

Lines written before the chain are listed as not chained and without content hashes;
they are never a problem. It exits `0` when there is nothing to report and `1`
otherwise; a line that is not JSON exits `2`. With `--json` it prints `{ "ok", "lines",
"chainStart", "unchained", "capabilities", "problems" }`, each problem with `line`,
`kind` (`chain`, `unchained` or `content`), `message` and, for `content`, `capability`
and `file`. A failing check blocks no command: `archive` and `verdict` decide as
before. What it proves, and what it does not, is under [The ledger](#the-ledger).

#### Verdict rates per risk class

After **By risk class**, `ledger` prints one more line per effective risk class (`low`,
`standard`, `high`, then any other value in the order it appears): how many changes
were archived at that risk, how many have a verdict, how many of those are `met`, how
many a later archived change corrected, and how many have no verdict (`unknown`). The
risk is the one the archive line records, after raising for the capabilities the
change touched. Archive lines written before `flow: 2` count with the risk they
record; a line without a risk is labelled `unknown` and counted, never dropped.

How each share is counted:

- **met** is taken over the changes of the class that have a verdict, by their latest
  verdict. `partly` and `missed` are not `met`. A change without a verdict counts
  neither for nor against: unknown is never `met`, and the `unknown` count is on every
  class line. A change that a later change corrected keeps its verdict here.
- **corrected** is taken over the archived changes of the class.
- Every share is printed as `<count> of <total>`. A whole percentage follows only when
  the class has at least five verdicts; below that the line shows the counts and no
  percentage at all. The share met is rounded down, so 84.6% shows as 84% and never
  reads as reaching a threshold it misses; the share corrected is rounded to the
  nearest whole percent.

Each line then says where the class stands against IDD's thresholds: the rates that
Intent-Driven Development (https://intentdrivendevelopment.org, Risk Dials) asks for
before an agent gets less review, 85% of 20 or more implementations before
spot-checks and 95% of 50 or more before monitoring only. The standing is one of
`fewer than 20 verdicts`, `below 85%`, `at or above 85% over 20 or more` or
`at or above 95% over 50 or more`, followed by `met and not corrected <n> of <m>`. For
the standing a change counts as met only when its latest verdict is `met` and no later
change corrected it; the sample is the number of verdicts, not of archived changes;
and the rate is taken over every verdict of the class, never a recent window, because
IDD's wording is that fidelity "stays" above a threshold.

The thresholds are IDD's, and IDD publishes them without data. OpenIntend does not adopt
them, has no thresholds of its own and no Risk Dials: it only shows where its own
record stands against them. The figures decide nothing. `ledger` writes nothing,
exits `0` whatever they are, and no gate, prompt or risk class depends on them; a
change to the risk policy is a change of its own, decided by the owner. A small
sample, or one where the owner judged only a few changes, says little, which is why
every rate carries its counts. The figures are per risk class and never per
implementer or per person: they are for tuning how much oversight a class of change
gets, not a rating of anyone who did the work.

With `--json`, `verdictRates` holds one entry per class: `risk`, `archived`,
`verdicts`, `unknown`, `met` and `corrected` (each `{ "count", "of", "percent" }`,
`percent` `null` below five verdicts), and `standing` (`{ "met", "of", "level" }`,
`level` one of `fewer-than-20`, `below-85`, `85-over-20`, `95-over-50`).

## Running a change as a loop

Your harness starts the agent. OpenIntend tells the harness whether the agent
has more work to do. In one round, the agent reads `fidelity.md` (and
`progress.md` if present), does one piece of work, then runs these commands.

```sh
openintend verify <change>
openintend loop <change>
```

| Exit from `loop` | What the harness does |
|---|---|
| `0` | The agent may stop when the change is archived, when the next step is the owner's, when the round budget is spent with work left, or when a block stands, and at no other time. A loop whose latest run failed the same checks for `loop.no_progress_rounds` rounds is one where the next step is the owner's. |
| `1` | Continue. Give the agent the next step printed on stderr. |
| `2` | Surface the error. The CLI could not determine whether the agent may stop. |

The owner approves `loop.max_rounds` with the intent. Rounds count from the
latest approval or acceptance. Approving again renews the budget. A passing
change can still proceed to archive when it reaches the budget. A loop whose latest
run fails the same checks round after round stops early for no progress (three rounds
unless `loop.no_progress_rounds` says otherwise), names the checks, and is handed to
the owner; it goes on by itself when a later run passes or fails other checks, or the
owner approves again.

The approved intent stays fixed by hash. If the agent cannot meet it, the
agent records why with `openintend block`. Weakening a check to make it pass
would hide the problem. `openintend instructions loop` prints the same rules
for every harness. The ledger records rounds, approvals, blocks, spec versions and
stops for no progress.

The handover walkthrough includes a failed check, a block, the owner's answer
and the passing run that follows. [Work through a loop by hand](examples/handover/README.md).

### Recipes

How to wire the contract into a harness. A recipe is printed here only after it was
run on the handover example, and it names the version it was run on. Wiring a harness
is configuration you add; nothing in OpenIntend is specific to one.

#### An outer shell loop

A fresh agent each round, started by a script that asks `openintend loop` itself. The
agent's own account of how far it got is never read: the exit code decides.

Run on Claude Code 2.1.336 with bash 5.2: one round, in which the agent fixed the
code, verified and archived; the script then printed `shift-handover: stop (archived)`
and exited `0`.

```sh
#!/bin/sh
# Run a change as a loop: a fresh agent each round, until OpenIntend says stop.
change=$1
while :; do
  answer=$(openintend loop "$change" 2>&1)
  code=$?
  echo "$answer"
  [ "$code" -eq 1 ] || exit "$code"   # 0: the agent may stop. 2: no answer; do not spin.
  claude -p "You are working on the OpenIntend change \"$change\" in this folder.
$answer

$(openintend instructions loop)" \
    --allowedTools "Read" "Edit" "Write" "Bash(openintend:*)" "Bash(node:*)" < /dev/null
done
```

The line that starts the agent is the only part that names a harness; put another
command there for another one. The script stops on exit `2` as well as `0`, so a
mistyped change name or a broken project file ends the loop instead of spinning it.
The tools the agent is allowed are yours to choose: the example needs file edits,
`node` and `openintend`.

#### A Claude Code Stop hook

One agent session that Claude Code does not let end while `openintend loop` says
continue. `openintend hooks install` writes the hook into `.claude/settings.json`
(see [Hooks](#hooks)); it runs `openintend hook claude-code stop`, which runs the loop
itself and hands its line to the agent.

Run on Claude Code 2.1.336 with bash 5.2 (with the hook as a script, before it was
built in): the agent fixed the code, verified and tried to stop; the hook answered
with the next step, the agent archived the change, and the session then ended. The
archive line held `"rounds":1`.

Start the session with the change named in the environment:

```sh
OPENINTEND_CHANGE=shift-handover claude -p "Work on the OpenIntend change \"shift-handover\" in this folder: make its checks pass. Run \"openintend status shift-handover\" to see where it stands." \
  --allowedTools "Read" "Edit" "Write" "Bash(openintend:*)" "Bash(node:*)" < /dev/null
```

Without `OPENINTEND_CHANGE` the hook does nothing, so other sessions in the project
end as usual. A Stop hook's exit code `2` is what tells Claude Code to keep the agent
working; that is why the hook turns the loop's `1` into `2`. When the loop cannot
answer (exit `2`), the hook lets the agent stop.

### Limits of the loop

- **The round count is a record.** An agent that never calls `openintend loop`, or a
  harness that is not wired, counts nothing, and an agent with shell access can edit
  `loop.yaml`. The budget bounds a loop that cooperates; a harness limit on turns,
  time or money is still needed.
- **The agent writes the checks it loops against.** A loop makes that known limit
  sharper: every round is another chance to change the check instead of the code.
  `spec_versions` and `blocks` in the ledger make it visible; for a change with
  `red: required` an edited check also loses its red, so it no longer verifies unless
  the edit is reverted or the item is declared a baseline with a reason.
  The verdict is still the measurement.
- **A judge that reads is weaker than a command that runs.** Wiring in which a model
  decides from what the agent shows it whether `openintend loop` exited `0` trusts the
  agent's account. Prefer a hook or an outer loop that runs the command itself.
- **A block can be lifted by the agent.** `openintend block <change> --lift` needs no
  terminal. A block is a signal to the owner, not a lock.

## Hooks

The rules an agent never breaks (no approval, acceptance, review or verdict
recorded by an agent; no edit of an approved file, the ledger, a canonical intent or
spec, the archive or a `loop.yaml`) hold only where something checks them. OpenIntend
ships the checks, and one command puts them in a project:

| Hook | Where | What it does |
|---|---|---|
| `claude-code pre-tool-use` | `.claude/settings.json`, `PreToolUse` | Before each shell command (`Bash`, `PowerShell`) and file edit of a Claude Code agent: refuses one that breaks a rule, and tells the agent why |
| `claude-code stop` | `.claude/settings.json`, `Stop` | When the agent tries to end its session: keeps it working while `openintend loop` says continue (only when `OPENINTEND_CHANGE` names a change) |
| `ci guard workflow` | `.github/workflows/openintend-guard.yml` | On every pull request: runs the base branch's `openintend guard` on the pull request and fails it on a finding |
| `git pre-push` (optional) | the clone's `.git/hooks/pre-push` | Before every push: runs `openintend guard` |

```sh
npm install --save-dev openintend   # so the hooks and CI find the CLI
npx openintend hooks install         # Claude Code hooks and the CI guard workflow
npx openintend hooks install --pre-push   # and a git pre-push hook in this clone
npx openintend hooks status          # is each one there and current?
```

Commit `.claude/settings.json` and the workflow. Then make the `guard` check a
required check for the default branch in the hosting service's branch protection: a
workflow that is not required can fail and still be merged, and none of what follows
holds without it.

**What binds.** The tool-call hook is an early warning: it stops an agent before a
broken rule reaches a commit, and it sees only the agent's tool calls. The guard in CI
is the check that binds: it compares what a pull request would merge with its base,
however the files were written. It runs from the base branch
(`pull_request_target`): the workflow, the guard and the CLI build that judge a pull
request are the base branch's, and the pull request is checked out beside them only to
be read, never installed, built or run. A pull request that edits the guard, the gate
code or the workflow is still judged by the versions on the base branch. The label
`owner-step` covers only the findings an owner step causes; every other finding fails
with or without it.

**Harnesses.** Claude Code is covered through its project settings. Every harness is
covered through the pre-push hook and the CI guard, which see the files an agent
wrote, however it wrote them. The rules themselves do not depend on Claude Code: they
take a shell command, or a file and the text it would be left with, and answer allow
or refuse with a reason. Another harness is added as an adapter for
`openintend hook <harness> <event>`, without touching the rules. An adapter is a
folder in the package's `adapters/` (the Claude Code one is `adapters/claude-code/`),
outside the product's own code: nothing in `src/` names a harness, so the loop and
every other command are the same whatever the harness, and a test holds `src/` to
that.

### `openintend hooks install`

`openintend hooks install [--command <prefix>] [--ci-command <prefix>] [--pre-push] [--base <ref>] [--dry-run]`

Writes the hooks into the project, merged into what is there:

- In `.claude/settings.json`, a `PreToolUse` entry for
  `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit` (every tool the hook has rules
  for) that runs
  `<prefix> hook claude-code pre-tool-use` (timeout 10 seconds), and a `Stop` entry
  that runs `<prefix> hook claude-code stop`. Every other key and entry is kept, in
  order. An OpenIntend entry that is out of date is replaced where it is. A settings
  file that is not a JSON object is named and left unchanged.
- `.github/workflows/openintend-guard.yml`, which runs on `pull_request_target`: it
  checks out the base branch (the judge) and the pull request's head into
  `.openintend-pr`, both without keeping credentials, runs `npm ci` in the base
  checkout only, and then `<ci-command> guard "origin/$BASE_REF" --head .openintend-pr`
  there, with the label `owner-step` passed to the guard. Nothing from the pull request
  is installed or run. A file at that path that is not OpenIntend's is named and left
  unchanged; an older OpenIntend workflow (on `pull_request`, without `--head`) is
  updated.
- With `--pre-push`, the pre-push hook git names for the clone, which runs
  `<prefix> guard <base>` from the clone's top folder. `<base>` is `--base`, or `origin/` and the remote's default
  branch. A pre-push hook that is not OpenIntend's is named and left unchanged.

`<prefix>` is how the hooks run the CLI: `npx --no-install openintend` by default, or
the prefix already installed; `--ci-command` defaults to it. An entry is recognised by
the last words of its command (`hook claude-code pre-tool-use`, `hook claude-code
stop`, `guard "origin/$BASE_REF" --head .openintend-pr`), so a project may run the
CLI however it likes.
Each file is written only when its text changes, and every line of output names a
file and what was `added`, `updated` or left `unchanged`; run again, it changes
nothing. `--dry-run` prints the same lines (`would add`, `would update`) and writes
nothing. Exit `0`, or `2` when it left a file untouched (the reason is on stderr).

```text
.claude/settings.json: added claude-code pre-tool-use ({"matcher":"Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit",...})
.claude/settings.json: added claude-code stop ({"hooks":[{"type":"command","command":"npx --no-install openintend hook claude-code stop"}]})
.github/workflows/openintend-guard.yml: added ci guard workflow (runs "npx --no-install openintend guard")
```

### `openintend hooks status [--json]`

One line per hook, as `current`, `out of date` (it differs from what `install` writes
for the same prefix), `missing` or `disabled` (`"disableAllHooks": true` in
`.claude/settings.json` or `.claude/settings.local.json` turns both Claude Code hooks
off). A pre-push hook that is not there is `not installed (optional)`. Exit `1` when
one of the first three is not current, or the pre-push hook is there and not current;
otherwise `0`. `--json` prints `{ "hooks": [{ "id", "file", "state" }] }`.

In a project that has installed at least one hook, `openintend validate` reports the
same as warnings on the file the hook lives in (`hook-missing`, `hook-out-of-date`,
`hooks-disabled`), without changing its exit code. A project with no hook installed
gets no such warning.

### `openintend hook <harness> <event>`

Run by the harness, not by a person: it reads the hook input as JSON on stdin and
answers with the harness's own exit codes. For `claude-code`:

- `pre-tool-use`: exit `2` with the refusal on stderr, which Claude Code shows the
  agent, or `0`. `Bash` and `PowerShell` commands are read by the same rules. The hook
  fails closed: Claude Code lets a call through when a hook fails any way other than
  exit `2`, so input it cannot read (not JSON, no tool name, a shell call without a
  command, an edit without a file) and a failure while it decides (an error in the
  rules, a CLI that cannot be loaded) are exit `2` too, with a message that says the
  hook failed, not that a rule was broken. The way through is to fix the hook
  (`npm run build`, `openintend hooks status`); meanwhile the owner makes the change in
  their own shell or with [`openintend override`](#openintend-override-change-file---from-path---no-pr).
- `stop`: exit `0` without `OPENINTEND_CHANGE`; otherwise runs `openintend loop` for
  that change and turns its continue (`1`) into `2` with the loop's line on stderr.

An unknown harness or event exits `2`, and so does an adapter that cannot be loaded or
fails.

The tool-call hook refuses:

- `openintend approve` (`--all` included), `accept`, `fidelity --review`, `verdict`,
  `override` and `review` (the old name of `accept`), by any route (`npx`, `node
  bin/openintend.js`, inside `bash -c` or a here-document), and `gh` commands that add
  the label `owner-step`;
- edits of the ledger, canonical intents and specs, the archive, the `loop.yaml` of a
  change, and the approved files of a change that has an approval (`change.yaml` and
  `intents/`, and for a change without `flow: 2` also `design.md` and `tasks.md`),
  checked at the path given and at its real destination;
- an edit or write that changes the `approvals:` or `reviews:` of an open change's
  `change.yaml`, whether or not the change has an approval yet (a new `change.yaml`
  written with an approval included), judged by the text the edit leaves; an edit
  whose result cannot be told is refused;
- an edit or write of `.claude/settings.json`, `.claude/settings.local.json`, the guard
  workflow or the pre-push hook whose result removes or changes an installed hook
  (its command prefix included) or turns hooks off. Other edits of the same files, such as an agent's permissions, pass;
- a shell command that removes, moves, overwrites or edits in place one of those
  files or a folder holding one (`rm`, `mv`, `cp`, `tee`, `sed -i`, a `>` redirection,
  `git rm`, `git checkout` of the path, and others), `git push --no-verify`, and
  setting `core.hooksPath`.

`openintend new`, `archive`, `loop`, `block` and `hooks install` write protected files
themselves and pass.

### `openintend guard <base> [--head <dir>]`

Compares the project as it is (the working tree; with `--head <dir>`, the project in
that folder) with the merge base of `<base>` and its `HEAD`, checked out in a
temporary git worktree that is removed again, and reports every finding. Every gate is
asked with the running CLI's own code, so a project named by `--head` is only read:
the guard workflow runs the base branch's CLI with `--head` naming the pull request's
checkout, and the pull request's own copy of the guard never judges it. A `--head`
folder that is not a project exits `2`. The findings:

- **A.** a gate that was open is closed (for a `flow: 2` change only `intent` counts);
- **B.** the approvals or reviews (acceptances) of an open change changed;
- **C.** the ledger, a canonical intent or spec, or the archive changed other than by
  `openintend archive`, or a verdict line was added;
- **D.** an event in the `loop.yaml` of an open change was removed or altered;
- **E.** an installed hook (the two Claude Code entries or the guard workflow) was
  removed, changed or turned off, including a change of only its command prefix (a
  hook whose command became `true hook claude-code pre-tool-use` checks nothing).
  Adding them, or updating an out-of-date one to what `install` writes with the same
  prefix, passes. A deliberate change of prefix with `hooks install --command` is
  reported too, and fails with or without the label `owner-step`: the owner merges
  that pull request past the check;
- **F.** a file in a [zone](#zones-the-autonomy-boundary) was added, changed or
  removed without a covering change at `high` risk;
- **G.** a zone under `force_high` was removed or narrowed.

Exit `0` with `Workflow guard: ok`, `1` with one `error:` line per finding, `2` when the
base cannot be checked out. In GitHub Actions the lines are `::error::` annotations.

With `GUARD_ALLOW_OWNER_STEP=1`, which the guard workflow sets from the label
`owner-step`, only the findings an owner step causes are notices:

- an approval, acceptance or review added to a `change.yaml` (its list only grew) and
  a file added under a change's `reviews/`;
- a verdict line added to the ledger;
- a gate closed in a change where every changed file is one an owner step writes: a
  review (`fidelity.md`, files added under `reviews/`, and a `change.yaml` whose
  approvals and reviews only grew), or one approved file with approvals and reviews
  unchanged, as `openintend override` writes it;
- the zone findings **F** and **G**, which only the owner's label waives.

Every other finding stays an `error:` and the guard exits `1`. The output ends with a
line saying how many findings the label covered; without the label, each finding it
would cover is marked `(an owner step's finding: the label "owner-step" covers it)`.
Nothing an agent can set waives any other finding.

### `openintend override <change> <file> --from <path> [--no-pr]`

The owner's way through an edit a hook refuses, such as a correction to an approved
intent file. `<file>` is relative to the change folder and must be an approved file of
that change (`change.yaml` or a file under `intents/`; for a change without `flow: 2`
also `design.md` or `tasks.md`). `--from` names a file holding the new text: the agent
writes its proposal there, outside the change, and the owner runs:

```sh
openintend override shift-handover intents/handover/intent.md --from proposed-intent.md
```

It needs an interactive terminal (exit `2` without one) and the tool-call hook refuses
it to an agent. It shows the diff and the gates the edit will close, asks `Write it` or
`Do not write`, writes the one file, and opens a pull request labelled `owner-step`
for it as the other owner steps do (`--no-pr` prints the commands instead). It
approves nothing: the gates the edit closes stay closed until
`openintend approve <change>`. A `change.yaml` whose approvals or reviews would change
is refused. It stores no permission anywhere: there is no flag, variable or file an
agent can set to let an edit through. Applying the edit in your own shell, outside the
agent's harness, works too.

### Limits of the hooks

- **A hook sees an agent's tool calls, not every file a program writes.** A script the
  agent runs (`node -e`, `python`) can write a protected file without a tool call the
  hook can see. The pre-push hook and the guard in CI catch such writes afterwards;
  they are why both exist.
- **Only Claude Code has a tool-call hook today.** Other harnesses rely on the
  pre-push hook and CI until an adapter is added for them.
- **Settings outside the project can turn hooks off.** Claude Code's user settings and
  managed settings can disable hooks; `hooks status` reads only the project's own.
- **The guard binds only as a required check.** It runs from the base branch, so a
  pull request cannot change its own judge, but a check that is not required can fail
  and still be merged. Making it required is the owner's setting on the hosting
  service; OpenIntend cannot read it from the project. The pull request that first
  switches a project to the base-branch workflow is judged by neither workflow on
  GitHub; read it yourself.
- **A hook that fails closed refuses work the rules allow** until it is fixed. Its
  message says the hook failed, not a rule; the owner can make the change in their own
  shell or with `openintend override` meanwhile.
- **The pre-push hook lives in one clone and can be skipped.** It is not committed,
  and `git push --no-verify` skips it; the tool-call hook refuses that to an agent,
  and CI does not depend on it.
- **The hooks bound an agent that cooperates with its harness.** They are not a
  security boundary, and an approval is still a record, not proof that a person acted.

## The fidelity report and `verify.yaml`

Open `openintend/changes/<change>/fidelity.md` to see what supports each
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

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; no red: never seen failing.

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
- `Class` is the [class](#scenario-classes) of a scenario, or of a constraint's
  constraint check entry: `new`, `baseline` or `regression`. Other rows, and a
  constraint with no constraint check entry, have none.
- `Red` says, for each row with a class, what the red runs show (see
  [Red before green](#red-before-green)): `run <n>` for a new item seen red in red run
  `n` (the latest), `stale` when its text or `CHECK` lines changed since, `no red` when
  it was never seen red, and `baseline` or `regression`, which need none. It is `-` for
  a new item with nothing to run (`CHECK: none`), and on every row of a change without
  `red: required` that has no red run. For a bound change, or one with a red run, a line
  under the table says that a red run is a record the agent writes, not proof that it
  came before the code.
- `## Baselines` lists each baseline as `<capability> / <kind> / <item>: <reason>`, or
  `None.`
- **Removed items.** Every criterion, scenario and constraint check that a canonical
  spec holds and the change's merged spec does not gets a row of its own after the
  others, with the status `removed` and the checks it had (a removed criterion is
  served by its scenarios, each a removed row too). `Removed:` under `Verified:` counts
  them, or says `none`. A removed item is shown only: it is not `unchecked`, refuses
  nothing and asks nobody for an acceptance.
- `## Checks` has one row per distinct check of the run: its status, exit code (`-`
  when it was stopped or never started), duration and the number of tests it ran,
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
        exit_code: 0          # null when the command was stopped or never started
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
    kind: red                 # absent on every other run
    at: 2026-12-04T09:41:12.004Z
    by: verify
    intent: f504ee0e…
    spec: 1b33486c…
    checks: 2
    passed: 1
    failed: 1
    unchecked: 0
    ok: true                  # every item did what its class says
    results: [...]            # as on any run
    items:
      - capability: shift-handover
        kind: scenario        # or constraint
        criterion: The note lists open tasks   # null for a constraint
        name: One task open, one done
        class: new            # new or baseline
        hash: 3e1f9a…         # the item's text and CHECK lines, BASELINE lines left out
        red: true             # new: every check failed; baseline: every check passed
```

A red run is never the latest run, a passing run or a run to compare with: `gate`,
`status`, `accept`, `archive`'s reuse of a passing run, and the dropped-check and
fewer-test comparisons read only the other runs, and `verify_runs`, `failed_runs` and
`spec_versions` in the ledger count only those. A run without `kind` is not a red run,
so every `verify.yaml` written before red runs existed reads as before.

`verify.yaml` is read strictly. Every field of every run must be there with its type:
`n` a whole number above zero; `at`, `intent` and `spec` text; `by` `verify` or
`archive`; `checks`, `passed`, `failed` and `unchecked` whole numbers of zero or more;
`ok` true or false; `state`, when present, text; `kind`, when present, `red`. A run must agree with itself:
`passed` and `failed` add up to `checks`, and `ok` is true exactly when at least one
check ran and none failed. On a red run `ok` is true exactly when every entry of
`items` has `red: true`, and `items` is a non-empty list whose entries each have
`capability`, `kind`, `criterion`, `name`, `class`, `hash` and `red`; only a red run has
`items`. `results`, when present, holds one whole entry per check
(`command`, `status`, `exit_code`, `duration_ms`, `tests`), and as many of them did not
pass as `failed` says. `published`, when present, names a recorded run. Keys it does
not know are left alone. A run that breaks any of these makes the file broken: every
command that reads it (`gate`, `status`, `loop`, `accept`, `verify`, `archive`) exits
`2` with `Cannot read openintend/changes/<id>/verify.yaml: run <n>: <what is wrong>`,
for example `run 2: ok is true but 1 of 2 checks failed`, and writes nothing. Every
`verify.yaml` OpenIntend has written, before and after check results, is read as
before.

The CLI writes its records, `change.yaml`, `verify.yaml`, `loop.yaml` and
`openintend/ledger.jsonl`, atomically: to a temporary file beside the record, flushed
to disk and renamed over it. A command that is killed or fails while writing leaves
the record as it was; it never leaves half a file. The ledger keeps its earlier bytes
unchanged and gains one line.

### The checked state

A run's `state` is one hash of everything a check command could read when the run was
made: every file under the project root, by path and content. Left out are `.git` and
`node_modules` at any depth, and what the workflow itself writes in the change's own
folder: `change.yaml`, `verify.yaml`, `fidelity.md`, `loop.yaml` and `reviews/`. An
approval or an acceptance recorded after a run therefore leaves its state as it was; an
edit to any other file, `design.md` and `tasks.md` of the change included, gives
another state.

`archive` publishes on the latest run without running a check only when that run
passed and its `state` is the state of the files now. A run has no `state` when a
file changed while its checks ran, when a file could not be read, and when it was
recorded before runs had one. Such a run opens the gates as before and is never
reused: `archive` runs the checks. Build output that a check rewrites with other
bytes on every run, in a folder other than `node_modules`, has the same effect.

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

[`openintend loop`](#openintend-loop-change---json) writes the rounds and the stops,
[`openintend block`](#openintend-block-change---reason-text---item-name-openintend-block-change---lift) the blocks and the lifts.

## The ledger

`openintend/ledger.jsonl` gets one JSON line per archived change and one per verdict.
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
  declared [baselines](#scenario-classes). A line written before the key existed has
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
  stopped for [no progress](#openintend-loop-change---json): the `stop` events with
  reason `no-progress` in its `loop.yaml`. A line written before it was counted has
  none: unknown, shown as `-`, not `0`.
- `red`, written after `no_progress_stops`, counts the new items
  [seen red](#red-before-green) for the text they were published with, and
  `red_to_baseline` the items a red run held as `new` that were archived as baselines:
  a new check that passed before the code, or an item edited after its red, turned into
  a baseline with a reason. `ledger` shows them as `red <n>` and `red to baseline <n>`.
  A line written before they were counted has neither: unknown, shown as `-`, not `0`.
- `review` (the key keeps its earlier name) is `null` when no person accepted the
  result: below `high`, and at `high` when no acceptance was asked. When an acceptance
  opened the `accept` gate it holds that answer and the number of acceptances:
  `{"decision":"accept-with-gaps","revisions":1,"changed_after":true,"changed_files":3}`.
  Lines written before these words say `accept-deviation` and are read the same way.
  `changed_after` says whether files changed between the acceptance's accepted state
  and the files `archive` published, and `changed_files` how many (see
  [Files changed after an acceptance](#files-changed-after-an-acceptance)).
  `changed_after` is `null` when the acceptance holds no accepted state or a file could
  not be read, and `changed_files` is `null` when the files cannot be named. A line
  written before the keys existed has neither: unknown, never `false` or `0`. They hold
  a count, never a name, and are not a mark against whoever accepted.
- `corrects` lists the archived changes this change corrects.
- A verdict line is written by `openintend verdict`. The latest verdict for an ID is
  the one `openintend ledger` uses; earlier ones stay in the file. It records no name.
- `content`, on an archive line, names what the change published: for each capability,
  the SHA-256 of the canonical `intent.md` (`null` when the capability has none) and
  of `spec.md`, as they stand once `archive` wrote them. A change without `flow: 2`
  writes no `content`.
- `prev`, the last key of every line the CLI appends (archive and verdict lines), is
  the SHA-256 of the line before it: the previous non-blank line's text, without its
  line ending. It is `null` when no line comes before. So an edit to any line is found
  from the line after it, and the chain starts at the first line that carries `prev`.
  A verdict published as a pull request is chained to the last line on the default
  branch, not to the owner's possibly older copy.

### What the chain proves

[`openintend ledger --check`](#openintend-ledger---check---json) shows that the ledger
and the canonical files agree with each other: no chained line was edited, removed or
reordered, and every capability's canonical files are the ones its latest archive line
published. It does not show who wrote a line, and it is not tamper-proof. Anyone who
can write to the repository, an agent with shell access included, can rewrite the
ledger and the canonical files together so that they agree again; no key or signature
stops that. The check is evidence against a later edit only when
something the editor cannot reach runs it on a version they cannot change, such as CI on the base branch,
or a copy of the ledger's last line kept elsewhere. Run in the same place, by the same
agent that could have edited the files, it shows only that they are consistent.

To run it in your own project's CI, add a step after `npm ci` (or wherever OpenIntend is
installed), for example in a GitHub Actions job that runs on pull requests and on your
default branch:

```yaml
      - run: npx openintend ledger --check
```

This repository runs `node bin/openintend.js ledger --check` in `.github/workflows/ci.yml`.

**Two archives that race.** Each line's `prev` names the line that was last when it was
written. If two archive pull requests are opened from the same default branch, the one
merged second no longer chains, and `ledger --check` fails on it. No command repairs a
line: drop the archive commit, merge the default branch and run `openintend archive`
again. A change without `flow: 2` writes no `content`; if one publishes a capability
after a line that hashed it, the check reports that capability.

Lines with `v` 1 or 2, written by [the earlier workflow](#changes-opened-before-the-intent-first-workflow),
stay readable and appear in `ledger` with their old scores and no verdict. A verdict
or an unknown line never makes an ID archived: `new` and `archive` look only at
archive lines (`v` 1 and 2 lines, `v` 3 lines with `type: archive`, and the
unversioned lines written before `archive` existed). A `v` 3 line of any other type is
kept and read as unknown.

The ledger records who did the work as `human` or `agent:<name>`, never a person's
name, so it cannot serve as a per-person performance record.

## Limits

- **A spec is a script.** `verify` and `archive` run commands taken from files in the
  repository, with the permissions of whoever runs them. Read a spec before you run
  it, as you would a script.
- **A change after an acceptance is recorded and shown, not refused.** An acceptance
  records the state of the files it was made on, and `status`, `archive`, the fidelity
  report and the ledger say whether files changed after it and name them where they
  can. It does not close the `accept` gate or ask anyone again: code changed after an
  acceptance is archived when its checks pass. The state covers every file of the
  project, so other merged work counts as changed too. A line that says nothing changed
  says only that the person saw the files that were published, not that the result is
  right; one that says files changed does not say it is wrong.
- **A `high` change whose checks all pass is archived with nobody looking.** The agent
  that did the work also wrote the checks, and a person is asked only about what the
  spec declares unchecked. Work that is wrong in a way its own checks do not see goes
  through; the verdict is where that is found out. A ledger line with `"review":null`
  at `high` says nobody was asked to accept the result.
- **A passing check proves only what the command tests.** The agent writes both the
  scenario and the check, so `verify` cannot show that the intent was met. A command
  that matches no test, such as a mistyped test name, can still exit `0` and pass; for
  a change with `red: required` such a check passes in the red run too, so it is never
  seen red and the change does not verify. The verdict is the measurement.
- **A red run is a record, not proof of order.** `verify.yaml` is a file an agent can
  write, like every other record here, and a red run written by hand is not detected.
  Red is bound to the spec's text and commands, not to the files a command runs: a test
  file weakened after its red run, with the command unchanged, is not seen. Any `failed`
  status counts as red, a crash or a missing module included.
- **An approval, an acceptance and a verdict are records, not proof.** The commands that
  record them refuse to run without an interactive terminal, but anyone who can write
  to the repository, including an agent with shell access, can edit `change.yaml` or
  the ledger directly. The gates govern what the CLI will do; they do not make the
  files tamper-proof.
- **A loop has limits of its own.** The round count is a record, the agent writes the
  checks it loops against, and a block can be lifted by the agent:
  see [Limits of the loop](#limits-of-the-loop).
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

## Changes opened before the intent-first workflow

A change whose `change.yaml` has no `flow: 2` follows the workflow OpenIntend had
before. `new` no longer creates one, but a change opened before keeps working: its
step digests, gates, commands, report and ledger line are unchanged.

**Intent format.** The intent holds the criteria and scenarios itself, under the
elements Intent, Domain Context, Success Criteria, Validation, Constraints and Ethical
Considerations. Criteria are `### Criterion: <name>` under Success Criteria with
`#### Scenario: <name>` under each, holding `WHEN` and `THEN`. There is no spec.

| Risk | Elements `validate` requires in an old-format intent |
|---|---|
| `low` | Intent, Constraints (with at least one constraint) |
| `standard` | plus Domain Context, Success Criteria (each criterion with a scenario), Validation |
| `high` | all six; Ethical Considerations must not be empty |

Old-format files also get `no-criterion-items` (Success Criteria has text but no
`### Criterion:`) and `no-constraint-items` (Constraints has text but no
`### Constraint:`). An old-format delta uses `ADDED`, `MODIFIED`, `REMOVED` Criteria
or Constraints and `REPLACED` Intent, Domain Context, Validation or Ethical
Considerations.

**Five approvals.** Such a change has the steps `intent`, `design`, `tasks`,
`fidelity` and `archive`. Each approval records a digest of what it covers; the
digests are chained (intent covers the change ID, its risk and every intent and delta;
design covers `design.md` and the intent digest; and so on), so an edit upstream makes
every approval downstream `stale`. A review that decides `reopen` closes them
(`superseded by reopen`). The archive approval also records the canonical intents it
was made against. `design.md` and `tasks.md` are approved files.

```sh
openintend approve <change>             # 1. the plan: intent, design and tasks in one confirmation
openintend fidelity <change>            # prepare the report; fill every row with status and evidence
openintend fidelity <change> --review   # 2. the owner's decision; an accept also approves the archive
openintend archive <change>             # the agent, once the owner accepted
```

- **`openintend gate <change> <step>`** takes `intent`, `design`, `tasks`, `fidelity`
  or `archive`. Closed reasons: `no approval`, `stale`, `superseded by reopen`.
- **`openintend approve <change> [step]`** without `step` approves every part of the
  plan that is not current, or, once the plan is approved and a review has accepted
  the work, the archive. With `step` it approves only that step, never before the one
  before it. Approving the archive of a `high` change asks for the change ID instead
  of `y`.
- **`openintend fidelity <change>`** creates or refreshes `fidelity.md` with a row per
  criterion, scenario and constraint the change adds or alters, and Ethical
  Considerations when they changed. The implementer fills in `Implementation:` (a
  reference such as a commit), each row's status (`met`, `partial`, `unmet` or
  `not addressed`) and its evidence. Statuses and evidence are kept across re-runs.
  Completeness (rows addressed) and correctness (scenario rows `met` with evidence)
  are computed.
- **`openintend fidelity <change> --review [--no-pr]`** is the owner's one command to
  close such a change. It needs an interactive terminal. It shows the report's scores
  and the rows not `met`, then asks your name and a decision from a numbered list, and
  no score. `accept` asks nothing more. It is offered when every row is `met`, or when
  every row not `met` is a recorded finding: the report has a section
  `## Findings for later changes` with at least one entry, and the row's evidence says
  "see Findings" or "see finding <label>" (in any case). Such an accept is recorded as
  `accept-deviation`, with a reason the tool words that names each of those rows as
  "recorded as a finding for later changes"; a ledger line never says `accept` for work
  with a row not `met`. `accept-deviation`, `correct` and `reopen` ask a reason, picked
  from one per row not `met` with `Write my own` last. An accepting decision also
  records the `fidelity` and the `archive` approval, with no typed change ID, so the
  next step is the agent's `openintend archive <change>`. Consistency and alignment are
  no longer asked: they are recorded as `null` (not asked), and overall is the lower of
  completeness and correctness. A review is written into the report and `change.yaml`,
  copied to `reviews/<nn>/`, and
  [published in a pull request](#an-owner-step-opens-its-own-pull-request).
- **`openintend status <change>`** shows the five gates, the latest review, the
  report's scores and the next step, in the same `Next (<who>): …` form.
- **`openintend archive <change>`** needs all five gates open and an accepting review,
  makes the same checks on capability names, links, folders, performers and the
  destination as for a `flow: 2` change, writes each merged intent and its risk,
  moves the folder to the archive and appends a `v` 2 line:

```json
{"v":2,"id":"streamlined-approval","date":"2026-11-21","risk":"high","implementer":"agent:claude","performers":{"intent":"agent:claude","design":"agent:claude","tasks":"agent:claude","implement":"agent:claude"},"completeness":100,"correctness":98,"consistency":100,"alignment":100,"overall":98,"decision":"accept","revisions":1}
```

A review recorded without scores writes `"consistency":null,"alignment":null` there.

`verify` and `accept` refuse a change without `flow: 2`; `verdict` takes any archived change.

## Not built yet

These are designed but not in the CLI:

- **Removing the earlier workflow**: its code, the five approvals, `fidelity` and
  `fidelity --review`, once no open change needs them. Old-format canonical files and
  `v` 1 and 2 ledger lines stay readable after that.
- **Converting this repository's own intents** to the intent-first format, with specs
  whose checks point at the existing tests, declared as
  [baselines](#scenario-classes). Until then they are old-format, and the
  criteria of the root `openintend` intent describe the earlier workflow.
- **Installed agent skills** and instructions files other than `AGENTS.md`.
- **Inherited intents** in `config.yaml`. There is no key for them yet; one written
  in a config file is reported by `validate` as `config-unknown-key`.

The intent-first design is in
[docs/superpowers/specs/2026-11-23-intent-first-design.md](docs/superpowers/specs/2026-11-23-intent-first-design.md);
the original target design in
[docs/superpowers/specs/2026-11-21-openintend-design.md](docs/superpowers/specs/2026-11-21-openintend-design.md).

## Development

```sh
npm ci          # install dependencies
npm run build   # compile TypeScript to dist/
npm test        # build, then run the suite (vitest)
node bin/openintend.js validate   # this repository's own intents must validate
node bin/openintend.js verify     # the checks of every canonical spec must pass
```

The tests under `tests/invariants/` generate their own cases with `fast-check` and
hold OpenIntend to the rules listed in
[tests/invariants/INVARIANTS.md](tests/invariants/INVARIANTS.md). Each run draws a new
seed and prints it; a failure gives the command that replays it, which sets
`INVARIANT_SEED`.
`node tests/invariants/support/budget.mjs` runs them once and exits `1` when the run
fails or takes longer than 120 seconds.

CI (`.github/workflows/ci.yml`) runs on every pull request and on `main`, and runs
each test once. It sets `OPENINTEND_TEST_RESULTS` to a folder, and with it set every
vitest run writes a JSON report there (`vitest.config.ts`). After `npm ci` and
`npm run build` it runs `npm test -- --exclude 'tests/invariants/**'`, then
`validate`, then `node bin/openintend.js ledger --check` (see
[What the chain proves](#what-the-chain-proves)), then
`node bin/openintend.js verify --results "$OPENINTEND_TEST_RESULTS"`.
That last step runs the one canonical check that is not a test selection,
`node tests/invariants/support/budget.mjs`, which runs and times the invariant tests
the suite step left out, and answers every other canonical check from the reports.
It also runs when the tests failed, so a failed check is named with its capability.
With the variable set, the test `project: this repository verifies`, which runs the
whole `verify` from inside the suite, is skipped: the verify step answers it. Locally
nothing changes: `npm test` runs every test and `verify` runs every check.

What this saved, measured on GitHub's runners (the whole `verify` job):

- Before: 11 min 30 s (`npm test` 7 min 43 s, `verify` 3 min 40 s) ([run 47805192197](https://github.com/Simplicitdk/OpenIntend/actions/runs/47805192197))
- After: 4 min 16 s (`npm test` without the invariant tests 3 min 51 s, `verify --results` 17 s) ([run 47814675559](https://github.com/Simplicitdk/OpenIntend/actions/runs/47814675559))

On pull requests a second workflow, `.github/workflows/openintend-guard.yml` (written
by `openintend hooks install`), builds the base branch and runs its `node
bin/openintend.js guard "origin/$BASE_REF" --head .openintend-pr` (see
[`openintend guard`](#openintend-guard-base---head-dir)), which fails a pull request that closes an
open gate, changes a change's approvals or reviews (acceptances, for a `flow: 2`
change), adds a verdict line to the ledger, removes or alters an event in the
[`loop.yaml`](#loopyaml) of an open change (appending events, as `openintend loop`
and `openintend block` do, passes), or edits the ledger, a canonical intent or
spec, or the archive other than through `openintend archive`. For a `flow: 2` change
only the `intent` gate counts: its spec, `design.md` and `tasks.md` may change. A pull
request that carries the owner's own approval, acceptance, review or verdict has the label
`owner-step`, which turns only the findings an owner step causes into notices. The guard
workflow runs on `pull_request_target`, from the base branch: the pull request is
judged by the base branch's guard and CLI build, not its own. The owner step that recorded it
adds the label when it opens the pull request; only the owner adds it otherwise.

For Claude Code, the checked-in `.claude/settings.json` holds the hooks
`hooks install` writes (see [Hooks](#hooks)), run through
`scripts/claude-hook.mjs`, a thin wrapper over `openintend hook claude-code`. The
wrapper exists for a worktree that has not been built yet: without `dist/` it refuses
every call the hook would check and names the build, so an agent learns about a broken
rule before a pull request exists even there. `scripts/ci-guard.mjs <base-ref>` still
runs the guard, through the built CLI. This repository was set up with:

```sh
node bin/openintend.js hooks install --command 'node "$CLAUDE_PROJECT_DIR/scripts/claude-hook.mjs"' \
  --ci-command 'npm run build --silent && node bin/openintend.js'
```

### Task issues

Each task of a change that has a task list can be tracked as a GitHub issue.
`node scripts/task-issues.mjs <change> [--repo <owner/name>] [--dry-run]` creates or
updates one issue per `## <n>. <title>` section of the change's `tasks.md`, using the
GitHub CLI (`gh`). Run it from the project root; `--repo` defaults to the current
repository and `--dry-run` prints what it would create or change and writes nothing.

- The title is `<change> <n>/<total>: <title>`; the body holds the task text, a link
  to the change folder and a link to `CLAUDE.md` for the workflow rules, which are not
  copied into issues.
- An issue belongs to a task when the first line of its body is the header
  `<!-- openintend-task: <change>/<n> -->`; the same text anywhere else, such as a
  quote in a bug report, does not count. An issue without a header belongs to a task
  when its title starts with `<change> <n>/`, which adopts issues written before the
  script. When two issues claim one task (both by header, both by title, or one of
  each, open or closed) the script names them and stops before writing anything. Issue
  numbers are looked up this way, never computed. Every page of the repository's
  issues, open and closed, is read before anything is created.
- Open issues whose title or body differ are updated, closed issues are left alone and
  missing ones are created, so a second run changes nothing. It never assigns an issue.
- Exit codes: `0` done, `1` a `gh` call failed or two issues claim one task, `2` wrong
  usage or a broken `tasks.md` or `issues.yaml`: a change that is not a folder directly
  under `openintend/changes/` (archived changes are refused), a change without a
  `tasks.md` (the message says the change has no task list), two tasks with one
  number, invalid YAML, an empty `issues.yaml`, or a value of the wrong type. A key
  that is present must hold a valid value: `tasks:` or `owns: null` is refused, not
  read as empty. These are checked before any `gh` call.

What `tasks.md` does not hold goes in `openintend/changes/<change>/issues.yaml`, which
is optional and not covered by any approval:

```yaml
labels: [enhancement]              # added when an issue is created
tasks:
  2:
    depends_on: [1]                # task numbers, shown as their issue numbers
    owns: [src/commands/validate.ts, README.md]
    note: Free text shown under the task.
```

Rules for people and agents working on OpenIntend itself are in
[CLAUDE.md](CLAUDE.md).

### Evals

`evals/` holds an experiment that asks whether an agent does better work with
OpenIntend than with only a test suite, or with neither, on small tasks scored by
held-out tests, and what that costs. It also holds the narrow evals, the calibration
against a person's ratings and the guard table, and the comparison of the `openintend`
arm with and without the red rule (a new scenario's check seen failing before the
product code is written), and with the same review of its spec done by the agent itself
and by a second agent with a fresh context (whether that leads to advice here is decided
after the owner's runs). Running the agent needs the owner's
own model access and a spending limit, so no model run is part of `npm test` or CI;
`npm run eval -- check-tasks` and the guard suite need no model. How to run it, the
hypotheses written down beforehand and the limits are in
[evals/README.md](evals/README.md). Which failures the CLI, the hook and the CI guard
catch, and which they miss, is in [evals/GUARDS.md](evals/GUARDS.md).

## License

MIT, see [LICENSE](LICENSE).
