# Delta: harness-choice

## ADDED Outcomes

### Outcome: A fixture's settings are its own
A project's tests may give a fixture repository settings of its own by writing the fixture's `ivk/config.yaml`: at run time in a temporary folder, as this repository's tests do, or as a committed file under the project's tests. Neither the tool-call hooks nor the guard judge a fixture's `config.yaml`, because it governs only the fixture: no command run on the project, and no gate, reads it. So a project can test, in its own suite, how the guard treats a pull request that weakens a policy, widens an exemption or drops a harness. *My call:* both ways are fine and neither is a way around the hook, since what the hook and the guard protect is the project's own `config.yaml`.

### Outcome: A shell write the hook places elsewhere passes
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) refuses a write only when it lands, or may land, on the project's own `ivk/config.yaml`. A write whose path the hook places outside it passes: an absolute path, symlinks resolved, or a relative path read against the hook's working folder when nothing on the line changes the folder it is read from. A path the hook cannot place for certain (after a `cd`, in a subshell, after an option that names a folder, through a variable or a pattern) gets today's refusal, and the refusal names an absolute path as a way that passes, next to the file edit. *My call:* placing fails closed, so the rule never has to work out where a command runs.

### Outcome: The documentation says what a test may do
`docs/hooks.md` and the README, where they describe what the hook refuses for `config.yaml`, say that the rule covers the project's own `config.yaml` only, how a test builds a fixture whose settings differ, and that a test or script that writes the project's own `config.yaml` is not covered by the hook, which does not see files a program writes: the guard reports the result once it is committed, and a test never does it.

## MODIFIED Constraints

### Constraint: Dropping a harness is never quiet
The tool-call hooks refuse an agent's edit that removes a chosen harness from the project's own `config.yaml`, and the guard reports a branch that does, as both do for a removed hook. Harness files that exist in a project stay protected whether or not their harness is still chosen.

## ADDED Constraints

### Constraint: The project's own config stays as protected
Every write to the project's own `config.yaml` that the default branch refuses is still refused, in every harness and in each shell tool a harness has, with the same reason apart from the added line about an absolute path: under either name of the project folder, in any case, and through a symlink or a relative path that lands on it. A fixture path that is a symlink to the project's `config.yaml`, or becomes one on the same line, counts as the project's. The file-edit rules for `config.yaml` (the harness choice, the coverage rule and the risk policy), the guard and the pre-push hook are unchanged, and `hooks install` writes no new hook entry, so no project reinstalls.

## REPLACED Domain Context

- **Harness:** the program that runs an agent and its tool calls, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`.
- **Chosen harnesses:** the harnesses a project says its agents run.
- **Harness file:** a file an adapter writes into a project: hook configuration or a skill file.
- **Fixture repository:** a project a test builds or keeps to run the tool on, with its own `ivk/` folder, in a temporary folder or under the project's tests; never the project itself.

## REPLACED Out of Scope

The adapters for Codex, opencode and Pi themselves; each is its own change. Finding out which harnesses are installed on a machine. Settings outside the project. Judging a fixture's `config.yaml` in the hook or the guard, or a key that marks a folder as a fixture. A check that reads the project's `config.yaml` after a call and stops the next one, as `hook-shell-spellings` does for hook files; that is a change of its own.
