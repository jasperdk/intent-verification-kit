# Invariants

The rules the generated tests hold OpenIntend to. Each is one sentence that must hold
for every input or every sequence of workflow steps, not for one example. A generated
test passes its identifier to `checkInvariant` (`support/run.ts`).

A passing run means the generated cases conformed. It is not a proof.

## Reading a run

A passing test prints one line:

```
invariant <id> seed=<n> cases=<n> skipped=<n> steps=<kind>:<n>,...
```

A run fails without any rule being broken when it exercised too little: more cases
skipped than run, fewer cases run than asked for, or an outcome or a kind of step the
invariant is about never reached.

## Replaying a failure

A broken invariant reports its seed, its smallest failing case and the command that
replays it:

```sh
INVARIANT_SEED=<n> npx vitest run tests/invariants/<file>.test.ts
```

In PowerShell: `$env:INVARIANT_SEED = '<n>'; npx vitest run tests/invariants/<file>.test.ts`.

Each run draws a new seed unless `INVARIANT_SEED` is set. `INVARIANT_RUNS=<n>` sets
the number of cases for every test, for a longer local run.

When a generated test finds a failing case, add the case to `pinned.test.ts` as an
ordinary example test before fixing anything, and open an issue: the fix is a change
of its own.

## The list

| Identifier | Invariant | Where the documentation says it | Test file |
|---|---|---|---|
| `parsers-total` | A parser of an intent, an old-format intent, a spec, a delta or a section delta returns a value for any text and never throws. | Conventions in `CLAUDE.md`: "Parsers never throw." | `parsers.test.ts` |
| `ledger-reader-total` | The ledger reader returns its entries or refuses the text as a broken project file; it fails in no other way. | `docs/commands.md`: "`2` for wrong usage, a broken project file". | `parsers.test.ts` |
| `exit-codes` | Whatever text the files of a project hold, `validate`, `status`, `gate`, `show`, `verify`, `archive` and `ledger` return exit `0`, `1` or `2` and do not throw. | `docs/commands.md`: "Every command exits `0` on success, `1` when the workflow refuses or a check fails, and `2` for wrong usage, a broken project file". | `command-exits.test.ts` |
| `gate-order` | No gate is open after a closed one: archive open implies review open and intent open, and at high risk review open implies intent open. | `docs/workflow.md`, Changes and gates: the table of the three gates, in order. | `gate-order.test.ts` |
| `gate-sequences` | After every step of a generated sequence of edits, risk changes, approvals, verify runs and review decisions, at any risk, the `intent`, `review` and `archive` gates are open or closed as the reference model says, a decision is refused exactly when the model refuses it, and no gate is open after a closed one. | `docs/workflow.md`, Changes and gates: "An edit to either closes the `intent` gate"; "Edits to the spec, `design.md` or `tasks.md` close nothing"; the table of the three gates. | `gate-sequences.test.ts` |
| `archive-only-verified` | At any point of a generated sequence, `archive` exits `0` exactly when the intent gate is open, the review gate is open and either the latest run passed on the files as they are, in which case it runs no check, or the checks pass when archive runs them; it then publishes the intent that was approved and the spec those checks ran on. An archive refused at a gate changes no file; one refused by a failing check changes only `verify.yaml` and `fidelity.md` of the change. | `docs/commands/archive.md`: "the `intent` gate is open, and so is the `accept` gate at `high` effective risk"; "When the latest run in `verify.yaml` passed on the current merged intent and spec and no file has changed since, it runs no check and publishes on that run."; "A stale `verify.yaml` therefore never opens the archive." | `archive-sequences.test.ts` |
| `ledger-grows` | Across two changes archived on one capability, the ledger after every step starts with the ledger before it, gains exactly one line on a successful archive and none on any other step, and the capability's stored risk never falls: after an archive it is the higher of what was stored and the change's risk. | `docs/commands/archive.md`: "appends one `v` 3 archive line to `ivk/ledger.jsonl`"; `docs/workflow.md`: "Archiving a later change never lowers it: the stored risk becomes the higher of the two." | `ledger-risk.test.ts` |
| `loop-owner-until-answered` | After every step of a generated sequence of workflow steps, loop questions, blocks and lifts on a change with a round budget, the agent may stop exactly when the loop's reference model says so: while a block stands, or the budget is spent with work left, the next step is the owner's and `loop` says stop until a later approval, review decision or lift, and a change whose checks pass is never stopped for its budget. A block is refused exactly while one stands, a lift exactly when none does. | `docs/commands/loop.md`: "The agent may stop for one of four reasons, and at no other time"; "A block ends with a lift or with any later record of the owner, an approval or an acceptance."; "Rounds are counted since the owner's latest record." | `loop-sequences.test.ts` |
| `status-loop-agree` | Whenever `loop` is asked in such a sequence, it says stop exactly when `status`, asked just before, gives the next step or the one after it to the owner; after a stop `status` still does. | `docs/commands/status.md`: "always name the same next step". | `loop-sequences.test.ts` |

A sequence of `gate-sequences` starts from a new change, or from one that is already
approved, verified or accepted, so that every run reaches a review and a reopen. Two
more starts walk a path that generated steps alone find too seldom for one run to rely
on: a change whose risk was changed and set back after the approval, and a change
reopened by a review and then edited. A start that needs a review begins at high risk,
the only risk at which one is asked for. The starting steps run and are compared like
the generated ones.

`archive-only-verified` starts the same way, with five more starts, all at high risk: a
change accepted and archived on its accepted run, one archived on that run although a
check would fail now, one edited after the run and archived on the checks archive then
runs, one whose archive is refused at the review gate after a passing run, and one
edited after the run whose archive is refused because a check fails. Sixty random picks
can miss a start, so both tests also run every start once before the generated
sequences; the cases a start exists for are then reached whatever the seed. In `ledger-grows`, a change the generated steps did not archive
is then approved, verified, accepted and archived, so that every case has two archives.
The first change of a `ledger-grows` case begins with one step of each kind, so that the
steps its line reports per kind do not depend on what was generated.

The change of a `gate-sequences` case also touches a capability it holds no file for. The
steps called `other archive` edit that capability as the archive of another change would:
they reword a criterion, leave its constraint unchecked in new words, or give it a check.
`walkOtherArchives` takes an accepted change through each of them once, so that a run
always holds an acceptance that stands after another archive and one that ends.

Before their generated sequences, `gate-sequences` and `archive-only-verified` take one
change through every kind of step once (`walkEveryKind` in `support/steps.ts`): each
edit, the implementer, the risk, an approval, a passing run, an accepting review and,
where the test archives, the archive. It is compared like a generated sequence and its
steps are in the counts of the line, so no kind of step is ever left out by the draw.

The two invariants of `loop-sequences.test.ts` start every case from a new change with
a budget of one, two or three rounds, small enough for a sequence to spend it, and add
three kinds of step to those of the gates: asking the loop, a block and a lift. Before
the generated sequences each takes one change through a fixed walk (`walkTheLoop` in
`support/loop-steps.ts`): one step of every kind, a budget spent with work left and
the approval that grants it anew, a block and its lift, a block answered by an approval
and one by a review decision, a budget spent while the checks pass, and a reopen, after
which the owner's step is the one after the next. So what the invariants are about is
reached whatever the seed.

## The reference model

The sequence tests compare OpenIntend with `support/model.ts` after every step. The
model is written from the documentation (`README.md` and the pages under `docs/`), imports nothing from `src/`, and compares outcomes
only: open or closed, refused or not, counts. Its rules, each beside the sentence it
restates:

| Rule in the model | The README sentence |
|---|---|
| The intent gate is open when the risk and the intent are what the last approval covered and that approval is later than the last reopen. | "The approval covers `change.yaml` (its `id`, `risk`, `corrects` and `capabilities`, not `implementer` or `performers`) and every file under the change's `intents/`, by hash. An edit to either closes the `intent` gate." |
| Edits to the spec, `design.md`, `tasks.md`, `progress.md`, the implementer or a performer close no gate. | "Edits to the spec, `design.md` or `tasks.md` close nothing." |
| A run can be reused when it is the last run, it passed on the intent and spec as they are, and `design.md`, `tasks.md` and `progress.md` were not edited since. An approval, a review decision, the risk, the implementer or a performer written after the run does not count as an edit. | "an edit to any other file, `design.md` and `tasks.md` of the change included, gives another state"; "An approval or an acceptance recorded after a run therefore leaves its state as it was". |
| The review gate is open below high risk; at high risk it needs an open intent gate and, when a review is asked (a row is unchecked, or the last answer is `fix`), a last decision that accepts and was made on the change's intent and spec as they are and on every row that is unchecked now, in the same words. What another archive changed elsewhere does not count. | "An acceptance is asked only when there is something for a person to decide: at `high` effective risk, when a row is `unchecked` or the latest acceptance answered `fix`."; "An acceptance is tied to what it was made on"; "A row that got a check ends nothing."; "It does not close the `accept` gate or ask anyone again: code changed after an acceptance is archived when its checks pass." |
| The effective risk is the higher of the change's risk and the capability's stored risk. | "A change's effective risk is the higher of its own risk and the stored risk of every capability it touches." |
| A decision is refused unless a review is asked, the intent gate is open and the last run passed on the files as they are; after `fix`, a newer run is needed; `accept` is refused while a row is unchecked. | "Accept the verified result of a `high` change, before it is archived, when a row is unchecked"; the `accept` command's refusals; "Offered only when no row is `unchecked`". |
| Giving a constraint a check, or declaring it unchecked, is an edit of the spec. | "a constraint whose only check is `CHECK: none (reason)`" |
| `verify` asks for no gate and records what the checks did on the files as they are. | "It then writes `fidelity.md` and appends the run to `verify.yaml`". |
| Archive succeeds only with the intent gate open and the review gate open. Then it publishes on the last run when that run can be reused, and runs no check; otherwise it succeeds only when the checks pass as it runs them, so a run of other files opens nothing. | "the `intent` gate is open, and so is the `accept` gate at `high` effective risk"; "When the latest run in `verify.yaml` passed on the current merged intent and spec and no file has changed since, it runs no check and publishes on that run."; "A stale `verify.yaml` therefore never opens the archive." |
| A successful archive adds one ledger line; nothing else adds any. | "appends one `v` 3 archive line to `ivk/ledger.jsonl`". |
| The stored risk becomes the higher of the old and the new and never falls. | "Archiving a later change never lowers it: the stored risk becomes the higher of the two." |

The loop has a model of its own, `support/loop-model.ts`, beside the model of the
gates and written the same way. Its rules:

| Rule in the model | The README sentence |
|---|---|
| For a change that is not queued, the agent may stop when the change is archived, when the intent gate is closed, when a block stands, when work is left and the budget is spent, and when a passing run at high risk waits for its review; otherwise it goes on. A change queued for the archive job is outside this model; `tests/commands/loop.test.ts` holds its examples. | "The agent may stop when the change is archived ... when the next step is the owner's, when the round budget is spent with work left, or when a block stands, and at no other time." |
| Work is left while the latest run did not pass on the files as they are, or an acceptance that answered `fix` has no newer run. With no work left the budget stops nothing. | "A change whose latest run passed on the files as they are is never stopped this way" |
| A round is counted when the loop answers continue, and only rounds later than the owner's latest approval or review decision count. | "Rounds are counted since the owner's latest record." |
| A block stands from when it is recorded until a lift or a later approval or review decision. | "A block ends with a lift or with any later record of the owner, an approval or an acceptance." |
| A block is refused while one stands; a lift is refused when none does. | "A block already stands, or `--lift` with no block standing; nothing is recorded" |

`model.test.ts` holds an example of each rule, and `loop-model.test.ts` of each rule of the loop. Where the model and the product
disagree, the first question is which one the documentation supports.

## The tests of the suite itself

These hold the generated tests to their own rules; none of them is an invariant of
OpenIntend, so none has a row above.

| Test file | What it holds |
|---|---|
| `list.test.ts` | Every row of the list names a test file that exists and passes the row's identifier to `checkInvariant`, and every identifier passed to `checkInvariant` has a row. Every sentence this file quotes is in `README.md`, a page under `docs/` or, for a convention, in `CLAUDE.md`. `harness.test.ts` is left out: it runs the runner on toy properties. |
| `harness.test.ts` | The runner: what a failure reports, that a seed replays it, and that a run which exercised too little fails. |
| `report.test.ts` | The three sequence tests of the gates print their line, with a count above zero for every kind of step. It runs them once more to read what they print. |
| `determinism.test.ts` | Every generator of `support/` gives the same cases for the same seed; no file of the folder reads the clock or draws a random number, except `support/run.ts` for the seed and `support/budget.mjs` for the time; a sequence gives the same gates, refusals and archive outcomes under clocks that start at different times. |
| `budget.test.ts` | The decision of `support/budget.mjs`. |

`node tests/invariants/support/budget.mjs` runs the folder once with the default number
of cases and exits `1` when the run fails or the whole command, the build included,
takes longer than 120 seconds.
