# Delta: process-hooks

## ADDED Outcomes

### Outcome: An owner command's help passes
The tool-call hook of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets an agent's shell command through when all it does is show the help of `ivk approve`, `ivk accept`, `ivk verdict` or `ivk override`: the words the CLI gets are that command and `--help` or `-h`, or `help` and that command, and nothing more. The CLI is started in one of three ways only: by its name or path, by `node` with no option and the CLI's path, or by a package runner with no option and the CLI's name; with no assignment and no wrapper before it. Such a call records nothing, writes no file and opens no pull request. So an agent that prepares an owner step reads the command's options itself and names the exact command for the owner. *My call:* help passes only when it is the whole call; the same command with any other word (a change, a step, an option, a value, `--`), or started in any other way, gets today's answer, so the rule never has to judge what the rest of the call, or the program that starts the CLI, would do. *My call:* `fidelity --review` and `review`, commands only older versions have, stay refused whatever their words: this version has no help of them to show.

### Outcome: The refusal names the help
A refusal of an owner command names its help call as the agent's way to read that command's options, next to the command the owner runs. *My call:* the refusal does not print the usage itself: the CLI's help stays the one source, and a copy in the hook's message would drift from it.

### Outcome: The rules say the help may be read
The rules text `ivk init` writes for agents, `docs/hooks.md` and the README, where they list what the hook refuses, say that the help of an owner command may be run and records nothing, and that every other call of it is the owner's.

## ADDED Constraints

### Constraint: The help records nothing
For each of the four commands, its help call prints the usage and exits `0` without asking at a terminal, writing a file, committing, pushing or opening a pull request, in a project and outside one.

### Constraint: Nothing else passes
Every shell command the rules refuse on the default branch is still refused, in every harness and in each shell tool a harness has (Claude Code's `Bash` and `PowerShell` among them), with the same reason, apart from the line that names the help; the help calls above are the only difference. A help call that shares its simple command with anything more, such as a redirect, gets today's answer, and so does one whose text holds a quote, an escape or a line continuation, which the shells a harness runs may read differently; every other command on the same line is judged on its own as today. A rule that refuses every call, as before a build, refuses the help too. The guard and the pre-push hook, which judge files and not commands, are unchanged.
