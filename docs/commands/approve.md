# `ivk approve <change> [step]`

Records your approval of a change's intent. Needs an interactive terminal; there is no
option to skip that. `step` may be left out or be `intent`: `ivk approve <change> intent`,
exactly those two words, names the step. Any other second word is read as a second change
([several changes in one run](#ivk-approve-change-change---no-pr)), and exits `2` when no
change has that name.

The prompt is a summary you can decide on without opening a file. A page or another tool
reads the same prompt, without a terminal and without recording anything, with
[`ivk show <change> --prompt approve --json`](show.md#an-owners-prompt---prompt). For each capability
whose intent the change holds it shows whether the capability is new or changes the
canonical intent. For a new one it shows, under the headings `Purpose`, `Outcomes` and
`Constraints`, the purpose (the first paragraph of the Intent element) and every outcome
and constraint, numbered, with its name on one line and its whole statement below it, a
blank line between items, then the path to the full text. For one that exists it shows
[what the approval changes](#a-capability-that-exists).

When the change creates or alters a [context](../contexts.md) or moves a capability,
the summary starts with that: `Context <context>: created` (or `altered`) with the path of
the context file, `<capability>: moves from <place> to <place>` for each move, and the
language of each context a capability of the change is in.

When the change supersedes or removes a [decision](../decisions.md) (`decisions:` in
`change.yaml`), the summary then has one line for each: `Supersedes decision: <name>
(<scope>) by <new name>` or `Removes decision: <name> (<scope>)`. A decision the change only
adds is not shown: adding one asks nothing of the owner.
When the change supersedes or removes an outcome or a constraint (`items:` in
`change.yaml`, see [ids and states](../intents-and-specs.md#ids-and-states)), the summary has
one line for each: `Supersedes outcome: <capability>#O1 "<name>" by "<new name>"` or
`Removes constraint: <capability>#C2 "<name>"`; and for every other outcome or constraint
whose promise changed, `Revises outcome: <capability>#O2 "<name>" (old and new text below)`:
its `Was:` and `Now:` sentences follow in the summary of the capability. A rename, a moved
test or carried words change no promise and get no such line.
When [rules](../rules.md) are in scope for the capabilities the change touches, the
summary ends with `Inherited rules (approved once; not part of this approval)` and one
line per rule set, `rules: <name>, <name>`, with the names of its rules and none of
their text. Those words do not count towards the reading limit. A rule set the change
itself adds or alters is shown in full like any intent of the change, not as inherited.

Every word of the summary is from the files; the tool adds only the headings, the
numbers and the layout. Every decision prompt shows a character that could act on the
terminal or hide from you as a mark that names it: control characters and terminal codes,
every format character (zero-width, direction and tag characters, the byte order mark),
variation selectors and the line separators, such as `‹U+001B›`, `‹U+202E›` or
`‹U+E0041›`. The joiners U+200C and U+200D and the emoji selector U+FE0F, which emoji and
some scripts need, stay as they are. Where an
outcome, a constraint or a section of a new capability holds a comment, the summary says
`(it holds a comment that is not shown)` below it; the approval still covers the whole
file. Every decision prompt (`approve`, `approve --all`, `accept` and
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

  Full text: ivk/changes/shift-handover/intents/handover/intent.md

This approval covers:
  - ivk/changes/shift-handover/change.yaml (id "shift-handover", risk
    "standard")
  - ivk/changes/shift-handover/intents/handover/intent.md
Digest: 8eeb66ac776727abf9822d400953c64fa9788813ac7d9e90e3628ce58702bf22
You will not be asked again: the change is archived when its checks pass.
After you approve, a pull request opens. Merge it and pull: then the agent can
start.
Your name [A. Reviewer]:
  1. Approve: the agent may derive the spec and build it
  2. Do not approve: nothing is recorded
Choice (1-2):
```

### A capability that exists

When the change alters a capability that has a canonical intent, the summary holds only
what the approval changes, and counts the rest:

```text
Removes constraint: handover#C2 "One note a day"
Revises outcome: handover#O1 "The next shift knows what is left" (old and new
text below)

handover (changes the canonical intent)

  Outcomes
    1. The next shift knows what is left [changed]
       Same: Someone coming on shift can read it without asking anyone.
       Was:  It is kept for a week.
       Now:  It is kept for a month.
       (1 more sentence unchanged)

  Constraints
    1. One note a day [removed]
       A second note replaces the first.
       Reason: Two shifts may end on the same day.

    2. Read only [new]
       Nobody edits a note after the shift ended.

  Unchanged: 1 outcome, 1 constraint, 2 sections, in
  ivk/intents/handover/intent.md
  Full text: ivk/changes/shift-notes/intents/handover/delta.md
```

- `[new]`: the whole outcome or constraint. `[removed]`: its whole text as it is now, and
  the reason when a delta gives one.
- `[changed]`: each sentence that differs, whole. `Was:` and `Now:` are the sentence
  before and after, `New:` and `Gone:` one that only the new or the old text has, and
  `Same:` the unchanged sentence before them. The other sentences are counted.
- The sections without items, such as `Purpose` (the whole Intent element), `Out of Scope`
  and the project sections, are there when they change, in the same form.
- `Unchanged` counts the outcomes, constraints and sections that stay as they are. For a
  delta it names the canonical intent, which holds their text.
- An item or section with the same words, but other line breaks, another comment or
  another place in the file, is named on a line of its own. The text of a comment is never
  shown; the prompt says where one differs.

No word that changes is left out. A text with a code block or a table is not split into
sentences: it is shown whole, before and after. So are both intents when one of them names
a section, an outcome or a constraint twice. The approval still covers the whole files.

### What the approval covers

When the change moves a stored risk, the summary ends with a `Stored risk:` section, in
`approve` and in `approve --all`: each [risk statement](../workflow.md#lowering-a-stored-risk)
with its two classes and its reason, then each capability the change's own risk raises.
A change that moves none shows no such section.

```text
Stored risk:
  documentation: high -> standard. Stated: Text only; the tests check every page.
  ci: standard -> high, raised by this change's risk
```

After the summary it lists what the approval covers, `change.yaml` (ID, risk, the
effective risk when a touched capability is stored higher, `corrects`,
`capabilities` and the capabilities of its risk statements) and each file under `intents/`, then
`Digest: <digest>`, the hash of those files that the approval records as its `digest`, then says what you will be asked next:

- where the effective risk's acceptance rule in the [risk policy](../workflow.md#the-risk-policy) is `never` (by default
  `low` and `standard`): *You will not be asked again: the change is archived when its
  checks pass.*
- at `when-unchecked` (by default `high`): *You will be asked once more only if the
  agent leaves something unchecked; otherwise the change is archived when its checks
  pass.*
- at `always`: *You will be asked once more, to accept the result after its checks pass.*

The summary of a new capability shows each project section the risk policy names, with its
text, after the constraints.

It offers your git user name (Enter accepts it, or type another) and two numbered
choices. You answer with a number. Nothing is preselected: an empty answer or anything
that is not a number of the list is explained and asked again, and after three such
answers nothing is recorded (`No approval recorded: no choice was made`, exit `1`).
Choice `2` records nothing (`No approval recorded: not approved`, exit `1`).
A recorded approval is
[published in a pull request](../commands.md#an-owner-step-opens-its-own-pull-request) labelled
`owner-step`; with `--no-pr` the commands that publish it are printed instead. A project
can set another route: see [Publishing owner steps](../file-formats.md#publishing-owner-steps).
With a remote `origin` it refuses before it shows anything (exit `1`) when git has no identity
or `gh` is not installed or not logged in, and a publish that fails before the push takes the
approval back (exit `1`): see [An owner step opens its own pull request](../commands.md#an-owner-step-opens-its-own-pull-request).

**When you are asked again**, the prompt ends, directly above the question, with what differs
from what was approved before, under the whole summary:

```text
What differs since the approval of 2026-12-01:
  handover: Outcome "The next shift knows what is left"
    It was: Someone coming on shift sees what still has to be done.
    It is now: Someone coming on shift sees what still has to be done without asking
    anyone.
  handover: Constraint "Read only": this change still replaces it with the same text, but
  the text it replaces moved
    It was: Nobody edits the note.
    It is now: Nobody edits the note after the shift ended.
```

Each outcome, constraint or section the change names is there when its resulting text is
another one, or when another archive moved the text it replaces, and so is a setting of
`change.yaml` the approval covers. The earlier text is looked up in the git history by the
hash the approval recorded. When it cannot be found, the prompt says so and names what it can:
`The text you approved on <date> cannot be found; moved: <items>`. What ends an approval is in
[How long a decision lasts](../workflow.md#how-long-a-decision-lasts).

For a change with a round budget the prompt also says
*The agent may loop for up to 3 rounds (loop.max_rounds in ivk/changes/<change>/change.yaml).*:
the budget is part of what you approve, and the line names where it is set. Another number
is written there before you approve; the default and the other places are in
[Loops](../loops.md).

Before it asks your name, the prompt says what follows the approval on this project's
route: *After you approve, a pull request opens. Merge it and pull: then the agent can
start.* on GitHub, that the decision counts in this project folder when nothing is
published, or which `publish.command` publishes it. After a pull request is opened the
output ends with `Next: merge <url>, then git pull. Then the agent can start.`, and after
a publish command, that the agent can start once what it published reaches your checkout.

A change that changes nothing (no intent, no spec, no capability under `capabilities:` and
no risk statement) is refused before anything is asked (exit `1`): there is nothing to
approve. Write its intent first; `ivk validate` reports it as `change-empty`.

When the `intent` gate is already open there is normally nothing to approve: it prints
`<change>: nothing to approve` and exits `0`. When the gate is open because the intent
only carries other archives' edits ([Carried edits](../workflow.md#carried-edits)), the
lines after it say so and name each edit and its archive, as `status` does; the prompt
of a stopped loop lists them too. The exception is a stopped
[loop](loop.md). When the budget is spent with work left, a
block stands, or the loop stopped for no progress, `approve` asks again, and the prompt says why the loop stopped and shows
the latest verify run as `status` prints it:

```text
The agent may loop for up to 3 rounds (loop.max_rounds in ivk/changes/shift-handover/change.yaml).
The loop stopped: budget (3 of 3 rounds used).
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

## `ivk approve <change> <change>... [--no-pr]`

Asks about each named change in turn, in the order named, each with the whole prompt
`ivk approve <change>` shows for it alone: the full summary, what the approval covers, the
budget and a stopped loop, and what differs since an earlier approval. Use it when several
drafts are ready at once and you read each in full; you name the changes, so you decide
which go together. It needs an interactive terminal, as every `approve`. It asks your name
once, then shows each change under its place in the run, with two numbered choices and
nothing preselected:

```
2 named changes are asked about, each on its own and in full.
After you approve, a pull request opens. Merge it and pull: then the agent can
start.
Your name [A. Reviewer]:

[1/2]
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

  Full text: ivk/changes/shift-handover/intents/handover/intent.md

This approval covers:
  - ivk/changes/shift-handover/change.yaml (id "shift-handover", risk
    "standard")
  - ivk/changes/shift-handover/intents/handover/intent.md
Digest: 8eeb66ac776727abf9822d400953c64fa9788813ac7d9e90e3628ce58702bf22
You will not be asked again: the change is archived when its checks pass.
  1. Approve: the agent may derive the spec and build it
  2. Do not approve: nothing is recorded for this change
Choice (1-2):
```

There is no answer that covers several changes: each is answered on its own. A name given
twice is asked about once. `--all` beside a name is a usage error (exit `2`).
`ivk approve <change> intent`, exactly two words, keeps its meaning: `intent` is the step,
not a second change.

**It stops before it asks.** Before it asks anything, the run checks every named change
as `ivk approve <change>` would alone. A name of no change is a usage error and exits `2`,
naming it. Otherwise, when any named change cannot be asked about, the run asks nothing,
records nothing, names each such change with its reason and what to do, and exits `1`:

- a change `ivk approve <change>` would be refused for: one that changes nothing, one
  whose `change.yaml` an open pull request labelled `owner-step` changes, or one of the
  [earlier workflow](../earlier-workflow.md);
- a change whose intent does not validate;
- a change with nothing to approve, because its `intent` gate is open and its loop did not
  stop. It stops the run instead of being passed over: a list that does not match yours is
  corrected, not guessed;
- a change whose folder is not on the default branch, as your checkout knows that branch.
  Such a change is approved alone with `ivk approve <change>`, which
  [publishes its files with the approval](../commands.md#an-owner-step-opens-its-own-pull-request),
  so the run publishes `change.yaml` files and nothing else.

```text
Nothing was asked or recorded: 2 of the 3 named changes cannot be asked about.
  shift-notes: its intent does not validate (ivk/changes/shift-notes/intents/handover/intent.md: "## Domain Context" is required at risk "standard" and is missing.); fix it, then "ivk validate"
  shift-rota: nothing to approve: its intent is approved; name the other changes without it
```

A change whose [loop](loop.md) stopped is asked about, with the prompt `ivk approve
<change>` shows for it.

**Every chosen approval or none.** The approvals are recorded together after the last
answer, for the changes answered `1`. Each is the entry `ivk approve <change>` would record
for that change alone at that moment, bound by hash to its own change: an edit to one
change's approved files later closes that change's gate only. Answering `2` is a choice:
the others answered `1` are recorded. When no change is answered `1`, nothing is recorded
and it exits `1` (`No approval recorded: no change was approved`). Otherwise nothing is
recorded for any change, the cause is named, and it exits `1`, when:

- three invalid answers are given to any change, or input ends;
- a change shown is edited, or its loop moves (a round, a verify run, a lift), before the
  approvals are recorded;
- the tip of the default branch does not hold what was shown for a change, or cannot take
  its approval. For `ivk approve <change>` such an approval stays in your checkout
  unpublished; a run over several changes takes every approval back instead;
- git fails before the push.

So no `change.yaml` keeps an approval that is not in the pushed commit.

**One pull request.** Every approval of the run is published in one commit and one pull
request labelled `owner-step`, which lists the changes; the commit holds only the
`change.yaml` of each approved change. Two or more approvals go on the branch
`owner-step/approve-all` with the subject `change: approve <n> intents`, as for `--all`; a
run that records one takes the branch and the subject of `ivk approve <change>`. With
`--no-pr` the approvals are recorded and the commands for that one commit are printed
instead. A run that records nothing publishes nothing, and no run adds to an `owner-step`
pull request already open. The [guard](guard.md) judges the pull request change by change,
as it judges the same approvals one by one: with your `owner-step` label each added
approval is a notice, without it each is a finding. The run records approvals of intents
only, never an acceptance, a verdict or an [override](override.md).

## `ivk approve --all [--no-pr]`

Goes through every open intent-driven change whose `intent` gate is closed, one after
the other, so that the approvals waiting for you are given in one sitting. Needs an
interactive terminal: without one it exits `2` and writes nothing. It asks your name
once, then for each change shows its ID, its risk, and per capability the purpose
under its heading, the names of its outcomes and constraints numbered under theirs,
and the path to the full text, wrapped as in `approve`, then, for a change approved before,
what differs since, with two numbered choices:

```
2 intent(s) wait for your approval. Each is asked about on its own.
Not asked about:
  old-change: skipped, not an intent-driven change: the archive step is approved
  with "ivk approve old-change"
After you approve, a pull request opens. Merge it and pull: then the agent can
start.
Your name [A. Reviewer]:

[1/2] "shift-handover" (risk standard)
  handover
    Purpose
      The outgoing shift leaves a note the incoming shift can act on.
    Outcomes
      1. The next shift knows what is left
    Constraints
      1. The note is plain text
    Full text: ivk/changes/shift-handover/intents/handover/intent.md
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
- a change whose [loop](loop.md) stopped, with the `ivk approve <change>` command that
  asks about it;
- a change of the [earlier workflow](../earlier-workflow.md), with how to go on;
- a change whose `change.yaml` an open pull request labelled `owner-step` changes
  (see below).

Every approval of the run is published in one pull request, on the branch
`owner-step/approve-all` with the subject `change: approve <n> intents`; a run that
records nothing publishes nothing.

Each change an approval is recorded for fires the event `approved` once, after the approval is recorded and its pull request opened (`approve --all` and a run with several named changes too). A failing event command is a warning; it never changes the step. See [Event commands](../file-formats.md#event-commands).
