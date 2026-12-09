# Spec: fix-hints

## Criteria

### Criterion: Each issue is shown with its hint
Serves: Every issue code has a fix hint
Every issue `validate` reports SHALL be shown with a fix hint on the line under it. The
hint SHALL name the edit that resolves the issue, and SHALL be the agent's for a file the
agent writes and the owner's for an approved or canonical file.

#### Scenario: A spec with a scenario that has no check
- GIVEN an approved flow-2 change whose spec has a scenario without a CHECK line
- WHEN validate is run
- THEN the issue is followed by a line starting `Next (agent):` that says to add a `CHECK:` line
- CHECK: `npx vitest run tests/hints/output.test.ts -t "validate shows the agent's hint under an issue in a spec"`

#### Scenario: An approved intent with an issue
- GIVEN a change whose approved intent has an issue
- WHEN validate is run
- THEN the hint is the owner's: it names the file and `openintend approve` and tells the agent to stop
- CHECK: `npx vitest run tests/hints/output.test.ts -t "an issue in an approved intent is the owner's"`

### Criterion: Each refusal and usage error ends with the next step
Serves: Every refusal and usage error says the next step
Each refusal and each usage error SHALL end with a line `Next (agent): …` or
`Next (owner): …`. An owner's step SHALL name the owner's command and tell the agent to
stop.

#### Scenario: A usage error
- GIVEN a change
- WHEN gate is asked for an unknown step
- THEN stderr ends with `Next (agent):` naming the steps to use
- CHECK: `npx vitest run tests/hints/output.test.ts -t "a usage error ends with the next step"`

#### Scenario: A closed intent gate
- GIVEN a change whose intent is not approved
- WHEN gate intent is run
- THEN the answer ends with `Next (owner): openintend approve` and the agent is told to stop
- CHECK: `npx vitest run tests/hints/output.test.ts -t "a closed intent gate names the owner's command"`

#### Scenario: An owner command without a terminal
- GIVEN a change
- WHEN accept is run without an interactive terminal
- THEN the usage error ends with the owner's step: the same command, at an interactive terminal
- CHECK: `npx vitest run tests/hints/output.test.ts -t "an owner command without a terminal gives the step to the owner"`

#### Scenario: A refused archive
- GIVEN a flow-2 change whose checks have not passed
- WHEN archive is run
- THEN the refusal ends with the agent's next step, `openintend verify`
- CHECK: `npx vitest run tests/hints/output.test.ts -t "a refused archive ends with the next step"`

### Criterion: No hint breaks a rule
Serves: No message tells the implementer to break a rule
No agent hint SHALL name an owner command or tell the agent to edit a file the rules
protect. `status` SHALL give the repair of an unreadable `change.yaml` to the owner.

#### Scenario: The agent's hints in the sources
- GIVEN every agent hint in `src/` and every issue fix
- WHEN they are read
- THEN none names approve, accept, verdict, fidelity --review or override, or an edit of change.yaml, the ledger, a loop record or a canonical intent
- CHECK: `npx vitest run tests/hints/rules.test.ts -t "no agent hint names an owner command or a protected edit"`

#### Scenario: An unreadable change.yaml
- GIVEN a change whose change.yaml cannot be read
- WHEN status is run
- THEN the next step is the owner's and names `openintend approve`
- CHECK: `npx vitest run tests/hints/rules.test.ts -t "an unreadable change.yaml is the owner's to repair"`

### Criterion: JSON carries the hint as a field
Serves: Tools can read the hint
With `--json`, each issue, a closed gate, a refused archive and any refusal or usage
error SHALL carry the hint in a field `hint`, apart from the message.

#### Scenario: validate, gate and archive as JSON
- GIVEN a spec with an issue, a closed gate and a refused archive
- WHEN validate, gate and archive are run with --json
- THEN each issue, the gate and the archive answer have a `hint`
- CHECK: `npx vitest run tests/hints/output.test.ts -t "JSON carries the hint"`

#### Scenario: A usage error as JSON
- GIVEN a command with --json that fails with a usage error
- WHEN it is run through the CLI
- THEN stdout holds `error` with `exitCode`, `message` and `hint`
- CHECK: `npx vitest run tests/hints/output.test.ts -t "a usage error with --json prints the error as JSON"`

### Criterion: Hook refusals and guard findings carry a hint
Serves: Hook and guard findings carry a hint too
Each call the hook refuses and each finding the guard reports SHALL name the rule and end
with a hint saying what to do instead.

#### Scenario: The hook refuses
- GIVEN the hook rules
- WHEN an owner command, an edit of an approved file, an edit of the ledger and an edit of the hooks are checked
- THEN each refusal names its rule and has a `Next (` hint
- CHECK: `npx vitest run tests/hints/output.test.ts -t "each hook refusal carries a hint"`

#### Scenario: The guard finds a broken rule
- GIVEN a pull request that closes a gate, changes approvals and edits the ledger
- WHEN the guard compares it with its base
- THEN each finding has a `Next (` hint
- CHECK: `npx vitest run tests/hints/output.test.ts -t "each guard finding carries a hint"`

### Criterion: A test fails on a missing hint
Serves: A test keeps it complete
A test SHALL fail when a refusal or usage error is built without a hint, an exit `1` or
`2` result is built without the helpers that add one, or an issue code has no fix. The
documented issue-code table (`docs/commands/validate.md`, linked from the README) SHALL
show the hint of each code.

#### Scenario: The sources and the README
- GIVEN the sources and the documentation
- WHEN they are scanned
- THEN every refusal, usage error and exit result has a hint, every issue code has a fix, and the documentation shows it
- CHECK: `npx vitest run tests/hints/complete.test.ts`

## Constraint Checks

### Constraint: Exit codes and decisions are unchanged
- CHECK: `npx vitest run tests/invariants/command-exits.test.ts tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts`
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/commands/publish.test.ts tests/commands/validate.test.ts`

### Constraint: Hints are fixed text
- CHECK: `npx vitest run tests/hints/rules.test.ts -t "the same state gives the same hint"`

### Constraint: Existing JSON fields stay
- CHECK: `npx vitest run tests/hints/output.test.ts -t "existing JSON fields stay"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/hints/rules.test.ts -t "runtime dependencies stay commander and yaml"`
