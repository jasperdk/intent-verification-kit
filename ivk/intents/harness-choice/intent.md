# harness-choice

## Intent

The package ships one adapter, and `hooks install`, `hooks status`, `skills install` and
`init` act for every adapter it ships. Once it also ships adapters for Codex, opencode and
Pi, every project would get four harnesses' files and be told that hooks are missing for
agents nobody there runs.

Success: a project names the harnesses its agents run and gets files, reports and notes for
those only. A project that names none keeps exactly what it has today. The choice can never
be an agent's quiet way to drop a check.

## Domain Context

- **Harness:** the program that runs an agent and its tool calls, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`.
- **Chosen harnesses:** the harnesses a project says its agents run.
- **Harness file:** a file an adapter writes into a project: hook configuration or a skill file.
- **Fixture repository:** a project a test builds or keeps to run the tool on, with its own `ivk/` folder; never the project itself.

## Outcomes

### Outcome: A project names its harnesses
A project lists its chosen harnesses by adapter name in its `ivk/config.yaml`, so a teammate
and CI see the same choice. `validate` reports a name the package has no adapter for.
*My call (recommended):* `config.yaml` is the only place; no command option names a harness.

### Outcome: Only chosen harnesses are acted on
`hooks install`, `hooks status`, `skills install`, `skills status`, the notes `init` prints
and the hook warnings of `validate` cover the chosen harnesses and no other. `hooks status`
names the chosen harnesses and says that every other one relies on the pre-push hook and the
CI guard.

### Outcome: No choice means what a project has today
A project whose `config.yaml` names no harness gets what it gets now: Claude Code's hooks,
skill and notes, with the same output and exit codes. *My call (recommended):* not "every
adapter", so that updating the tool adds no file to a project that did not ask.

### Outcome: A file two harnesses share is written once
When two chosen harnesses read the same file, such as a skill under `.agents/skills/`, it is
written once and listed once, naming both.

### Outcome: The documentation says how to choose
The hooks page, the pages of the commands above and the file-format page describe the choice,
its default and what it does not cover.

### Outcome: A fixture's settings are its own
A project's tests may give a fixture repository settings of its own: written at run time in the system temporary folder, as this repository's tests do, or committed inside the project, prepared by file edit, which already passes for any `ivk/config.yaml` but the project's own. Neither the tool-call hooks nor the guard judge a fixture's `config.yaml`, and no command run on the project, and no gate, reads it. So a project can test how the guard treats a pull request that weakens a policy, widens an exemption or drops a harness.

### Outcome: A shell write inside the temporary folder passes
The shell rule of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets one case through that it refuses today: a writer it knows whose every place named `config.yaml` (in any case) is given by an absolute path inside the system temporary folder and is not the same file as the project's `config.yaml`. The places are each one it writes, edits, removes or checks out, a move's source and a link's original, a folder destination counting as that folder joined with each source's file name. The temporary folder is the one the hook's own process reports, real path resolved, never one the command names. Sameness is judged by the file's identity (or that of its nearest existing folder), and a place whose identity cannot be told counts as the same. Every other write stays refused as today, and the refusal adds a line naming this case. *My call:* an allow-list, so the rule never has to know where a call runs or which folders are the project.

The null device beside such a write does not end the case. An honest fixture setup silences a command (`rm -f <fixture>/ivk/config.yaml 2>/dev/null`) or keeps it from reading its input, and is refused today only because `/dev/null` lies outside the temporary folder. So `/dev/null`, spelled exactly so, as the target of a redirect of the command, out or in, counts as no place, as long as it is the null device itself: a character device, not a link, and not the project's `config.yaml`. Everything else about the case holds as before. Named as a word of the command (a copy's source, a second file of `tee`), `/dev/null` stays a place outside the temporary folder. *My call:* only this one device and only as a redirect target, because nothing written there can reach a file, and what a path such as `/dev/stderr` means depends on the process that opens it.

### Outcome: The documentation says what a test may do
`docs/hooks.md` and the README, where they describe what the hook refuses for `config.yaml`, say how a test builds a fixture with other settings (at run time in the temporary folder, or committed and prepared by file edit), the one shell case that passes, and what the hook does not see: a program that writes the project's `config.yaml`, a link made or swapped by a program or between calls, a known writer that copies, syncs, moves, removes or checks out a whole folder that holds it, and a file edit of another checkout's or clone's `config.yaml`. The guard reports each once it is committed. `docs/hooks.md` also says that a redirect to or from `/dev/null` may stand beside the write, and that no other device file may.

## Constraints

### Constraint: Dropping a harness is never quiet
The tool-call hooks refuse an agent's edit that removes a chosen harness from the project's own `config.yaml`, and the guard reports a branch that does, as both do for a removed hook. Harness files that exist in a project stay protected whether or not their harness is still chosen.

### Constraint: Nothing under src/ names a harness
The default and every harness name come from the adapters and the project's config.

### Constraint: Install never deletes
A harness that is no longer chosen keeps its files until a person removes them.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`.

### Constraint: Nothing else that main refuses passes
Every shell write the default branch refuses is still refused, in every harness and each shell tool a harness has, with the same reason apart from the added line, unless it is the case above. The file-edit rules for `config.yaml`, the guard and the pre-push hook are unchanged, and `hooks install` writes no new hook entry, so no project reinstalls.

## Out of Scope

The adapters for Codex, opencode and Pi themselves; each is its own change. Finding out which harnesses are installed on a machine. Settings outside the project. Judging a fixture's `config.yaml` in the hook or the guard, or a key that marks a folder as a fixture. Shell writes to a fixture outside the temporary folder, also a committed one, and by a relative path. The limits the documentation names, and how a harness finds its project folder; each is a change or issue of its own, as is a check that reads the project's `config.yaml` after a call, as `hook-shell-spellings` does for hook files. Other device files beside a fixture write (`/dev/stdout`, `/dev/stderr`, `/dev/fd/<n>`, `/dev/tty`, `/dev/zero`), `/dev/null` under another spelling or as a word of the command, and the null device of other shells (`NUL`, PowerShell's `$null` and `Out-Null`): each stays refused as today.

## Ethical Considerations

It affects adopters and their teammates. The harm is a false sense of cover: a teammate runs a
harness nobody chose and no hook stops their agent. `hooks status` therefore says which
harnesses are chosen and what the others rely on, and the CI guard stays the check that binds
whatever the harness.
