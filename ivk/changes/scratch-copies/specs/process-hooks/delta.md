# Spec delta: process-hooks

## ADDED Criteria

### Criterion: A hook-file write in a scratch copy passes in every harness
Serves: A hook file in a scratch copy can be written
The shared shell rule SHALL let a command through that writes, overwrites, edits, removes or checks out a hook file when every place it touches is given by an absolute path under the system's temporary folder, outside every checkout of the git repository holding the project, and is not the same file as a protected one by file identity. The Claude Code (`Bash` and `PowerShell`), Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: A clone in the temporary folder
- GIVEN a fresh clone of the project under the temporary folder
- WHEN an agent's shell command checks out an older archive script, overwrites the CI guard workflow, removes the clone's `.claude/settings.json` or writes its pre-push hook, each by an absolute path into the clone
- THEN the hook of each of the four harnesses, in each of its shell tools, lets it through
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write in a scratch copy passes in every harness"`

### Criterion: A refusal names the way that passes
Serves: A refusal says what to do
A refusal of a hook-file write SHALL say whether the file is the project's. Where the place is not the project's but is not judged a scratch copy, it SHALL name the absolute path under the temporary folder as the way that passes; for another checkout of the same repository it SHALL say to use a fresh clone; for the project's own file it SHALL keep the default branch's text.

#### Scenario: A relative path in a scratch copy
- GIVEN a clone under the temporary folder, and a worktree of the project there
- WHEN an agent's shell command writes a hook file of the clone by a relative path, and one of the worktree by an absolute path
- THEN the first refusal names the absolute path that passes, and the second says to use a fresh clone
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"`

### Criterion: The documentation names scratch copies
Serves: The documentation says where scratch work may write
`docs/hooks.md` and the README SHALL say what a scratch copy is, that a hook file in one may be written by an absolute path, that a worktree of the project is none, and that scratch work reaches the project only through a push or pull request the guard judges.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN they are read where they list what the hook refuses
- THEN both name scratch copies, the absolute path, the worktree and the guard
- CHECK: `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name scratch copies"`

### Criterion: The project's hook files stay refused
Serves: The real project stays as protected
Every shell command the default branch refuses for a hook file of the project SHALL still be refused with the same reason, in every harness and shell tool: by either folder name, any case, a relative path, a symlink or hard link, a move's source, from inside a scratch copy, in another worktree, and for harness settings outside the project and a machine's entry. A command that touches a scratch copy and the project SHALL be refused.

#### Scenario: Reaching the project from a scratch copy
- GIVEN a clone under the temporary folder holding a symlink and a hard link to the project's hook files, and a worktree of the project there
- WHEN an agent's shell command writes through those links, writes the worktree's hook files, writes a user's harness settings, or writes the clone and the project in one command
- THEN the hook of each harness, in each of its shell tools, refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files stay refused from a scratch copy"`
- BASELINE: the default branch refuses every one of these; this scenario keeps the scratch exception from reaching the project

### Criterion: Every other rule answers as before
Serves: Nothing else is loosened
The owner commands (apart from their help), the `owner-step` label, `git push --no-verify`, setting `core.hooksPath`, and writes to the ledger, canonical files, the archive, a `loop.yaml` or an approved file of the project SHALL be refused as on the default branch, also from a scratch copy; file edits outside the project and `hooks install` SHALL be unchanged.

#### Scenario: Other refusals inside a scratch copy
- GIVEN a clone under the temporary folder
- WHEN an agent's shell command inside it runs an owner command, adds the label, pushes with `--no-verify` or sets `core.hooksPath`
- THEN the hook of each harness refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside a scratch copy"`
- BASELINE: the default branch refuses every one of these wherever it runs
