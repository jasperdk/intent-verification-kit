# Delta: process-hooks

## ADDED Outcomes

### Outcome: A file edit is judged at the file the harness writes
The Claude Code hook judges an edit, write or notebook edit by the file Claude Code would write: it reads the path the way Claude Code does before any rule sees it, so every spelling Claude Code accepts for a protected file is refused as the plain path is. A path the hook cannot read with certainty is refused, with a message that says so.

### Outcome: A protected file is the same file in any letter case
On a file system that does not tell letter case apart, as on macOS and Windows by default, the shared rules treat a path that differs from a protected file, the project folder or a hook file only in letter case as that file, for every harness, in an edit and in a shell command. On a file system that does tell case apart, nothing a rule allows today becomes refused. *My call:* forms that only Windows accepts are covered as far as the file system's own reading of a path covers them, and the hooks documentation names the Windows forms that no test shows.

### Outcome: Every Claude Code tool that runs a shell command is checked
Each built-in Claude Code tool that runs a shell command is judged by the same shell rules as `Bash`. The installed hook entry names it, and `hooks status` reports an entry installed without it as out of date until `hooks install` is run again.

### Outcome: A hook file is named in any spelling
A shell command that removes, moves or overwrites a hook file is refused however the command spells the path, also when a word only could match a hook file, or names it relative to a folder the command moves into. Where the hook cannot tell whether a word names a hook file, it refuses. Commands that touch no hook file pass as today.

### Outcome: Claude Code settings it would skip read as turned off
`hooks status`, the tool-call hook and the guard read the Claude Code project settings the way Claude Code would load them: a settings file Claude Code would skip as invalid, a hooks setting it would not run, or a setting that turns hooks off or keeps only managed hooks, counts as the installed hooks being turned off, so the hook refuses writing it and the guard reports it. Where they cannot tell whether Claude Code would load our entries, they read them as turned off.

### Outcome: A second tool-call hook cannot change a call after ours
The Claude Code hook refuses an agent's edit or shell command that adds another tool-call hook to the project settings beside the installed one. The owner adds such a hook by hand. *My call:* the guard does not report it in a pull request, and the hooks documentation names that, and the same gap in the other harnesses, as a limit.

### Outcome: Before a build, the same paths are protected
While the hook's built code is missing, the wrapper that stands in for it refuses an edit of a protected path in every spelling the built hook refuses, including surrounding white space and letter case.

### Outcome: The limits say what is left
The hooks documentation and the README say what the hooks still do not cover after this change: settings outside the project, which an agent's edit can reach where its harness lets it, a second hook in a pull request, and the Windows forms no test shows. *My call:* the hook does not refuse edits of Claude Code's user settings; Claude Code asks the person before it writes them, and the documentation says so.
