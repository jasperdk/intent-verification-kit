# Design: streamlined-approval

This file is the whole approved design for the change.

## What changes for the person

Before: five `approve` runs, each asking for a typed name and the change ID, plus the
review. After, for a normal change:

1. `openintend approve <change>` — the plan (intent, design, tasks), one confirmation.
2. `openintend fidelity <change> --review` — scores, reasons and the decision. An
   acceptance also opens the fidelity gate.
3. `openintend approve <change>` — the archive approval.

`archive` itself, `gate`, the file formats and the digests do not change.

## Scope

In: `approve` without a step; a default reviewer name; `y` confirmation with the
typed ID kept for high-risk archives; an accepting review recording the fidelity
approval; answers checked as typed; unmet rows shown at the start of a review; the
handover README updated to the shorter flow.

Out: requiring `accept-deviation` when rows are not met; a command to set a report
row; `--json` for `fidelity`; item-level deltas; Amber and Green dials.

## `approve <change> [step]`

With a step, behaviour is as now except for the two questions described below.

Without a step, the command picks what is next:

| State | What it does |
|---|---|
| Any of intent, design, tasks is not current | Shows what the three cover, then records an approval for each of them that is not current, in order |
| Plan current, fidelity gate open, archive not current | Asks for the archive approval |
| Plan current, no accepting review or fidelity gate closed | Records nothing; says the next step is `fidelity --review`; exit `1` |
| Everything current | Records nothing; says the change is ready for `archive`; exit `0` |

A plan approval is several ordinary approval records with the same reviewer and
consecutive `seq` numbers. An already-current intent approval is left as it is.

`approvalTargets(change, digests): Step[]` in `src/change/approvals.ts` is a pure
function returning the steps the stepless form would approve; the command acts on it.

## The two questions

**Name.** `Your name [Ada Lovelace]: ` when `git config user.name` returns a
non-blank name; Enter accepts it. `Your name: ` otherwise. A blank answer with no
default is invalid. The lookup is a function passed into the command
(`defaultName: () => string | null`), so tests do not depend on the machine's git
configuration; `src/cli.ts` passes the real one, which runs `git config user.name`
with the project root as working directory and returns `null` on any failure.

**Confirmation.** `Approve <what> of "<id>" as <name>? [y/N]: `. Only `y` or `yes`
(any case) confirms. For the archive step of a change whose risk is `high`, the
question is instead `Type the change ID (<id>) to approve: ` and only the exact ID
confirms. A declined confirmation is not an invalid answer: the command stops at once
with `No approval recorded` and exit `1`.

## Checked answers

`src/prompt.ts` gains:

```ts
askValid<T>(terminal, question, parse: (answer: string) => T | { invalid: string }): Promise<T | null>
```

It asks, and on an invalid answer prints the explanation and asks again, up to three
attempts. It returns `null` after three invalid answers or when input ends. Callers
treat `null` as "nothing recorded, exit 1". Used for: the name (when there is no
default), both scores, both notes, the decision, the reason.

## Review

- Before the first question, print the rows whose status is not `met` as
  `<capability> / <kind> / <item>: <status> — <evidence>`, or `Every row is met.`
- After recording an accepting review, `recordReview` calls the same internal
  function that `approve` uses to record the fidelity approval, with the review's
  reviewer and time. The approval's digest is computed after the review block is
  written, so it covers the review.
- If the plan gates are not all current, the review is still recorded but no fidelity
  approval can be (the ordering rule refuses it). The command then says which plan
  step needs approval. The review record is not lost.
- `approve <change> fidelity` still works, for the case where the report is corrected
  after an accepted review without changing the decision.

## Tests and the terminal check

Unchanged in principle: both interactive commands check for a terminal first and exit
`2` without one; prompts are tested with injected streams; test helpers record
approvals through internal functions as `test:` reviewers.

## Example

`examples/handover/README.md` is rewritten to the three-decision flow, and the
walkthrough acceptance test keeps passing unchanged, since it uses the internal
helpers and the built `gate`, `fidelity`, `archive` and `validate`.

## Closing this change

The plan for this change is approved with the current per-step `approve`. Once the
new behaviour works, its review is recorded with the new `fidelity --review`, which
opens the fidelity gate, and its archive approval with `approve streamlined-approval`.
Being high risk, that last one asks for the change ID.
