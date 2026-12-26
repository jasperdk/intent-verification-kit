# Delta: process-hooks

## ADDED Outcomes

### Outcome: A redirect into a named file is a write in every form the shell accepts
Two forms of output redirect that name a file are read by the tool-call hook's shell rules as a write to that file: the form with an ampersand that sends both outputs into the file the next word names (with or without a space before the file, with or without a leading descriptor 1, and zsh's appending and clobbering spellings of it), and the clobber form that overwrites the file even where the shell is told not to (with a bar, and zsh's spelling with an exclamation mark), together with the appending spellings of both, which append to the file whatever the shell's no-clobber setting. Quoted or not, each rule that reads redirects (the hook files, the machine's hook settings, the project's installed ivk and its `node_modules`, the project's `config.yaml`) refuses such a command exactly when it refuses the same command written with the plain redirect, in all four harnesses: Claude Code, Codex, opencode and Pi. A redirect into a descriptor (such as `2>&1` or `>&2`) stays what it is today and is judged as before.

### Outcome: The shell-syntax corpus holds the forms
The corpus of shell syntax the hook tests generate gains these forms among its redirections, so the comparison with the commit this change starts from covers them: none it refuses there is allowed here, and each the rules above refuse is refused in every harness. The everyday set keeps passing, with commands that redirect into a descriptor among them.
