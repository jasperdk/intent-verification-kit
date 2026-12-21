# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The help of an owner command passes in every harness
Serves: An owner command's help passes, Nothing else passes
The shared shell rule SHALL let a command through when the words the CLI gets are exactly `approve`, `accept`, `verdict` or `override` with `--help` or `-h`, or `help` with one of those commands, with no other word and no redirect in that simple command, and SHALL refuse every other call of those commands, and every call of `fidelity --review` and `review`, as on the default branch. The Claude Code, Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: Help as the whole call
- GIVEN each of the four owner commands
- WHEN an agent's shell command is that command with `--help`, with `-h`, or `help` with that command, started as `ivk`, through `node` and through a package runner
- THEN the hook of each of the four harnesses lets it through
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "the help of an owner command passes in every harness"`

#### Scenario: Help beside anything more
- GIVEN the same four commands
- WHEN the help option comes with a change, a step, another option, `--`, a value or a redirect, or the command is `fidelity --review` or `review` with a help option
- THEN the hook of each harness refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "help beside anything more is refused as before"`

#### Scenario: Before a build
- GIVEN a worktree whose hook code is not built
- WHEN an agent runs the help of an owner command
- THEN the call is refused as every checked call is before a build
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "before a build the help is refused like every call"`

### Criterion: The help call records nothing
Serves: The help records nothing
For each of the four commands, the help call SHALL print the usage and exit `0`, and SHALL leave the project's files, its git history and its branches as they were, inside a project and outside one.

#### Scenario: Help leaves the project as it was
- GIVEN a project with an open change waiting for approval, and a folder that is no project
- WHEN each of the four help calls runs there, with no terminal attached
- THEN each prints the command's usage, exits `0`, and no file, commit or branch differs afterwards
- CHECK: `npx vitest run tests/owner-command-help/records-nothing.test.ts -t "the help of an owner command records nothing"`

### Criterion: The refusal and the rules name the help
Serves: The refusal names the help, The rules say the help may be read
A refusal of an owner command SHALL name that command's help call; the rules text `ivk init` writes, `docs/hooks.md` and the README SHALL say that the help may be run and records nothing.

#### Scenario: The refusal points to the help
- GIVEN an agent's call of an owner command with a change
- WHEN the hook refuses it
- THEN the refusal names the command the owner runs and the help call the agent may run
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "a refusal names the help of the command"`

#### Scenario: The texts say so
- GIVEN the rules text `ivk init` writes, `docs/hooks.md` and the README
- WHEN they are read
- THEN each says that the help of an owner command may be run and records nothing
- CHECK: `npx vitest run tests/owner-command-help/docs.test.ts -t "the rules and the documentation say the help may be read"`
