# Intents and specs

## Intent files

An intent says why a capability exists and what must be true once it is built, in
the language of the people it serves. It holds no scenarios and no checks. It has a
title and up to six second-level headings, spelled as here (case does not matter), and
two optional ones for [a security promise](#a-security-promise):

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

Which elements a file needs depends on its risk; see [Risk classes](workflow.md#risk-classes).

### A security promise

An intent may hold two more elements, `## What Is Protected` and
`## What Is Not Protected`. Writing either one is how an author marks the intent as
making a security promise. Each is a list, one thing per list line: under the first one
asset, file or path the promise covers, by name; under the second one limit the promise
has.

```markdown
## What Is Protected

- ivk/ledger.jsonl
- every file under ivk/intents/

## What Is Not Protected

- a file written by a program that a shell command runs
```

- **The rule.** At `high`, `validate` requires both lists once an intent holds one, and
  checks their form: list lines only, at least one, none ending open. An item ends open
  when it ends in "etc.", "and so on" or "…" (also written `...`), before closing
  punctuation; "etc" right after `/`, `\`, `.`, `-`, `_` or `~` names a path, such as
  `/etc`, and is closed. A list line is one line that starts with `-`, `*`, `+` or a number; a
  wrapped second line is not one.
- **The issues.** `security-list-missing` (one list without the other, at the line of the
  one that is there), `security-list-empty` (a list with no text outside comments),
  `security-list-not-a-list` (a line in a list that is not a list item) and
  `security-list-open` (an item that ends open), each with its line. Each is an error in
  an open change, where `status` names `ivk validate` as the next step, not the owner's
  approval, and a warning in a canonical intent.
- **Where it costs nothing.** Below `high` the two elements are accepted and not checked.
  An intent with neither list gets no issue at any risk, so an intent written before the
  lists existed stays valid. The lists hold no items: no criterion serves them, and the
  gates, the approval by hash and the acceptance work as before. A
  [rule set](rules.md) holds rules only, so a list there is `rule-set-section`.
- **In a delta.** `## REPLACED What Is Protected` and `## REPLACED What Is Not Protected`
  each hold the whole list. `REPLACED` adds the element where the canonical intent has
  none, and `validate` judges the merged intent. An issue in a list the delta holds names
  its line in `delta.md`; one in a list the canonical intent gives has no line there and
  says it is in the merged intent.
- **What `new` writes and asks.** At `high`, `new` writes both headings into the intent
  template, after Constraints, and into the delta template as `## REPLACED` headings,
  each with a comment: fill in both when the change promises that something is protected,
  delete both when it does not. Left empty they are reported (`security-list-empty`, in a
  delta `delta-empty`), so the author decides once per high-risk change. At a terminal
  `new` asks what the change promises to protect, one asset or file at a time, and then
  what it does not protect ([the dialogue](commands/new.md)); `ivk instructions elicit`
  gives an agent the same questions, for a delta too.

The cost: high-risk intents get longer for the owner to read, and a list of what is
protected reads as complete, which is why the list of what is not protected goes with it.
`validate` checks the lists' form, not that each line names a real asset or that
nothing is left out: that stays with the person who approves the intent.

### The length of an intent

The owner reads an intent before approving it, so `validate` warns with
`intent-too-long` when a draft asks for more than 800 words of reading. It is a warning
to the agent that writes the intent: it changes no exit code and no gate, and `approve`
and `status` do not show it.

- **What counts:** the words the change itself adds or alters among those `approve`
  prints in full: the first paragraph of Intent, each outcome and constraint with its
  name, and the sections the project's [risk policy](workflow.md#the-risk-policy) adds.
  An altered item counts whole. Text a delta leaves as it was does not count.
- **Per change:** the words of all its capabilities are added up, and the warning names
  each capability's share.
- **Until the first approval:** an approved change and a canonical intent get no warning.

To shorten a draft, say each thing once, move how the change is built to `design.md`, or
split the change. Do not move a decision the owner is making to a part `approve` does
not show: a draft may stay over the limit. The limit is fixed; there is no setting.

### Draft findings

`validate` also names the mechanical faults of a draft as warnings, before a reviewer
reads it: an outcome that names nothing observable (`outcome-not-observable`), a vague
word in an outcome or a constraint (`vague-word`), an outcome whose only result shows
after the merge (`outcome-after-merge`), and a path in a `force_high` zone named by a
draft whose change is not at `high` risk (`zone-path-not-high`). Like `intent-too-long`
they are for the agent that writes the intent, they stop with the first approval, and they
change no exit code and no gate. Fix each one or answer it in the pull request; never
quiet one by taking information out of the draft. [Draft findings](commands/validate.md#draft-findings)
lists the rules, and says what they cannot judge.

## Specs

The agent writes the spec after the intent is approved
(`ivk instructions spec` explains it). It lives at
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

`ivk instructions spec` prints this guidance for any harness. The agent
chooses the boundary cases. `validate` warns with `then-names-code` when a
`THEN` names a source file or a code-shaped call. Examples include `.ts` or
`.py` files, `store.save(order)` and `send_reminder(user)`. A one-letter
extension such as `.c` needs a stem of at least two characters. Text such as
`9 a.m.`, `row(s)` and `change.yaml` passes this check. The warning leaves the
exit code unchanged.

### Scenario classes

Every scenario, and the checks listed for each constraint under Constraint Checks,
is an *item*, and each item of a change has one class:

| Class | When |
|---|---|
| `regression` | its text, its `CHECK` lines included, is the same as in the canonical spec (blank lines, trailing whitespace, `BASELINE` and `REPLAY` lines do not count) |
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
[`fidelity.md`](file-formats.md#the-fidelity-report-and-verifyyaml), `show`, `status` and the
[ledger](file-formats.md#the-ledger).

A missing spec is not an error for `validate`; `verify` and `archive` refuse a
capability that has an intent and no spec.

### Red before green

A check counts when it exits `0`, and on its own nothing shows that it could ever have
failed: a command that matches no test passes, and a check written after the code can
be fitted to it. So each `new` item's checks are seen failing before the code exists,
then seen passing.

1. Once the spec covers the change, and **before writing product code**, the agent
   commits the spec and the tests and runs
   [`ivk verify <change> --red`](commands/verify.md#record-a-red-run---red). It runs the checks of
   the change's `new` and `baseline` items: each check of a new item must fail, each
   check of a baseline must pass. The run is recorded in `verify.yaml` as a red run.
2. The agent writes the code and runs `ivk verify <change>`, as before.
3. A [replay](commands/verify.md#replay-a-red-run---replay) (`ivk verify <change> --replay`,
   or CI for every red run a pull request adds) runs the finished checks on the code at
   the commit the red run names: they have to fail there still. An item no replay can
   judge has the line `- REPLAY: none (<reason>)` beside its `CHECK` lines; `validate` reports
   one without a reason (`replay-malformed`), outside an item (`replay-misplaced`) or
   given twice (`replay-repeated`).

A new item is **seen red** when every one of its checks ended `failed` in one red run,
recorded against a hash of its text and `CHECK` lines (`BASELINE` and `REPLAY` lines left out). A
check that timed out, or a test selection that ran no test, is not red. Nor is an error:
a command not found or not executable (exit `126` or `127`), a test file that did not
load, a test report that could not be read, or a selection whose tests ran with none
failing ([what counts as red](commands/verify.md#record-a-red-run---red)). A new check that
passes in a red run is a finding: the behaviour exists already (declare the item a
baseline with a reason) or the check tests nothing (a mistyped test name, a missing
assertion). A baseline whose check fails in a red run is not a baseline.

**Which changes it binds.** `ivk new` writes `red: required` into every
`change.yaml` it creates; the intent approval covers it, so removing or changing it
closes the `intent` gate. For such a *bound* change:

- `verify <change>` still runs every check, records the run and writes `fidelity.md`,
  but exits `1` while a new item is not seen red, naming each (`<capability> > <item>:
  new, no red on record`) and `ivk verify <change> --red`;
- `gate <change> archive` is closed with `no red: <n> new item(s)`, and `archive`
  refuses before any check runs, naming the same items;
- `status` and `loop` name `ivk verify <change> --red` as the implementer's next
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
`red: required` (every change opened before the rule existed) verifies, gates and archives as before; `verify --red` may be run on it and
is recorded and shown, but nothing requires it. A red run is a record the agent writes,
not proof that it came before the code: `verify.yaml` is a file an agent can write, like
every other record here. Red is bound to the spec's text and commands, not to the files a
command runs, so `verify` alone sees neither a red run written by hand nor a test file
weakened after its red run with the command unchanged. A
[replay](commands/verify.md#replay-a-red-run---replay) shows both, where somebody or CI runs it.

#### A correction reproduces the fault first

A change that names an archived change in `corrects` (`ivk new <id> --corrects
<archived-change>`) starts with the scenario that reproduces the fault. When the change
is bound (`red: required`), at least one new item has to be seen red: a check that failed
before the correction. Without it the fault can come back unnoticed. One reproduction is
enough for a change that corrects several. A baseline, a regression and an item whose
only check is `CHECK: none (<reason>)` are no reproduction.

Without a reproduction, each of these says that the change corrects `<id>` but has no
check that failed before the correction:

- `verify <change>` runs every check and records the run, but exits `1`;
- `gate <change> archive` is closed (`no reproduction: …`);
- `archive <change>` refuses before any check runs;
- `status` and `loop` name the scenario that reproduces the fault as the next thing to
  write, before the code. Once it is written, the red run is the next step, as for any
  other new item.

A correction that **only removes**, such as one that takes out an over-reach, has nothing
to show red. It needs no reproduction when its spec removes at least one scenario or
constraint check, every one that is left is as in the canonical spec, and its intent adds
or modifies no outcome and no constraint. A complete `intent.md` counts as modifying
everything in it, so write such a correction as a `delta.md`. `verify` then says
`the correction only removes: no reproduction was asked`.

A reproduction that passes on the present code is wrong, or the behaviour was never
broken. Do not declare it a baseline to get past the rule. When no command can show the
fault, record it with [`ivk block`](commands/block.md) and hand the change back to
the owner. The rule sees that a check failed, not that it shows the fault the archived
change had: that is for a reader to judge. It holds for a correction of the spec alone
too, and never for a change without `corrects` or without `red: required`.

### The intent-only state

An intent is drafted, reviewed and approved before its spec is written. So while an open
change has no spec file of its own for a capability (nothing under its
`specs/<capability>/`), `validate` does not report the outcomes and constraints its intent
adds or modifies there as unserved (`outcome-not-served`, `constraint-not-covered`): a delta
to an existing capability validates with the intent alone, as a new capability does, and no
placeholder spec is needed to pass it.

- **What is still reported:** every other issue, an item of the canonical intent that the
  change leaves alone and no criterion serves, and a criterion of the canonical spec that
  serves an item the delta removes (`unknown-serves`): a removal still needs a spec delta
  that removes that criterion or check.
- **When it ends:** when the change writes the spec file. From then on every rule applies
  as it always did, also to the items the change adds or modifies.
- **What it does not open:** the `intent` gate requires what it required before, and
  `approve` still refuses an intent that does not validate. `verify`, `verify --red`,
  `verify --replay`, `archive`, `archive --queue` and the archive job still refuse a change
  whose own spec does not cover what it adds or modifies ([Change coverage](#change-coverage)),
  and `status` still names writing the spec as the agent's step once the gate is open. The
  state is read from the files; no key in `change.yaml` records it.

### Change coverage

A change that alters what a capability must do has to bring the spec for it. `verify`
and `archive` refuse a change, before any check runs and without writing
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
| Intent (`intents/<capability>/delta.md`) | `# Delta: <capability>` | `ADDED`, `MODIFIED`, `REMOVED` Outcomes or Constraints; `REPLACED` Intent, Domain Context, Out of Scope, Ethical Considerations, What Is Protected or What Is Not Protected |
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

## Ids and states

Every outcome, constraint and criterion of a capability in the current format has an id
that never changes and is never given again: `O<n>` for an outcome, `C<n>` for a
constraint, `R<n>` for a criterion (a requirement), counted per capability and written in
full as `<capability>#O3`. A decision record has `D<n>`, counted per scope in the order
the ledger published the records ([decisions.md](decisions.md)); no file holds those ids,
because an archive writes nothing under `ivk/decisions/` but records, and the ledger and
the records only grow. `ivk show <capability>` prints each id and state beside
its item, and `ivk show <capability>#O3` prints one item, also one that has ended.

Each item has one of four states:

| State | Meaning |
|---|---|
| `proposed` | in an open change, not archived yet; never stored |
| `active` | archived and in force |
| `superseded` | replaced by a new item with its own id, which it names as its successor |
| `removed` | taken out with a reason, with no successor |

Until a capability needs one, its ids follow the order of its items in the canonical
files, and no file holds them. `ivk archive` writes `ivk/intents/<capability>/items.yaml`
once that order would give an item another id (an item is removed or superseded, or one
is added before another), and keeps it from then on. Each entry holds the id, the kind,
the name and the state; an ended item also the change that ended it, its successor and
its last text, so it stays readable after its text leaves the canonical file. Later
archives never change an ended entry. An old-format capability has no ids until a change
replaces it.

### Revising and superseding

A change that modifies an item keeps its id: the item is **revised**. A rename keeps the
id too: in a `MODIFIED` item, an `Id: <id>` line finds the item by its id, under its
new name. `Serves:` may name an outcome or a constraint by its id (`Serves: O3`, or in
full with the criterion's own capability, `Serves: <capability>#O3`), so a criterion still
serves it after a rename. A `Serves:` line names only its own capability's items: an id of
another capability (`<other>#O3`) serves nothing, and `ivk validate` reports it on its line
(`serves-other-capability`). The `Id:` line is not published.

When what an item promises changes, the change **supersedes** it instead: a `MODIFIED`
item with a `Supersedes: <id>` line replaces the item with that id with a new item, which
gets the next free id. The old item's state becomes `superseded` and it names the new one.
The `Supersedes:` line is not published either.

```markdown
# Delta: shift-handover

## MODIFIED Outcomes

### Outcome: The next shift sees what is left, and why
Supersedes: O1
Someone coming on shift sees what still has to be done, and the reason for each open task.
```

Who decides that a promise changed:

- **The tool, for what never counts.** An item's promise is its text without its heading
  and its `Id:` and `Supersedes:` lines, with whitespace collapsed; a criterion's promise
  also leaves out its `Serves:` line and its `CHECK:`, `BASELINE:` and `REPLAY:` lines. An
  outcome or a constraint has no such lines: a line of its text that reads like one (say
  `- Check: the owner reads the report`) is part of its promise, and changing it is a
  changed promise that `ivk approve` shows. A rename, rewrapped text, a moved or renamed
  test in a criterion, and words another archive put in and the change carries word for
  word leave the promise equal: such an item is a revision, and nobody is asked about it.
- **The owner, for outcomes and constraints.** A change supersedes or removes an outcome
  or a constraint only when its `change.yaml` names the id under `items.supersede` or
  `items.remove`, which the owner approves with the intent:

  ```yaml
  items:
    supersede: [shift-handover#O1]
    remove: [shift-handover#C2]
  ```

  `ivk approve` shows one line for each (`Supersedes outcome: …  by …`,
  `Removes constraint: …`) and, for every other outcome or constraint whose promise
  changed, a `Revises` line; the old and the new text follow in the summary of the capability. `ivk validate`, `ivk verify`
  and `ivk archive` refuse an item superseded or removed without its name there
  (`item-unnamed`), a name that is no active outcome or constraint (`item-not-active`),
  and a name the change does not supersede or remove (`item-named-unused`).
- **The agent, for criteria, within what the tool forces.** A criterion whose `Serves:`
  names other items than before, or that serves an item the change supersedes, is
  superseded by the archive without a `Supersedes:` line. Any other changed criterion is
  a revision unless its `MODIFIED` item says `Supersedes: R<n>`; that needs no name in
  `change.yaml`. The fidelity report lists every criterion the change revises or
  supersedes, under `## Criteria`.

`ivk status <change>` prints `Items: proposes <n>; revises <ids>; supersedes <ids>; removes <ids>`
for what the change does with the items it touches. Superseding or removing an item
another open change names closes that change's intent gate, as removing it did before. A
supersede closes it also when the successor keeps the item's name and its text, with the
reason `canonical changed: <capability>: <Kind> "<name>" superseded by <id>`: the other
change's delta is not applied to the successor until the owner approves it again.
