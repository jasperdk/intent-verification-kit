# Delta: process-hooks

## ADDED Outcomes

### Outcome: A weakened hook file stops the agent's next call
When a hook file of a chosen harness reads weaker, as the guard judges it, than in the commit the branch shares with the default branch, the tool-call hook refuses every later call except restoring the hooks and reading, until it is restored, naming the file and the restoring command. This holds however the file was written (any shell spelling, a program, an edit), in all four harnesses: Claude Code, Codex, opencode and Pi. Where the harness has a stop hook, it keeps the agent working meanwhile. *My call:* this check, not reading every shell spelling, protects a hook file in any spelling; the shell rules still refuse what they refuse today.

### Outcome: No command the default branch refuses is allowed
A corpus generated from each category of shell syntax the rules read (paths, quoting and escapes, patterns, braces, redirections, options, nested shells, working folders) for sh, bash and zsh, plus every command in the hook tests, is judged in each harness by the shell rules of the commit this change starts from and by this change's. None the first refuses is allowed by the second; the closing pull request gives the counts.

### Outcome: Everyday commands keep passing
A named set of everyday commands passes in each harness, from the project folder and a subfolder, with intact hooks: in-place edits with sed and perl, awk and jq scripts, long here-documents, brace lists, git, npm and chmod commands, and removing build output. A command leaves the set only through a change the owner approves.

### Outcome: Every hook call answers within one budget
All the work of one tool-call hook call (reading it, the shell rules, the hook-file check) shares one budget, well under the shortest installed hook timeout. A call that would exceed it is refused as out of time, never allowed, and no cap judges part of a command and lets the rest through. Every command of both sets above, and generated inputs up to the largest the hook reads, is answered within it.

### Outcome: The documentation says what is not promised
`docs/hooks.md` and the README say that a hook file is protected by noticing its change: the call that weakens it runs, and the refusal comes at the next call. They name what stays open: a rewritten launcher or other code the hook runs, which ends the check for that session; a session that ends before a stop hook answers, as any opencode session can, after which the next may start without the removed hook; a command that also moves the commit compared with; and a project without that commit. The guard in CI binds in each case.

## ADDED Constraints

### Constraint: The installed hooks stay as they are
`hooks install` writes no new hook entry, event or file, so no project reinstalls, and `hooks status` reads an installed project as before.
