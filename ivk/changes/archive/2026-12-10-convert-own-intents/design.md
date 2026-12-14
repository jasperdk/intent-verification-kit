# Design: convert-own-intents

Refs #259. Research basis: the intent-driven development research of 2026-12-08,
recommendation 5 ("Convert the root `openintend` intent (#259) soon") and gap-table
row 13 ("say 'follows'... do not claim to be the reference implementation").

## Why a design

The change rewrites five canonical intents at `high` risk, and several old criteria
no longer describe what the tool does. A reader needs to see, item by item, what was
kept, what was reworded to match the tool, and what was retired, so that the owner can
approve the meaning and not only the format.

## Inventory

`openintend validate` on `main` (b7a3923) warns `old-format` for exactly five
canonical capabilities. All five are stored at `risk: high` and have no `spec.md`, so
`verify` checks none of them.

| Capability | Lines | Old items | Written by archives | State against the tool today |
|---|---|---|---|---|
| `openintend` | 164 | 7 criteria, 6 constraints | governed-walkthrough | Describes the earlier workflow: IDD's six elements, Red gates, dials, earned autonomy, four fidelity scores |
| `governed-workflow` | 498 | 20 criteria, 11 constraints | governed-walkthrough, streamlined-approval, deltas-and-authoring, intent-first | Mostly true. Stale: review scores (dropped by decision-prompts), fidelity-only approval on accept (now also archive), the walkthrough (now intent-first), "All dials are Red" |
| `intent-first-workflow` | 347 | 23 criteria, 7 constraints | intent-first | Mostly true. Stale: `review` (now `accept`), a review of every high change (now only with an unchecked row), archive always running checks (check-reuse), any canonical change closing the gate (close-in-one-pr) |
| `intent-format` | 248 | 14 criteria, 5 constraints | governed-walkthrough, intent-format-and-validate, deltas-and-authoring, intent-first | True: it describes the old format, which is still read |
| `change-authoring` | 180 | 8 criteria, 4 constraints | deltas-and-authoring | Stale: `new` writing `design.md`, `tasks.md`, `progress.md` (task-planning); the status fields; the list of artefacts |

The stale items arose because a later change could not take a delta against an
old-format intent: those changes put the new behaviour in their own capability and
left these texts as they were. This is the cost #259 removes.

## Conversion rules

Each capability gets a complete `intent.md` in the intent-first format and a complete
`spec.md`, as `old-format-needs-complete-files` requires.

1. **Criterion → outcome.** Each old criterion becomes an outcome with the same name
   and the same requirement in one or two sentences, SHALL dropped. A reader can match
   them one to one by name. *My call:* names are kept even where a better one exists,
   so the mapping stays visible; the few renames are listed below.
2. **Scenarios → spec.** Old scenarios move to the spec, under a criterion that serves
   the outcome. They are not approved text. The draft spec carries one or two per
   criterion; the build carries over every old scenario that still holds.
3. **Validation → spec, or constraint.** The old Validation element lists test
   requirements and edge cases: they become spec scenarios. *My call:* a Validation
   line that states behaviour ("prints a single line and no stack trace", "no partial
   writes on a failed archive") becomes a constraint, so it stays approved.
4. **Constraints** keep their names and text, with "the README" written as "the
   documentation" (see Order).
5. **Out of Scope** is new in every intent. *My call:* it holds what the old text said
   was "not built" or "not this capability", and names the capability that owns a
   behaviour this one used to describe.
6. **Stale items** say what the tool does today, with a *My call* line under each one
   naming the capability whose archive changed the behaviour. *My call:* where a
   newer capability owns the detail, the converted outcome defers to it by name
   instead of restating it, so two canonical intents never say the same thing twice.
7. **Checks** point at existing tests, or at `tests/own-intents.test.ts` for a statement
   no test showed, and every item is declared a
   [baseline](../../../docs/intents-and-specs.md#scenario-classes): the behaviour already exists,
   and `scenario-classes` allows baselines for a capability with no canonical spec.
   No production code changes.

## What changes meaning, for the owner

Everything else is a change of format only.

| Capability | Item | Was | Now | Why |
|---|---|---|---|---|
| `openintend` | Intent | "makes the IDD loop concrete", "lets autonomy grow only on evidence" | "follows intent-driven development"; describes approve → spec → verify → archive → verdict | Research row 13; autonomy is a non-goal |
| `openintend` | Criterion "Intent has a repository-local format" | "with IDD's six elements" | "Intent lives in the repository", format named as intent-first | The format replaced two elements |
| `openintend` | Criterion "Changes follow one workflow" | intent, design, tasks, fidelity, archive | intent, approval, spec and build, verify, acceptance where asked, archive | The intent-first workflow |
| `openintend` | Criterion "Red gates are enforced" | Red dial needs approval | "A person's decisions are enforced by gates" | Dials not built |
| `openintend` | Criterion "Every archived change is measured" | four fidelity scores per change | "checked and recorded": passing checks, ledger line, later verdict | Scores exist only on `v` 1 and 2 lines |
| `openintend` | Criterion "Autonomy expands only on evidence" | dials move on ledger thresholds | **retired** to Out of Scope | Non-goal since 2026-11-23; verdict-evidence reports rates only |
| `openintend` | Criterion "Specification scales with risk" | low needs Intent and Constraints | "What is asked scales with risk"; low needs Intent and one outcome or constraint | The intent-first rule |
| `openintend` | Constraint "Spelling" | `OpenIntend` / `openintend` everywhere | **retired** to Out of Scope | The owner renamed the product; product-name owns the name |
| `openintend` | Constraint "Platform" | npm package and binary `openintend` | one package with a binary, names left out | product-name owns the names |
| `openintend` | Constraint "Plain files only" | no network calls | adds: publishing an owner step runs the user's `git` and `gh` | decision-prompts opens pull requests |
| `openintend` | Ethical Considerations | approval files can be written by an agent | adds hooks, guard and "a passing check proves only what it tests" | Today's safeguards and their limits |
| `governed-workflow` | "A Red gate needs a current approval" | named after the Red dial | renamed "A gate needs a current approval" | Dials not built |
| `governed-workflow` | "A person decides what happens to the work" | scores 0 to 100 with notes | a decision from a list, no score | decision-prompts |
| `governed-workflow` | "An accepting review approves the fidelity step" | fidelity only | fidelity and archive; renamed | decision-prompts |
| `governed-workflow` | "The walkthrough shows a person changing the outcome", constraint "Example data stays separate" | here | **moved** to `intent-first-workflow`, reworded to the `partly` verdict and correction | The walkthrough runs flow 2 |
| `governed-workflow` | Constraint "All dials are Red" | named after dials | "Every step is a person's approval" | Same rule without the word |
| `governed-workflow` | Ethical, last paragraph | unscored low changes earn no autonomy | **retired** | Autonomy is a non-goal |
| `governed-workflow` | Ethical, archive of a high change | "keeps the typed change ID" | the typed ID remains for approving the archive on its own | An accept now approves the archive |
| `intent-first-workflow` | "The approval is tied to the canonical intent" | any change to the canonical intent | defers to close-in-one-pr's item binding | close-in-one-pr |
| `intent-first-workflow` | "Approval is a person's act in every new command" | `review` | `accept` | decision-words |
| `intent-first-workflow` | "A high-risk change is reviewed" | every high change | "A high-risk result is accepted when there is something to decide" | decision-prompts |
| `intent-first-workflow` | "Archive runs the checks itself" | always runs them | "Archive publishes only verified work"; may reuse a run of the same state | check-reuse |
| `intent-first-workflow` | "Governed changes are unaffected" | — | renamed "Changes of the earlier workflow are unaffected" | Current wording |
| `change-authoring` | "A change can be started with one command" | writes `design.md`, `tasks.md`, `progress.md` | writes `change.yaml` with `flow: 2` and templates | task-planning |
| `change-authoring` | "Status says where a change stands" | the earlier workflow's report scores and tasks | gates, latest decision, next step | Kind-specific lines are owned elsewhere |
| `intent-format` | Intent | the intent format | the old format, still read | Only old-format files use it |

## Records of past archives

Nothing that records an earlier decision is rewritten.

- **Ledger.** Lines name changes, not capabilities, so no line refers to these
  intents' text. `v` 1 and 2 lines keep their scores. The archive line of this change
  is a normal `v` 3 line.
- **Archived changes.** The four archive folders that wrote these capabilities keep
  their old-format `intent.md` and `delta.md` files untouched, and `validate` already
  skips the archive.
- **The old canonical text.** `archive` keeps every file it replaces in
  `before.yaml` in this change's archive folder (for `archive --undo`), so the five
  old-format texts stay in the repository beside the change that retired them, as well
  as in git history. *My call:* no other copy is made.
- **Capability IDs and risk.** The five IDs and folders stay, so links from archives,
  ledger lines and other intents still resolve. Stored risk stays `high` (stored risk
  never falls).

## How the canonical files change (rule 4)

Nobody edits `openintend/intents/**` by hand. The canonical files change in exactly
one step: `openintend archive convert-own-intents`, run by the agent in the closing
pull request after `openintend verify convert-own-intents` passes. Before that:

1. The owner approves this change's intent: `openintend approve convert-own-intents`.
   Nothing is built before `openintend gate convert-own-intents intent` exits `0`.
2. The agent finishes the five specs (narrows every check to the tests of its
   scenario, carries over the remaining old scenarios), removes the "Converting this
   repository's own intents" item, with its sentence about the root intent, from
   `docs/not-built-yet.md`, and runs `verify` until it passes.
3. The effective risk is `high`. The specs check every constraint, so no row is
   unchecked, no acceptance is asked and the archive is in the same pull request.
4. `archive` writes the five `intent.md` and `spec.md` files, keeps `capability.yaml`
   at `high`, writes `before.yaml` and appends one ledger line. The guard sees the
   canonical files change only through that archive.

After the archive the five capabilities take deltas like every other, and `validate`
reports no `old-format` warning in this repository.

## Order with the other open changes

Three open changes also touch these capabilities' wording; none has a folder for any
of them, and all three list the old-format intents as out of scope:

- `intent-driven-naming` (intent approved in PR #314, not yet built): terminology.
- `docs-split` (archived on 2026-12-10): moved README sections into `docs/`; its design
  (My call 11) names two old-format constraints that mention the README.
- `product-name` (approved, to be redrafted): renames the product and command; keeps the capability ID
  `openintend` and the `openintend/` folder.

*My call:* the converted text is written so that it holds before and after all
three: it names the practice as `intent-driven-naming` does (intent-driven
development, no dials, no "Intent Specification") and, since the corrections below, the
intent-driven workflow and format; it says "the documentation" rather than "the README",
and does not state the product's or command's name in prose; commands are written
bare (`approve`, `verify`). So none of the three needs a delta against these five, and
this change needs none against them.

*My call:* order of archives. This change was planned to be archived **last of the
four**. On 2026-12-10 the orchestrator decided that it may be archived before
`product-name`, whose intents are redrafted anyway. The reasons for the order were:

1. Their approved text stays as approved: none of them has to be redrafted to cover
   five more capabilities.
2. This change's checks then select tests as named after their renames, so a test
   renamed by `product-name` does not break a check here.
3. Archive pull requests serialise anyway once ledger-binding is on `main`; going last
   means a single re-archive on the latest `main`.

If one of the three stalls, this change does not wait for it: it archives, and the
stalled change then carries spec deltas for whatever of these five it touches, which
it can because they are no longer old-format.

## Corrections found while building

Capabilities archived after the approval (`fix-hints`, `project-guidance`,
`risk-policy`) made some approved statements false or true only by default, and others
were incomplete when approved. The owner corrects them with `openintend override` and approves the intent again:

| Intent | Statement | What holds |
|---|---|---|
| `openintend` | Every read command has `--json` | `guard` and `skills status` have none |
| `openintend` | A failed archive writes nothing | A run whose checks fail is recorded with the change |
| `openintend`, `intent-format` | A failure prints one line | A second line names the next step |
| `change-authoring` | Templates fail `validate` until filled in | The tool's own do; a project's template is validated as any other text |
| `intent-first-workflow`, `openintend` | The elements each risk class needs | The default; `risk-policy` makes it a setting |
| `intent-first-workflow`, `openintend` | When an acceptance is asked | The default; `risk-policy` makes it a setting |
| `intent-first-workflow` | What the approval covers | Also the loop budget and the `red` mark |
| `intent-first-workflow` | `review` is an alias of `accept` (a note) | It records nothing and only names `accept` |
| `change-authoring` | Templates and instructions are part of the CLI | The tool's own are; a project can replace a template and add instructions |
| all five | "intent-first" | "intent-driven", as `intent-driven-naming` says; the capability ID stays |

`remove-earlier-workflow` was approved against the old-format text of three of these
capabilities. The archive closes its intent gate, so the owner approves it again in the
archive's pull request.

## Risks

- **Meaning drift in rewording.** Mitigated by the one-to-one names and the table
  above; every other item is format only.
- **Unchecked constraints at `high`.** Each one asks an acceptance. The build checks
  what a test can show.
- **Size of the build.** About 75 outcomes and 150 old scenarios. No production code
  changes; the work is the specs, one test file and one item of `docs/not-built-yet.md`.
- **Retiring the earlier workflow later.** When that change lands it retires
  `governed-workflow` and narrows `intent-format`, as #259's draft constraint asks;
  converting them now keeps `verify` covering that code until then.
