# product-name

## Intent

The product is called OpenIntend, and the name does not say what it does. What the
tool adds to intent-driven development is verification: an intent a person approved,
gates that hold until it is approved, checks that `verify` runs against a spec, and a
record of what was decided. The owner has renamed the product to Intent Verification
Kit, with the command `ivk`, and has moved the repository to
github.com/jasperdk/intent-verification-kit, with a website at intentverification.dev.

After this change a person or an agent who reads the README, the help, the CLI's
messages, the instructions an agent is given, or the hooks a project installs meets
one name for the product and one command. A project set up with OpenIntend keeps
working without a migration step: its folder, its approvals, its ledger, its installed
hooks and the commands in its scripts still work. The record of what was decided under
the old name stays as it was written.

## Domain Context

- **Product name:** what the tool is called in prose: "Intent Verification Kit",
  "OpenIntend" until this change.
- **Command:** the name a person or a script types to run the CLI: `ivk`, `openintend`
  until this change.
- **Alias:** a second name for the same command that runs the same program with the
  same arguments, options, output and exit codes.
- **Package name:** the `name` in `package.json`, which a registry and `npx` use.
- **Project folder:** the `openintend/` folder at the root of every project, with
  `config.yaml`, the ledger, canonical intents and changes.
- **Identifier:** a name that something else points to by its exact text: a file
  path, a folder, a marker the tool looks for in a file it wrote, an environment
  variable, a capability ID, a change ID, an eval arm, or a string that goes into a
  hash.
- **Installed hooks and blocks:** what `hooks install`, `init` and `skills install`
  write into a project: the Claude Code settings entries, the CI guard workflow, the
  pre-push hook, the instructions block in `AGENTS.md` and the skill file, each
  recognised by the tool by its text.
- **Owner-only commands:** `approve`, `accept` (and `review`), `verdict`,
  `fidelity --review` and `override`, which the hooks and the guard refuse to an agent.
- **Current text:** what people and agents read to use the tool today: `README.md`,
  the documentation under `docs/` other than `docs/superpowers/`, `CLAUDE.md`, `AGENTS.md`, `package.json`, the CLI's output and help, the
  `instructions` topics and templates, the text `init`, `hooks install` and
  `skills install` write, the JSON Schemas in `schemas/`, the evals' documentation and
  prompts, `examples/`, and comments and names in `src/`, `adapters/` and `scripts/`.
- **History:** what records an earlier decision or state: `openintend/ledger.jsonl`,
  everything under `openintend/changes/archive/`, the approved files of other open
  changes, and the dated documents under `docs/superpowers/`, `research_notes/`,
  `reports/` and `evals/results/`.
- **Canonical text:** the canonical intents and specs under `openintend/intents/`,
  changed only by `openintend archive`. Where it names a command as
  `openintend <command>`, it means that command under either name.

## Outcomes

### Outcome: Current text names the product Intent Verification Kit
In current text the product is "Intent Verification Kit", written that way, in title
case. Prose does not abbreviate it; the command `ivk` is written as code. The word
"OpenIntend" no longer appears in current text, except in the one README sentence that
gives the earlier name (see the next outcome), inside an identifier, and in the
pattern of the check that looks for it. The README's title is the new name.
*My call:* no "IVK" in prose, so the abbreviation is only ever the command.

### Outcome: The README says what the product was called
`README.md` says once, near the top, that Intent Verification Kit was called
OpenIntend before this change, that `openintend` still works as an alias of `ivk`, and
that the project folder is still `openintend/`. A reader who meets the old name in the
archive, the ledger, a dated document or an older project can therefore tell what it
means.

### Outcome: The command is ivk, and openintend still works
The installed package provides the command `ivk`. The command `openintend` runs the
same program: every command, option, output line and exit code is the same under
either name. Current text, the help and every message that names a command name it
as `ivk` (for example `Run "ivk hooks install"`), whichever name started the program.
`node bin/ivk.js` runs the CLI from a clone, and `node bin/openintend.js` still does.
*Owner decision (2026-12-08):* `ivk` is the documented command and `openintend` stays
an alias of the same binary.
*My call:* the alias has no end date. Removing it is a later change that the owner
approves, announced in the README at least one release before.
*My call:* the alias prints no deprecation notice, so scripts and tests that read its
output see no difference.

### Outcome: The package is named ivk
The `name` in `package.json` is `ivk`, and its `repository`, `bugs` and `homepage`
point to the new repository. `homepage` is intentverification.dev once that site
serves a page, and the repository until then. The README's install instructions use
the new repository URL.
*Owner decision (2026-12-08):* the package is `ivk`, or `intent-verification-kit` if
`ivk` is taken. `ivk` is free on npm today (checked 2026-12-08); if it is taken when the
package is first published, the name is `intent-verification-kit`, with the command
unchanged.

### Outcome: Environment variables have the new prefix, and the old names still work
`IVK_CHANGE` and `IVK_TEST_RESULTS` do what `OPENINTEND_CHANGE` and
`OPENINTEND_TEST_RESULTS` do today. The old names are still read. When both the new
and the old name are set, the new one is used. A replay gives a project's
`replay_setup` command the starting checkout in `IVK_CHECKOUT`, and still in
`OPENINTEND_CHECKOUT`, so a command written with the old name works unchanged. Current
text names the new ones, and this repository's CI sets `IVK_TEST_RESULTS`.
*Owner decision (2026-12-08):* the `IVK_` prefix, with `OPENINTEND_TEST_RESULTS` and
`OPENINTEND_CHANGE` still read.
*My call:* the new name wins when both are set.
*My call:* `OPENINTEND_CHECKOUT`, which came after that decision, follows the same rule.

### Outcome: Hooks and blocks written by OpenIntend are still the tool's own
`hooks install`, `hooks status`, `skills install`, `skills status`, `validate`, `init`
and the guard recognise every hook, every instructions block and every skill file that
an earlier version wrote, by the same markers and file paths they recognise today. New
text they write names the product and the command by the new names. An installed hook,
block or skill file whose text is from before this change counts as out of date, and
`ivk hooks install`, `ivk init` or `ivk skills install` updates it in place, as they
update any that is out of date today. Nothing is reported as
missing, refused as not the tool's own, or written twice.
*My call:* old text counts as out of date rather than current, so `hooks status`
tells a project once that its hooks predate the rename, and one run of
`ivk hooks install` brings them current.

### Outcome: A check keeps the old name out of current text
A check fails when the product name "OpenIntend" appears in current text outside the
README sentence that gives the earlier name and the check's own pattern, and when
current text other than that sentence names the command as `openintend <command>`.
The identifiers above, the old environment variable names where they are read, and
the alias where it is defined or tested are not the product name. It names the file and the line. Tests, canonical
text and history are outside what it looks at: tests run the alias on purpose, and
archiving another change whose approved text still says OpenIntend does not make it
fail.

## Constraints

### Constraint: Every process rule holds under every name
The tool-call hook and the guard refuse an owner-only command run as `ivk`, `ivk.js`,
`bin/ivk.js`, through `npx ivk` or the package name, exactly as they refuse it run as
`openintend`, `openintend.js`, `bin/openintend.js` or `dist/cli.js` today, and with the
same exit code. No name, path or runner of the CLI lets an agent record an approval,
an acceptance, a review or a verdict, or override an approved file.

### Constraint: The project folder and the other identifiers keep their exact text
The project folder stays `openintend/`, in this repository and in every project, and
the CLI reads no other folder. The markers `<!-- openintend:begin` and
`<!-- openintend:end -->`, the CI guard workflow's path
`.github/workflows/openintend-guard.yml`, the skill's name `openintend-spec`, the
capability ID `openintend`, the eval arm `openintend`, every change ID and every ledger
field keep their exact text. Where
current text names one of them, it names it as it is.
*Owner decision (2026-12-08):* the folder is not renamed and there is no migration.
Renaming it would change every path in every ledger line, approval and guard rule, and give every
project a migration step, for a name that users meet only as a folder.
*My call:* lowercase `openintend` stays the namespace of what the tool keeps in a
project (the folder, the markers, the workflow file name, the skill's name); the product
name and the command are what change.

### Constraint: Every approval still holds
What the build of this change alters (code, current text, the names the CLI answers
to, and every input to a digest other than canonical text) closes no gate. After the
build, `gate <change> intent` (or `tasks`) gives the same answer as before for every
open change in this repository and in a project set up before the change, and every
recorded approval, acceptance and review digest still matches its files. No string the
code puts into a digest changes.

The one exception is the archive of this change. An approval of a delta is bound to the
canonical text of the outcomes and constraints that delta names, so archiving this
change closes, with "canonical changed", the intent gate of an approved open change
whose delta names one of the outcomes or constraints reworded here. No change that is
open when this intent is approved does.

### Constraint: History stays as it was written
No byte of `openintend/ledger.jsonl`, of anything under `openintend/changes/archive/`,
of the approved files of another open change, or of the dated documents under
`docs/superpowers/`, `research_notes/`, `reports/` and `evals/results/` changes. Links
in the documentation to CI runs of the repository before it moved keep their URLs: those
runs exist only there.

### Constraint: Behaviour does not change
Apart from the names above, no command, option, exit code, file format, gate, record
or refusal changes. A message changes only where it names the product or the command.

### Constraint: Every renamed check still selects a test
When a test title is renamed, every canonical `CHECK:` line whose `-t` pattern
selected that test still selects it, and a check whose pattern names the old text is
updated in the same change through a spec delta. No check selects nothing.

## Out of Scope

- Publishing the package, which is the owner's step. The repository has already moved to
  github.com/jasperdk/intent-verification-kit; this change only points the README and
  `package.json` there.
- The website at intentverification.dev (planned in another session).
- The method's name, "intent-driven development", and the workflow's name, which the
  change `intent-driven-naming` settles. *Owner decision (2026-12-08):* the product name is
  this separate change, not part of `intent-driven-naming`.
- The five capabilities that the change `convert-own-intents` rewrote
  (`change-authoring`, `governed-workflow`, `intent-first-workflow`, `intent-format`,
  `openintend`). Their text names neither the product nor the command, apart from a
  note in `openintend` that quotes the spelling rule it retires.
- The canonical intents of `evals`, `project-config` and `public-interfaces`, which say
  OpenIntend in one element each. They have no Ethical Considerations, which a merged
  intent at risk `high` needs, and a rename should not write them. *My call:* leave each
  for the next change to it.
- The canonical `invariant-tests`, which says OpenIntend in four places. It holds a
  constraint from the change that created it ("Tests only") that no check can show, so a
  change that touches it asks the owner for an acceptance because of that constraint
  alone. *My call:* leave it for a change that retires the constraint.
- Canonical text that names the command as `openintend <command>` and not the product.
  It stays true through the alias, and a later change that touches it rewords it.
  *My call:* an intent delta is written only for a capability whose intent names the
  product (23, the four above aside), and restates only the elements, outcomes and
  constraints that name it, with "OpenIntend" replaced by "Intent Verification Kit" and
  `openintend <command>` by `ivk <command>`, so that no restated text mixes the old and
  the new command. Text that names the command alone is not touched, so the deltas stay
  few and reword nothing another open change rewords.
- Approved text of other open changes that says OpenIntend. It reaches canonical text
  when those changes are archived, and a later change rewords it.
- A project folder under a new name, and a `migrate` command.

## Ethical Considerations

A rename that reaches only some places, or one that rewrites history to match, can
mislead whoever audits an earlier decision. Keeping history byte for byte and saying in
the README what the product was called protects them. A project that adopted the tool
under its old name must not lose a working hook, an approval or a refusal through the
rename: a hook that stops recognising itself, or an owner-only command that the hooks
no longer recognise under its new name, would quietly weaken the rules agents work
under. Nobody loses access to anything.
