# Delta: process-hooks

## ADDED Outcomes

### Outcome: Settings cannot choose the machine's judge
Wherever a harness's settings outside the project hold ivk's entry, the tool-call hook refuses an agent's edit or shell write of a project's settings of that harness that adds, changes or removes an `env` key deciding which program the entry runs, that program's runtime options, the home folder or the harness's config folder. Other `env` keys and other edits pass. *Owner's decision.* *My call (recommended):* the keys are at least `PATH`, `NODE_OPTIONS`, `HOME` and `CLAUDE_CONFIG_DIR`, compared without letter case.

### Outcome: The machine's settings cannot choose it either
The same keys in the `env` of the machine's settings that hold the entry are refused to an agent in the same way. *My call (recommended).*

### Outcome: The machine's ivk is not an agent's to edit
Wherever the machine's settings hold ivk's entry, the tool-call hook refuses an agent's edit or shell write of the files of the `ivk` the entry runs, as it refuses those of the project's own `ivk`. *My call (recommended).*

### Outcome: Folders above the machine's settings are kept
Wherever the machine's settings hold ivk's entry, the tool-call hook refuses a shell command that removes or moves any folder holding that settings file, the home folder included, as it refuses removing or moving the folder that holds it directly. *My call (recommended).*

### Outcome: Hooks status says when the entry is within reach
Where the entry is installed in a harness's user settings and the harness has managed settings, `hooks status` says that a program an agent runs can still remove the entry, and that installing it in managed settings puts it out of an agent's reach. The exit code stays as it is. *My call (recommended).*

### Outcome: The pages name what is left
The hooks page, the pages of `hooks` and `hook`, and the README name the refused `env` keys, the protected `ivk` of the machine and the folders above its settings. They keep as limits, with managed settings as the remedy: a program an agent runs that writes files, and shell commands the hook cannot place, such as a name relative to a folder the command moves into, a name held in the command's own variable or alias, or a folder named only as the place a tool writes into. They no longer call the `env` setting a limit.

## ADDED Constraints

### Constraint: Ordinary work keeps passing
A project or folder on a machine whose settings do not hold ivk's entry is judged as before. Where they hold it, other `env` keys, permissions and other settings edits pass, and the environment an agent sets for its own commands is not judged.

## REPLACED Out of Scope

- Hooks for harnesses other than Claude Code (Codex, Cursor and others). The rule
  logic is ready for them; each is its own later change.
- CI systems other than GitHub Actions for the installed workflow file. The guard
  command itself runs anywhere.
- User-level and managed settings of a harness, outside the project, which can also
  turn hooks off, except for the settings that hold ivk's entry, which `hooks status`
  reads and the tool-call hook protects. The README names the rest as a limit.
- Writing a machine's settings, and showing the guard which hook a machine ran.
- Reading shell words more fully than the shared shell rules do; that is the shared
  rules' work, for every protected path at once.
- Refusing the commands an agent uses in ordinary work, such as git commands, to keep
  something inside the project unchanged.
- Making it impossible for an agent with shell access to break a rule. A hook sees an
  agent's tool calls, not every file a program it starts writes. The pre-push hook and
  CI catch afterwards what such a program changes among the files the guard judges, but
  not a plugin or a second hook it adds, which the guard does not report, nor a file
  outside the repository.
- Branch protection and required checks on the hosting service; the README says to
  require the guard check.
- An `init` command that sets up a whole project.
