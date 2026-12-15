# Spec delta: codex-adapter

## ADDED Criteria

### Criterion: The off switch is read as Codex reads it
Serves: The off switch is read the way Codex reads it
The reader SHALL decide whether a `.codex/config.toml` text turns hooks off as Codex 0.166's
own reading of the file does, and SHALL count a text it cannot read exactly as Codex does as
turning hooks off. The hook, `ivk hooks status` and the guard SHALL act on that answer.

#### Scenario: Forms Codex reads
- GIVEN `config.toml` texts that set the hooks feature in each form of key, table header, string and inline table that Codex's own reading accepts, each with the answer Codex's own parser gives, and texts in those forms that leave hooks on
- WHEN the reader reads each
- THEN each text Codex reads as off is read as off, each plain text Codex reads as on is read as on, and a text the reader cannot read exactly is read as off
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "the config reader gives Codex's answer or off"`

#### Scenario: The hook, status and the guard
- GIVEN those texts that turn hooks off
- WHEN a Codex agent writes each into `.codex/config.toml` by a patch, `ivk hooks status` runs in a project that holds one, and a pull request adds one
- THEN each write is refused naming Intent Verification Kit's hooks, status reports the Codex hooks as turned off, and the guard fails naming the Codex hook
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a config Codex reads as off is refused, reported and fails the guard"`

### Criterion: Codex settings files in subfolders are guarded
Serves: A Codex settings file in a subfolder is guarded too
The hook SHALL refuse a change that turns hooks off in the `.codex/config.toml` of any folder in
the project, and adding or changing a `.codex/hooks.json` below the project folder, as it
refuses weakening the project's own; edits that leave hooks on SHALL pass. The guard SHALL read
every such file in the tree and report the same.

#### Scenario: Edits through a tool call
- GIVEN a project with the Codex hooks installed
- WHEN an agent writes, by a patch and by a shell command, a subfolder's `.codex/config.toml` that turns hooks off, or adds a subfolder's `.codex/hooks.json`, and another sets only a model in a subfolder's `.codex/config.toml`
- THEN each of the first is refused naming Intent Verification Kit's hooks, and the last passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a Codex settings file in a subfolder is guarded as the root's"`

#### Scenario: The guard
- GIVEN a base with the Codex hooks installed
- WHEN a branch adds a subfolder's `.codex/config.toml` that turns hooks off, and another adds a subfolder's `.codex/hooks.json`
- THEN the guard reports each as a weakened hook and fails
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reads the Codex settings files of every folder"`

### Criterion: The project folder is the work tree's
Serves: The project folder cannot be moved
The hook SHALL take the project folder as the top of the git work tree that holds the session's
folder, or, outside git, as the nearest folder at or above it that holds `ivk/`. A `.codex/`
folder below it SHALL NOT change it.

#### Scenario: A hooks file in a subfolder
- GIVEN a project with the Codex hooks installed, and a subfolder that holds a `.codex/hooks.json`
- WHEN a Codex call from that subfolder writes the ledger by a patch, and another deletes the project's `.codex/hooks.json`, each by a path relative to the subfolder
- THEN each is refused as the same call from the project folder is
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hooks file in a subfolder does not move the project folder"`

#### Scenario: Outside git
- GIVEN a project that is not in a git work tree, with a subfolder that holds a `.codex/hooks.json`
- WHEN a Codex call from that subfolder writes the ledger by a patch
- THEN the project folder is the one that holds `ivk/`, and the write is refused
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "outside git the project folder is the one that holds ivk"`

### Criterion: A patch sent through the shell is judged as a patch
Serves: A patch is judged however it is sent, A patch is judged by what it leaves
The hook SHALL find, in a Codex shell command, each command that runs Codex's patch tool under
any name Codex runs it by, and SHALL judge its patch as it judges an `apply_patch` call with that
patch. A command whose patch text it cannot take out exactly SHALL be refused as a hook failure,
and so SHALL a command where anything could change the folder the patch tool runs in or the input
it reads (a `cd`, a subshell, `env`, a redirection, or another command before it in the same
list), as "The wrapper around a patch" refuses it for the `apply_patch` tool.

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
which Codex can turn on and which run code; the pages of `hook`, `hooks` and `skills` SHALL
name Codex's files.

#### Scenario: The pages
- GIVEN `docs/hooks.md` and `docs/commands/hook.md`, `hooks.md` and `skills.md`
- WHEN they are read
- THEN the hooks page lists `codex pre-tool-use` and `codex stop`, a Codex version, the three limits, `js_repl` and code mode; and the command pages name `.codex/hooks.json` and `.agents/skills/ivk-spec/SKILL.md`
- CHECK: `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"`

## REMOVED Assumptions

### Assumption: The project folder of a Codex hook
Replaced by the criterion "The project folder is the work tree's": a nearer `.codex/hooks.json`
no longer decides the project folder.
