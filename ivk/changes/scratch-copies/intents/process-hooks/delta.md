# Delta: process-hooks

## ADDED Outcomes

### Outcome: A shell write to a hook file inside the temporary folder passes
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets one case through that it refuses today: a writer it knows whose every place that is a hook file (a harness's project settings or other files its adapter owns, a pre-push hook, the CI guard workflow, the archive job's files) is given by an absolute path inside the system temporary folder and is not the same file as one of the project's hook files. The places are each one it writes, edits, removes or checks out, a move's source and a link's original, a folder destination counting as that folder joined with each source's file name. The temporary folder is the one the hook's own process reports, real path resolved, never one the command names. Sameness is judged by the file's identity (or that of its nearest existing folder), and a place whose identity cannot be told counts as the same. Every other write stays refused as today, and the refusal adds a line naming this case. So a reviewer can put a clone back to an older archive script, or try a weakened workflow, and run the tests there. *My call:* an allow-list, so the rule never has to know where a call runs or which folders are the project. *My call:* the rule is the one `fixture-config` states for a fixture's `config.yaml`, in the same words, so the two cannot drift; a later change to it changes both.

### Outcome: The project's hook files are named
For this rule, the project's hook files are its hook files in the project folder, under either name of the folder; the pre-push hook git runs for the project, wherever its git data sits; and every settings file a harness reads for the project from outside it (user and managed settings, and the `machine-hooks` entry), where its adapter finds it from the hook's own environment. git counts as a writer it knows only when no option or environment variable chooses its work tree or its git data.

### Outcome: A refusal says what to do
The line a refusal of a hook-file write adds names an absolute path inside the temporary folder as the way that passes, and says that a file of the project stays the project's. To word it, the message may resolve a relative path against the folder the harness says the call starts in; the allow decision never uses that folder, and the message never suggests a path that is one of the project's hook files or whose identity it cannot tell.

### Outcome: The documentation says where scratch work may write
`docs/hooks.md` and the README, where they list what the hook refuses, say the one shell case that passes for hook files, which files are the project's, and that scratch work reaches the project only through a push or a pull request the guard judges.

## ADDED Constraints

### Constraint: Nothing else that main refuses passes
Every shell write the default branch refuses is still refused, in every harness and each shell tool a harness has, with the same reason apart from the added line, unless it is the case above: a project hook file by either folder name, in any case, by a relative path, through a symlink or hard link, as a move's source, and from a call that runs inside the temporary folder. A command whose places include one of the project's hook files is refused.

### Constraint: No other rule is loosened
Wherever a call runs, `ivk approve`, `accept`, `verdict` and `override` (apart from their help, `owner-command-help`), the `owner-step` label, `git push --no-verify` and setting `core.hooksPath` stay refused, and so does a write to the ledger, a canonical file, the archive, a `loop.yaml` or an approved file of the project. A `config.yaml` is `fixture-config`'s. File edits, the guard, the pre-push hook and `hooks install` are unchanged, so no project reinstalls; a weakened hook file of the project still stops the next call (`hook-shell-spellings`). Out of scope: a key that marks a folder as scratch, shell writes outside the temporary folder or by a relative path, reads refused today, and refusing a push from the temporary folder, which the guard judges.
