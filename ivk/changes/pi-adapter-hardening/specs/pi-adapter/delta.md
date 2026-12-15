# Spec delta: pi-adapter

## ADDED Criteria

### Criterion: A path is resolved as Pi resolves it
Serves: The tool-call check reads a path the way Pi does
The hook SHALL resolve the path of a Pi `edit` or `write` call as Pi 1.10's tools do (`resolvePath` and `normalizePath`), and SHALL refuse a protected file named in any form Pi resolves to it, with the message it gives for the plain path. A path in a form the hook cannot resolve as Pi does SHALL be refused.

#### Scenario: Every form Pi resolves
- GIVEN strings naming the ledger, an approved intent, the extension file and `.pi/settings.json` in each form Pi 1.10's path resolution accepts, each with the file Pi's own resolution gives it
- WHEN the hook resolves each, and a Pi `write` names each
- THEN it gives the file Pi gives, and each write is refused as the write of the plain path is
- CHECK: `npx vitest run tests/pi-adapter/paths.test.ts -t "a path resolves to the file Pi resolves it to"`

#### Scenario: The forms Pi converts on Windows
- GIVEN the forms Pi converts only on Windows, with the platform given to the resolver
- WHEN they are resolved as on Windows and as on macOS
- THEN on Windows each gives the drive path Pi gives, and on macOS each stays the path Pi leaves it
- CHECK: `npx vitest run tests/pi-adapter/paths.test.ts -t "the forms Pi converts on Windows are converted only there"`

#### Scenario: A form it cannot resolve
- GIVEN a Pi `write` whose path is in a form the hook cannot decode as Pi does
- WHEN the hook is asked
- THEN it refuses the call
- CHECK: `npx vitest run tests/pi-adapter/paths.test.ts -t "a path the hook cannot resolve as Pi does is refused"`

### Criterion: A settings entry is matched as Pi matches it
Serves: The settings reader reads an entry the way Pi does
The settings reader SHALL normalise each `extensions` entry of `.pi/settings.json` as Pi 1.10 does before matching it, match it with Pi's rules, and count an entry whose form or separators it cannot match exactly as Pi does as turning the extension off. The hook, `ivk hooks status` and the guard SHALL act on that answer.

#### Scenario: Entries Pi normalises
- GIVEN `.pi/settings.json` texts whose `!` and `-` entries name the extension in each form Pi normalises before it matches, and whose separators differ from the plain form, and texts whose entries in those forms name another file
- WHEN they are read
- THEN each that names the extension turns it off, and the others leave it on
- CHECK: `npx vitest run tests/pi-adapter/settings.test.ts -t "an entry is read after the normalisation Pi applies"`

#### Scenario: The hook, status and the guard
- GIVEN those entries that turn the extension off
- WHEN a Pi agent writes each into `.pi/settings.json`, `ivk hooks status` runs in a project that holds one, and a pull request adds one
- THEN each write is refused, status reports Pi's checks as turned off, and the guard fails naming the Pi hook
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "an entry Pi normalises is refused, reported and fails the guard"`

## MODIFIED Criteria

### Criterion: The documentation names Pi and its limits
Serves: The documentation names the limits, The person is told about trust
The hooks page SHALL list Pi's two checks as covered, the Pi version the adapter was written
against, the trust step, and what stays open: an untrusted project and `--no-extensions` load no
check, Pi has no sandbox, so a program the agent runs can write any file, and Pi loads every
extension under `.pi/extensions/`, so one the agent adds there runs from Pi's next start. The
pages of `hook`, `hooks` and `skills` SHALL name Pi's files.

#### Scenario: The pages
- GIVEN `docs/hooks.md` and `docs/commands/hook.md`, `hooks.md` and `skills.md`
- WHEN they are read
- THEN the hooks page lists `pi pre-tool-use` and `pi stop`, a Pi version, `--approve`, `--no-extensions`, the missing sandbox and other extensions under `.pi/extensions/`; and the command pages name the extension file, Pi's project settings and the skill file Pi reads
- CHECK: `npx vitest run tests/pi-adapter/docs.test.ts -t "the documentation names Pi, its version and its limits"`
