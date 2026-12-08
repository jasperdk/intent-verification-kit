# naming

## Intent

OpenIntend is a tool for intent-driven development, but the repository calls the
method and its workflow by several names: "Intent-Driven Development",
"intent-driven development", "IDD", and, for the workflow of changes with `flow: 2`,
"intent-first". A reader, person or agent, meets two names for one thing and has to
guess whether they differ. After this change the method has one name, written one
way, and the workflow is named after it. The text people and agents read today says
so. The record of what was decided earlier stays exactly as it was written.

## Domain Context

- **The method:** intent-driven development, the practice OpenIntend supports: a
  person approves a short intent and an agent builds against it.
- **The workflow:** what a change with `flow: 2` in `change.yaml` goes through:
  approve the intent, derive the spec, verify, archive. Called "intent-first" until
  this change.
- **Intent-driven change:** a change with `flow: 2`. Called an "intent-first change"
  until this change.
- **The earlier workflow:** changes without `flow: 2`; its name does not change.
- **Current text:** what people and agents read to use OpenIntend today: `README.md`,
  `CLAUDE.md`, `AGENTS.md`, the CLI's output and help, the `instructions` topics and
  templates, the evals' documentation, comments and names in `src/`, and the titles
  of tests.
- **History:** what records an earlier decision or state: `openintend/ledger.jsonl`,
  everything under `openintend/changes/archive/`, the approved files of other open
  changes, the dated documents under `docs/superpowers/`, `research_notes/`,
  `reports/` and the eval transcripts under `evals/results/`.
- **Identifier:** a name that something else points to by its exact text: a change
  ID, a capability ID, a file path, or a string that goes into a hash.
- **Canonical text:** the canonical intents and specs under `openintend/intents/`,
  changed only by `openintend archive`.

## Outcomes

### Outcome: The method has one name, written one way
In current text the method is called intent-driven development, lowercase and
hyphenated, as "test-driven development" is written. At the start of a sentence and
in a heading it is "Intent-driven development" (headings are in sentence case). The
abbreviation "IDD" is not used in current text, and "Intent-Driven Development" is not
written with capitals, not even when it names the methodology OpenIntend comes from.
*My call:* lowercase everywhere, including when naming the methodology, and no
abbreviation, because an agent or a new reader cannot expand "IDD" without looking it
up.

### Outcome: The workflow is named after the method
In current text the workflow of changes with `flow: 2` is "the intent-driven
workflow", a change with `flow: 2` is "an intent-driven change", and the intent and
spec format of such a change is "the intent-driven format". The words "intent-first",
"Intent-first" and "IntentFirst" no longer appear in current text, except inside an
identifier. The CLI's messages and help say "intent-driven" where they said
"intent-first", for example `"<id>" is not an intent-driven change`. Nothing else in
those messages, and no exit code, changes.
*My call:* "intent-driven workflow" and "intent-driven change", so that the workflow
and the method share one word.

### Outcome: The README says what the earlier name was
`README.md` says once, where it introduces the intent-driven workflow, that the
workflow was called "intent-first" before this change and that the archive, the
ledger and dated documents still use that name. A reader who meets "intent-first" in
history can therefore tell what it means. The README's headings, links and anchors
use the new name. A link into a dated document keeps the document's file name.

### Outcome: Canonical text uses the new name where a delta can reach it
The canonical intents and specs of capabilities in the intent-driven format use the
new name after this change is archived, through the deltas of this change: the
intents of `decision-prompts`, `decision-words`, `guided-intent`, `invariant-tests`,
`loops`, `spec-serves` and `task-planning`, and their specs where the specs use the
old name. "The intent first" in ordinary English, as in "edit the budget or the intent
first", is not the old name and stays.

### Outcome: A check keeps the old name from coming back
A check fails when "intent-first" (in any capitalisation), "Intent-Driven
Development" or "IDD" appears in current text outside an identifier. It names the file
and the line. Canonical text and history are outside what it looks at, so archiving
another change whose approved text still uses the old name does not make it fail.

## Constraints

### Constraint: History stays as it was written
No byte of `openintend/ledger.jsonl`, of anything under `openintend/changes/archive/`,
of the approved files of another open change, or of the dated documents under
`docs/superpowers/`, `research_notes/`, `reports/` and `evals/results/` changes.
Ledger lines and archived files are bound by hashes and record what was decided under
the name in use then. Rewording them would falsify that record. The approved files
of another open change are bound to its approval, and editing them closes that
change's gates.

### Constraint: Identifiers keep their exact text
The ID of the archived change `intent-first`, the capability ID
`intent-first-workflow` and its folder, the file names
`docs/superpowers/specs/2026-11-23-intent-first-design.md` and
`docs/superpowers/plans/2026-11-26-intent-first.md`, and the string `'intent-first'`
that `src/change/hashes.ts` puts into every approval digest of a `flow: 2` change keep
their exact text. Changing the digest string would change the approval digest of every
`flow: 2` change and close the intent gate of every open one. Where current text names
one of these identifiers, it names it as it is.
*My call:* the capability keeps the ID `intent-first-workflow`. `archive` has no
operation that renames a capability, and the ID is a path that ledger lines and
archived changes point to.

### Constraint: Every approval still holds
After the change, `gate <change> intent` gives the same answer as before for every
open change, and every recorded approval and review digest still matches its files.

### Constraint: Every renamed check still selects a test
When a test title is renamed, every canonical `CHECK:` line whose `-t` pattern
selected that test still selects it. A check whose pattern names the old title is
updated in the same change, through a spec delta. No check selects nothing.

### Constraint: Behaviour does not change
Only words change. No command, option, exit code, file format, gate or record changes.
A message changes only where it said "intent-first".

## Out of Scope

- The four canonical capabilities still in the old format (`intent-first-workflow`,
  `openintend`, `governed-workflow`, `intent-format`). A delta cannot apply to them,
  and rewording them means converting each one to a complete intent and spec in the
  intent-driven format. Their text keeps the old name until a later change converts
  them. *My call:* leave them for that conversion rather than grow this change into it.
- Renaming the capability `intent-first-workflow`, the archived change `intent-first`
  or any file.
- Approved text of other open changes that uses the old name (today
  `decision-words-specs`, `publish-new-change` and `close-in-one-pr`). It reaches
  canonical text when those changes are archived, and a later change rewords it.
- The project's own name, OpenIntend.

## Ethical Considerations

Readers and agents who rely on a term can be misled by a rename that reaches only some
places, or by history rewritten to match. Keeping history byte for byte and saying in
the README what the old name meant protects anyone who audits earlier decisions. Nobody
loses access to anything: only words change.
