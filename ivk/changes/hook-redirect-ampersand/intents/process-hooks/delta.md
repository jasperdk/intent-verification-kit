# Delta: process-hooks

## ADDED Outcomes

### Outcome: A redirect of both outputs into a named file is a write
A redirect the shell reads as sending both outputs into the file the next word names (bash's `>&<file>` and `>& <file>`, also with a leading `1`, and zsh's appending and clobbering spellings of it: `>>&`, `>&|`, `>&!`, `>>&|`, `>>&!`), quoted or not, is read by the tool-call hook's shell rules as a write to that file. Each rule that reads redirects (the hook files, the machine's hook settings, the project's installed ivk and its `node_modules`, the project's `config.yaml`) refuses such a command exactly when it refuses the same command written with `> <file>`, in all four harnesses: Claude Code, Codex, opencode and Pi. A redirect into a descriptor (`2>&1`, `>&2`, `2>&-`) stays what it is today and is judged as before.

### Outcome: The shell-syntax corpus holds the form
The corpus of shell syntax the hook tests generate gains these spellings among its redirections, so the comparison with the commit this change starts from covers them: none it refuses there is allowed here, and each the rules above refuse is refused in every harness. The everyday set keeps passing, with commands that redirect into a descriptor (`2>&1`, `>&2`) among them.
