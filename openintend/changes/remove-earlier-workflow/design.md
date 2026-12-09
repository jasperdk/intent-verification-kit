# Design: remove-earlier-workflow

Refs #258 (tracking: #250). Risk `high`: it changes files in `force_high` zones
(`src/guard/`, `src/hooks/`, `src/change/`, and the `approve`, `accept`, `fidelity`,
`gate` and `override` commands).

## Order: built after convert-own-intents

**This change is built after `convert-own-intents` (#259) is archived**, and its intent
is approved after that too.

- Today `governed-workflow`, `intent-format` and `intent-first-workflow` are in the old
  format, so a delta against them is an error. This change supplies complete files.
- A complete file binds the approval to the whole canonical intent. An approval given
  before #259 is archived would go stale at that archive and be asked again.
- After #259 the approval prompt marks only what differs from the converted texts: 26
  new or changed items, and the removals below. Before it, everything shows as new.

The complete `intent-format` and `intent-first-workflow` are the texts approved in
`convert-own-intents`, with only the edits listed here. Before the owner approves,
compare each with its canonical file
(`git diff --no-index openintend/intents/<c>/intent.md openintend/changes/remove-earlier-workflow/intents/<c>/intent.md`):
a difference not listed here means the canonical text moved and must be carried over.
This draft was validated against a copy of the project with #259's drafts as canonical.

Other dependencies:

| Change | State on 2026-12-09 | Effect |
|---|---|---|
| `convert-own-intents` (#259) | approved, not built | must be archived first; it waits for the three below |
| `intent-driven-naming`, `docs-split`, `product-name` | open | archived before #259. The first and last modify items of `decision-prompts` and `decision-words` that this change removes or, for "Every pending approval in one sitting", modifies. A removal holds whatever the text is; the modified text names neither the product nor the workflow, so it undoes neither change |
| `library-and-schemas` (#257, PR #365) | built, not archived | see "The delta parsers"; whichever is second makes the switch |
| `publish-new-change`, `publish-providers`, `override-change-yaml`, `acceptance-binding`, `replay-red` | open | same files, no dependency. Where they say a change without `flow: 2` is unaffected, that stays true of nothing |

**Open changes that still need the earlier workflow: none.** All 16 open changes on
`main` at 56f4745 have `flow: 2`. The build lists them again first, and a test keeps it so.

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
| `src/archive/preflight.ts`, `src/commands/archive.ts` | the old preflight and the `v` 2 writer | the target, link and performer checks the intent-first archive uses |
| `approve`, `gate`, `status`, `show`, `validate`, `new`, `override`, `accept`, `block`, `loop`, `verify` | the branch for a change without `flow: 2` | |
| `src/guard/guard.ts`, `src/hooks/rules.ts` | the five-step list; `design.md` and `tasks.md` as approved files | rules 1, 2 and 4 for intent-first changes; the refusal of hand-written approvals in any open change |
| Documentation, `CLAUDE.md`, the instructions block of `init` | every second path | `docs/earlier-workflow.md`, cut to how to read the old records |

One refusal gives the one message: `loadChange` throws a `UsageError` (exit `2`) for a
`change.yaml` without `flow: 2`. Commands over every open change catch it per change.
Roughly 1,400 lines of `src/` go as whole files, and more in branches.

## Canonical items, for the owner

| Capability | Change |
|---|---|
| `governed-workflow` | rewritten: what is left of the earlier workflow. The rules it held that intent-first changes also follow move to `intent-first-workflow` (next table); the rest goes with the five steps. *My call:* rewritten rather than retired as #259's design foresaw, because `archive` cannot retire a capability, and something must say what stays readable |
| `intent-format` | removed: "Requirements scale with risk", "Deltas describe item-level changes", "Criteria are testable", constraint "The old format only". Added: "An old-format canonical intent is named, not judged". Changed to speak of intent-first files: the two delta outcomes and "Structural mistakes reported", with the Intent, two definitions and Out of Scope to match |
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

Several canonical specs have checks that run tests of the earlier workflow (at least
`scenario-classes`, `check-reuse`, `check-evidence`, `change-coverage`,
`record-hardening`, `loops`, `decision-prompts`, `risk-zones`). The build gives each a
spec delta that points at a test that still exists, and lists them in the pull request.
`record-hardening` also expects `verify --list` to refuse an old change with exit `1`;
it becomes `2`. The specs in this folder are drafts; only the intents are approved.

## The delta parsers library-and-schemas exports

PR #365 exports `parseDelta` and `checkDelta` because its approved intent names them.
They read only the old delta format, so an intent-first delta gives
`delta-unknown-operation`. After this change that parser is gone.

**Decision: the library exports the intent-first delta functions, under the same two
names.**

```ts
parseDelta(markdown: string, kind: 'intent' | 'spec'): SectionDelta
checkDelta(delta: SectionDelta, canonicalText: string | null, kind: 'intent' | 'spec'): Issue[]
```

They are thin wrappers in `src/index.ts` over `parseSectionDelta` and
`checkSectionDelta` with the intent or the spec schema.

- *My call:* same names, because `public-interfaces` fixes the list of exported names.
  Keeping the list means no delta to that intent and no extra approval, and #365 can
  merge as it is. `parseSectionDelta` and the schemas stay internal.
- *My call:* `kind` is required, with no guess from the title. An old call fails to
  compile instead of changing meaning in silence. The package is in no registry and
  promises no stability yet.
- The old `Delta` types and `IntentDoc` with its parts leave the exported types.
  `docs/library.md` and the comment in `src/index.ts` drop the limit they state.
- The published schemas of `change.yaml` and of a ledger line keep accepting the old
  records, which the test of #257 checks against this archive. Those of `status`,
  `gate`, `show` and `validate` `--json` lose the old shape.

If #365 is not merged when this is built, it makes the switch instead.

## Points kept from #34 and #37

- **A file for deviations** (#34): no. Assumptions in the spec already carry them into
  the report.
- **A fixed first step** (#37): yes, in the agent instructions: `status <change>`, then
  the intent gate.

## Risks

- **A zone that matches no file.** Deleting `src/commands/fidelity.ts` and
  `src/fidelity/review.ts` leaves two `force_high` lines that match nothing: two
  warnings from `validate`, exit `0`. *My call:* the build leaves them, because taking a
  zone out needs the owner's label. The owner may trim them later.
- **The guard runs from the base branch**, so the removing pull request is judged by the
  old guard, and the new one first judges the next pull request. The guard's tests cover
  intent-first changes before and after.
- **Tests carry the old workflow.** `makeReady`, `fillReport` and `reviewAs` in
  `tests/helpers/workflow.ts` are used widely. Move the tests that only need an archived
  change to `makeVerified` first, then delete code, so a red test always means a lost
  behaviour. Some tests of shared rules run only on an old change today, such as "Enter
  accepts the git name" and "with no git name a name must be typed" in
  `tests/commands/approve.test.ts`; port these to an intent-first change first, or the
  rule loses its test with the fixture.

*My call:* one pull request, no task list. The branches come out of the same files, and
half a removal leaves a workflow that is neither offered nor refused.
