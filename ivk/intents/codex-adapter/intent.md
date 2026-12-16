# codex-adapter

## Intent

A project whose agents run in Codex gets the process rules as text in `AGENTS.md` and the CI
guard after the fact. Nothing stops a Codex agent before a broken rule reaches a commit, nothing
keeps it working while `ivk loop` says continue, and the spec skill is not where Codex reads
skills.

Success: a project that chooses Codex gets the same tool-call check, stop check and spec skill
as a Claude Code project, and the documentation says plainly where Codex's own design makes the
check weaker.

## Domain Context

- **Codex:** OpenAI's Codex CLI.
- **Codex hooks file:** `.codex/hooks.json` in the project, where Codex reads `PreToolUse` and
  `Stop` command hooks.
- **Patch:** how a Codex agent edits files: one `apply_patch` call whose input is the patch
  text, which can add, change, move and delete several files.
- **Trust:** Codex runs a project's hooks only after the person has trusted the project and
  each hook. A hook that changed is skipped until it is trusted again.

## Outcomes

### Outcome: The tool-call hook refuses what the rules refuse
Before each shell command and each patch of a Codex agent, `ivk hook codex pre-tool-use`
refuses what the Claude Code hook refuses for the same command, or for the same file and the
text it would be left with, and gives the agent the same reason.

### Outcome: A patch is judged by what it leaves
For every file a patch adds, changes, moves or deletes, the rules get the path and the text the
file would hold afterwards. A patch the hook cannot read is refused, with the message of a hook
that failed, not of a broken rule.

### Outcome: The stop hook keeps a loop going
`ivk hook codex stop` answers as the Claude Code stop hook does: with `IVK_CHANGE` set, the
agent keeps working while `ivk loop` says continue, and is told the next step.

### Outcome: Install and status cover Codex
`ivk hooks install` merges both hooks into the Codex hooks file and keeps every entry it did
not write; `ivk hooks status` lists them as it lists Claude Code's. The hook and the guard
protect the Codex hooks file, and the setting in `.codex/config.toml` that turns hooks off, as
they protect `.claude/settings.json`. *My call (recommended):* the hooks go into
`.codex/hooks.json`, not `config.toml`, because JSON is merged without a new dependency.

### Outcome: The person is told about trust
`hooks install` says, whenever it adds or updates a Codex hook, that Codex skips the hook until
the person trusts it, and how. `hooks status` says it cannot see whether a hook is trusted.

### Outcome: The spec skill reaches Codex
`ivk skills install` writes the spec skill where Codex reads project skills,
`.agents/skills/ivk-spec/SKILL.md`, and `skills status` reports it.

### Outcome: Tried once against Codex itself
The closing pull request shows one Codex session, with its version: a refused command, a
refused patch, an allowed edit and a stop that was kept going. *My call (recommended):* without
it, the adapter rests on documentation alone.

### Outcome: The documentation names the limits
The hooks page lists Codex as covered, the version the adapter was written against, and what
Codex leaves open: a hook that crashes or times out lets the call run, an untrusted hook is
skipped, and some tool paths run no hook, among them the tools Codex can turn on that run code.
It also says that Codex may not read the project's hooks at all in a session started inside a
repository nested in the project, so no hook of the project runs there; that the hooks need a
POSIX shell; and that only the Codex hook judges a call of Codex's patch tool as a patch, not the
hook of another harness.

### Outcome: Every hunk is placed where Codex places it
For each file a patch updates, the hook places every hunk where Codex places it in that file,
in the patch's order, so the rules get the text Codex leaves. Where the hook cannot be sure of
Codex's place for a hunk, the text cannot be told and the patch is refused as a hook failure
wherever the rules need it; no patch is judged by a text Codex would not leave. The hook is sure
only of a hunk whose old lines, and its `@@` context line if it has one, each occur exactly once
in the whole file, exactly as written, and where Codex looks for them: the context line at or
after the end of the hunk before it, and the old lines after that context line and at or after
the end of the hunk before it. So it does not copy the leniency of Codex's search; any other
hunk leaves the text untold. A hunk whose `@@` line is `@@ ` followed by
nothing or only spaces and tabs also leaves it untold: Codex reads it as a hunk with an empty
context, not as a context line that is empty. A bare `@@` stays a hunk without context.

### Outcome: Compared with Codex itself
*My call (recommended):* the closing pull request shows the hook's text compared with what
Codex's own `apply_patch` leaves, for many generated patches, with the Codex version and the
number of differences, which is zero. The tests themselves still need no Codex.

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
The Codex hook judges every path against the project folder its installed entry finds: the
nearest folder, at or above the one Codex runs the hook in, that holds the project's `ivk/` and
Codex hooks file. Nothing an agent may create below the project folder moves it, and the same
entry works in every clone of the project and below the top of its repository. Whenever the entry
cannot find the project folder or cannot start the hook, the call is refused, never let through,
with the message of a hook that failed, naming `ivk hooks install`; the stop hook then lets the
agent stop. A hook handed no project folder, or one that is not the project, refuses the same way.

### Outcome: A patch is judged however it is sent
A shell command that runs Codex's patch tool, under any name Codex runs it by, is judged as an
`apply_patch` call with the same patch: file by file, by what it leaves. A command whose patch
text the hook cannot take out exactly, or where something else in the command could change the
folder the patch tool runs in or the input it reads, is refused, with the message of a hook that
failed.

## Constraints

### Constraint: Same rules, one source
The adapter translates Codex's input and output and holds no rule. Everything that names Codex
is in `adapters/codex/`.

### Constraint: Fails closed where Codex lets it
Input the hook cannot read, or a failure while it decides, refuses the call.

### Constraint: Tests need no Codex
The tests run on recorded hook input and need neither Codex nor a network.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Running the adoption evals with Codex. Codex's user-level and managed settings, and Codex in the
cloud. `AGENTS.md`, which Codex already reads. The choice of harnesses, which is `harness-choice`.

## Ethical Considerations

It affects people who let a Codex agent work in their project. The harm is false assurance:
Codex lets a call through when a hook fails and skips a hook nobody trusted, so "covered" would
claim more than is true. The documentation and `hooks install` say so, and the CI guard stays
the check that binds.
