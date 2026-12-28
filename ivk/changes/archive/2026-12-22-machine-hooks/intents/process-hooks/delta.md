# Delta: process-hooks

## ADDED Outcomes

### Outcome: A project can take a harness's hooks from the machine
A project can name, in `ivk/config.yaml`, chosen harnesses whose hooks the machine its agents run on provides, in that harness's settings outside the project. For those harnesses `hooks install` writes no hook file into the project, and the guard does not report their hook files as missing or removed. The CI guard workflow and the pre-push hook stay the project's, whatever the setting says. *My call (recommended):* a list of adapter names under `machine_hooks`; `validate` reports a name that is not a chosen harness.

### Outcome: Only the owner switches it on
Adding a harness to `machine_hooks` is the owner's step. The tool-call hooks refuse an agent's edit that adds one, as they refuse dropping a harness, and the guard reports a pull request that adds one as a finding that only the owner's `owner-step` label turns into a notice. Taking a harness off the list is no finding. *My call (recommended):* the guard judges which hook files may go by the base branch's list, so the pull request that switches the setting on cannot also remove the files it covers; that takes a later pull request.

### Outcome: Hooks status reports the machine's hook
For a harness on the list, `hooks status` reads that harness's settings outside the project, where its adapter knows them, and reports the hook there as current, out of date, missing or turned off, with the exit code a project hook in that state gets. On a machine without the hook, such as a teammate's own, it says that the project expects the hook from the machine, that agents there are checked only by the guard on their pull request, and what to install where. *My call (recommended):* `validate` warns about no machine's hook, so it answers the same on every machine and in CI; no command writes a machine's settings, and the documentation gives the entry to install.

### Outcome: The repository's ivk judges every call
When `ivk hook` runs in a project that lists `ivk` among its packages, the call is judged by the version the project installed, not by the `ivk` that happens to be on the machine: a different version hands the call to the project's own, and where the project's own is not installed every call is refused except `npm ci`, as when no `ivk` is found. `hooks status` and `validate` report a project that takes hooks from the machine without listing `ivk` among its packages. *My call (recommended).*

### Outcome: Project settings cannot undo the machine's hook
For a harness on the list, the project's own settings files of that harness stay checked as for installed hooks: an edit that turns hooks off is refused by the tool-call hook and reported by the guard, and a tool-call hook added there counts as a second hook beside the installed one.

### Outcome: The machine's entry is protected like a project's
For a harness on the list, the tool-call hook refuses an agent's edit or write of that harness's settings outside the project whose result removes, alters or turns off the installed entry, and a shell command that rewrites that file. *My call (recommended):* for these harnesses only, this replaces the documented limit that the hook does not refuse edits of user settings; where the harness has managed settings, the documentation recommends installing the hook there, outside an agent's reach.

### Outcome: The documentation says what is given up
The hooks page, the pages of `hooks` and `guard`, the file-format page and the README describe `machine_hooks`, who switches it on, the entry to install, and plainly what is given up: the guard cannot see a machine, so nothing in the repository shows that an agent's machine had the hook, had it current or had it on, and an agent on a machine without it works unchecked until the guard judges its pull request. They name what stands in: the guard in CI, which judges every pull request whatever ran on the machine; `hooks status` on each machine; the repository's `ivk` judging every call; and the owner's step to switch the setting on.

## REPLACED Out of Scope

- Hooks for harnesses other than Claude Code (Codex, Cursor and others). The rule
  logic is ready for them; each is its own later change.
- CI systems other than GitHub Actions for the installed workflow file. The guard
  command itself runs anywhere.
- User-level and managed settings of a harness, outside the project, which can also
  turn hooks off, except for a harness the project takes from the machine, whose
  installed entry there `hooks status` reads and the tool-call hook protects. The
  README names the rest as a limit.
- Writing a machine's settings, and showing the guard which hook a machine ran.
- Making it impossible for an agent with shell access to break a rule. A hook sees an
  agent's tool calls, not every file a program it starts writes; the pre-push hook and
  CI catch those afterwards.
- Branch protection and required checks on the hosting service; the README says to
  require the guard check.
- An `init` command that sets up a whole project.
