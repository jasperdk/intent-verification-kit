# Delta: process-hooks

## ADDED Outcomes

### Outcome: A copy into the project folder passes again
On a machine whose settings hold ivk's entry, in an ivk project and in any folder with an installed `ivk` even without an `ivk/` folder, a shell command that copies, moves or links into the project folder or a folder above it is judged by where what it writes lands: it passes unless that is the project's `ivk`, a package it loads, or a place Node.js would look for one, which stay protected. *Owner's decision.*

### Outcome: Optional and peer packages are protected too
The project's `ivk`'s optional and peer dependencies are protected as its other dependencies are. *My call (recommended).*

### Outcome: Settings cannot choose the machine's judge
Wherever the machine's settings hold ivk's entry, the tool-call hook refuses an agent's edit or shell write, of a project's settings or the machine's, that adds, changes or removes an `env` key deciding which program the entry runs, its runtime options, the home folder or the harness's config folder. *My call (recommended):* at least `PATH`, `NODE_OPTIONS`, `HOME` and `CLAUDE_CONFIG_DIR`, compared without letter case.

### Outcome: The machine's ivk and its runtime are not an agent's to edit
The tool-call hook refuses an agent's edit or shell write of the files of the `ivk` the entry runs and of the Node.js program that runs it, as for the project's own `ivk`. *My call (recommended):* what Node.js loads beyond that stays a limit.

### Outcome: No folder's settings turn the entry off
The refusal of an agent's edit turning hooks off in project settings covers every folder, not only the project the hook runs in. *My call (recommended).*

### Outcome: The hand-over answers within the call's budget
A project's own `ivk` a call is handed to gets the time left of the call's budget, as other processes the hook starts do; one that has not answered by then is ended and the call refused. *My call (recommended).*

### Outcome: Folders above the machine's settings are kept
A shell command that removes or moves any folder holding the machine's settings file, the home folder included, is refused. *My call (recommended).*

### Outcome: A missing package says why
After a folder holding the project's `ivk` or a package it loads is moved away, which stays allowed, the next refusal names what is missing and how to restore it. *My call (recommended).*

### Outcome: Hooks status reads the entry exactly
`hooks status` reads the machine's entry as current only as `hooks install` prints it, as the project's launcher, or with `ivk` named by an absolute path; any other command reads out of date. For an entry in user settings of a harness that has managed settings, it says that a program an agent runs can still remove it there, and not in managed settings. *My call (recommended).*

### Outcome: The pages name what is left
The hooks page, the pages of `hooks` and `hook`, and the README say what this change refuses and lets through, and keep as limits, with managed settings as the remedy, programs an agent runs that write files, what Node.js loads beyond its own files, and shell forms the hook cannot place.

## ADDED Constraints

### Constraint: Ordinary work keeps passing
On a machine without ivk's entry nothing changes. With it, other `env` keys, other settings edits and the environment an agent sets for its own commands pass.

## REPLACED Out of Scope

- Hooks for harnesses other than Claude Code (Codex, Cursor and others). The rule
  logic is ready for them; each is its own later change.
- CI systems other than GitHub Actions for the installed workflow file. The guard
  command itself runs anywhere.
- User-level and managed settings of a harness, outside the project, which can also
  turn hooks off, except for the settings that hold ivk's entry, which `hooks status`
  reads and the tool-call hook protects. The README names the rest as a limit.
- Writing a machine's settings, and showing the guard which hook a machine ran.
- Reading shell words more fully; that is the shared shell rules' work.
- Refusing ordinary commands, such as git commands, to keep something unchanged.
- Making it impossible for an agent with shell access to break a rule. A hook sees an
  agent's tool calls, not every file a program it starts writes. The pre-push hook and
  CI catch afterwards what such a program changes among the files the guard judges, but
  not a plugin or a second hook it adds, which the guard does not report, nor a file
  outside the repository.
- Branch protection and required checks on the hosting service; the README says to
  require the guard check.
- An `init` command that sets up a whole project.
