# Spec delta: process-hooks

## ADDED Criteria

### Criterion: A hook-file write in a scratch copy passes in every harness
Serves: A hook file in a scratch copy can be written
The shared shell rule SHALL let a command through that writes, overwrites, edits, removes or checks out a hook file when every place it touches is in a scratch copy. The Claude Code (`Bash` and `PowerShell`), Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: A clone in the temporary folder
- GIVEN a fresh clone of the project under the hook's temporary folder
- WHEN an agent's shell command checks out an older archive script, overwrites the CI guard workflow, removes the clone's `.claude/settings.json` or writes its pre-push hook, each by an absolute path into the clone
- THEN the hook of each of the four harnesses, in each of its shell tools, lets it through
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write in a scratch copy passes in every harness"`

### Criterion: The temporary folder is the hook's own
Serves: Which places are in a scratch copy
The rule SHALL take the temporary folder from the hook's own process, its real path resolved, and SHALL ignore a temporary folder that a command or its assignments name. It SHALL count no place as scratch when that folder is inside, or holds, a protected place.

#### Scenario: A temporary folder named by the command
- GIVEN a clone under a folder that is not the hook's temporary folder
- WHEN an agent's shell command sets that folder as its temporary folder and writes a hook file of the clone by an absolute path
- THEN the hook refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "a temporary folder a command names counts for nothing"`
- BASELINE: the default branch refuses every such write; this scenario keeps the exception to the hook's own temporary folder

#### Scenario: A temporary folder that holds the project
- GIVEN a hook whose temporary folder holds the project folder, or lies inside it
- WHEN an agent's shell command writes a hook file under that folder by an absolute path
- THEN the hook refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "a temporary folder that holds a protected place frees nothing"`
- BASELINE: the default branch refuses every such write

### Criterion: Protected places are never scratch
Serves: Which places are in a scratch copy, The real project stays as protected
The rule SHALL take no place as scratch that is under the project folder, a worktree the project's repository lists, that repository's git data, a folder whose `.git` leads to that git data, or a settings place of a harness as its adapter finds it from the hook's own environment, or that is the same file, by file identity, as a file in one of them.

#### Scenario: Repository data and settings under the temporary folder
- GIVEN under the hook's temporary folder: a worktree of the project, a folder whose `.git` leads to the project's git data, the git data itself, and a harness's user settings that the hook's environment places there
- WHEN an agent's shell command writes a hook file in each of them by an absolute path
- THEN the hook of each harness, in each of its shell tools, refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "repository data and harness settings under the temporary folder stay protected"`
- BASELINE: the default branch refuses every one of these writes

#### Scenario: Links into the project
- GIVEN a clone under the hook's temporary folder holding a symlink and a hard link to hook files of the project, a symlink to a project hook file that does not exist yet, and a symlinked folder that leads into the project
- WHEN an agent's shell command writes through each of them by an absolute path, or writes the clone and the project in one command
- THEN the hook of each harness, in each of its shell tools, refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "links into the project stay refused from a scratch copy"`
- BASELINE: the default branch refuses every one of these writes

### Criterion: A place the rule cannot tell is not scratch
Serves: Which places are in a scratch copy
The rule SHALL refuse, as the default branch does, a hook-file write any of whose places is given by a relative path, a variable, `~`, a pattern or a nested shell it cannot read, comes from a writer it does not know, or has a real path or file identity it cannot read.

#### Scenario: Unclear places in a scratch copy
- GIVEN a clone under the hook's temporary folder
- WHEN an agent's shell command writes a hook file of the clone through a relative path, a variable, `~`, a pattern or a nested shell
- THEN the hook of each harness refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "a place the rule cannot tell is not scratch"`
- BASELINE: the default branch refuses every one of these writes

### Criterion: A refusal names the way that passes
Serves: A refusal says what to do
A refusal of a hook-file write SHALL say whether the place is the project's. Where the place is not, and could be in a scratch copy, it SHALL name an absolute path under the temporary folder that passes; for another checkout of the repository it SHALL say to use a fresh clone; for the project's own file it SHALL keep the default branch's text. It SHALL never suggest a path in a protected place or one it cannot tell, and the allow decision SHALL not change with the folder a call starts in.

#### Scenario: Refusals in and near a scratch copy
- GIVEN a clone and a worktree of the project under the hook's temporary folder
- WHEN an agent's shell command writes a hook file of the clone by a relative path, one of the worktree by an absolute path, and one by a relative path that resolves into the project
- THEN the first refusal names the absolute path that passes, the second says to use a fresh clone, and the third names no path and keeps the default branch's text
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"`

### Criterion: The documentation names scratch copies
Serves: The documentation says where scratch work may write
`docs/hooks.md` and the README SHALL say what a scratch copy is, which places are protected, that only an absolute path passes, and that scratch work reaches the project only through a push or pull request the guard judges.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN they are read where they list what the hook refuses
- THEN both name scratch copies, the protected places, the absolute path and the guard
- CHECK: `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name scratch copies"`

### Criterion: Every other rule answers as before
Serves: Nothing else is loosened
The owner commands (apart from their help), the `owner-step` label, `git push --no-verify`, setting `core.hooksPath`, and writes to the ledger, canonical files, the archive, a `loop.yaml` or an approved file of the project SHALL be refused as on the default branch, also from a scratch copy; file edits outside the project and `hooks install` SHALL be unchanged.

#### Scenario: Other refusals inside a scratch copy
- GIVEN a clone under the hook's temporary folder
- WHEN an agent's shell command inside it runs an owner command, adds the label, pushes with `--no-verify` or sets `core.hooksPath`
- THEN the hook of each harness refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside a scratch copy"`
- BASELINE: the default branch refuses every one of these wherever it runs
