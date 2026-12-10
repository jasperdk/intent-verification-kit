# event-commands

## Intent

Nothing happens outside the repository when a change is approved, verified, blocked, accepted or archived. A project that wants a message in its chat, a ticket moved or a dashboard fed has to poll the ledger and the change folders.

This capability lets a project name shell commands per event in `openintend/config.yaml`, in the same way a check is a shell command: no plugin interface and no new dependency. An event command informs; it never changes the step that fired it. Success is that a project hears about each step as it happens, that a project which names nothing sees no difference, and that an agent cannot, without the owner's label, add or change a command that runs when the owner approves or accepts, or a repository file such a command names.

## Domain Context

- **Event:** one of `approved`, `verified`, `blocked`, `accepted` and `archived`, fired when the matching step has recorded its result.
- **Event command:** a shell command named under an event in the `on:` map of `config.yaml`. An event holds one command or a list.
- **Event payload:** the JSON an event command reads on stdin: the event, the change, its risk and what the step recorded.
- **Owner event:** `approved` and `accepted`, the events fired by steps only the owner runs.
- **Time limit of a check:** the time `verify` gives one check before it stops it.

## Outcomes

### Outcome: A project can name commands per event
An `on:` map in `config.yaml` with the keys `approved`, `verified`, `blocked`, `accepted` and `archived`, each holding one command or a list of commands. When the step of an event has recorded its result, its commands run in the order listed, from the project root. *My call:* `verified` fires only for `verify <change>` that records a passing run; a failing run, a project-wide `verify` and `archive --undo` fire nothing. `approve` that records approvals for several changes fires `approved` once per change.

### Outcome: The command gets the event as JSON on stdin
The payload names the event, the change and its risk, and what the step recorded: the approved steps for `approved`, the verify run's counts for `verified`, the reason for `blocked`, the answer for `accepted`, and the ledger line for `archived`. The payload carries a `version` so its shape can change later without breaking a reader.

### Outcome: A failing event command never changes the step
A command that exits other than `0`, cannot be started or runs out of time is reported as a warning on stderr with its exit code and the end of its output; the next command still runs, and the step's own output and exit code stand. A command that succeeds prints nothing. *My call:* an event command informs and cannot veto; a veto would be a new gate.

### Outcome: Each command has the time limit of a check
An event command that runs longer than a check may run is stopped, with what it started, and reported as a failure.

### Outcome: The JSON output of a step lists its event commands
`verify <change> --json` and `archive --json` list each event command that ran with its exit code. *My call:* `approve`, `accept` and `block` have no `--json` today and gain none; their event commands show only as warnings when they fail.

### Outcome: The map is checked
`validate` reports an event key that is not one of the five, and a value that is not a command or a list of commands, as an error with its line. `on` joins the keys that `strict-config` knows.

### Outcome: An agent cannot add a command to an owner event
The guard reports a finding when a pull request adds or changes a command under an owner event, or adds, changes or removes a repository file that a command under an owner event names, unless the pull request carries the owner's `owner-step` label. A file is named when a word of the command is the path of a file in the repository, or the command is `npm run <script>` or `npm <script>` (then `package.json` is named). Removing a command is not a finding. *My call:* commands under `verified`, `blocked` and `archived` are not findings: those steps are run by the agent, so a command there gives it nothing it could not run itself. *My call:* the guard does not follow what a named file imports or calls; that limit is documented, not checked (see the README outcome).

### Outcome: The README documents event commands
`README.md` and the documentation page for `config.yaml` describe the `on:` map, the events, the payload with an example, the warning, the time limit, the guard finding, and that event commands run with the permissions of whoever runs the step. It says that the guard sees only the files an owner-event command names, not what they import or call, so an owner-event command should be a program outside the repository or a self-contained file that imports nothing else from it.

## Constraints

### Constraint: A project without an on map behaves as before
With no `on:` key, nothing runs, and every command and the guard give the same output and exit codes as today.

### Constraint: Event commands run with the runner's permissions
An event command runs as the person or agent who ran the step, with that environment, as a check does. The README says so.

### Constraint: Never an agent-settable bypass
No option, environment variable or file an agent can set waives the owner-event finding. Only the owner's label does.

### Constraint: Records are written before events fire
An event fires only after the step has written everything it records, so a command that fails, hangs or is stopped cannot leave a step half recorded.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

A JavaScript plugin API. Commands that can refuse or delay a step. Events for steps other than the five, such as `new`, `verdict`, `override` or `loop`. Adding `--json` to `approve`, `accept` or `block`. A hook rule for `config.yaml`: as for the zones, the guard is the check that binds. Retrying a failed command, or running commands in the background after the step exits.

## Ethical Considerations

The people affected are owners, who run `approve` and `accept` on their own machine, and teams who rely on the messages. The harm to avoid is an agent that plants a command that runs with the owner's permissions when the owner approves: that is why commands under owner events, and the files they name, are a finding only the owner's label waives. Code that a named file reaches indirectly is beyond what the guard can see, which the README states so that an owner keeps such commands self-contained. A payload may carry a block's reason or a change's ID to a chat or a ticket outside the repository; the README should say that whatever a command sends leaves the project, so a team chooses where it goes. An event command that silently stops working would mislead a team that relies on it, which is why a failure is always a warning and never silent.
