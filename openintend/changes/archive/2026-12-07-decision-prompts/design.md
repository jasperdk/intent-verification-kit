# Design: decision-prompts

Two parts: when a person is asked (the review gate), and how (the three prompts).

## 1. When a review is asked

A review is **needed** for a `flow: 2` change when its effective risk is `high` and

- a row of its merged intent and spec is `unchecked` (a constraint whose only check
  is `CHECK: none`, or an outcome or constraint nothing serves; before there is a
  spec, every row), or
- its latest review decision is `correct`: a person found the result wrong although
  the checks passed, so only a person can say it is right now.

`reviewNeeded(change)` in `src/change/gates.ts` answers this from the files and
`change.yaml`. It does not read `verify.yaml`: whether a row is unchecked follows
from the spec alone.

The `review` gate (`reviewGate`), at `high`:

| State | Gate |
|---|---|
| The intent gate is closed | closed, `intent closed` (as before) |
| The latest decision accepts and is current | open, by that decision (as before) |
| No review is needed | open, note `not asked: every row is checked` |
| A review is needed, no decision | closed, `no review` (as before) |
| A review is needed, the latest decision does not accept | closed, `decided <decision>` (as before) |
| A review is needed, the accepting decision is stale | closed, `stale` (as before) |

Below `high` nothing changes: open, `not asked at this risk`.

Consequences:

- A `reopen` followed by a new approval no longer asks for a review by itself: the
  approval answers it. A `correct` still does.
- `review` (`reviewBlocker`) refuses with exit `1` when no review is needed:
  `<id>: no review is asked: every row is checked`. The check comes after the checks
  of the verify run, so the earlier refusals keep their order and wording.
- `archive` needs no change of its own: it asks `flowGates`. Its ledger line records
  a review only when a decision opened the gate; a change archived without being
  asked has `review: null`, like a standard-risk change. `revisions` is unchanged.
- `status` needs no rule change: its next step is `review` only while the gate is
  closed. `VerifiedInput.reviewAsked` stays "effective risk is high".
- `approve` at `high` says: `You will be asked once more only if the agent leaves
  something unchecked; otherwise the change is archived when its checks pass.`

Failed checks: nothing changes. `review` still refuses a change whose last run did
not pass, and `archive` still runs the checks itself.

## 2. How a person is asked

New helpers in `src/prompt.ts`, built on `askValid` (three attempts, then nothing is
recorded):

- `askChoice(terminal, choices)` prints `  <n>. <label>: <what it leads to>` per
  choice and asks `Choice (1-<n>): `. Only a number in range is an answer. An empty
  answer is invalid.
- `askReasons(terminal, offered)` prints the offered reasons numbered, then
  `<n+1>. Write my own`, and asks `Reason (numbers, separated by commas): `. Picking
  "Write my own" asks `Your reason: `, which must not be empty. The result is the
  picked texts and the written one joined with `; `.

No choice is preselected anywhere. The name question keeps its default (Enter takes
the git user name): a name is not a decision.

Summaries are built in a new `src/summary.ts` from the same merged files the hashes
are computed from (`mergedCapabilities`), so what is shown is what is bound.

### `approve <change>` (flow 2)

```
Approving the intent of "<id>" (risk <risk>[, effective <risk>]).

<capability> (new | changes the canonical intent)
  Purpose: <first paragraph of the Intent element>
  Outcomes:
    - <name> [new|changed]: <statement>
  Constraints:
    - <name> [new|changed]: <statement>
  Removed: <names>                      (only when the change removes some)
  Full text: openintend/changes/<id>/intents/<capability>/<file>

This approval covers:
  - <files, as before>
<what follows, see part 1>
Your name [<git name>]:
  1. Approve: the agent may derive the spec and build it
  2. Do not approve: nothing is recorded
Choice (1-2):
```

Choice 2 exits `1` with `No approval recorded: not approved`. The `[y/N]` question
is gone for a `flow: 2` change. The approval is still refused when what was shown
changed while the person was asked.

### `review <change>`

```
Reviewing "<id>": verify run <n> passed at <time>, <p> of <c> checks passed
Changed by this change: ...            (as before)

Not shown by any check:
  - <capability> / <kind> / <item>: <the spec's reason, or "nothing serves it">
The agent assumed:
  - <capability> / <name>: <statement>
Every row: openintend/changes/<id>/fidelity.md
Your name [<git name>]:
  1. <accept-deviation | accept>: archive it[, with the unchecked rows on record]
  2. correct: send it back; the work is wrong although its checks pass
  3. reopen: the intent was wrong; it is revised and approved again
Choice (1-3):
```

The first choice is `accept` when no row is unchecked (possible after a `correct`)
and `accept-deviation` otherwise, so there are always three. Then, unless the
decision is `accept`, offered reasons:

- `accept-deviation`: one per unchecked row, `Accepted without a check: <kind>
  "<item>" (<reason>)`.
- `correct`: one per unchecked row, `Needs a check: <kind> "<item>"`, and one per
  assumption, `Wrong assumption: "<name>"`.
- `reopen`: one per outcome and constraint the change added or modified, `Wrong or
  incomplete: <kind> "<name>"`.

The record is unchanged: `decision`, and `reason` holding the joined text.

### `verdict <change> [met|partly|missed]`

The verdict argument becomes optional. The prompt shows the ledger facts as before,
then the outcomes of the archived change (from its folder under
`openintend/changes/archive/`; names only when the folder cannot be read), then:

```
  1. met: the result does what the intent asked
  2. partly: some of it fell short
  3. missed: it does not do what was asked
Choice (1-3):
```

With the argument given the list is skipped and, after the reasons, the person
confirms with `1. Record "<verdict>"` / `2. Do not record`. For `partly` and
`missed`, offered reasons are one per outcome, `Fell short: "<name>"`; for `met` no
note is asked and the line records `note: ""` as an empty note did before.

## Files

| File | Change |
|---|---|
| `src/change/gates.ts` | `reviewNeeded`, the `review` gate and `reviewBlocker` as in part 1 |
| `src/archive/verified.ts` | the ledger line's `review` only when a decision opened the gate |
| `src/prompt.ts` | `askChoice`, `askReasons` |
| `src/summary.ts` | new: the intent, review and verdict summaries |
| `src/commands/approve.ts` | the `flow: 2` prompt; the governed path is untouched |
| `src/commands/review.ts`, `src/commands/verdict.ts` | the new prompts |
| `src/cli.ts` | `verdict <change> [verdict]` |
| `README.md`, `CLAUDE.md`, `examples/handover/README.md`, `src/templates.ts` | the rule and the prompts |
| `tests/` | the commands, the gate, and the generated invariant tests' model and steps, which learn "a row is unchecked" |

## Settled while building

- `status` prints a `Review:` line at `high` effective risk: `asked only if the spec
  leaves a row unchecked` (no spec yet), `asked: <n> row(s) not shown by any check`,
  `asked: the last review asked for a correction`, or `not asked: every row is
  checked`. The `--json` keys are unchanged.
- `approve` distinguishes the two ways of not approving: choice 2 gives `No approval
  recorded: not approved`; no valid choice in three attempts, or the end of input,
  gives `No approval recorded: no choice was made`.
- For `correct`, the offered reasons also name each outcome the change adds or
  modifies (`Not met although its checks pass: outcome "<name>"`), so a reason can be
  picked when nothing is unchecked and there is no assumption.
- `verdict` also refuses when the archived intent it showed changes while the person
  is asked: the summary is part of what the verdict is bound to.
- A `Serves:` name may be written in double quotes. Two items of this change's intent
  have a comma in their name ("A reason is picked, not composed"), and `Serves:` split
  on every comma, so no criterion could serve them. `src/intent/spec-file.ts` now keeps
  the commas of a quoted name; unquoted lines parse as before.
- The eval guard scenario G10 and the generated invariant tests use a spec with an
  unchecked constraint where they need a review, and the invariant tests' reference
  model has a step that gives the constraint a check or takes it away.

## Out of scope and known conflicts

- `fidelity --review` and the governed `approve`: untouched.
- The approved intent of the open change `intent-first` and the canonical intent of
  `invariant-tests` both say a high-risk change is reviewed before archive. After
  this change that holds only when a review is asked. Neither file is edited here:
  one is an approved file, the other canonical.
