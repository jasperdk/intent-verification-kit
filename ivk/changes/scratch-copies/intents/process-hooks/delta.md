# Delta: process-hooks

## ADDED Outcomes

### Outcome: A hook file in a scratch copy can be written
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets an agent's shell command write, overwrite, edit, remove or check out a hook file (a harness's project settings or other files its adapter owns, a pre-push hook, the CI guard workflow, the archive job's files) when every place it touches is in a scratch copy: a folder under the system's temporary folder that is no checkout of the git repository holding the project, for example a fresh clone or a test fixture. Each place is judged as `fixture-config` judges a fixture's `config.yaml`: given by an absolute path, and not the same file as a protected one by file identity, so a symlink or hard link into the project is seen through. So a reviewer can put a clone back to an older archive script, or try a weakened workflow, and run the tests there. *My call:* only the temporary folder counts, because harness settings outside the project (such as a user's `~/.claude/settings.json`) govern the real project; only absolute paths pass, so the rule never has to know the folder a call runs in.

### Outcome: A refusal says what to do
A refusal of a hook-file write names the file and whether it is the project's. For a place that could be a scratch copy but is not judged one (a relative path, a variable, `~`, a pattern, a folder outside the temporary folder), it names the absolute path under the temporary folder as the way that passes. For a place in another checkout of the same repository, it says to use a fresh clone. For the project's own file, it keeps today's text: `ivk hooks install` for a missing hook, the owner for any other change.

### Outcome: The documentation says where scratch work may write
`docs/hooks.md` and the README, where they list what the hook refuses, say what a scratch copy is, that a hook file in one may be written by an absolute path, that a worktree of the project is no scratch copy, and that scratch work reaches the project only through a push or a pull request the guard judges.

## ADDED Constraints

### Constraint: The real project stays as protected
Every shell command the default branch refuses for a hook file of the project is still refused, in every harness and in each shell tool a harness has, with the same reason: under either name of the project folder, in any letter case, by a relative path, through a symlink or hard link, as the source of a move, from a call that runs inside a scratch copy, and in any other checkout (worktree) of the same repository, whose pre-push hook is the project's. Settings a harness reads for the project from outside it stay as refused as today, wherever they are: user and managed settings, and the machine's entry of a harness that `machine-hooks` takes from the machine. A command that touches a scratch copy and the project is judged at each place and refused when one is the project's.

### Constraint: Nothing else is loosened
Wherever a call runs, `ivk approve`, `accept`, `verdict` and `override` (apart from their help, `owner-command-help`), the `owner-step` label, `git push --no-verify` and setting `core.hooksPath` stay refused as today, and so does a write to the ledger, a canonical file, the archive, a `loop.yaml` or an approved file of the project. A project's `config.yaml` is `fixture-config`'s and is not judged here. File edits outside the project, which pass today, are unchanged. A hook file weakened in the project still stops the next call, as `hook-shell-spellings` promises. The guard and the pre-push hook are unchanged, and `hooks install` writes no new hook entry, so no project reinstalls. Out of scope: a key or option that marks a folder as scratch, any folder outside the temporary folder, a relative path to a scratch copy, a read that the rules refuse today (such as `git config --get core.hooksPath`), and refusing a push from a scratch copy, which the guard judges.
