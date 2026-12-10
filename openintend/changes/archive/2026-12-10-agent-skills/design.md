# Design: agent-skills

## Approach

**Why the spec skill first.** The `AGENTS.md` block already holds the whole loop
contract, so a loop skill would repeat what the agent has read. The spec guidance is
only named there, so it is the one step where a skill adds something to the block, and
the eval arm writes a spec in every run, so it can be measured.

**The skill, without a harness.** A new `src/skills.ts` holds
`SPEC_SKILL: { name, description, body }`: name `openintend-spec`; a description that
says when to take it up (before writing or changing a spec under
`openintend/changes/<id>/specs/`); and a body of a few lines: check the gate, run
`openintend instructions spec`, follow what it prints, run `openintend validate`. It
also holds `installSkills(root, { dryRun })` and `skillStates(root)`, which loop over
`adapters()`. Both commands need a project (`requireProjectRoot`).

**The harness part.** `HarnessAdapter` (`src/hooks/harness.ts`) gains one optional
member, and `adapters/claude-code/index.mjs` implements it:

```ts
/** Where this harness reads a skill, and the skill in its format. `mark` is in the text. */
skillFile?(skill: Skill, mark: string): { path: string; text: string };
```

For Claude Code the path is `.claude/skills/openintend-spec/SKILL.md`: YAML frontmatter
with `name` and `description` (the frontmatter must start on line 1), then the marker as
an HTML comment, then the body. No shell injection (a `!` followed by a command in
backticks): it makes the whole skill fail when the command does, for instance when
`openintend` is not on the `PATH`.

**States.** Compare the file with the text this version writes, after CRLF is read as
LF: equal is `current`; different with the marker is `out of date`; no file is
`missing`; no marker is `not OpenIntend's`. A path that is not a readable file is
`Cannot read <path>: <reason>`, exit `2`.

| Command | Exit |
|---|---|
| `skills install [--dry-run]` | `0`; `2` when a file was left alone |
| `skills status` | `0` all current; `1` otherwise |

Both exit `2` outside a project.

**Evals.** A setting `spec-skill` in `evals/src/settings.ts`:

- Its only difference is the skill, so `Setting.instruction` becomes optional and this
  setting has none. `workspace` runs `openintend skills install` through the workspace's
  shim and marks the workspace as one with skills.
- The shim runs the copy of the tool that `prepareTools()` (`evals/src/tools.ts`) makes,
  which has no `adapters/` today: `skills install` would find no adapter there, write
  nothing and exit `0`. So `prepareTools()` also copies `adapters/`, for every arm (the
  copy is outside the workspace, so the arm without the skill sees the same files).
- `workspace` fails when `.claude/skills/openintend-spec/SKILL.md` is missing after the
  install, so no run goes ahead without the skill and reads as "not taken up". It looks
  for the file: `skills status` exits `0` when there is no adapter to report on. A test
  prepares a workspace with the setting and finds the file.
- `adapters` joins `RUNNER_PATHS` in `evals/src/run.ts`, since the skill's path and format
  come from there: `checkClean` then refuses uncommitted adapter changes, and the
  manifest's runner commit names them.
- `evals/src/adapters/claude-code.ts` passes `--disable-slash-commands` today, which
  turns skills off. For a marked workspace only, it leaves that flag out and allows the
  Skill tool. Re-read the harness's documentation for the flags and update the file's
  header comment, as it asks. Built-in skills then load too: record what the run's
  `system/init` event lists, and turn off what can be turned off.
- A Skill tool use naming `openintend-spec` is counted in the run's record. A run with
  none gets a flag and stays in the comparison: a skill that is not taken up is part of
  how well it works. The report counts such runs.
- One entry in `COMPARISONS`, `spec-skill` against the main-grid runs, with false done,
  rounds and tokens; hypotheses in `evals/README.md`; a "not measured yet" entry in
  `evals/CHANGES.md`.

The arm's own prompt already names `openintend instructions spec`, more visibly than the
real block does, so the comparison may understate what a skill gives in an adopting
project. `evals/README.md` says so.

**Documentation.** `docs/commands/skills.md` (new), the index in `docs/README.md`,
`docs/commands.md`, the command table in `README.md`, and `docs/not-built-yet.md`.

## Files

| Path | Zone |
|---|---|
| `src/skills.ts`, `src/commands/skills.ts` (new), `src/cli.ts` | |
| `src/hooks/harness.ts`, `adapters/claude-code/index.mjs` | `force_high` |
| `evals/src/{settings,tools,types,run,report,stats,workspace}.ts`, `evals/src/adapters/{claude-code,fake}.ts`, `evals/README.md`, `evals/CHANGES.md` | |
| `tests/skills.test.ts` (new), `tests/evals/` | |
| The documentation listed above | |

The risk is `high` because of the two zone files. High risk asks for an acceptance only
when a verify row is unchecked, so every constraint gets a command as its check; "no new
runtime dependency" is checked by comparing `package.json`'s `dependencies`.

## Order with other changes

- `project-init` and `process-hooks`, which the issue depends on, are archived.
- `project-guidance` is built on `main` and not archived yet. The skill uses only its
  behaviour, so nothing waits for that archive.
- `docs-split` is built; its archive is PR #364. New documentation goes under `docs/`.
- `product-name` (approved, not built) sweeps `openintend <command>` to
  `ivk <command>`; whichever is second updates the skill's text. It must also decide on
  the name `openintend-spec`: a new name leaves the old file behind in projects that
  installed it, so keeping the name is simplest.
- `intent-driven-naming`: the skill and its page say "intent" and not the method's name,
  so neither waits for the other.
- `library-and-schemas` (PR #365) wants a schema per command with `--json`.
  `skills status` has no `--json`, so it adds none.
- `scenario-discovery` has not been measured and concerns the same spec text. The
  `spec-skill` comparison runs both sides at one commit, so neither result depends on
  the other.

## Out of scope

As the intent lists.
