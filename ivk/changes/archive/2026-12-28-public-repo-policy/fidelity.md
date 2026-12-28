# Fidelity: public-repo-policy

Verified: run 5 at 2026-12-28T14:39:45.638Z, 42 of 42 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| first-run | outcome | A missing tool stops the agent | A missing tool refuses the agent's call | passed |  |  |  |
| first-run | outcome | Hooks say when they work only here | Hooks that work only here say so | passed |  |  |  |
| first-run | outcome | After approving, you know what comes next | Approve says what happens next | passed |  |  |  |
| first-run | outcome | A missing label does not stop an approval | The label is made by the owner's step | passed |  |  |  |
| first-run | outcome | A project without GitHub can go on | The decision counts without GitHub | passed |  |  |  |
| first-run | outcome | Claude Code finds the rules | Claude Code is pointed to the rules | passed |  |  |  |
| first-run | outcome | An agent knows how to start | The instructions say how to start | passed |  |  |  |
| first-run | outcome | An empty change does not look ready | An empty change is reported | passed |  |  |  |
| first-run | outcome | A public repository is told what lets the guard start | Hooks name the policy a public repository needs, The hooks page lists the policy beside branch protection | passed | yes |  |  |
| first-run | criterion | A missing tool refuses the agent's call | An edit where the tool is missing, Installing passes, The agent may stop, The tool installed in the project or on the machine, Older installs are brought up to date | passed |  |  |  |
| first-run | scenario | An edit where the tool is missing | `npx vitest run tests/first-run/launcher.test.ts -t "a missing tool refuses an edit and a command"` | passed |  | regression | regression |
| first-run | scenario | Installing passes | `npx vitest run tests/first-run/launcher.test.ts -t "only npm ci passes while the tool is missing"` | passed |  | regression | regression |
| first-run | scenario | The agent may stop | `npx vitest run tests/first-run/launcher.test.ts -t "the stop hook lets the agent stop when the tool is missing"` | passed |  | regression | regression |
| first-run | scenario | The tool installed in the project or on the machine | `npx vitest run tests/first-run/launcher.test.ts -t "an installed tool answers through the launcher"` | passed |  | regression | regression |
| first-run | scenario | Older installs are brought up to date | `npx vitest run tests/first-run/launcher.test.ts -t "the earlier command is out of date and its replacement is no finding"` | passed |  | regression | regression |
| first-run | criterion | Hooks that work only here say so | A project that does not bring the tool, A project that brings it, A hook that runs a removed command | passed |  |  |  |
| first-run | scenario | A project that does not bring the tool | `npx vitest run tests/first-run/local-only.test.ts -t "hooks name a tool that is only on this machine"` | passed |  | regression | regression |
| first-run | scenario | A project that brings it | `npx vitest run tests/first-run/local-only.test.ts -t "a project that brings the tool gets no note"` | passed |  | regression | regression |
| first-run | scenario | A hook that runs a removed command | `npx vitest run tests/first-run/local-only.test.ts -t "a hook that runs a removed command is out of date"` | passed |  | regression | regression |
| first-run | criterion | Approve says what happens next | Before and after on GitHub, Other routes, The README | passed |  |  |  |
| first-run | scenario | Before and after on GitHub | `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on github"` | passed |  | regression | regression |
| first-run | scenario | Other routes | `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on the other routes"` | passed |  | regression | regression |
| first-run | scenario | The README | `npx vitest run tests/first-run/docs.test.ts -t "the readme says what follows an approval"` | passed |  | regression | regression |
| first-run | criterion | The label is made by the owner's step | A repository without the label, A label that cannot be created, A repository with the label, An agent cannot make it | passed |  |  |  |
| first-run | scenario | A repository without the label | `npx vitest run tests/first-run/label.test.ts -t "a missing label is created by the owner step"` | passed |  | regression | regression |
| first-run | scenario | A label that cannot be created | `npx vitest run tests/first-run/label.test.ts -t "a label that cannot be created is printed"` | passed |  | regression | regression |
| first-run | scenario | A repository with the label | `npx vitest run tests/first-run/label.test.ts -t "an existing label is left alone"` | passed |  | regression | regression |
| first-run | scenario | An agent cannot make it | `npx vitest run tests/first-run/label.test.ts -t "the hook refuses an agent that creates the label"` | passed |  | regression | regression |
| first-run | criterion | The decision counts without GitHub | No remote, The printed commit holds only the step's files | passed |  |  |  |
| first-run | scenario | No remote | `npx vitest run tests/first-run/local-route.test.ts -t "without a remote the decision counts in the folder"` | passed |  | regression | regression |
| first-run | scenario | The printed commit holds only the step's files | `npx vitest run tests/first-run/local-route.test.ts -t "the local commit holds only the named files"` | passed |  | regression | regression |
| first-run | criterion | Claude Code is pointed to the rules | No CLAUDE.md, The file a refusal names | passed |  |  |  |
| first-run | scenario | No CLAUDE.md | `npx vitest run tests/first-run/rules-file.test.ts -t "init points claude code to agents.md without a claude.md"` | passed |  | regression | regression |
| first-run | scenario | The file a refusal names | `npx vitest run tests/first-run/rules-file.test.ts -t "a refusal names a rules file that exists"` | passed |  | regression | regression |
| first-run | criterion | The instructions say how to start | The instructions block, The prompt | passed |  |  |  |
| first-run | scenario | The instructions block | `npx vitest run tests/first-run/start.test.ts -t "the instructions say how to start a change"` | passed |  | regression | regression |
| first-run | scenario | The prompt | `npx vitest run tests/first-run/start.test.ts -t "the readme has one prompt to paste"` | passed |  | regression | regression |
| first-run | criterion | An empty change is reported | A change with nothing in it, Approving everything, Changes that are not empty, init names a capability | passed |  |  |  |
| first-run | scenario | A change with nothing in it | `npx vitest run tests/first-run/empty.test.ts -t "an empty change is reported, not offered for approval"` | passed |  | regression | regression |
| first-run | scenario | Approving everything | `npx vitest run tests/first-run/empty.test.ts -t "approve all skips an empty change"` | passed |  | regression | regression |
| first-run | scenario | Changes that are not empty | `npx vitest run tests/first-run/empty.test.ts -t "a change of only a spec or a named capability is not empty"` | passed |  | regression | regression |
| first-run | scenario | init names a capability | `npx vitest run tests/first-run/empty.test.ts -t "init suggests a change with a capability"` | passed |  | regression | regression |
| first-run | criterion | Hooks name the policy a public repository needs | The guard workflow is installed, No guard workflow | passed | yes |  |  |
| first-run | scenario | The guard workflow is installed | `npx vitest run tests/first-run/actions-policy.test.ts -t "hooks name the actions policy a public repository needs"` | passed | yes | new | run 2 |
| first-run | scenario | No guard workflow | `npx vitest run tests/first-run/actions-policy.test.ts -t "no guard workflow, no policy note"` | passed | yes | new | run 2 |
| first-run | criterion | The hooks page lists the policy beside branch protection | The pages | passed | yes |  |  |
| first-run | scenario | The pages | `npx vitest run tests/first-run/actions-policy.test.ts -t "the hooks page lists the actions policy"` | passed | yes | new | run 2 |
| first-run | constraint | No local hook goes online for the tool | `npx vitest run tests/first-run/launcher.test.ts -t "no local hook asks a registry"` | passed |  | regression | regression |
| first-run | constraint | Nothing gets weaker | `npx vitest run tests/hooks tests/claude-hook.test.ts tests/ci-guard.test.ts` | passed |  | regression | regression |
| first-run | constraint | The README stays an overview | `npx vitest run tests/docs.test.ts -t "the README is no longer than 250 lines"` | passed |  | regression | regression |
| first-run | assumption | Missing means neither in the project nor on the path |  |  |  |  |  |
| first-run | assumption | A hook that runs a removed name is out of date |  |  |  |  |  |
| first-run | assumption | Risk statements make a change not empty |  |  |  |  |  |
| first-run | assumption | Only the approval says what comes next |  |  |  |  |  |
| first-run | assumption | The body of the policy that works |  |  | yes |  |  |
| first-run | assumption | Only the guard workflow is allowed the event |  |  | yes |  |  |
| first-run | assumption | The note does not ask GitHub |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Owner prompts are built once | project | current | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/first-run/launcher.test.ts -t "a missing tool refuses an edit and a command"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "only npm ci passes while the tool is missing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "the stop hook lets the agent stop when the tool is missing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "an installed tool answers through the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "the earlier command is out of date and its replacement is no finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/local-only.test.ts -t "hooks name a tool that is only on this machine"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/local-only.test.ts -t "a project that brings the tool gets no note"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/local-only.test.ts -t "a hook that runs a removed command is out of date"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on github"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on the other routes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/docs.test.ts -t "the readme says what follows an approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "a missing label is created by the owner step"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "a label that cannot be created is printed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "an existing label is left alone"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "the hook refuses an agent that creates the label"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/local-route.test.ts -t "without a remote the decision counts in the folder"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/local-route.test.ts -t "the local commit holds only the named files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/rules-file.test.ts -t "init points claude code to agents.md without a claude.md"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/rules-file.test.ts -t "a refusal names a rules file that exists"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/start.test.ts -t "the instructions say how to start a change"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/start.test.ts -t "the readme has one prompt to paste"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "an empty change is reported, not offered for approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "approve all skips an empty change"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "a change of only a spec or a named capability is not empty"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "init suggests a change with a capability"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/actions-policy.test.ts -t "hooks name the actions policy a public repository needs"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/actions-policy.test.ts -t "no guard workflow, no policy note"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/actions-policy.test.ts -t "the hooks page lists the actions policy"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "no local hook asks a registry"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks tests/claude-hook.test.ts tests/ci-guard.test.ts` | passed | 0 | 0 ms | 446 |
| `npx vitest run tests/docs.test.ts -t "the README is no longer than 250 lines"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

None.

## Failures

None.
