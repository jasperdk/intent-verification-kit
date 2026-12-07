# Design: project-init

## Approach

One new command, `openintend init [--risk <class>] [--dry-run] [--json]`, in
`src/commands/init.ts`. It first builds a plan (every file it would create or change,
and the notes it would print), reading only. A problem found while planning (a file it
cannot read, damaged markers, a bad `--risk`) stops it with exit `2` before anything is
written. Without `--dry-run` it then carries the plan out. So a run either writes the
whole plan or nothing.

## Modules and files

- `src/process-rules.ts` (new): the single source of what an agent is told. It holds
  the four numbered process rules, the owner's commands (`approve`, `accept`,
  `verdict`, `fidelity --review`), the agent's commands with one line each, and
  `instructionsBlock()`, which renders the block. The block embeds the rules of
  `instructionsFor('loop')` and the artefact list `ARTEFACTS` from `src/templates.ts`,
  so it and `openintend instructions` cannot drift apart.
- `src/commands/init.ts` (new): `planInit`, `runInit`.
- `src/cli.ts`: registers `init`. It passes `hooksCommand` when the program has a
  `hooks` command (from `process-hooks`), so `init` names the hook installer only once
  the CLI has one.
- `adapters/claude-code/init.json` (new) and `package.json` `files`: the harness's
  instructions file and the note for it, shipped outside `src/`.
- `README.md`: Install, the command entry, the command table, "Not built yet".

Nothing else changes; no existing command's options, output or exit codes.

## Decisions

- **Where.** The project is created in the current folder. When a folder above it is
  already a project, `init` refuses with exit `1` and names that folder (the intent's
  *My call*). When the current folder is the project, `init` runs in its safe re-run
  mode.
- **Project files.** `openintend/config.yaml` (`version: 1` and
  `default_risk: <risk>`), an empty `openintend/ledger.jsonl`, and the folders
  `openintend/intents/` and `openintend/changes/`. An existing file is never
  overwritten. With `--risk` on a project whose `config.yaml` exists, the file is kept
  and a note says `--risk` was not applied.
- **The block.** Between `<!-- openintend:begin ... -->` and `<!-- openintend:end -->`
  lines in `AGENTS.md`. `AGENTS.md` missing: created with the block. Present without
  markers: the block is appended after a blank line. Present with both markers: the
  text between them is replaced when it differs from this version's block, else the
  file is left alone. One marker without the other, a marker twice, or the end marker
  before the begin marker: damaged, reported, exit `2`.
- **Exit codes.** `0` done (or nothing to do); `1` inside another project's subfolder;
  `2` bad `--risk`, a file it cannot read, damaged markers, or an existing
  `openintend/config.yaml` that is not a file.
- **Notes.** When `CLAUDE.md` exists and does not contain `AGENTS.md`, `init` prints
  the line `@AGENTS.md` (Claude Code's import) and does not edit `CLAUDE.md`. That text
  lives outside `src/` (the loops constraint "No harness code in the product"), as
  `adapters/claude-code/init.json`: `{ "file", "note", "line" }`. `init` reads the
  `init.json` of every folder under the package's `adapters/` (shipped through
  `package.json` `files`); one it cannot parse is exit `2`. The owner decided this in
  conversation when the first build was blocked on the constraint. When no
  line of `.gitattributes` gives `openintend/**` (or `*`) `eol=lf`, it prints
  `openintend/** text eol=lf` and why: approvals are hashes of file bytes.
- **Output.** One line per file (`Created ...`, `Updated AGENTS.md: ...`, or with
  `--dry-run` `Would create ...`, `Would update ...`), or `Nothing to do: ...`. Then the
  notes, then, after writing, `Next:` with `openintend new <id>` and the hook
  installer (or, when the CLI has none, a line saying hooks are not in this version).
  `--json`: `{ root, dryRun, files: [{ path, action: "create" | "update" }], notes,
  next }`; `next` is empty on a dry run.

## Where it meets process-hooks

`process-hooks` refuses with messages that cite "Rule N" of the project's rules file.
The block keeps CLAUDE.md's numbering (1 owner steps, 2 approved files, 3 the gate,
4 hand edits), so a refusal's rule number points at the same rule in `AGENTS.md`.
`init` does not install hooks; it names `openintend hooks install` only when the CLI
registers a `hooks` command. A test runs this repository's hook against every owner
command the block names (refused) and every agent command it names (allowed).

## Out of scope

Hook installation, `.gitattributes` and `CLAUDE.md` edits, other instruction files,
project-specific block text.
