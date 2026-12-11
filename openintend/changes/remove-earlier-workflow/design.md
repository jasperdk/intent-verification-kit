# Design: remove-earlier-workflow

Refs #258 (tracking: #250). Risk `high`: it changes files in `force_high` zones
(`src/guard/`, `src/hooks/`, `src/change/`, and the `approve`, `accept`, `fidelity`,
`gate` and `override` commands).

## Order: built on the rename

`convert-own-intents` (#259), which this change waited for, is archived, so
`governed-workflow`, `intent-format` and `intent-first-workflow` are in the
intent-driven format. The complete intents of this change replace the first two and
the third whole.

| Change | State on 2026-12-11 | Effect |
|---|---|---|
| `product-name` (#311, PR #410) | built, archived before this one | this change is built on its branch. It replaces the Intent element of `decision-prompts` and `decision-words` and no item this approval names, so its archive leaves the `intent` gate open |
| `approved-archive` (#408, PR #409) | built, merged before this one | it works in `src/guard/`, which this change touches last, after merging it |
| `approval-shows-changes`, `review-leftovers` | drafts | same files in places, no dependency |

**Open changes that still need the earlier workflow: none.** Every open change on the
base has `flow: 2`, and a test keeps it so. What did need it was tests: about 230 ran on
a change without `flow: 2`. Those of rules every change follows were moved to an
intent-driven change first, in commits of their own, green on the old code.

## What stays readable

| Record | Here today | Read by |
|---|---|---|
| Archived changes without `flow: 2` | 5 (`intent-format-and-validate`, `governed-walkthrough`, `streamlined-approval`, `deltas-and-authoring`, `intent-first`) | `status`, `verdict`, `new --corrects`; the files as they are |
| Old ledger lines | 5: one without a version, four with `v` 2 (`v` 1 is read too) | `ledger`, `ledger --json`, `ledger --check` |
| Old-format canonical intents | none after #259; other projects may have some | `show` outlines them, `validate` warns `old-format`, `verify` skips them, a change replaces them whole |

So these stay: `parseIntent` (`src/intent/parse.ts`) and its outline, `isOldFormat`,
the `oldFormat` branch of `src/change/capabilities.ts`, and the reading of old
lines in `src/ledger.ts`. `show` does not outline archived changes today and still does
not.

## What is removed

| Path | What goes | What stays |
|---|---|---|
| `src/commands/fidelity.ts`, `src/commands/review.ts`, `src/fidelity/review.ts` | the files | |
| `src/fidelity/report.ts` | the hand-filled report and its scores | `sameText`, moved to a neutral place |
| `src/intent/delta.ts`, `src/intent/validate.ts` | the files | `capabilityFileIssues` and the shared item types, moved to `section-delta.ts` |
| `src/change/approvals.ts`, `digest.ts`, `merged.ts` | the five gates, the digest chain, old merges | `Refusal`, `readDigestContent`, `storedRisk` |
| `src/change/load.ts` | `STEPS`, the old `reviews:` reader, `flow` as a case | one place that refuses an old change |
| `src/archive/preflight.ts`, `src/commands/archive.ts` | the old preflight and the `v` 2 writer | the target, link and performer checks the intent-driven archive uses |
| `approve`, `gate`, `status`, `show`, `validate`, `new`, `override`, `accept`, `block`, `loop`, `verify` | the branch for a change without `flow: 2` | |
| `src/guard/guard.ts`, `src/hooks/rules.ts` | the five-step list; `design.md` and `tasks.md` as approved files | rules 1, 2 and 4 for intent-driven changes; the refusal of hand-written approvals in any open change |
| Documentation, `CLAUDE.md`, the instructions block of `init` | every second path | `docs/earlier-workflow.md`, cut to how to read the old records |

One refusal gives the one message: `loadChange` throws an `EarlierChangeError`, a
`UsageError` (exit `2`), for a `change.yaml` without `flow: 2`. Commands over every open
change catch it per change. `loadArchived` still reads a change archived without it.
Roughly 1,400 lines of `src/` go as whole files, and more in branches.

## Canonical items, for the owner

| Capability | Change |
|---|---|
| `governed-workflow` | rewritten: what is left of the earlier workflow. The rules it held that intent-driven changes also follow move to `intent-first-workflow` (next table); the rest goes with the five steps. *My call:* rewritten rather than retired as #259's design foresaw, because `archive` cannot retire a capability, and something must say what stays readable |
| `intent-format` | removed: "Requirements scale with risk", "Deltas describe item-level changes", "Criteria are testable", constraint "The old format only". Added: "An old-format canonical intent is named, not judged". Changed to speak of intent-driven files: the two delta outcomes and "Structural mistakes reported", with the Intent, two definitions and Out of Scope to match |
| `intent-first-workflow` | removed: "Changes of the earlier workflow are unaffected", constraint "The earlier workflow stays until it is removed"; the definition of Flow and one sentence of Out of Scope follow. Added or extended: the rules below |
| `decision-prompts` | removed: three outcomes and two constraints that are only about `fidelity --review`. Changed: "Every pending approval in one sitting" lists an old change with the removal message |
| `red-before-green` | changed: constraint "Unbound changes behave as before" no longer speaks of changes without `flow: 2` |
| `decision-words` | removed: "The old word leads to the new one", constraint "The earlier workflow is unchanged" |
| `task-planning` | removed: constraint "Governed changes are unaffected" |

The old `governed-workflow` text was the only place that stated some rules every change
follows. Each of its items was checked against the code and the other canonical
intents. These move to `intent-first-workflow`, with no change in behaviour:

| Rule | From `governed-workflow` | Now |
|---|---|---|
| A name and a choice at the terminal; no flag, environment variable or file records a decision | "Approval is a person's act" | added to "Approval is a person's act in every new command" |
| The git name is offered; a typed name is needed without one | "The reviewer's name is offered, not retyped", "Git is optional" | the same outcome, and constraint "Git is optional for a name" |
| An invalid answer is explained; three record nothing | "Answers are checked as they are typed" | the same outcome |
| `gate` exits `0` or `1` and names the reason | "A gate needs a current approval" | "The gate answers by exit code" |
| Every decision is kept with a numbered copy; never a plain `accept` with something unmet | "Every review is kept", "An accepted deviation stays visible" | "Every acceptance is kept" |
| A second archive writes nothing; ledger lines are never rewritten | "Archive publishes the reviewed result once", "The ledger keeps its history" | "Archiving twice changes nothing" |
| No lock, no recovery of a killed archive; the documentation says what to check | "Not safe against interruption or concurrent use" | the same constraint |

Its other shared rules are already stated elsewhere: a failed archive writes nothing,
Node 26 and the limits of an approval as proof (`openintend`), stored risk
(`intent-format`), and risk by path (`risk-zones`). No shared rule is retired.

Two items elsewhere required behaviour this change removes, so they change too:
`red-before-green` promised a change without `flow: 2` the same exit codes as before,
and `approve --all` listed such a change with an `approve <change>` command that will
refuse it.

*My call:* mentions that require nothing of the earlier workflow stay.
`change-coverage`, `scenario-classes`, `check-reuse` and `check-evidence` say only that
their rule applies to `flow: 2` changes, which is still true. `decision-prompts` and
`process-hooks` name `fidelity --review` in lists of owner commands, and the hook still
refuses it. `loops` says the loop commands refuse an old change as wrong usage, which is
the new rule for every command.

Two notes in the texts #259 will publish go out of date, though no outcome does: a
*My call* line in `openintend` says old changes "still close as `governed-workflow`
says", and one in `change-authoring` says that capability describes their status lines.
*My call:* they stay until a change next touches those two, because correcting one line
here would mean two more complete intents and specs.

## Canonical specs whose checks ran the earlier workflow

A check whose tests are deleted selects nothing, which does not pass. The build gives a
spec delta to each capability where the checked statement is gone or changed:
`change-authoring`, `check-evidence`, `check-reuse`, `decision-prompts`,
`decision-words`, `loops`, `naming`, `owner-step-publishing`, `record-hardening`,
`red-before-green` and `task-planning`.

*My call:* where the statement still holds of a refused change, a test of the same title
shows it and the spec is left alone: `change-coverage` (it is refused), `replay` (it is
refused and passed over) and `scenario-classes` (its `BASELINE` lines are not reported).
A spec delta raises the stored risk of a `standard` capability to this change's `high`.
That happens here to `check-evidence`, `check-reuse` and `record-hardening`; the rename
raises the first and the last already.

`public-interfaces` gets no delta: its canonical intent lacks an element `high` requires,
so this change cannot touch it. One assumption in its spec ("The delta functions are the
ones the intent names") goes out of date: it says the two functions read the earlier
format. No outcome and no check does.

## The delta parsers library-and-schemas exports

`library-and-schemas` (#257) exports `parseDelta` and `checkDelta` because its approved intent names them.
They read only the old delta format, so an intent-driven delta gives
`delta-unknown-operation`. After this change that parser is gone.

**Decision: the library exports the intent-driven delta functions, under the same two
names.**

```ts
parseDelta(markdown: string, kind: 'intent' | 'spec'): SectionDelta
checkDelta(delta: SectionDelta, canonicalText: string | null, kind: 'intent' | 'spec'): Issue[]
```

They are thin wrappers in `src/index.ts` over `parseSectionDelta` and
`checkSectionDelta` with the intent or the spec schema.

- *My call:* same names, because `public-interfaces` fixes the list of exported names.
  Keeping the list means no delta to that intent and no extra approval. `parseSectionDelta` and the schemas stay internal.
- *My call:* `kind` is required, with no guess from the title. An old call fails to
  compile instead of changing meaning in silence. The package is in no registry and
  promises no stability yet.
- `Delta` stays the name of what `parseDelta` returns and now means an intent-driven
  delta. The other old delta types and `IntentDoc` with its parts leave the exported types.
  `docs/library.md` and the comment in `src/index.ts` drop the limit they state.
- The published schemas of `change.yaml` and of a ledger line keep accepting the old
  records, which the test of #257 checks against this archive. Those of `status`,
  `gate`, `show` and `validate` `--json` lose the old shape.

## Points kept from #34 and #37

- **A file for deviations** (#34): no. Assumptions in the spec already carry them into
  the report.
- **A fixed first step** (#37): yes, in the agent instructions: `status <change>`, then
  the intent gate.

## Risks

- **A zone that matches no file.** Deleting `src/commands/fidelity.ts` and
  `src/fidelity/review.ts` leaves two `force_high` lines that match nothing: two
  warnings from `validate`, exit `0`. *My call:* the build leaves them, because taking a
  zone out needs the owner's label. The owner may trim them later. The test that every
  zone matches a file names these two as the exception.
- **The guard runs from the base branch**, so the removing pull request is judged by the
  old guard, and the new one first judges the next pull request. The guard's tests cover
  intent-driven changes before and after.
- **Tests carry the old workflow.** `makeReady`, `fillReport` and `reviewAs` in
  `tests/helpers/workflow.ts` are used widely. Move the tests that only need an archived
  change to `makeVerified` first, then delete code, so a red test always means a lost
  behaviour. Some tests of shared rules run only on an old change today, such as "Enter
  accepts the git name" and "with no git name a name must be typed" in
  `tests/commands/approve.test.ts`; port these to an intent-driven change first, or the
  rule loses its test with the fixture.

*My call:* one pull request, no task list. The branches come out of the same files, and
half a removal leaves a workflow that is neither offered nor refused.
