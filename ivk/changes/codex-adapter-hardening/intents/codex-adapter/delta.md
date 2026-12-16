# Delta: codex-adapter

## ADDED Outcomes

### Outcome: The off switch is read the way Codex reads it
Whether a `.codex/config.toml` turns hooks off is decided as Codex's own reading of the file
decides it, in every form of key, table and string Codex accepts. A text the reader cannot read
exactly as Codex does counts as turning hooks off: the hook refuses writing it, `ivk hooks status`
reports the Codex hooks as turned off, and the guard reports it. That holds also for a valid text
that leaves hooks on, when it is in a form the reader does not read: the refusal and the report
say so, and the person can write it in a plain form. The tests hold, for each form, the answer
Codex's own reading gives.

### Outcome: A Codex settings file in a subfolder is guarded too
Codex reads the `.codex/` folder of each folder between the project and the folder a session
starts in. In a project that chooses Codex, the tool-call hook of every harness the project
chooses judges a `.codex/config.toml` in any folder of the project as it judges the project's
own, and the guard reads every such file in the tree, so a change that turns hooks off in any of
them is refused and reported. *My call (recommended):* adding or changing the Codex hooks file or
the hook launcher below the project folder is refused and reported too, since the project's
hooks are installed only at its root.

### Outcome: The project folder cannot be moved
The Codex hook judges every path against the folder its installed launcher belongs to, which the
launcher hands it, never against a folder it works out from where a call runs; a hook installed
with a command of the person's own gets the folder the same way. No file or folder created below
the project folder moves it: where the hook's entry cannot reach the project's own launcher, or is
handed a folder that is not the project, it refuses. A hook run without that folder refuses each command
and patch as a hook that failed, and names `ivk hooks install` as the fix.

### Outcome: A patch is judged however it is sent
A shell command that runs Codex's patch tool, under any name Codex runs it by, is judged as an
`apply_patch` call with the same patch: file by file, by what it leaves. A command whose patch
text the hook cannot take out exactly, or where something else in the command could change the
folder the patch tool runs in or the input it reads, is refused, with the message of a hook that
failed.

## MODIFIED Outcomes

### Outcome: The documentation names the limits
The hooks page lists Codex as covered, the version the adapter was written against, and what
Codex leaves open: a hook that crashes or times out lets the call run, an untrusted hook is
skipped, and some tool paths run no hook, among them the tools Codex can turn on that run code.
It also says that Codex may not read the project's hooks at all in a session started inside a
repository nested in the project, so no hook of the project runs there, and that only the Codex hook judges a call of Codex's patch tool as a patch, not the
hook of another harness.
