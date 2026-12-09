# Spec delta: process-hooks

## MODIFIED Criteria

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
