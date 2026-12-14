# naming

## Intent

Intent Verification Kit is a tool for intent-driven development, but the repository calls the
method and its workflow by several names: "Intent-Driven Development",
"intent-driven development", "IDD", and, for the workflow of changes with `flow: 2`,
"intent-first". A reader, person or agent, meets two names for one thing and has to
guess whether they differ. Intent Verification Kit also borrows terms from the published
Intent-Driven Development framework without saying which ones it uses as the framework
does, which it renames, and which it does not build. After this change the practice
has one name, written one way, the workflow is named after it, and the README maps
the framework's terms to Intent Verification Kit's. The text people and agents read today says so.
The record of what was decided earlier stays exactly as it was written.

## Domain Context

- **The practice:** intent-driven development, what Intent Verification Kit supports: a person
  approves a short intent and an agent builds against it.
- **The framework:** Intent-Driven Development (IDD) as published at
  intentdrivendevelopment.org, where Intent Verification Kit's ideas come from. Its glossary is
  small and fixed: Intent Specification and its six elements (Intent, Domain Context,
  Success Criteria, Validation, Constraints, Ethical Considerations), Intent Shaping,
  Risk Dials, Human Gates, Autonomy Boundary, Human Layer and AI Layer, Intent
  Fidelity, Maturity Model, Intent Hierarchy and Intent Promotion.
- **The workflow:** what a change with `flow: 2` in `change.yaml` goes through:
  approve the intent, derive the spec, verify, archive. Called "intent-first" until
  this change.
- **Intent-driven change:** a change with `flow: 2`. Called an "intent-first change"
  until this change.
- **The earlier workflow:** changes without `flow: 2`; its name does not change.
- **Current text:** what people and agents read to use Intent Verification Kit today: `README.md`,
  the pages under `docs/` other than `docs/superpowers/`, `CLAUDE.md`, `AGENTS.md`, the `description` in `package.json` (the first text npm
  shows), the CLI's output and help, the `instructions` topics and templates, the
  evals' documentation, comments and names in `src/`, and the titles of tests.
- **History:** what records an earlier decision or state: `openintend/ledger.jsonl`,
  everything under `openintend/changes/archive/`, the approved files of other open
  changes, the dated documents under `docs/superpowers/`, `research_notes/`,
  `reports/` and the eval transcripts under `evals/results/`.
- **Identifier:** a name that something else points to by its exact text: a change
  ID, a capability ID, a file path, or a string that goes into a hash.
- **Canonical text:** the canonical intents and specs under `openintend/intents/`,
  changed only by `ivk archive`.

## Outcomes

### Outcome: The practice has one name, written one way
In current text the practice is called intent-driven development, lowercase and
hyphenated, as "test-driven development" is written. At the start of a sentence and
in a heading it is "Intent-driven development" (headings are in sentence case). Where
current text names the framework it comes from, it writes "Intent-Driven Development",
as the framework does, and links it to intentdrivendevelopment.org. The abbreviation
"IDD" appears only in the README and the pages under `docs/`, after the name is spelled
out there, and in the label "IDD's thresholds" that the change `verdict-evidence` adds
to the ledger output. It never appears elsewhere in CLI output, or in help, templates,
`instructions` text or a file name.
*My call:* lowercase for the practice and capitals only for the framework's own name,
as the research report (openintend-97) recommends, so that Intent Verification Kit neither claims
the framework's name for itself nor changes how the framework writes it.
*My call:* "IDD" only in the README and `docs/`, because at least four unrelated things
are called IDD and a reader of CLI output cannot look the abbreviation up. The owner
widened "the README" to "the README and `docs/`", since the README's detail moves to
`docs/`, and allowed the one label "IDD's thresholds" in ledger output, where it names
the framework's thresholds next to the ones Intent Verification Kit does not adopt.

### Outcome: The workflow is named after the method
In current text the workflow of changes with `flow: 2` is "the intent-driven
workflow", a change with `flow: 2` is "an intent-driven change", and the intent and
spec format of such a change is "the intent-driven format". The words "intent-first",
"Intent-first" and "IntentFirst" no longer appear in current text, except inside an
identifier, in the one README sentence that gives the earlier name (see the next
outcome), and in the pattern of the check that looks for them. The CLI's messages and
help say "intent-driven" where they said "intent-first", for example `"<id>" is not an
intent-driven change`. Nothing else in those messages, and no exit code, changes.
*My call:* "intent-driven workflow" and "intent-driven change", so that the workflow
and the method share one word.

### Outcome: The README says what the earlier name was
`README.md` says once, where it introduces the intent-driven workflow, that the
workflow was called "intent-first" before this change and that the archive, the
ledger and dated documents still use that name. A reader who meets "intent-first" in
history can therefore tell what it means. The README's headings, links and anchors
use the new name. A link into a dated document keeps the document's file name.

### Outcome: The README says which IDD it means
Next to the terminology table, `README.md` says that "IDD" and "intent-driven
development" also name things unrelated to the framework Intent Verification Kit follows, and names
at least five: intent-driven.dev, intent-driven-development.com and its `intent-cli`,
the CircleCI article on intent-driven development, the Medium article "5 IDD architect
decisions", and ArcBlock/idd, a Claude Code plugin that writes "Intent Driven
Development" without a hyphen. It says that Intent Verification Kit follows only the framework at
intentdrivendevelopment.org and takes no terms from the others. A reader who knows one
of them can therefore tell that Intent Verification Kit is not it.
*My call:* list them in the README once, rather than nowhere, because the
abbreviation's ambiguity is the reason "IDD" is kept out of everything but the README,
`docs/` and the one label in ledger output.

### Outcome: Canonical text uses the new name where a delta can reach it
The canonical intents and specs of capabilities in the intent-driven format use the
new name after this change is archived, through the deltas of this change: the
intents of `decision-prompts`, `decision-words`, `guided-intent`, `invariant-tests`,
`loops`, `spec-serves` and `task-planning`, and their specs where the specs use the
old name. "The intent first" in ordinary English, as in "edit the budget or the intent
first", is not the old name and stays.

### Outcome: A check keeps the old name from coming back
A check fails when "intent-first" (in any capitalisation) appears in current text
outside an identifier, the one README sentence that gives the earlier name, and the
check's own pattern, or when "IDD" appears in current text other than the README, the pages under `docs/`
and the exact string "IDD's thresholds" in the code and the tests (the code that
prints the ledger output and the tests of that output). It
allows exactly one such sentence in the README, so a second mention of the old name
there fails. It names the file and the line. Canonical text and history are outside
what it looks at, so archiving another change whose approved text still uses the old
name does not make it fail.

### Outcome: The README maps the framework's terms to Intent Verification Kit's
`README.md` has a short terminology section with a table. Each row names a term of
the framework and says what Intent Verification Kit calls it and how it differs, or that
Intent Verification Kit does not build it. Intent, Domain Context, Constraints and Ethical
Considerations are the same headings. Success Criteria and Validation become the
intent's Outcomes and the spec's criteria, scenarios and `CHECK:` lines, and are used
only by the old format. Out of Scope is Intent Verification Kit's own. The Intent Specification is
split: the person's intent file and the agent's spec. A Human Gate is a gate. The
Autonomy Boundary is the steps only the owner may take. A Risk Dial is not a risk
class, and Red, Amber and Green are not built. Intent Fidelity is not a percentage
here: it is the fidelity report and the owner's verdict. Intent Hierarchy, Intent
Promotion, the Maturity Model and the Human and AI Layers are not built, and the table
says so. A reader who knows the framework can then tell, for each term, what to expect
from Intent Verification Kit.
*My call:* a table in the README only. The intent and spec formats, their headings and
every file name stay as they are, as the research report recommends.
*My call:* "intent evolution" is left out of the table. It fits deltas, `--corrects`
and verdicts, but nothing needs it.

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

### Constraint: No term claims what the tool does not do
Current text uses no term of the framework for something Intent Verification Kit does not build.
Risk Dials, Red, Amber and Green, Intent Hierarchy, Intent Promotion, the Maturity
Model and the Human and AI Layers appear only as the framework's concepts, in the
terminology section. Neither `intent.md` nor the spec is called an Intent
Specification. No output prints an "Intent Fidelity" score. A row of the terminology
table describes only behaviour that is on the default branch when this change is
built. A term that will apply to work not yet built, such as zones that force `high`
risk, is added to the table by the change that builds that work. Current text also
takes no term from the unrelated IDDs with a different meaning there: "intent review",
"locked", "reviewed" and "draft" as approval levels, "intent sync" and "critique".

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
- The project's own name, Intent Verification Kit.
- Any change to the intent or spec format, their headings, or a file name, to match
  the framework's terms.

## Ethical Considerations

Readers and agents who rely on a term can be misled by a rename that reaches only some
places, or by history rewritten to match. Keeping history byte for byte and saying in
the README what the old name meant protects anyone who audits earlier decisions. Nobody
loses access to anything: only words change.
