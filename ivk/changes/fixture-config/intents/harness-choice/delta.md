# Delta: harness-choice

## ADDED Outcomes

### Outcome: A fixture's settings are its own
A project's tests may give a fixture repository settings of its own by writing any `ivk/config.yaml` that is not a protected config, for example under the tests or in a temporary folder at run time, as this repository's tests do. Neither the tool-call hooks nor the guard judge such a file, because it governs only its fixture: no command run on the project, and no gate, reads it. So a project can test, in its own suite, how the guard treats a pull request that weakens a policy, widens an exemption or drops a harness. *My call:* writing one at run time and committing one are both fine; neither is a way around the hook.

### Outcome: A shell write to an absolute fixture path passes
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) judges each place a writer it knows affects, not the paths the command names: each place it writes, overwrites, edits, removes or checks out, the source of a move and the original of a link, a folder destination counting as that folder joined with each source's file name. A place whose file is not named `config.yaml`, in any case, stays outside the rule, as today. A place named `config.yaml` passes only when it is given by an absolute path and is not the same file as a protected config, judged by the file's identity (that of the place, or of its nearest existing folder with the rest of the path), not by the text the path resolves to, so a hard link or a symlinked folder is seen through. A relative path to such a place, and a place the hook cannot tell (a variable, `~` or `$HOME`, a pattern, a nested shell), gets today's refusal. Where the place refused is not a protected config, the refusal names an absolute path to the fixture as a way that passes, next to the file edit. *My call:* only absolute paths pass, so the rule never has to know the folder a call runs in, which a harness's shell may carry over from an earlier call.

### Outcome: The documentation says what a test may do
`docs/hooks.md` and the README, where they describe what the hook refuses for `config.yaml`, say which files are protected configs, how a test builds a fixture whose settings differ, that a shell write to a fixture passes only by an absolute path, and what the hook does not see: a test or other program that writes a protected config, a symlink made or swapped by a program or between calls, and a known writer that copies, syncs, moves, removes or checks out a whole folder that holds a protected config. The guard reports the result once it is committed, and a test never writes a protected config.

## MODIFIED Constraints

### Constraint: Dropping a harness is never quiet
The tool-call hooks refuse an agent's edit that removes a chosen harness from the project's own `config.yaml`, and the guard reports a branch that does, as both do for a removed hook. Harness files that exist in a project stay protected whether or not their harness is still chosen.

## ADDED Constraints

### Constraint: The project's own config stays as protected
Every shell write to a protected config that the default branch refuses is still refused, in every harness and in each shell tool a harness has, with the same reason: under either name of the project folder, in any case, by a relative path, through a folder destination, as the source of a move, a removal or a link (a hard link among them), through a symlink a command the hook knows makes on the same line, in another checkout of the same repository, and from a call that runs inside a fixture, also one that holds harness files. Every key of the project's file keeps the shell protection it has today, the owners' names among them. The file-edit rules for `config.yaml` (the harness choice, the owners, the coverage rule and the risk policy), the guard and the pre-push hook are unchanged, and `hooks install` writes no new hook entry, so no project reinstalls.

### Constraint: Every harness protects the same configs
Each harness keeps finding its project folder as its installed hook does today: Claude Code takes the folder the harness names for the project, Codex the nearest folder up that holds `ivk/` and its hook file, and opencode and Pi the folder their extension names. The shell rule and the file-edit rules read the same one. Because a call inside a committed fixture that holds harness files can make that fixture the project folder, the protected configs do not depend on that folder alone: they include the `ivk/config.yaml` at the top of every checkout of the git repository that holds it.

## REPLACED Domain Context

- **Harness:** the program that runs an agent and its tool calls, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`.
- **Chosen harnesses:** the harnesses a project says its agents run.
- **Harness file:** a file an adapter writes into a project: hook configuration or a skill file.
- **Protected config:** the `ivk/config.yaml` of the project folder a harness's hook uses, and the `ivk/config.yaml` at the top of every checkout (worktree) of the git repository that holds that folder.
- **Fixture repository:** a project a test builds or keeps to run the tool on, with its own `ivk/` folder, in a temporary folder or inside the project; never the project itself, also when a call runs inside it. Another checkout of the same repository is no fixture.

## REPLACED Out of Scope

The adapters for Codex, opencode and Pi themselves; each is its own change. Finding out which harnesses are installed on a machine. Settings outside the project. Judging a fixture's `config.yaml` in the hook or the guard, or a key that marks a folder as a fixture. Letting a relative path to a fixture pass, which would need the folder each call runs in. Seeing a symlink a program makes or swaps. Refusing a known writer that copies, syncs, moves, removes or checks out a whole folder that holds a protected config; that and a check that reads the protected configs after a call and stops the next one, as `hook-shell-spellings` does for hook files, are a change of their own.
