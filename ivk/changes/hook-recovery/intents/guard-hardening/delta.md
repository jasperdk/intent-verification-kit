# Delta: guard-hardening

<!--
Seen twice on 15 December 2026: during a merge, adapters/claude-code/index.mjs (or a
module it loads) held conflict markers or a missing import. The hook could not load,
let only the build commands through, and the build cannot repair a conflict in the
adapter's source. The agent could not even run "git merge --abort"; a person had to
step in.
-->

## MODIFIED Outcomes

### Outcome: A hook that cannot do its job refuses
When the tool-call hook cannot read or understand its input, cannot load its own code,
or fails while deciding, the call is refused with a message that says so. The hook's
failure never lets through a call that the working hook would refuse: the only calls
that pass while its code cannot load or its rules fail are the recovery commands, which
the working hook allows too.

### Outcome: A stale build does not lock the agent out
When the hook's own code cannot be loaded, or loads and its rules fail while deciding,
the hook lets the recovery commands through and refuses every other shell command and
every edit. A hook that cannot read its input still refuses every call, the recovery
commands included.

### Outcome: The refusal names the fix
The refusal of a hook whose code cannot load, or whose rules fail, says which of the
two happened, quotes the error, and lists the recovery commands exactly as they pass,
with the route: look (`git status`, `git diff`), go back (`git merge --abort` or
`git checkout -- <path>`), rebuild. The Stop hook in the same state lets the agent stop
and prints the same text.

### Outcome: The README and CLAUDE.md describe the exception
`README.md` and `CLAUDE.md` say that the hook fails closed, that the recovery commands
are the one exception while its code cannot load or its rules fail, and name each one.

## ADDED Outcomes

### Outcome: A broken merge can be undone without a person
When a merge leaves the hook's code with conflict markers or a missing import, the agent
can see what happened, go back to the commit before the merge, and rebuild, all through
the recovery commands, with no person at a terminal. *My call:* the recovery commands are
exactly `git status`, `git diff`, `git merge --abort`, `git checkout -- <path>...`,
`npm ci`, `npm run build` and `npm ci && npm run build`. Each passes only when the whole
command equals it apart from leading and trailing spaces. In the one with paths, every
path is plain: letters, digits, `.`, `_`, `-` and `/` only, relative, no `..` part, not
starting with `-` or `:`, and neither inside nor containing a protected path (`ivk/`,
`.claude/`, `.github/`, `hooks/pre-push`, `.git/`).

## MODIFIED Constraints

### Constraint: No finding is lost
Every finding the guard reports today it still reports, and every call the hook
refuses today it still refuses, with three exceptions. The recovery commands pass while
the hook's code cannot load or its rules fail while deciding. An intent gate that the
pull request's own archive closed in another change, whose files are untouched, is
reported as a notice and does not fail the check. And the hook lets an agent edit the
files under `intents/` of a change whose intent gate is closed because another archive
altered an item it names; a person still has to approve that change again.

### Constraint: The exception cannot be widened
The recovery commands are a fixed list in the hook, not a pattern. No option,
environment variable, file, label or text in the call adds a command to them or lets
another call through while the hook cannot do its job. A command that chains, pipes,
redirects, substitutes, quotes, globs or opens a subshell is not one of them and is
refused, and so is any option the list does not name. None of them records an approval,
acceptance, review or verdict, changes the hook configuration, or writes a protected
path with anything but content the branch already committed. An agent that breaks the
hook on purpose gains nothing but the recovery commands.

## ADDED Constraints

### Constraint: The recovery set trades reach for safety
The set is small on purpose, and some failures stay a person's to repair: a committed
broken merge, an edit to the hook's code that must be corrected rather than restored,
and an abort that git refuses. Edits, `git reset`, `git rebase --abort` and `git stash`
stay refused. The price is an occasional person at the terminal; in return, a hook that
cannot check a call never passes one that could record a decision or change a protected
file.
