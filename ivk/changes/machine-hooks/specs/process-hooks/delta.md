# Spec delta: process-hooks

## ADDED Criteria

### Criterion: machine_hooks moves a harness's hooks out of the project
Serves: A project can take a harness's hooks from the machine
`ivk/config.yaml` SHALL accept `machine_hooks` as a list of adapter names. For a harness on the list `ivk hooks install` SHALL write no hook file of that harness and SHALL still write the CI guard workflow, and `ivk guard` SHALL report no finding for that harness's hook files missing or removed when the base branch's list names it. `ivk validate` SHALL report, as an error on the key's line, a value that is not a list of names and a name that is not a chosen harness.

#### Scenario: Install leaves the harness's files out
- GIVEN a project that chose Claude Code and names it under `machine_hooks`
- WHEN the person installs the hooks
- THEN no Claude Code settings entry or launcher is written, and the CI guard workflow is
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"`

#### Scenario: Removing the files is no finding
- GIVEN a base branch that names Claude Code under `machine_hooks` and has its project hooks installed
- WHEN a pull request removes the Claude Code settings entries and the launcher
- THEN the guard reports nothing for them
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"`

#### Scenario: The workflow stays the project's
- GIVEN the same base branch
- WHEN a pull request removes or changes the CI guard workflow
- THEN the guard reports it as it does without the setting
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"`

#### Scenario: A value validate refuses
- GIVEN projects whose `machine_hooks` is a single word, a list holding a number, or names a harness that is not chosen
- WHEN the person validates the project
- THEN each is an error on the key's line
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"`

### Criterion: Switching it on is the owner's
Serves: Only the owner switches it on
The tool-call hooks SHALL refuse an agent's edit of `ivk/config.yaml` that adds a harness to `machine_hooks` or takes one off it, since taking one off would end the protection of the machine's entry, and SHALL fail closed on one whose result they cannot read. `ivk guard` SHALL report a pull request that adds a harness to `machine_hooks` as a finding the `owner-step` label turns into a notice, SHALL report no finding for taking one off, and SHALL judge which hook files may be removed by the base branch's list.

#### Scenario: An agent's edit that adds a harness
- GIVEN a project that chose Claude Code with no `machine_hooks`
- WHEN an agent's edit adds Claude Code to `machine_hooks`, an agent's edit of a project that lists it takes it off, and an edit changes another key of that project's `config.yaml`
- THEN the first two are refused naming the owner's step and the third passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"`

#### Scenario: Taking it off first does not open the machine's entry
- GIVEN a project that names Claude Code under `machine_hooks` and a home folder whose settings hold the installed entry
- WHEN an agent's edit takes Claude Code off `machine_hooks`, and the agent then writes the machine's settings without the entry; and when, in a git repository whose last commit and default branch list it, the working tree's `ivk` folder is moved away or an older commit without the list is checked out before that write
- THEN each is refused, and the machine's settings keep the entry: the list counts where the working tree, the last commit or the default branch names the harness
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"`

#### Scenario: A pull request that switches it on
- GIVEN a base branch with no `machine_hooks`
- WHEN a pull request adds Claude Code to it, without and with the owner's label, and when it also removes the Claude Code hook files
- THEN without the label the guard fails naming the harness, with it the addition is a notice, and the removed hook files are findings either way
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"`

### Criterion: Status reads the machine's settings
Serves: Hooks status reports the machine's hook
For a harness on `machine_hooks`, `ivk hooks status` SHALL report the state of the installed hook in that harness's settings outside the project, as current, out of date, missing or turned off, and SHALL exit `1` unless it is current. Where it is missing, it SHALL say that the project expects it from the machine, that agents on this machine are checked only by the guard on their pull request, and the entry to install and where. `--json` SHALL give each hook's place as project or machine. `ivk validate` SHALL give no warning about a machine's hook.

#### Scenario: A machine with the hook
- GIVEN a project that names Claude Code under `machine_hooks` and a home folder whose Claude Code settings hold the installed entry
- WHEN the person asks the status of the hooks, also as JSON
- THEN the hook is current at the machine's settings and it exits `0`
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"`

#### Scenario: A machine without it, or with it stale or off
- GIVEN the same project and a home folder without the entry, with a narrowed matcher, and with hooks turned off
- WHEN the person asks the status of the hooks
- THEN it reports missing with what to install and where, out of date, and turned off, and exits `1` each time
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"`

#### Scenario: Validate is the same on every machine
- GIVEN the same project, with and without the entry in the home folder
- WHEN the person validates the project
- THEN both runs give the same output and exit code
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"`

### Criterion: The project's ivk version judges
Serves: The repository's ivk judges every call
`ivk hook <harness> <event>`, run in a project that lists `ivk` among its packages, SHALL judge the call itself only when its version is the version installed in the project's packages, comparing the plain versions without a build suffix (`+` and what follows), SHALL hand the call to the project's own `ivk` and answer as it answers when the versions differ, refusing with exit `2` when that `ivk` fails to answer (any exit code but `0` and `2` for a call other than the stop hook), and SHALL, when the project's own is not installed, refuse every call with exit `2` except a shell command that is exactly `npm ci`, saying that the hook failed, not a rule. `ivk hooks status` and `ivk validate` SHALL report a project with `machine_hooks` that does not list `ivk` among its packages. In a project with `machine_hooks`, and in every folder on a machine whose settings hold the installed entry, whatever the project's `package.json` lists, the tool-call hook SHALL refuse an agent's edit, write or shell write of a file under the project's `node_modules/ivk`, however the path's segments are spelt, or under the folder it links to, or under the folder of a package it imports at run time (the `dependencies` of the installed package's own `package.json`, found from its folder as Node's lookups find them, with and without skipping folders named `node_modules`, and theirs; where Node finds none, every place it would look; where a link dangles, the place it points to), and a shell command that copies, moves or links onto a folder that holds one of these, and a shell command that copies, moves or links into `node_modules` itself, also with its target folder given by option, with a refusal that does not name `machine_hooks` where the project lists none. In a project with `machine_hooks`, or one that lists `ivk` among its packages on such a machine, it SHALL also refuse a shell command that removes or moves away `node_modules`; in any other project it SHALL let that through.

#### Scenario: Another version on the machine
- GIVEN a project whose packages hold an `ivk` of another version than the one run
- WHEN the hook is asked about a call that version refuses and the running one allows
- THEN the answer is the project's version's
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"`

#### Scenario: The same version with another build suffix
- GIVEN a project whose packages hold an `ivk` of the running version with a build suffix, which refuses every call
- WHEN the hook is asked about a call the running version allows
- THEN the running version answers and the call passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"`

#### Scenario: A project ivk that fails
- GIVEN a project whose packages hold an `ivk` of another version that ends with exit `1`
- WHEN the hook is asked about a call
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"`

#### Scenario: An agent's edit of the project's ivk
- GIVEN a project that names Claude Code under `machine_hooks` and has its `ivk` installed
- WHEN an agent's edit, a write and a shell redirect change a file under `node_modules/ivk`, also spelt with a doubled or `.` segment, and a shell command copies a folder into `node_modules`, also with the target folder given by option
- THEN each is refused, while an edit elsewhere under `node_modules` passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"`

#### Scenario: The project's ivk not installed
- GIVEN a project that lists `ivk` among its packages but has not installed them
- WHEN the hook is asked about an edit, a shell command and `npm ci`
- THEN the first two exit `2` saying the hook failed, and `npm ci` passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"`

#### Scenario: A project that does not bring ivk
- GIVEN a project with `machine_hooks` whose `package.json` does not list `ivk`
- WHEN the person asks the status of the hooks and validates the project
- THEN both name the missing package
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"`

### Criterion: Project settings stay checked beside the machine's hook
Serves: Project settings cannot undo the machine's hook
For a harness on `machine_hooks`, the tool-call hook SHALL refuse, and `ivk guard` SHALL report, an edit of that harness's project settings that turns hooks off (the tool-call hook also in every folder on a machine whose settings hold the installed entry, in the project's settings and local settings and by a shell write, with or without the list, `ivk` among the packages or `ivk/`), and the tool-call hook SHALL refuse one that adds a tool-call hook there, as for a second hook beside an installed one.

#### Scenario: Turning hooks off or adding a hook in the project
- GIVEN a project that names Claude Code under `machine_hooks` and has a `.claude/settings.json` without hooks
- WHEN an agent's edit sets `disableAllHooks`, another adds a `PreToolUse` entry, and a pull request sets `disableAllHooks`
- THEN both edits are refused and the guard reports the pull request
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"`

### Criterion: The machine's entry is protected
Serves: The machine's entry is protected like a project's
For a harness on `machine_hooks` in the working tree's `ivk/config.yaml`, its last commit's or its default branch's, or whose installed entry the machine's settings hold, the last in every folder on that machine, the tool-call hook SHALL refuse an edit or write of that harness's settings outside the project whose result removes, alters or turns off the installed entry, or adds a hook beside it that can change a call after it judged it, and a shell command that removes or rewrites that file, or removes or moves the folder that holds it, whether a word names it as a path, under the home folder, or through a variable of the hook's environment, and SHALL let other edits of it through.

#### Scenario: Edits of the machine's settings
- GIVEN a project that names Claude Code under `machine_hooks` and a home folder whose settings hold the installed entry
- WHEN an agent's edit removes the entry, narrows its matcher, sets `disableAllHooks`, adds another `PreToolUse` hook beside it, or adds a permission, a shell command overwrites the file by its path, under the home folder or through the variable that names the settings folder, and shell commands remove or move that folder
- THEN all but the permission are refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"`

#### Scenario: The installed entry protects itself
- GIVEN a project that lists no harness under `machine_hooks` anywhere, not in git either, that lists `ivk` among its packages and has it installed, and a home folder whose settings hold the installed entry
- WHEN an agent's edit or a shell command writes those settings without the entry, an agent's write changes a file under `node_modules/ivk`, a shell command removes `node_modules`, and an agent's edit of the project settings sets `disableAllHooks`
- THEN each is refused, and no refusal names `machine_hooks`: the machine's entry, which only a person installs, needs no list to be protected, and the project's `ivk` judges its calls
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"`

#### Scenario: An unrelated project may still remove its packages
- GIVEN a home folder whose settings hold the installed entry, an ivk project that lists no harness under `machine_hooks` and does not list `ivk` among its packages, and a folder with no `ivk/`
- WHEN, in each, shell commands remove `node_modules` or move it away, shell commands copy or move into `node_modules` or write under `node_modules/ivk`, an agent's write changes a file under `node_modules/ivk`, agent's edits of the project's settings and local settings set `disableAllHooks` or `allowManagedHooksOnly`, a shell command writes the local settings, and an agent's edit writes the home folder's settings without the entry
- THEN the removal and the move away pass, and everything else is refused: turning hooks off in the project would turn the machine's entry off there
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"`

#### Scenario: A pnpm-linked install of the project's ivk
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages whose `node_modules/ivk` links to the package's folder under `node_modules/.pnpm`, as pnpm's layout does
- WHEN an agent's write changes a file in that folder, and shell commands write or copy into it
- THEN each is refused, while a write elsewhere in the project passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"`

#### Scenario: A file-linked install of the project's ivk
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages whose `node_modules/ivk` links to a folder of the project outside `node_modules`, as an npm `file:` install does
- WHEN an agent's write changes a file in that folder, and shell commands write or copy into it
- THEN each is refused, while a write elsewhere in the project passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"`

#### Scenario: The modules a flat install imports
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages, installed flat in `node_modules`, whose package depends on a module that depends on another
- WHEN an agent's write changes a file of either module, and a shell command writes into the first
- THEN each is refused, while a write to a module the package does not import passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"`

#### Scenario: The modules a pnpm install imports
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages, installed in pnpm's layout, whose package depends on a module linked beside it in pnpm's store
- WHEN an agent's write changes a file of that module, by its folder in the store or through the link, and a shell command writes into it
- THEN each is refused, while a write to another package in the store passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"`

#### Scenario: The lookup of the imported modules cannot be steered
- GIVEN a home folder whose settings hold the installed entry; a project with a flat install of `ivk` whose package depends on an installed module and on one that is not installed, with a copy of the installed module in a `node_modules/node_modules` folder; and a project with a pnpm install
- WHEN an agent's write or a shell command changes the installed module, and an agent's write creates the missing one; and, in the pnpm project, after the module's store folder and then the whole store were moved away, an agent's write recreates them and shell commands copy or move them back
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"`

#### Scenario: A nearer copy in a flat install
- GIVEN a home folder whose settings hold the installed entry, and a project with a flat install of `ivk` whose package depends on an installed module
- WHEN an agent's write or a shell command creates that module in `node_modules/node_modules`, which Node's lookup tries first
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"`

#### Scenario: A nearer copy in a pnpm install
- GIVEN a home folder whose settings hold the installed entry, and a project with a pnpm install of `ivk` whose package depends on a module linked beside it in pnpm's store
- WHEN an agent's write or a shell command creates that module in the `node_modules/node_modules` folder beside the link, which Node's lookup tries first
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"`

#### Scenario: Changing package.json first does not open the project's ivk
- GIVEN a home folder whose settings hold the installed entry, a project that lists no harness and does not list `ivk` among its packages, and one that lists `ivk` and has it installed
- WHEN the second project's `package.json` drops `ivk`, and then, in each, an agent's write changes a file under `node_modules/ivk` and shell commands copy, move or link into `node_modules`; and when the first project's `package.json` adds `ivk`
- THEN dropping and adding `ivk` pass, and every write, copy, move and link is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"`

#### Scenario: Without the setting nothing changes
- GIVEN a project with no `machine_hooks`, and a home folder whose settings hold another hook and not the installed entry
- WHEN an agent's edit removes that hook from the home folder's settings
- THEN it passes, as before
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"`
- BASELINE: the hook judges no file outside the project today; it must leave that as it is where neither a project nor the machine uses the setting

### Criterion: The documentation names the setting and what it gives up
Serves: The documentation says what is given up
`docs/hooks.md` SHALL describe `machine_hooks`, that only the owner switches it on, the entry to install per harness, what is given up and what stands in for it, and that managed settings keep the entry out of an agent's reach but not the project's packages, whose `ivk` judges; `docs/commands/hook.md` SHALL describe the hand-over to the project's `ivk` and the refusal while it is not installed; `docs/commands/hooks.md`, `docs/commands/guard.md`, `docs/file-formats.md` and `README.md` SHALL name the key.

#### Scenario: The pages
- GIVEN the documentation
- WHEN a reader looks for the setting
- THEN each page names `machine_hooks`, the hooks page says that the guard cannot see a machine, names the guard in CI, `hooks status`, the repository's `ivk` and the owner's step as what stands in, and says what managed settings do not keep out of reach, and the `hook` page describes the hand-over
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"`

## ADDED Assumptions

### Assumption: The machine's settings are the adapter's to name
Which files outside the project a harness reads its hooks from (for Claude Code its user settings, and its managed settings where there are any) differs per harness and is known to its adapter, so `src/` names none of them and the tests set the home folder through the environment.

### Assumption: Machine hooks stay protected when present in the project
A harness's project hook files that are still there stay protected by the tool-call hook, as harness files of an unchosen harness do; only the guard stops reporting their removal. A person removes them.
