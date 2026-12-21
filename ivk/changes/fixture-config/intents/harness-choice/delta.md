# Delta: harness-choice

## ADDED Outcomes

### Outcome: A fixture's settings are its own
A project's tests may give a fixture repository settings of its own by writing any `ivk/config.yaml` other than the project's own, for example under the tests or in a temporary folder at run time, as this repository's tests do. Neither the tool-call hooks nor the guard judge such a file, because it governs only its fixture: no command run on the project, and no gate, reads it. So a project can test, in its own suite, how the guard treats a pull request that weakens a policy, widens an exemption or drops a harness. *My call:* writing one at run time and committing one are both fine, and neither is a way around the hook, since what the hook and the guard protect is the project's own `config.yaml`.

### Outcome: A shell write to an absolute fixture path passes
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) judges a write by a writer it knows by the place the command writes, not by the paths it names: a folder destination, given as an argument or by an option that names a target folder, counts as that folder joined with each source's file name. A place whose file is not named `config.yaml` stays outside the rule, as today. A write to a place named `config.yaml` passes only when that place is given by an absolute path that resolves, symlinks resolved, outside the project's own `ivk/config.yaml`. Such a write through a relative path, and a write whose destination the hook cannot tell (a variable, a pattern, a nested shell), gets today's refusal, and the refusal names an absolute path as a way that passes, next to the file edit. *My call:* only absolute paths pass, so the rule never has to know the folder a call runs in, which a harness's shell may carry over from an earlier call.

### Outcome: The documentation says what a test may do
`docs/hooks.md` and the README, where they describe what the hook refuses for `config.yaml`, say that the rule covers the project's own `config.yaml` only, how a test builds a fixture whose settings differ, that a shell write to a fixture passes only by an absolute path, and what the hook does not see: a test or other program that writes the project's own `config.yaml`, and a symlink made or swapped by a program or between calls. The guard reports the result once it is committed, and a test never writes the project's own file.

## MODIFIED Constraints

### Constraint: Dropping a harness is never quiet
The tool-call hooks refuse an agent's edit that removes a chosen harness from the project's own `config.yaml`, and the guard reports a branch that does, as both do for a removed hook. Harness files that exist in a project stay protected whether or not their harness is still chosen.

## ADDED Constraints

### Constraint: The project's own config stays as protected
Every shell write to the project's own `config.yaml` that the default branch refuses is still refused, in every harness and in each shell tool a harness has, with the same reason apart from the added line about an absolute path: under either name of the project folder, in any case, by a relative path, through a folder destination, and through a symlink a command the hook knows makes on the same line. Every key of the project's file keeps the shell protection it has today, the owners' names among them. The file-edit rules for `config.yaml` (the harness choice, the owners, the coverage rule and the risk policy), the guard and the pre-push hook are unchanged, and `hooks install` writes no new hook entry, so no project reinstalls.

### Constraint: The project is the one the file-edit rules use
The shell rule and the file-edit rules read the same project folder, the one the harness names for the project. A call that runs inside a fixture, also one committed under the project with its own `ivk/` folder, never makes the fixture the project.

## REPLACED Domain Context

- **Harness:** the program that runs an agent and its tool calls, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`.
- **Chosen harnesses:** the harnesses a project says its agents run.
- **Harness file:** a file an adapter writes into a project: hook configuration or a skill file.
- **Fixture repository:** a project a test builds or keeps to run the tool on, with its own `ivk/` folder, in a temporary folder or inside the project; never the project itself, also when a call runs inside it.

## REPLACED Out of Scope

The adapters for Codex, opencode and Pi themselves; each is its own change. Finding out which harnesses are installed on a machine. Settings outside the project. Judging a fixture's `config.yaml` in the hook or the guard, or a key that marks a folder as a fixture. Letting a relative path to a fixture pass, which would need the folder each call runs in. Seeing a symlink a program makes or swaps. A check that reads the project's `config.yaml` after a call and stops the next one, as `hook-shell-spellings` does for hook files; that is a change of its own.
