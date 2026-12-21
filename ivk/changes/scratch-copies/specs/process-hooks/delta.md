# Spec delta: process-hooks

## ADDED Criteria

### Criterion: Only a shell write to a hook file inside the temporary folder passes
Serves: A shell write to a hook file inside the temporary folder passes, Nothing else that main refuses passes
The shared shell rule SHALL let a writer it knows through when every place that is a hook file is given by an absolute path inside the temporary folder the hook's own process reports, real path resolved, and is not the same file, by its identity or that of its nearest existing folder, as one of the project's hook files; a place whose identity cannot be told SHALL count as the same. Every other write SHALL be refused with today's reason and an added line. The Claude Code (`Bash` and `PowerShell`), Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: Writes inside the temporary folder
- GIVEN a project and a fresh clone of it in the system temporary folder
- WHEN an agent's shell command checks out an older archive script, overwrites the CI guard workflow, edits in place, copies within the temporary folder, moves within it and removes the clone's `.claude/settings.json`, and writes its pre-push hook, each by its absolute path, in each harness and each shell tool
- THEN each passes
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"`

#### Scenario: Writes outside it keep today's refusal
- GIVEN a project, a clone outside the temporary folder, and a clone inside it
- WHEN an agent's shell command writes a hook file of the first by its absolute path, of the second by a relative path, or through `~`, `$HOME`, a variable or a pattern, or names another folder as its temporary folder
- THEN each is refused with today's reason and the added line
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"`
- BASELINE: the default branch refuses every one of these; this scenario keeps the exception to absolute paths inside the hook's own temporary folder

#### Scenario: The project's hook files reached from inside the temporary folder
- GIVEN a project inside the system temporary folder, its git data there, a harness's user settings that the hook's environment places there, and a clone there
- WHEN an agent's shell command writes a project hook file, its pre-push hook or those user settings by absolute path, writes a hard link to one or a path through a symlinked folder (also to a project hook file that does not exist yet), links or moves one into the clone, copies into the clone a hook file from outside the temporary folder, writes the clone and the project in one command, or runs git with an option or variable that chooses its work tree or git data
- THEN each is refused with today's reason
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"`
- BASELINE: the default branch refuses every one of these; this scenario keeps the exception from reaching the project

### Criterion: The project's hook files include its git data and outside settings
Serves: The project's hook files are named
The rule SHALL take as the project's hook files those in the project folder under either name, the pre-push hook git runs for the project wherever its git data sits, and each settings file a harness reads for the project from outside it, where its adapter finds it from the hook's own environment; and SHALL take git as a writer it knows only when no option or environment variable chooses its work tree or git data.

#### Scenario: Settings and git data named by the environment
- GIVEN a hook whose environment places a harness's user settings, and a project whose git data, in the temporary folder
- WHEN the rule lists the project's hook files
- THEN the list holds those settings, the pre-push hook in that git data, and the hook files in the project folder
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"`

### Criterion: A refusal names the way that passes
Serves: A refusal says what to do
The added line SHALL name an absolute path inside the temporary folder as the way that passes, and SHALL say that a file of the project stays the project's. It SHALL never suggest a path that is one of the project's hook files or whose identity it cannot tell, and the allow decision SHALL not change with the folder a call starts in.

#### Scenario: Refusals near the temporary folder
- GIVEN a clone in the system temporary folder
- WHEN an agent's shell command writes a hook file of the clone by a relative path, once from the clone and once from the project, and one by a relative path that resolves into the project
- THEN both first refusals name the clone's absolute path, the decision is the same from either folder, and the third names no path and says the file is the project's
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"`

### Criterion: The documentation says where scratch work may write
Serves: The documentation says where scratch work may write
`docs/hooks.md` and the README SHALL name the one shell case that passes for hook files, which files are the project's, and that scratch work reaches the project only through a push or pull request the guard judges.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN they are read where they list what the hook refuses
- THEN both name the temporary-folder case for hook files, the project's hook files and the guard
- CHECK: `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"`

### Criterion: Every other rule answers as before
Serves: No other rule is loosened
The owner commands (apart from their help), the `owner-step` label, `git push --no-verify`, setting `core.hooksPath`, and writes to the ledger, canonical files, the archive, a `loop.yaml` or an approved file of the project SHALL be refused as on the default branch, also from inside the temporary folder; file edits and `hooks install` SHALL be unchanged.

#### Scenario: Other refusals inside the temporary folder
- GIVEN a clone in the system temporary folder
- WHEN an agent's shell command inside it runs an owner command, adds the label, pushes with `--no-verify` or sets `core.hooksPath`
- THEN the hook of each harness refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"`
- BASELINE: the default branch refuses every one of these wherever it runs
