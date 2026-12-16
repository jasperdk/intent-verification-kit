# Spec delta: codex-adapter

## ADDED Criteria

### Criterion: The off switch is read as Codex reads it
Serves: The off switch is read the way Codex reads it
The reader SHALL decide whether a `.codex/config.toml` text turns hooks off as Codex 0.166's
own reading of the file does, and SHALL count a text it cannot read exactly as Codex does as
turning hooks off, also a valid text that leaves hooks on: the refusal and the report SHALL say
that the reader cannot read the text and that a plain form can be read. The hook,
`ivk hooks status` and the guard SHALL act on that answer.

#### Scenario: Forms Codex reads
- GIVEN `config.toml` texts that set the hooks feature in each form of key, table header, string and inline table that Codex's own reading accepts, each with the answer Codex's own parser gives, and texts in those forms that leave hooks on
- WHEN the reader reads each
- THEN each text Codex reads as off is read as off, each plain text Codex reads as on is read as on, and a text the reader cannot read exactly is read as off
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "the config reader gives Codex's answer or off"`

#### Scenario: A valid text the reader does not read
- GIVEN a valid `config.toml` that Codex reads as leaving hooks on, in a form the reader does not read
- WHEN a Codex agent writes it into `.codex/config.toml` by a patch, and a pull request adds it
- THEN the write is refused and the guard fails, each saying the text cannot be read and that a plain form can be
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"`

#### Scenario: The hook, status and the guard
- GIVEN those texts that turn hooks off
- WHEN a Codex agent writes each into `.codex/config.toml` by a patch, `ivk hooks status` runs in a project that holds one, and a pull request adds one
- THEN each write is refused naming Intent Verification Kit's hooks, status reports the Codex hooks as turned off, and the guard fails naming the Codex hook
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a config Codex reads as off is refused, reported and fails the guard"`

### Criterion: Codex settings files in subfolders are guarded
Serves: A Codex settings file in a subfolder is guarded too
In a project that chooses Codex, the tool-call hook of every harness the project chooses SHALL
refuse a change that turns hooks off in the `.codex/config.toml` of any folder in the project,
and adding or changing a `.codex/hooks.json` or a `.codex/ivk-hook.mjs` below the project folder,
as it refuses weakening the project's own. An edit by a patch or a file edit that leaves hooks on
SHALL pass; a shell command that writes any of these files SHALL be refused, as one that writes
the project's own is. The guard SHALL read every such file in the tree and report the same.

#### Scenario: Edits through a tool call
- GIVEN a project that chooses Claude Code and Codex, with both harnesses' hooks installed
- WHEN a Codex agent (by a patch and by a shell command) and a Claude Code agent (by a file edit and by a shell command) each write a subfolder's `.codex/config.toml` that turns hooks off, add a subfolder's `.codex/hooks.json`, and add a subfolder's `.codex/ivk-hook.mjs`; and a Codex agent by a patch, a Claude Code agent by a file edit, and each by a shell command set only a model in a subfolder's `.codex/config.toml`
- THEN each write that turns hooks off or adds a hooks file or launcher is refused naming Intent Verification Kit's hooks; setting only a model passes by a patch and by a file edit, and is refused by a shell command, as a shell command writing the project's own `.codex/config.toml` is
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a Codex settings file in a subfolder is guarded as the root's"`

#### Scenario: The guard
- GIVEN a base with the Codex hooks installed
- WHEN a branch adds a subfolder's `.codex/config.toml` that turns hooks off, another adds a subfolder's `.codex/hooks.json`, and another a subfolder's `.codex/ivk-hook.mjs`
- THEN the guard reports each as a weakened hook and fails
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reads the Codex settings files of every folder"`

### Criterion: The project folder is the launcher's
Serves: The project folder cannot be moved
The Codex hook SHALL judge every path against the project folder its installed launcher hands
it, which is the folder that holds the launcher's `.codex/` (a hook installed with
`--command` gets it the same way, from the command), and SHALL NOT work the project folder out
from the `cwd` of a call. A pre-tool-use hook run without that folder SHALL refuse
each command and patch as a hook failure whose message names `ivk hooks install`; a stop hook run
without it SHALL let the agent stop, saying why. `ivk hooks install` SHALL write a launcher that
hands the folder over, and `ivk hooks status` SHALL report an earlier launcher as out of date.
For a project that is not at the top of its repository, `ivk hooks install` SHALL by default
write entries that run the project's own launcher by its path inside the repository, from the
repository's top folder, so the same entries work in every clone. An installed Codex entry whose
command neither runs a launcher nor sets `IVK_PROJECT_DIR` SHALL read as out of date in
`ivk hooks status`, which SHALL print the form to use; `ivk hooks install` SHALL replace it with
the launcher entry and say that Codex asks for trust again. `ivk hooks install --command` with a
command that does neither SHALL leave the hooks file unchanged and exit `2`, printing the form to
use.
The pre-tool-use entry `ivk hooks install` writes SHALL exit `2` with the message of a hook that
failed when its lookup from the session's folder reaches no launcher file, and the stop entry
SHALL then exit `0`, saying why; each entry's command SHALL still end with the hook's last words.
The hook SHALL refuse each command and patch as a hook failure when the folder it is handed does
not hold `ivk/` and a `.codex/hooks.json` with Intent Verification Kit's entries.

#### Scenario: Files and folders below the project folder
- GIVEN a project with the Codex hooks installed, and a subfolder that holds a `.codex/hooks.json`, a git repository of its own and an `ivk/` folder
- WHEN a Codex call whose `cwd` is that subfolder writes the ledger by a patch, and another deletes the project's `.codex/hooks.json`, each by a path relative to the subfolder
- THEN each is refused as the same call from the project folder is
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"`

#### Scenario: Through the launcher
- GIVEN a project with the Codex hooks installed
- WHEN the installed launcher runs the pre-tool-use hook for a patch that writes the ledger, with Codex's `cwd` in a subfolder
- THEN the hook gets the project folder from the launcher, and the patch is refused naming the ledger
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the launcher hands the hook its project folder"`

#### Scenario: Without the folder
- GIVEN the Codex hook run without a project folder from a launcher
- WHEN it is asked about a shell command that edits no protected file, and the stop hook is asked
- THEN the command is refused as a hook failure naming `ivk hooks install`, and the stop hook lets the agent stop, saying why
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "a hook without its project folder refuses and names hooks install"`

#### Scenario: An earlier launcher
- GIVEN a project whose `.codex/ivk-hook.mjs` is the launcher an earlier `hooks install` wrote
- WHEN `ivk hooks status` runs, and then `ivk hooks install`
- THEN status reports the launcher as out of date, and install writes the launcher that hands the folder over, without changing `.codex/hooks.json`
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "an earlier launcher is out of date and install replaces it"`

#### Scenario: The installed entry from a folder with its own repository
- GIVEN a project with the Codex hooks installed by default, and a session folder `sub/` below it that holds its own git repository and no launcher
- WHEN the installed pre-tool-use entry command runs through the shell in `sub/` for a patch that writes the ledger, and for a shell command that edits no protected file, and the installed stop entry runs there
- THEN both pre-tool-use runs exit `2` with the message of a hook that failed, and the stop entry exits `0` saying why
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry refuses when it reaches no launcher"`

#### Scenario: A folder handed over that is not the project
- GIVEN a project in `app/` of its repository whose Codex entries set `IVK_PROJECT_DIR` from the repository's top folder, and a session folder `sub/` that holds its own git repository
- WHEN the installed pre-tool-use entry command runs through the shell in `sub/` for a patch that writes the project's ledger by its real path
- THEN the hook is handed a folder that does not hold `ivk/` and the Codex hooks file, and refuses with the message of a hook that failed
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "a handed folder that is not the project refuses as a hook failure"`

#### Scenario: A project below the top of its repository
- GIVEN a repository whose project folder is a subfolder `app/`, and a second clone of it at another path
- WHEN `ivk hooks install` runs in `app/` with no `--command`, and in each clone the installed pre-tool-use hook runs for a patch that writes the ledger, with Codex's `cwd` in `app/` and in a folder below it
- THEN the entries run `node "$(git rev-parse --show-toplevel)/app/.codex/ivk-hook.mjs"`, the launcher hands the hook `app/` as its project folder, and the patch is refused naming the ledger in both clones
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a project below the top of its repository gets entries that work in every clone"`

#### Scenario: An installed command that hands no folder
- GIVEN a project whose Codex entries were installed with a `--command` that neither runs a launcher nor sets `IVK_PROJECT_DIR`
- WHEN `ivk hooks status` runs, then `ivk hooks install`, and then `ivk hooks install --command` with such a command
- THEN status reports the Codex hooks as out of date and prints the form to use; install replaces both entries with the launcher entries and says Codex asks for trust again; and the last install leaves the hooks file unchanged, exits `2` and prints the form to use
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a command that hands no project folder is out of date, replaced, and refused at install"`

### Criterion: A patch sent through the shell is judged as a patch
Serves: A patch is judged however it is sent, A patch is judged by what it leaves
The hook SHALL find, in a Codex shell command, each command that runs Codex's patch tool under
any name Codex runs it by, and SHALL judge its patch as it judges an `apply_patch` call with that
patch. A command whose patch text it cannot take out exactly SHALL be refused as a hook failure,
and so SHALL a command where anything could change the folder the patch tool runs in or the input
it reads (a `cd`, a subshell, `env`, any redirection other than the here-document that holds the
patch, or another command before it in the same list), as "The wrapper around a patch" refuses it for the `apply_patch` tool.

#### Scenario: Under each name and in each form
- GIVEN shell commands that run Codex's patch tool under each of its names, with the patch in a here-document and as an argument, that write the ledger, delete `.codex/hooks.json` or write `approvals:` into a `change.yaml`, and one that edits a file no rule protects
- WHEN the hook is asked
- THEN each of the first gets the answer the `apply_patch` call with the same patch gets, and the last passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch sent through the shell gets the answer the same apply_patch gets"`

#### Scenario: A patch it cannot take out
- GIVEN shell commands that run Codex's patch tool with a patch the hook cannot take out exactly
- WHEN the hook is asked
- THEN each is refused with the message of a hook that failed
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell patch the hook cannot take out is refused as a hook failure"`

#### Scenario: Something that could move the patch tool
- GIVEN shell commands that run Codex's patch tool with a readable patch after a `cd` into `ivk/` (by `&&`, `;` and in a subshell), behind `env`, and after another command in the same list
- WHEN the hook is asked
- THEN each is refused with the message of a hook that failed, also where the patch's paths, read from the session's folder, name no protected file
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell patch after anything that could move it is refused as a hook failure"`

## MODIFIED Criteria

### Criterion: The documentation names Codex and its limits
Serves: The documentation names the limits
The hooks page SHALL list the Codex hooks as covered, the Codex version the adapter was
written against, and that a hook that crashes or times out lets the call run, an untrusted
hook is skipped, and some tool paths run no hook, naming `js_repl` and the code-mode tools,
which Codex can turn on and which run code. It SHALL also say that a session started inside a
repository nested in the project runs no hook of the project, and that only the Codex hook
judges a call of Codex's patch tool as a patch. The pages of `hook`, `hooks` and `skills` SHALL
name Codex's files.

#### Scenario: The pages
- GIVEN `docs/hooks.md` and `docs/commands/hook.md`, `hooks.md` and `skills.md`
- WHEN they are read
- THEN the hooks page lists `codex pre-tool-use` and `codex stop`, a Codex version, the three limits, `js_repl` and code mode, the nested repository and the patch tool under another harness; and the command pages name `.codex/hooks.json` and `.agents/skills/ivk-spec/SKILL.md`
- CHECK: `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"`

## REMOVED Assumptions

### Assumption: The project folder of a Codex hook
Replaced by the criterion "The project folder is the launcher's": the launcher hands the hook
its project folder, and nothing found from the `cwd` of a call decides it.
