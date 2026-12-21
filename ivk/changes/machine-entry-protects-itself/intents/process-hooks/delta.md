# Delta: process-hooks

## ADDED Outcomes

### Outcome: The machine's entry protects itself
Wherever a harness runs ivk's entry from its settings outside the project (in a project that lists the harness under `machine_hooks`, in one that does not, or in a folder that is no ivk project), the tool-call hook refuses an agent's edit or write of those settings, and a shell command that rewrites or removes them, whose result removes, alters or turns off that entry or adds a hook beside it. Whether a file is protected is decided by what it holds before the edit, never by anything inside the project. *My call (recommended):* a settings file is protected while it holds ivk's entry; the entry names no project.

### Outcome: The machine decides before any hand-over
A call that would change the machine's entry is judged by the `ivk` the entry runs before the call is handed to a project's own `ivk`, so a project that installs another version of `ivk`, or none, does not lift the protection.

### Outcome: Nothing in git decides it
The protection holds the same in a folder without git, in a repository without a remote, on any branch or commit, and after the project's `ivk/` folder or its `.git` folder is moved or removed. The hook reads no commit, branch or remote to decide it.

### Outcome: Taking a harness off the list is no longer refused
An agent's edit that takes a harness off `machine_hooks` passes the tool-call hook again, as the guard already lets it pass: the machine's entry no longer depends on the list. Adding a harness stays the owner's step. *My call (recommended).*

### Outcome: The owner changes the entry outside the harness
When `hooks status` reports the machine's entry out of date, or the owner wants it gone, the change is made by the owner in their own shell or editor, outside the harness. The refusal and `hooks status` say so and print the entry to install.

### Outcome: The pages say what self-protection gives up
The hooks page, the pages of `hooks` and `hook`, and the README say that in every project and folder on a machine that has ivk's entry, an agent can no longer remove, alter or turn off that entry, while its other edits of those settings pass; that updating or removing the entry is the owner's, outside the harness; and that where a harness has managed settings (Claude Code does), installing the entry there is recommended, since an ordinary user account cannot write them. The limit `machine-hooks` named, that what a project appears to list could lift the protection, is taken out of the pages.

## ADDED Constraints

### Constraint: Ordinary work keeps passing
No git command, branch switch, remote change, or move or removal of a project folder is refused because of the machine's entry. An edit of the machine's settings that leaves the entry as installed, such as a permission, passes.

## REPLACED Out of Scope

- Hooks for harnesses other than Claude Code (Codex, Cursor and others). The rule
  logic is ready for them; each is its own later change.
- CI systems other than GitHub Actions for the installed workflow file. The guard
  command itself runs anywhere.
- User-level and managed settings of a harness, outside the project, which can also
  turn hooks off, except for the file that holds ivk's entry, which `hooks status`
  reads and the tool-call hook protects. The README names the rest as a limit.
- Writing a machine's settings, and showing the guard which hook a machine ran.
- Refusing the commands an agent uses in ordinary work, such as git commands that
  move a branch or change a remote, to keep something inside the project unchanged.
- What decides which settings file and which `ivk` the entry runs, such as variables
  the harness passes to its hooks, and a machine whose `ivk` is older than this
  change; the hooks page names both.
- The project's own `ivk` as the judge of every other rule; it stays as
  `machine-hooks` left it.
- Making it impossible for an agent with shell access to break a rule. A hook sees an
  agent's tool calls, not every file a program it starts writes; the pre-push hook and
  CI catch those afterwards.
- Branch protection and required checks on the hosting service; the README says to
  require the guard check.
- An `init` command that sets up a whole project.
