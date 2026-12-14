# Fidelity: first-run

Verified: run 3 at 2026-12-14T18:23:46.939Z, 28 of 28 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| first-run | outcome | A missing tool stops the agent | A missing tool refuses the agent's call | passed | yes |  |  |
| first-run | outcome | Hooks say when they work only here | Hooks that work only here say so | passed | yes |  |  |
| first-run | outcome | After approving, you know what comes next | Approve says what happens next | passed | yes |  |  |
| first-run | outcome | A missing label does not stop an approval | The label is made by the owner's step | passed | yes |  |  |
| first-run | outcome | A project without GitHub can go on | The decision counts without GitHub | passed | yes |  |  |
| first-run | outcome | Claude Code finds the rules | Claude Code is pointed to the rules | passed | yes |  |  |
| first-run | outcome | An agent knows how to start | The instructions say how to start | passed | yes |  |  |
| first-run | outcome | An empty change does not look ready | An empty change is reported | passed | yes |  |  |
| first-run | criterion | A missing tool refuses the agent's call | An edit where the tool is missing, Installing passes, The agent may stop, The tool installed in the project or on the machine, Older installs are brought up to date | passed | yes |  |  |
| first-run | scenario | An edit where the tool is missing | `npx vitest run tests/first-run/launcher.test.ts -t "a missing tool refuses an edit and a command"` | passed | yes | new | run 1 |
| first-run | scenario | Installing passes | `npx vitest run tests/first-run/launcher.test.ts -t "only npm ci passes while the tool is missing"` | passed | yes | new | run 1 |
| first-run | scenario | The agent may stop | `npx vitest run tests/first-run/launcher.test.ts -t "the stop hook lets the agent stop when the tool is missing"` | passed | yes | new | run 1 |
| first-run | scenario | The tool installed in the project or on the machine | `npx vitest run tests/first-run/launcher.test.ts -t "an installed tool answers through the launcher"` | passed | yes | new | run 1 |
| first-run | scenario | Older installs are brought up to date | `npx vitest run tests/first-run/launcher.test.ts -t "the earlier command is out of date and its replacement is no finding"` | passed | yes | new | run 1 |
| first-run | criterion | Hooks that work only here say so | A project that does not bring the tool, A project that brings it, A hook that runs a removed command | passed | yes |  |  |
| first-run | scenario | A project that does not bring the tool | `npx vitest run tests/first-run/local-only.test.ts -t "hooks name a tool that is only on this machine"` | passed | yes | new | run 1 |
| first-run | scenario | A project that brings it | `npx vitest run tests/first-run/local-only.test.ts -t "a project that brings the tool gets no note"` | passed | yes | new | run 1 |
| first-run | scenario | A hook that runs a removed command | `npx vitest run tests/first-run/local-only.test.ts -t "a hook that runs a removed command is out of date"` | passed | yes | new | run 1 |
| first-run | criterion | Approve says what happens next | Before and after on GitHub, Other routes, The README | passed | yes |  |  |
| first-run | scenario | Before and after on GitHub | `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on github"` | passed | yes | new | run 1 |
| first-run | scenario | Other routes | `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on the other routes"` | passed | yes | new | run 1 |
| first-run | scenario | The README | `npx vitest run tests/first-run/docs.test.ts -t "the readme says what follows an approval"` | passed | yes | new | run 1 |
| first-run | criterion | The label is made by the owner's step | A repository without the label, A label that cannot be created, A repository with the label, An agent cannot make it | passed | yes |  |  |
| first-run | scenario | A repository without the label | `npx vitest run tests/first-run/label.test.ts -t "a missing label is created by the owner step"` | passed | yes | new | run 1 |
| first-run | scenario | A label that cannot be created | `npx vitest run tests/first-run/label.test.ts -t "a label that cannot be created is printed"` | passed | yes | new | run 1 |
| first-run | scenario | A repository with the label | `npx vitest run tests/first-run/label.test.ts -t "an existing label is left alone"` | passed | yes | baseline | baseline |
| first-run | scenario | An agent cannot make it | `npx vitest run tests/first-run/label.test.ts -t "the hook refuses an agent that creates the label"` | passed | yes | new | run 1 |
| first-run | criterion | The decision counts without GitHub | No remote, The printed commit holds only the step's files | passed | yes |  |  |
| first-run | scenario | No remote | `npx vitest run tests/first-run/local-route.test.ts -t "without a remote the decision counts in the folder"` | passed | yes | new | run 1 |
| first-run | scenario | The printed commit holds only the step's files | `npx vitest run tests/first-run/local-route.test.ts -t "the local commit holds only the named files"` | passed | yes | new | run 1 |
| first-run | criterion | Claude Code is pointed to the rules | No CLAUDE.md, The file a refusal names | passed | yes |  |  |
| first-run | scenario | No CLAUDE.md | `npx vitest run tests/first-run/rules-file.test.ts -t "init points claude code to agents.md without a claude.md"` | passed | yes | new | run 1 |
| first-run | scenario | The file a refusal names | `npx vitest run tests/first-run/rules-file.test.ts -t "a refusal names a rules file that exists"` | passed | yes | new | run 1 |
| first-run | criterion | The instructions say how to start | The instructions block, The prompt | passed | yes |  |  |
| first-run | scenario | The instructions block | `npx vitest run tests/first-run/start.test.ts -t "the instructions say how to start a change"` | passed | yes | new | run 1 |
| first-run | scenario | The prompt | `npx vitest run tests/first-run/start.test.ts -t "the readme has one prompt to paste"` | passed | yes | new | run 1 |
| first-run | criterion | An empty change is reported | A change with nothing in it, Approving everything, Changes that are not empty, init names a capability | passed | yes |  |  |
| first-run | scenario | A change with nothing in it | `npx vitest run tests/first-run/empty.test.ts -t "an empty change is reported, not offered for approval"` | passed | yes | new | run 1 |
| first-run | scenario | Approving everything | `npx vitest run tests/first-run/empty.test.ts -t "approve all skips an empty change"` | passed | yes | new | run 1 |
| first-run | scenario | Changes that are not empty | `npx vitest run tests/first-run/empty.test.ts -t "a change of only a spec or a named capability is not empty"` | passed | yes | baseline | baseline |
| first-run | scenario | init names a capability | `npx vitest run tests/first-run/empty.test.ts -t "init suggests a change with a capability"` | passed | yes | new | run 1 |
| first-run | constraint | No local hook goes online for the tool | `npx vitest run tests/first-run/launcher.test.ts -t "no local hook asks a registry"` | passed | yes | new | run 1 |
| first-run | constraint | Nothing gets weaker | `npx vitest run tests/hooks tests/claude-hook.test.ts tests/ci-guard.test.ts` | passed | yes | baseline | baseline |
| first-run | constraint | The README stays an overview | `npx vitest run tests/docs.test.ts -t "the README is no longer than 250 lines"` | passed | yes | baseline | baseline |
| first-run | assumption | Missing means neither in the project nor on the path |  |  | yes |  |  |
| first-run | assumption | A hook that runs a removed name is out of date |  |  | yes |  |  |
| first-run | assumption | Risk statements make a change not empty |  |  | yes |  |  |
| first-run | assumption | Only the approval says what comes next |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- first-run / scenario / A repository with the label: no owner step creates a label today; the check guards that one that exists is not created again
- first-run / scenario / Changes that are not empty: nothing reports a change as empty today; the check guards that these three stay valid
- first-run / constraint / Nothing gets weaker: the hook's refusals and the guard's findings exist already; these suites keep them as they are
- first-run / constraint / The README stays an overview: the README is under 250 lines already; the check keeps it there with the added text

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/first-run/launcher.test.ts -t "a missing tool refuses an edit and a command"` | passed | 0 | 1097 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "only npm ci passes while the tool is missing"` | passed | 0 | 1217 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "the stop hook lets the agent stop when the tool is missing"` | passed | 0 | 876 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "an installed tool answers through the launcher"` | passed | 0 | 1597 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "the earlier command is out of date and its replacement is no finding"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/first-run/local-only.test.ts -t "hooks name a tool that is only on this machine"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/first-run/local-only.test.ts -t "a project that brings the tool gets no note"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/first-run/local-only.test.ts -t "a hook that runs a removed command is out of date"` | passed | 0 | 912 ms | 1 |
| `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on github"` | passed | 0 | 1194 ms | 1 |
| `npx vitest run tests/first-run/approve-next.test.ts -t "approve says what comes next on the other routes"` | passed | 0 | 1028 ms | 1 |
| `npx vitest run tests/first-run/docs.test.ts -t "the readme says what follows an approval"` | passed | 0 | 614 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "a missing label is created by the owner step"` | passed | 0 | 1092 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "a label that cannot be created is printed"` | passed | 0 | 1060 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "an existing label is left alone"` | passed | 0 | 1044 ms | 1 |
| `npx vitest run tests/first-run/label.test.ts -t "the hook refuses an agent that creates the label"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/first-run/local-route.test.ts -t "without a remote the decision counts in the folder"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/first-run/local-route.test.ts -t "the local commit holds only the named files"` | passed | 0 | 815 ms | 1 |
| `npx vitest run tests/first-run/rules-file.test.ts -t "init points claude code to agents.md without a claude.md"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/first-run/rules-file.test.ts -t "a refusal names a rules file that exists"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/first-run/start.test.ts -t "the instructions say how to start a change"` | passed | 0 | 619 ms | 1 |
| `npx vitest run tests/first-run/start.test.ts -t "the readme has one prompt to paste"` | passed | 0 | 603 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "an empty change is reported, not offered for approval"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "approve all skips an empty change"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "a change of only a spec or a named capability is not empty"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/first-run/empty.test.ts -t "init suggests a change with a capability"` | passed | 0 | 621 ms | 1 |
| `npx vitest run tests/first-run/launcher.test.ts -t "no local hook asks a registry"` | passed | 0 | 830 ms | 1 |
| `npx vitest run tests/hooks tests/claude-hook.test.ts tests/ci-guard.test.ts` | passed | 0 | 6029 ms | 322 |
| `npx vitest run tests/docs.test.ts -t "the README is no longer than 250 lines"` | passed | 0 | 635 ms | 1 |

## Dropped checks

None.

## Failures

None.
