# Spec: event-commands

## Criteria

### Criterion: Each step fires its event after it has recorded its result
Serves: A project can name commands per event
When `config.yaml` names commands under `on.<event>`, the step of that event SHALL run
them, in the order listed and from the project root, after it has recorded its result:
`approved` once per change `approve` (or `approve --all`) recorded an approval for,
`verified` for `verify <change>` that records a passing run, `blocked` for a recorded
block, `accepted` for a recorded acceptance and `archived` for a published archive. A
failing run, a project-wide `verify`, a red run, `block --lift`, `archive --undo` and
an archive of an archived change SHALL fire nothing.

#### Scenario: verified runs a list in order from the project root
- GIVEN a project whose `on.verified` lists two commands that each append their name and working folder to a file
- WHEN `verify <change>` records a passing run from a subfolder of the project
- THEN the file holds the first command's line, then the second's, each with the project root as its folder
- CHECK: `npx vitest run tests/event-commands.test.ts -t "verified runs each command in order from the project root"`

#### Scenario: One command written as text
- GIVEN a project whose `on.verified` is one command, not a list
- WHEN `verify <change>` records a passing run
- THEN the command ran once
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a single command written as text runs"`

#### Scenario: A failing run, a red run and a project-wide verify fire nothing
- GIVEN a project whose `on.verified` writes a file
- WHEN `verify <change>` records a failing run, `verify <change> --red` runs, and `verify` runs for the whole project
- THEN the file was never written
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a failing run, a red run and a project-wide verify fire nothing"`

#### Scenario: block fires blocked and a lift fires nothing
- GIVEN a project whose `on.blocked` appends to a file
- WHEN `block <change> --reason "<text>"` runs, then `block <change> --lift`, then a second block is refused while one stands
- THEN the file holds one line, from the recorded block
- CHECK: `npx vitest run tests/event-commands.test.ts -t "block fires blocked and a lift or a refused block fires nothing"`

#### Scenario: archive fires archived and undo fires nothing
- GIVEN a verified change and a project whose `on.archived` appends to a file
- WHEN `archive <change>` runs, then `archive <change>` again, then `archive <change> --undo`
- THEN the file holds one line, from the first archive
- CHECK: `npx vitest run tests/event-commands.test.ts -t "archive fires archived and undo or a second archive fires nothing"`

#### Scenario: approve fires approved
- GIVEN a `flow: 2` change whose intent waits for approval and a project whose `on.approved` writes its input to a file
- WHEN the owner approves it at a terminal
- THEN the command ran once; an approval that is not confirmed fires nothing
- CHECK: `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"`

#### Scenario: approve --all fires once per approved change
- GIVEN three changes whose intents wait for approval, two answered approve and one skip
- WHEN `approve --all` runs
- THEN `approved` fired twice, once for each approved change
- CHECK: `npx vitest run tests/event-commands.test.ts -t "approve --all fires approved once per approved change"`

#### Scenario: accept fires accepted
- GIVEN a verified high-risk change with an unchecked row and a project whose `on.accepted` writes its input to a file
- WHEN the owner accepts it with gaps at a terminal
- THEN the command ran once
- CHECK: `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"`

### Criterion: The payload is the event as JSON on stdin
Serves: The command gets the event as JSON on stdin
Every event command SHALL read on stdin one JSON object with `version` `1`, `event`,
`change`, `risk` and `at`, followed by what the step recorded: `steps` and `by` for
`approved`, `run` with `n`, `checks`, `passed`, `failed` and `unchecked` for
`verified`, `reason` (and `item` when given) for `blocked`, `answer` and `reason` for
`accepted`, and `ledger`, the archive line as written, for `archived`.

#### Scenario: The verified payload
- GIVEN a change at risk standard verified at a fixed time with two passing checks
- WHEN its `verified` command reads stdin
- THEN it reads `{"version":1,"event":"verified","change":<id>,"risk":"standard","at":<time>,"run":{"n":1,"checks":2,"passed":2,"failed":0,"unchecked":0}}`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the verified payload carries the run's counts"`

#### Scenario: The blocked payload
- GIVEN a block with a reason and an item
- WHEN its `blocked` command reads stdin
- THEN it reads the common fields with `reason` and `item`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the blocked payload carries the reason"`

#### Scenario: The archived payload
- GIVEN an archive of a verified change
- WHEN its `archived` command reads stdin
- THEN `ledger` equals the last line of the ledger, parsed
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the archived payload carries the ledger line"`

#### Scenario: The approved and accepted payloads
- GIVEN an approval and an acceptance with gaps recorded at a terminal
- WHEN their commands read stdin
- THEN `approved` carries `steps: ["intent"]` and the approver's name as `by`, and `accepted` carries `answer: "accept-with-gaps"` and the reason given
- CHECK: `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"`

### Criterion: A failing event command is a warning
Serves: A failing event command never changes the step
An event command that exits other than `0` or cannot be started SHALL be reported on
stderr as `event <event>: "<command>" exited <code>` (or `could not start`), followed by
the last 20 lines of its output; the next command SHALL still run, and the step's
stdout and exit code SHALL be those it gives without event commands. A command that
exits `0` SHALL print nothing.

#### Scenario: A failing command is a warning and the next still runs
- GIVEN `on.blocked` lists a command that prints `boom` and exits `3`, then one that writes a file
- WHEN `block <change> --reason "<text>"` runs
- THEN it exits `0` with its usual stdout, stderr holds `event blocked: "<command>" exited 3` and `boom`, and the file was written
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a failing command is a warning and the next still runs"`

#### Scenario: A command that does not exist
- GIVEN `on.blocked` names a program that does not exist
- WHEN `block` runs
- THEN it exits `0` and stderr holds a warning that names the command and its exit code
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a missing program is a warning"`

#### Scenario: A succeeding command prints nothing
- GIVEN `on.verified` lists a command that prints to stdout and exits `0`
- WHEN `verify <change>` records a passing run
- THEN stdout and stderr are exactly what they are without an `on:` map
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a succeeding command prints nothing"`

#### Scenario: The warning keeps the last 20 lines
- GIVEN one failing command that prints 25 lines and one that prints 20
- WHEN their event fires
- THEN the first warning shows lines 6 to 25 and not line 5, the second all 20 lines
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the warning keeps the last 20 lines of output"`

#### Scenario: A config the step cannot read
- GIVEN `on.blocked` holds a number
- WHEN `block` runs
- THEN the block is recorded, it exits `0`, and stderr holds one warning that no event command ran
- CHECK: `npx vitest run tests/event-commands.test.ts -t "an on map the step cannot read is one warning"`

### Criterion: An event command has the time limit of a check
Serves: Each command has the time limit of a check
An event command SHALL be stopped, with every process it started, when it runs longer
than `verify.timeout_seconds`, and reported as `event <event>: "<command>" timed out
after <n>s`; a command that ends within the limit SHALL pass.

#### Scenario: A command past the limit is stopped
- GIVEN `verify.timeout_seconds: 1` and `on.blocked` naming a command that starts a process which writes a file after 3 seconds and waits for it
- WHEN `block` runs
- THEN it exits `0` within the limit and the grace, stderr says the command timed out after 1s, and 4 seconds later the file has not been written
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a command past the time limit is stopped with what it started"`

#### Scenario: A command within the limit passes
- GIVEN `verify.timeout_seconds: 2` and a command that sleeps half a second
- WHEN `block` runs
- THEN no warning is printed
- CHECK: `npx vitest run tests/event-commands.test.ts -t "a command within the time limit passes"`

### Criterion: verify and archive list the event commands in JSON
Serves: The JSON output of a step lists its event commands
With an `on:` map in `config.yaml`, `verify <change> --json` and `archive <change> --json`
SHALL hold an `events` key: one `{ "event", "command", "exitCode", "timedOut" }` per
event command that ran, in the order run, and `[]` when none ran.

#### Scenario: verify --json lists each command
- GIVEN `on.verified` lists a command that exits `0` and one that exits `4`
- WHEN `verify <change> --json` records a passing run
- THEN `events` is `[{event: verified, command: <first>, exitCode: 0, timedOut: false}, {…, exitCode: 4, …}]`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "verify --json lists the event commands that ran"`

#### Scenario: archive --json lists each command
- GIVEN `on.archived` names one command
- WHEN `archive <change> --json` publishes
- THEN `events` lists it with exit code `0`; a failing verify with `--json` lists `events: []`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "archive --json lists the event commands that ran"`

### Criterion: validate checks the on map
Serves: The map is checked
A project-wide `validate` SHALL report as an error with its line a key under `on:` that
is not `approved`, `verified`, `blocked`, `accepted` or `archived`, naming the nearest
event when one is close, and a value that is not a command or a list of commands (an
empty command, a number, a map, a list holding anything but non-empty text, or an
`on:` that is not a map); a command or a list of commands SHALL pass.

#### Scenario: An unknown event key
- GIVEN `on:` with the key `aproved` on line 3
- WHEN `validate` runs
- THEN it exits `1` with an error on line 3 that names `on.aproved` and suggests `approved`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "validate reports an unknown event as an error with its line"`

#### Scenario: Values that are not commands
- GIVEN `on.verified: 5`, `on.blocked: ""`, `on.archived` a list holding a map, each on its own line, and separately `on: notify`
- WHEN `validate` runs
- THEN each is a `config-invalid-value` error on its line, and `on: notify` one error on its line
- CHECK: `npx vitest run tests/event-commands.test.ts -t "validate reports a value that is not a command"`

#### Scenario: Valid maps
- GIVEN every event with one command or a list of commands
- WHEN `validate` runs
- THEN it reports no config issue
- CHECK: `npx vitest run tests/event-commands.test.ts -t "validate accepts commands and lists"`

### Criterion: The guard reports owner-event commands and the files they name
Serves: An agent cannot add a command to an owner event, Never an agent-settable bypass
`guard` SHALL report a finding, waived only by the label `owner-step`, when a pull
request adds a command under `on.approved` or `on.accepted` that the base does not
have there, or adds, changes or removes a file that a command under those events on
the base or the head names: a word of the command that is the path of a file in the
base or head tree, or `package.json` for `npm run <script>` and `npm <script>`.
Removing or reordering commands, and commands under `verified`, `blocked` and
`archived`, SHALL NOT be findings, and no change, risk or other file SHALL waive it.

#### Scenario: An added or changed owner-event command
- GIVEN a base whose `on.approved` is `notify.sh`
- WHEN the head adds `on.accepted: curl x`, or changes `on.approved` to `notify.sh --all`
- THEN each is a finding that names the event and the command, and is an owner-step finding
- CHECK: `npx vitest run tests/event-commands.test.ts -t "guard reports an added or changed owner-event command"`

#### Scenario: Removed, reordered and agent-event commands
- GIVEN a base with two commands under `on.approved`
- WHEN the head reorders them, then removes one, then adds commands under `verified`, `blocked` and `archived`
- THEN the guard reports nothing
- CHECK: `npx vitest run tests/event-commands.test.ts -t "guard passes removed and reordered commands and agent events"`

#### Scenario: A file an owner-event command names
- GIVEN `on.approved: node scripts/notify.mjs --quiet` on the base
- WHEN the head changes `scripts/notify.mjs`, or the head removes it, or the head adds `on.accepted: sh hooks/new.sh` together with that new file
- THEN each changed file is a finding naming the file and the command
- CHECK: `npx vitest run tests/event-commands.test.ts -t "guard reports a changed file an owner-event command names"`

#### Scenario: An npm script
- GIVEN `on.accepted: npm run notify` on the base
- WHEN the head changes `package.json`
- THEN it is a finding naming `package.json`
- CHECK: `npx vitest run tests/event-commands.test.ts -t "guard names package.json for an npm script"`

#### Scenario: Only the owner's label waives it
- GIVEN a head that adds an `on.approved` command inside an approved high-risk change that covers every zone
- WHEN the guard runs without the label and with it
- THEN without the label it is a violation; with it, a notice
- CHECK: `npx vitest run tests/event-commands.test.ts -t "only the owner-step label waives an owner-event finding"`

### Criterion: A project without an on map is unchanged
Serves: A project without an on map behaves as before
Without an `on:` key in `config.yaml`, no event command SHALL run, `verify <change>
--json` and `archive --json` SHALL have the keys they have today, no step SHALL print
anything new, and the guard SHALL report nothing about events.

#### Scenario: No on map
- GIVEN a project without `on:`
- WHEN `verify <change> --json`, `block` and `archive --json` run and the guard compares two such trees
- THEN the JSON has no `events` key, stderr of `block` is empty and the guard reports nothing
- CHECK: `npx vitest run tests/event-commands.test.ts -t "without an on map nothing changes"`

### Criterion: The command runs as the step's runner
Serves: Event commands run with the runner's permissions
An event command SHALL run in the environment of the process that ran the step, as a
check does.

#### Scenario: The step's environment
- GIVEN an environment variable set in the process that runs `block`
- WHEN the `blocked` command prints it to a file
- THEN the file holds its value
- CHECK: `npx vitest run tests/event-commands.test.ts -t "an event command runs in the step's environment"`

### Criterion: The record is written before the event fires
Serves: Records are written before events fire
An event command SHALL see the step's records already written: the verify run in
`verify.yaml` and `fidelity.md`, the block in `loop.yaml`, the ledger line and the
archived folder.

#### Scenario: Commands read the records
- GIVEN `on.verified`, `on.blocked` and `on.archived` commands that copy the step's record files
- WHEN each step runs
- THEN each copy holds the record the step wrote
- CHECK: `npx vitest run tests/event-commands.test.ts -t "an event command sees the step's records"`

### Criterion: The documentation describes event commands
Serves: The README documents event commands, Event commands run with the runner's permissions
`README.md` SHALL describe event commands in brief, with their permissions and the
guard's limit, and link the `config.yaml` page, which SHALL describe the `on:` map, the
five events, the payload with an example, the warning, the time limit, the guard
finding, the permissions, that what a command sends leaves the project, and that the
guard does not follow what a named file imports or calls.

#### Scenario: README and the config page
- GIVEN the repository's `README.md` and `docs/file-formats.md`
- WHEN they are read
- THEN each names what is listed above
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the documentation describes event commands"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"`

## Assumptions

### Assumption: The payload's risk is the change's declared risk
`risk` is the risk in `change.yaml` (or the project default), not the effective risk a
zone may raise; the intent names "its risk" and the declared risk is what a reader of
`change.yaml` sees.

### Assumption: The events key appears only with an on map
The design made `events` always present. The constraint that a project without an `on:`
map sees the same output as today decides it: `events` is present when `config.yaml`
has an `on:` key, and absent otherwise.

### Assumption: An unknown event key is an error, not a warning
Unknown config keys are warnings, so that a newer config works with an older version,
except under a map whose wrong key does harm unseen. The intent asks for an error for a
key under `on:`, so an unknown event is the error `config-unknown-key` with its nearest
name; `owner-step-publishing` says the same of `publish:`.

### Assumption: The ledger line is given as JSON
`ledger` holds the archive line as a JSON object, the same value as the line written,
so a reader does not parse a string inside the payload.

### Assumption: A refused or broken on map at step time is one warning
A step that finds `on:` it cannot use runs no event command and prints one warning;
it does not fail, because an event command cannot change the step.
