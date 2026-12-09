# Spec delta: process-hooks

## MODIFIED Criteria

### Criterion: The owner applies an edit at a terminal
Serves: The owner has a way through, Never an agent-settable bypass
`openintend override <change> <file> --from <path>` SHALL require an interactive
terminal, SHALL show the diff and ask before writing, SHALL write only an approved
file of the named open change, SHALL refuse a `change.yaml` whose approvals or reviews
would change, SHALL store no permission, and SHALL leave the gates the edit closes
closed.

#### Scenario: No terminal
- GIVEN an approved change and a proposed intent file
- WHEN `override` runs without a terminal
- THEN it exits `2` and the intent file is unchanged
- CHECK: `npx vitest run tests/commands/override.test.ts -t "terminal"`

#### Scenario: Confirmed and declined
- GIVEN the same at a terminal
- WHEN the owner declines, then confirms
- THEN the file is unchanged, then equals the proposal, the diff was shown, and the intent gate is closed
- CHECK: `npx vitest run tests/commands/override.test.ts -t "confirm"`

#### Scenario: Not an approved file, or an approval smuggled in
- GIVEN a `loop.yaml` path, a path outside the change, and a `change.yaml` proposal with an added approval
- WHEN `override` runs at a terminal
- THEN each is refused and nothing is written
- CHECK: `npx vitest run tests/commands/override.test.ts -t "refuse"`

#### Scenario: An agent cannot run it
- GIVEN the tool-call hook
- WHEN an agent runs `openintend override demo intents/cap/intent.md --from x`
- THEN it is refused as an owner step
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "override"`

### Criterion: The README documents the hooks
Serves: The README documents it, Harnesses are named honestly
The documentation page on hooks (`docs/hooks.md`) and the pages of the commands, all
linked from `README.md`, SHALL describe `guard`, `hook`, `hooks install`, `hooks status` and
`override`, what is installed where, the harnesses covered, and the limits.

#### Scenario: The sections exist
- GIVEN `docs/hooks.md` and the pages of `hooks`, `hook`, `guard` and `override`
- WHEN they are read
- THEN they name each command and `docs/hooks.md` has a "Limits of the hooks" section
- CHECK: `npx vitest run tests/readme.test.ts -t "hooks"`
