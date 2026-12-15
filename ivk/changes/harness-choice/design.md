# Design: harness-choice

## Approach

A project names its harnesses in `ivk/config.yaml`:

```yaml
harnesses:
  - claude-code
  - codex
```

Two sets of adapters exist from now on, and every caller uses exactly one of them:

| Set | What uses it | Why |
|---|---|---|
| **Shipped** (`adapters()`, every adapter the package ships) | the protection: `hookConfigFiles()`, `hookConfigDirs()`, `weakened()`, the tool-call rules, the guard (E, M, the hook files of `move.ts`) | "Harness files that exist in a project stay protected whether or not their harness is still chosen" |
| **Chosen** (`chosenAdapters(root)`) | what acts and reports: `hooks install`, `hooks status`, `skills install`, `skills status`, the notes of `init`, the hook warnings of `validate` | "Only chosen harnesses are acted on" |

So the change narrows what acts; it widens nothing and loosens no protection.

## The key: `harnesses`

- A list of adapter names (the folder names under `adapters/`). Read by the commands above.
- **Absent, `null` or `[]` means no choice**: the chosen set is every shipped adapter that
  says it is chosen by default. The intent's "names no harness" covers an empty list too.
- **The default comes from the adapters**: an adapter may export `byDefault = true`.
  `adapters/claude-code/index.mjs` does; the three later adapters do not. No name of a
  harness is written under `src/` (constraint "Nothing under src/ names a harness").
- **Strict reader** `harnessesOf(config, shipped)` in `src/hooks/harness.ts` (a `ConfigKey`
  check in `CONFIG_KEYS`): a value that is not a list of non-empty strings, or a name no
  shipped adapter has, throws the `UsageError` the commands give. `validate` reports it as
  `config-invalid-value` on the key's line (the existing mechanism), with the shipped names
  in the message. `hooks install`, `hooks status`, `skills install` and `skills status` exit
  `2` with it: they never act on a choice they cannot read.
- **Lenient reader** `chosenNames(config)`: the names as written (strings only), without
  checking them against the package. Used where refusing would be wrong: the tool-call rule,
  the guard, the hook warnings of `validate` (which already reports the bad value once) and
  the notes of `init`. A name a later version ships, or a misspelt one, still counts as a
  harness the project chose.
- A name is compared exactly (adapter folder names are lower case); duplicates count once.

## What acts on the chosen set

- `installHooks` loops over the chosen adapters. **A file two of them share** is merged, not
  overwritten: each adapter's `install` receives the texts as the adapters before it left them,
  and each file is written once at the end. Each adapter's hooks keep their own lines.
- `hookStates` (and so `hooks status` and `validate`'s hook warnings) lists the hooks of the
  chosen adapters, then the CI workflow and the pre-push hook, as now.
- **`hooks status` with a choice** adds one line after the table:
  `Harnesses chosen in ivk/config.yaml: claude-code, codex. An agent of any other harness is checked only by the pre-push hook and the CI guard.`
  and `--json` gets `"harnesses": ["claude-code", "codex"]`. Without a choice nothing is added:
  the outcome "No choice means what a project has today" asks for the same output. The ids of
  the default's hooks (`claude-code pre-tool-use`) already name its harness.
- `skillStates` / `installSkills` cover the chosen adapters with a `skillFile`. **Reports are
  grouped by path**: one report per file, its id naming every chosen harness that reads it in
  the order chosen (`codex, pi ivk-spec`). Two adapters that give different text for the same
  path are a fault of the package: both commands exit `2` naming the path and the two adapters,
  and nothing is written.
- `init`'s instruction-file notes come from the `init.json` of the chosen adapters only. The
  names are read leniently from the project's `config.yaml` if it is there; otherwise, and with
  no choice, the default names. (`init` keeps its `adaptersDir` test seam; the default names
  always come from the shipped adapters.)

## Dropping a harness is never quiet

"Dropped" means: a name in the chosen set before (resolved, so no choice counts as the default
names) that is not in the chosen set after. Adding one is never a finding.

- **Tool-call rule** (`src/hooks/rules.ts`): `ivk/config.yaml` (under either folder name) is a
  file the rules judge by the text it leaves (`needsText`). `checkWrite` refuses an edit whose
  text drops a harness (removing the file leaves no choice, so it drops every name beyond the
  default), and fails closed: an edit whose text cannot be told, or that leaves YAML that does
  not parse, is refused, since the chosen set after it cannot be read.
  Shell commands: the writers the rules already know (redirect, `rm`, `mv`, `cp` target,
  `sed -i`, `git checkout`/`restore`/`rm`/`mv`, …) naming `ivk/config.yaml` are refused, since what
  they leave cannot be told; the message says to make the edit as a file edit, which is checked.
  `ivk` commands (`init`) pass, as today.
- **Guard**: a new finding, after E: `ivk/config.yaml: the harness "codex" was dropped from
  harnesses`. Compared base→head, and tip→head when the pull request changed the choice (the
  same rule as the risk policy, so being behind is no finding). A head `config.yaml` that does
  not parse while the base's does is reported the same way.
  **My call:** it is an owner finding (`byOwner`), which the label `owner-step` turns into a
  notice, as for shrinking a zone: choosing harnesses is the owner's setting, and a removed
  hook has no owner route either. The intent's "as both do for a removed hook" is met for
  agents: both refuse or fail; only the owner's label waives it.
- Unchosen harness files keep every protection they have, because protection keeps using the
  shipped set.

## Install never deletes

`hooks install` and `skills install` never touch the files of an unchosen adapter. (The one
existing removal, a skill under its earlier name, stays and is a chosen adapter's own file.)

## Interfaces for the adapter changes (#460–#462)

In `HarnessAdapter` (`src/hooks/harness.ts`):

- `byDefault?: boolean`: new, optional. Leave it out in `codex`, `opencode`, `pi`.
- `install(files, opts)`: unchanged in shape; `files` now holds what earlier chosen adapters
  wrote. An adapter that shares a file must merge into the text it is given.
- `skillFile(skill, mark)`: unchanged. Adapters that write the same path must produce the same
  bytes (`.agents/skills/ivk-spec/SKILL.md` for the three): a shared module such as
  `adapters/agents-skill.mjs` (a file, so `adapters()` does not load it as an adapter) is the
  simple way.
- New exports in `src/hooks/harness.ts`: `chosenAdapters(root)`, `harnessesOf(config, shipped)`,
  `chosenNames(config)`, `defaultNames(shipped)`. Pure helpers take the adapter list as an
  argument, which is how the tests use fake adapters without a folder on disk.

opencode's note (it also reads `.claude/skills`, so Claude Code plus opencode offers the skill
twice) is left to `opencode-adapter`; nothing here prevents it.

## Files

| File | Change |
|---|---|
| `src/hooks/harness.ts` | `byDefault`, the readers, `chosenAdapters` |
| `src/project.ts` | `harnesses` in `CONFIG_KEYS` |
| `src/hooks/installed.ts` | install and states over the chosen set; shared files chained |
| `src/skills.ts` | chosen set; grouping by path; conflicting text refused |
| `src/commands/hooks.ts`, `src/commands/skills.ts` | the harness line, `--json` field |
| `src/commands/init.ts` | notes of chosen adapters |
| `src/commands/validate.ts` | hook warnings of chosen adapters |
| `src/hooks/rules.ts` | the config.yaml rule |
| `src/guard/guard.ts` | the dropped-harness finding |
| `adapters/claude-code/index.mjs` | `export const byDefault = true` |
| `docs/hooks.md`, `docs/commands/{hooks,skills,init,validate}.md`, `docs/file-formats.md`, `README.md` | the choice, its default and what it does not cover |

## Out of scope

The three adapters; finding harnesses on a machine; settings outside the project; an option
that names a harness (the intent's *My call*: `config.yaml` is the only place).
