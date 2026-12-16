# Delta: process-hooks

## ADDED Outcomes

### Outcome: A file edit is judged at the file the harness writes
The Claude Code hook judges an edit, write or notebook edit by the file Claude Code would write: it reads the path the way Claude Code does before any rule sees it, so every spelling Claude Code accepts for a protected file is refused as the plain path is. A path the hook cannot read with certainty is refused, with a message that says so.

### Outcome: A protected file is the same file in any letter case
On a file system that does not tell letter case apart, as on macOS and Windows by default, the shared rules treat a path that differs from a protected file, the project folder or a hook file only in letter case as that file, for every harness, in an edit and in a shell command. On a file system that does tell case apart, the shared rules refuse nothing they allow today. *My call:* forms that only Windows accepts are covered as far as the file system's own reading of a path covers them, and the hooks documentation names the Windows forms that no test shows.

### Outcome: Every Claude Code tool that runs a shell command is checked
Each built-in Claude Code tool that runs a shell command is judged by the same shell rules as `Bash`. The installed hook entry names it, and `hooks status` reports an entry installed without it as out of date until `hooks install` is run again.

### Outcome: A hook file is named in any spelling
A shell command that removes, moves or overwrites a hook file is refused however the command spells the path, also when a word only could match a hook file as a pattern, or names it relative to a folder the command moves into. Where the hook cannot tell which folder the command works in, a bare hook file name counts as naming the hook file. Commands that touch no hook file pass as today.

### Outcome: Claude Code settings it would skip read as turned off
`hooks status`, the tool-call hook and the guard read the Claude Code project settings the way Claude Code would load them: a settings file Claude Code would skip as invalid, a hooks setting it would not run, or a setting that turns hooks off or keeps only managed hooks, counts as the installed hooks being turned off, so the hook refuses writing it and the guard reports it. Invalid means a file that is not a settings object, or a setting whose wrong kind makes Claude Code skip the file; a wrong kind that drops only that value does not. A setting they do not know leaves the hooks as read, so a later Claude Code setting does not turn them off.

### Outcome: A second tool-call hook cannot change a call after ours
The Claude Code hook refuses an agent's edit or shell command that, in either project settings file (`.claude/settings.json` or `.claude/settings.local.json`), adds another tool-call hook beside the installed one, turns on a plugin, or adds a source of plugins, since a plugin can bring its own tool-call hook. Removing them, and other edits of those files, pass as today. The owner adds them by hand. *My call:* the guard does not report them in a pull request, and the other harnesses do not refuse an agent adding a second hook, plugin or extension of their own; the hooks documentation names both as limits.

### Outcome: Before a build, the same paths are protected
While the hook's built code is missing, the wrapper that stands in for it refuses an edit of a protected path in every spelling the built hook refuses, including surrounding white space and letter case, whatever the file system. It judges a call of every tool the installed entry sends it that runs a shell command, as it judges `Bash`, and refuses a shell command that names a hook file in any spelling the built hook refuses. The case-aware promise of "A protected file is the same file in any letter case" is the shared rules', not this wrapper's.

### Outcome: The limits say what is left
The hooks documentation and the README say what the hooks still do not cover after this change: settings outside the project, which an agent's edit can reach where its harness lets it; a second hook or plugin added in a pull request; a second hook, plugin or extension an agent adds in a harness other than Claude Code; a hook that a skill or a subagent declares for itself, outside the settings files; and the Windows forms no test shows. *My call:* the hook does not refuse edits of Claude Code's user settings; Claude Code asks the person before it writes them, and the documentation says so.
