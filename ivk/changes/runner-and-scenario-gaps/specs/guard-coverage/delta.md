# Spec delta: guard-coverage

## ADDED Criteria

### Criterion: The hook reads a runner's line to its end
Serves: A runner's line is read to its end
The tool-call hook SHALL refuse an owner-only command given to a package runner however
the line separates the package from the command, and when the program is named like one
of the runner's own words, for each runner it knows and for a package given by name or by
address. A command of the CLI that is not owner-only, through the same lines, SHALL pass.

#### Scenario: A separator before the command
- GIVEN runner lines for each known runner in which an end-of-options marker stands between the package and an owner-only command, with and without options before the runner's own word
- WHEN the hook is asked about each through a shell call
- THEN each is refused, and the same lines with `status` instead of the owner-only command pass
- CHECK: `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"`

#### Scenario: A program named like a runner's word
- GIVEN runner lines whose package is an address and whose program is named like one of the runner's own words, followed by an owner-only command
- WHEN the hook is asked about each
- THEN each is refused, and the same lines with `status` pass
- CHECK: `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"`

#### Scenario: What was refused stays refused
- GIVEN the runner lines of #410 and #414: a version after the name, an address with a branch, another repository or a git URL, options before the runner's own word, and a command passed as text
- WHEN the hook is asked about each
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"`
- BASELINE: #410 and #414 made the hook refuse these lines before this change; the check keeps them refused beside the new readings
