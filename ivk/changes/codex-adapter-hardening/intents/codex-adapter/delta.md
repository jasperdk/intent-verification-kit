# Delta: codex-adapter

## ADDED Outcomes

### Outcome: The off switch is read the way Codex reads it
Whether a `.codex/config.toml` turns hooks off is decided as Codex's own reading of the file
decides it, in every form of key, table and string Codex accepts. A text the reader cannot read
exactly as Codex does counts as turning hooks off: the hook refuses writing it, `ivk hooks status`
reports the Codex hooks as turned off, and the guard reports it. The tests hold, for each form,
the answer Codex's own reading gives.

### Outcome: A Codex settings file in a subfolder is guarded too
Codex reads the `.codex/` folder of each folder between the project and the folder a session
starts in. The hook judges a `.codex/config.toml` in any folder of the project as it judges the
project's own, and the guard reads every such file in the tree, so a change that turns hooks off
in any of them is refused and reported. *My call (recommended):* adding or changing a
`.codex/hooks.json` below the project folder is refused and reported too, since the project's
hooks are installed only at its root.

### Outcome: The project folder cannot be moved
The hook takes the project folder as its launcher does: the top of the git work tree that holds
the session's folder, or, outside git, the nearest folder at or above it that holds `ivk/`. No
file below the project folder moves it, so every path a call names is judged against the project
the rules protect.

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
