# Delta: harness-choice

## ADDED Outcomes

### Outcome: A fixture's settings are its own
A project's tests may give a fixture repository settings of its own: written at run time in the system temporary folder, as this repository's tests do, or committed inside the project, prepared by file edit, which already passes for any `ivk/config.yaml` but the project's own. Neither the tool-call hooks nor the guard judge a fixture's `config.yaml`, and no command run on the project, and no gate, reads it. So a project can test how the guard treats a pull request that weakens a policy, widens an exemption or drops a harness.

### Outcome: A shell write inside the temporary folder passes
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets one case through that it refuses today: a writer it knows whose every place named `config.yaml` (in any case) is given by an absolute path inside the system temporary folder and is not the same file as the project's `config.yaml`. The places are each one it writes, edits, removes or checks out, a move's source and a link's original, a folder destination counting as that folder joined with each source's file name. The temporary folder is the one the hook's own process reports, real path resolved, never one the command names. Sameness is judged by the file's identity (or that of its nearest existing folder), and a place whose identity cannot be told counts as the same. Every other write stays refused as today, and the refusal adds a line naming this case. *My call:* an allow-list, so the rule never has to know where a call runs or which folders are the project.

### Outcome: The documentation says what a test may do
`docs/hooks.md` and the README, where they describe what the hook refuses for `config.yaml`, say how a test builds a fixture with other settings (at run time in the temporary folder, or committed and prepared by file edit), the one shell case that passes, and what the hook does not see: a program that writes the project's `config.yaml`, a link made or swapped by a program or between calls, a known writer that copies, syncs, moves, removes or checks out a whole folder that holds it, and a file edit of another checkout's or clone's `config.yaml`. The guard reports each once it is committed.

## MODIFIED Constraints

### Constraint: Dropping a harness is never quiet
The tool-call hooks refuse an agent's edit that removes a chosen harness from the project's own `config.yaml`, and the guard reports a branch that does, as both do for a removed hook. Harness files that exist in a project stay protected whether or not their harness is still chosen.

## ADDED Constraints

### Constraint: Nothing else that main refuses passes
Every shell write the default branch refuses is still refused, in every harness and each shell tool a harness has, with the same reason apart from the added line, unless it is the case above. The file-edit rules for `config.yaml`, the guard and the pre-push hook are unchanged, and `hooks install` writes no new hook entry, so no project reinstalls.

## REPLACED Domain Context

- **Harness:** the program that runs an agent and its tool calls, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`.
- **Chosen harnesses:** the harnesses a project says its agents run.
- **Harness file:** a file an adapter writes into a project: hook configuration or a skill file.
- **Fixture repository:** a project a test builds or keeps to run the tool on, with its own `ivk/` folder; never the project itself.

## REPLACED Out of Scope

The adapters for Codex, opencode and Pi themselves; each is its own change. Finding out which harnesses are installed on a machine. Settings outside the project. Judging a fixture's `config.yaml` in the hook or the guard, or a key that marks a folder as a fixture. Shell writes to a fixture outside the temporary folder, also a committed one, and by a relative path. The limits the documentation names, and how a harness finds its project folder; each is a change or issue of its own, as is a check that reads the project's `config.yaml` after a call, as `hook-shell-spellings` does for hook files.
