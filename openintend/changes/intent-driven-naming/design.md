# Design: intent-driven-naming

A wording change across current text, plus one check that keeps the old name out. The
inventory below was taken on `main` at `61f6e39` with `git grep`.

## Inventory

| Spelling | Uses | Files |
|---|---|---|
| `intent-first` | 503 | 111 |
| `Intent-first` | 16 | 16 |
| `Intent-First` | 1 | 1 |
| `IntentFirst` | 2 | 1 (`src/commands/show.ts`) |
| `intent first` | 5 | 5 (English, "the intent first", except in history) |
| `Intent-Driven Development` | 6 | 6 |
| `intent-driven development` / `Intent-driven development` | 3 / 3 | 3 / 3 |
| `IDD` | 17 | 4 |

Sorted:

- **(a) Current text, changed by this change.** `README.md` (17 uses, among them the
  heading "Changes opened before the intent-first workflow", its anchor and four links
  to it; line 30 "Intent-Driven Development" names the framework and stays); `src/`
  (31 uses in 16 files, one of them the digest string kept under (d): the refusal
  `"<id>" is not an intent-first change` in `src/change/gates.ts`,
  `src/commands/block.ts`, `loop.ts`, `review.ts`, `approve.ts`,
  `src/verify/verify.ts`; the `new` and `approve --all` help in `src/cli.ts`; the
  delta template in `src/templates.ts`; the `validate` messages in
  `src/commands/validate.ts`; comments; and the function `isIntentFirst` in
  `src/commands/show.ts`); `tests/` (28 uses in 19 files: eight test titles, the
  expected refusal strings, comments); the `description` in `package.json`, which says
  "intent files, risk dials and fidelity": risk dials are not built, so it becomes
  "Intent-driven development in your repository: intent files, gates, checks and
  fidelity, enforced by a CLI". It is the only framework term for an unbuilt feature
  in current text (`git grep` for Risk Dial, Intent Specification, Intent Hierarchy,
  Intent Promotion, Maturity Model, Human or AI Layer, Amber and Intent Fidelity).
  `CLAUDE.md`, `AGENTS.md`, `evals/` docs, `examples/`, `scripts/` and `adapters/`
  hold no old name; `CLAUDE.md` line 3 already says "intent-driven development".
- **(b) Canonical text.** New format, reworded through this change's intent deltas:
  `decision-prompts`, `decision-words`, `guided-intent`, `invariant-tests`, `loops`,
  `spec-serves`, `task-planning` (intents), and the specs of `decision-prompts`,
  `decision-words`, `guided-intent`, `spec-serves` and `task-planning` through spec
  deltas written after approval. Old format, unchanged (out of scope):
  `intent-first-workflow` (16 uses, and its ID), `openintend` ("Intent-Driven
  Development", "IDD" 3 times), `governed-workflow` (2), `intent-format` (1).
- **(c) Test titles that checks select.** Eight titles contain the old name. Only one
  canonical check names the old words:
  `openintend/intents/decision-words/spec.md:111`,
  `-t "the old word on an intent-first change|the old word through the CLI"`. It is
  rewritten in the `decision-words` spec delta in the same change as the title in
  `tests/commands/review.test.ts`. Two titles are selected by words that stay:
  "a new capability gets an intent-first intent template with the six element
  headings" by `-t "a new capability"` (`change-coverage/spec.md:25`) and by
  `-t "six element headings|…"` (`task-planning/spec.md:29`). The new title keeps
  "a new capability" and "six element headings". The `ci` check
  `-t "^(?!project: this repository verifies)(?!results: )"` selects every title
  either way.
- **(d) History, not changed.**
  - `openintend/ledger.jsonl` (1 use): append-only, each line bound by hashes to what
    was published; rule 4 of `CLAUDE.md`.
  - `openintend/changes/archive/**` (278 uses in 41 files, among them the change
    `2026-12-07-intent-first`): the record of what was approved, under the name of the
    time; rule 4.
  - Approved files of other open changes: `decision-words-specs` (intents of
    `decision-prompts` 7, `task-planning` 3), `publish-new-change` (2),
    `close-in-one-pr` (1). Editing them closes their gates; rule 2.
  - `docs/superpowers/specs/2026-11-21-openintend-design.md` ("IDD" 8 times),
    `2026-11-23-intent-first-design.md`,
    `docs/superpowers/plans/2026-11-26-intent-first.md`
    and the other dated plans and specs: dated design records; the README links to
    them by file name.
  - `research_notes/**`, `reports/**`: research written at a date, quoted as is.
  - `evals/results/**`: transcripts of eval runs.
  - `src/change/hashes.ts:53`, the string `'intent-first'` in the approval digest: not
    history, but an identifier. Changing it changes every `flow: 2` approval digest and
    closes every open intent gate.

## Approach

1. Replace by hand, not by a blind search and replace, so that identifiers stay:
   "intent-first change" becomes "intent-driven change", "the intent-first workflow"
   becomes "the intent-driven workflow", "the intent-first format" becomes "the
   intent-driven format", "an intent-first intent" becomes "an intent in the
   intent-driven format", `isIntentFirst` becomes `isIntentDriven`. The backticked
   change ID `intent-first`, the capability ID `intent-first-workflow`, links to dated
   documents and the digest string stay.
2. README: rename the heading to "Changes opened before the intent-driven workflow" and
   update its four links. Add one sentence where the workflow is introduced: it was
   called "intent-first" before, and history still uses that name. Line 30 keeps
   "Intent-Driven Development" as the framework's name, links it to
   intentdrivendevelopment.org and spells out "(IDD)" once.
3. README: a "Terminology" section after line 30 with one table, framework term |
   OpenIntend | note, with rows for Intent Specification, the six elements, Out of
   Scope, Human Gates, Autonomy Boundary, Risk Dials, Intent Fidelity, and one row for
   the concepts not built (Intent Hierarchy, Intent Promotion, Maturity Model, Human
   and AI Layers). Source: section 6 of the research report from session openintend-97.
   "Autonomy Boundary" names the owner-only steps (`approve`, `accept`, `verdict`,
   `fidelity --review`); `force_high` zones join that row only when `risk-zones` is
   built.
   Under the table, one short paragraph names the unrelated IDDs (intent-driven.dev,
   intent-driven-development.com with `intent-cli`, the CircleCI article, the Medium
   article, and ArcBlock/idd, https://github.com/ArcBlock/idd) and says OpenIntend
   follows only intentdrivendevelopment.org. Sources: section 2 of the openintend-97
   report and section 5.1 of the openintend-101 report.
4. Tests: update expected messages and titles first (they fail), then `src/`.
5. A new test `tests/naming.test.ts` reads the files of current text (`README.md`,
   `docs/**` except `docs/superpowers/`, `CLAUDE.md`, `AGENTS.md`, `src/**`, `tests/**` except its own fixture strings,
   `evals/*.md`, `evals/prompts/**`, `evals/tasks/**`, `examples/**`, `adapters/**`,
   `scripts/**`) and fails on `/intent-first/i` and `IntentFirst` outside the allowed
   identifiers, the README's one sentence that gives the earlier name (the check
   allows exactly one README line that gives the earlier name and fails on a second)
   and its own pattern, and on `\bIDD\b` anywhere but `README.md`, `docs/**` (other
   than `docs/superpowers/`) and the exact string "IDD's thresholds" in `src/**` and
   `tests/**` (the code that prints the ledger output and the tests of that output),
   naming file and line. "intent first" as plain English has no hyphen and is not matched. It reads no
   canonical text and no history. The spec of the new `naming` capability selects it.
6. Spec deltas for the five capabilities whose specs use the old name, including the
   rewritten `decision-words` check.

## Order with other open changes

The approval of this change binds the canonical intents of the seven capabilities it
modifies (`base` in `change.yaml`). An archive that changes one of them afterwards
closes this change's intent gate ("canonical changed"). Open changes that modify
them: `decision-words-specs` (`decision-prompts`, `task-planning`; archive PR #279),
`readable-approve` (`decision-prompts`; archive PR #298) and `publish-new-change`
(`decision-prompts`; being built). `decision-words-specs` also modifies four of the
same items and sections this change restates.

Recommended: approve this change after #279 and #298 are merged. Before that the
agent rebases these deltas on the canonical text, which is free while nothing is
approved. `publish-new-change` touches different items. Whichever of the two archives
second needs one new approval, because its base moved. Its own text then still adds
"intent-first change" to `decision-prompts`; a later change rewords it (Out of
Scope).

## Out of scope

Converting the four old-format capabilities, renaming any ID or file, rewording other
open changes' approved text.
