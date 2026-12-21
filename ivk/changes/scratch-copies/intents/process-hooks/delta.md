# Delta: process-hooks

## ADDED Outcomes

### Outcome: A hook file in a scratch copy can be written
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets a shell command through that writes, overwrites, edits, removes or checks out a hook file (a harness's project settings or other files its adapter owns, a pre-push hook, the CI guard workflow, the archive job's files) when every place it touches is in a scratch copy, as the next outcome decides. So a reviewer can put a clone back to an older archive script, or try a weakened workflow, and run the tests there. Every other command gets today's answer.

### Outcome: Which places are in a scratch copy
- **Temporary folder:** the one the hook's own process reports, real path resolved; never one a command or its assignments name. It counts for nothing when it is inside, or holds, a protected place.
- **Protected places:** the project folder; every worktree the project's repository lists; that repository's git data, wherever it sits; any folder whose `.git` leads to that git data; and every place a harness reads settings from for the project (user and managed settings, the `machine-hooks` entry), where its adapter finds them from the hook's own environment.
- **Places of a command:** each file a writer the rules know writes, overwrites, edits, removes, checks out or restores: a redirect's target, a move's source and destination, a link and its original, a folder destination joined with each source's name, and a removed folder with all it holds.
- **In a scratch copy:** a place given by an absolute path whose real path, read through its nearest existing folder, is under the temporary folder and under no protected place, and that is not the same file, by file identity, as a file in a protected place.
- **Cannot tell:** a place given by a relative path, a variable, `~`, a pattern or a nested shell the rule cannot read, from a writer it does not know, or whose real path or identity it cannot read, is not in a scratch copy.

*My call:* only the temporary folder, as harness settings elsewhere govern the real project; only absolute paths, so the decision never uses the folder a call runs in. The rule stands here in full; a fixture's `config.yaml` (`fixture-config`) should use the same one.

### Outcome: A refusal says what to do
A refusal of a hook-file write says whether the place is the project's. Where it is not and could be in a scratch copy, it names an absolute path under the temporary folder that passes. For another checkout of the repository, it says to use a fresh clone. For the project's own file, it keeps today's text. The message may resolve a relative path against the folder the harness says the call starts in, only to word this; the allow decision never uses that folder, and the message never suggests a path in a protected place or one it cannot tell.

### Outcome: The documentation says where scratch work may write
`docs/hooks.md` and the README, where they list what the hook refuses, say what a scratch copy is, which places are protected, that only an absolute path passes, and that scratch work reaches the project only through a push or a pull request the guard judges.

## ADDED Constraints

### Constraint: The real project stays as protected
Every shell command the default branch refuses for a hook file in a protected place is still refused, with the same reason, in every harness and each shell tool it has: under either name of the project folder, in any letter case, by a relative path, through a symlink or hard link (also one made before the call, or to a file not there yet), as a move's source, and from a call that runs inside a scratch copy. A command that touches a scratch copy and a protected place is refused.

### Constraint: Nothing else is loosened
Wherever a call runs, `ivk approve`, `accept`, `verdict` and `override` (apart from their help, `owner-command-help`), the `owner-step` label, `git push --no-verify` and setting `core.hooksPath` stay refused, and so does a write to the ledger, a canonical file, the archive, a `loop.yaml` or an approved file of the project. A `config.yaml` is `fixture-config`'s. File edits outside the project, the guard, the pre-push hook and `hooks install` are unchanged, so no project reinstalls; a weakened hook file of the project still stops the next call (`hook-shell-spellings`). Out of scope: a key that marks a folder as scratch, folders outside the temporary folder, relative paths to a scratch copy, reads refused today, and refusing a push from a scratch copy, which the guard judges.
