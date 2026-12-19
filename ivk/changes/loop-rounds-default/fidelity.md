# Fidelity: loop-rounds-default

Verified: run 4 at 2026-12-19T12:30:20.779Z, 32 of 32 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| loops | outcome | One command says whether the agent may stop | The loop command answers with an exit code, The answer follows from the state of the change | passed |  |  |  |
| loops | outcome | A loop ends in one of four ways and each is recorded | The answer follows from the state of the change, Rounds and stops are recorded by the CLI, The loop file is written only by the CLI | passed |  |  |  |
| loops | outcome | The owner sets how many rounds a loop gets | The budget is read from the change and written by new, The owner approves the budget and grants rounds by approving again | passed |  |  |  |
| loops | outcome | An agent that is stuck can hand back to the owner | A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | outcome | status and loop agree | status shows the loop and writes nothing, status and loop read one decision | passed |  |  |  |
| loops | outcome | The ledger shows what the loop cost | The archive line records what the loop cost | passed |  |  |  |
| loops | outcome | The agent is told the contract | instructions loop prints the contract | passed |  |  |  |
| loops | outcome | Recipes that were run | The README holds recipes that were run and the limits | passed |  |  |  |
| loops | outcome | A loop gets three rounds unless someone sets another number | The budget is read from the change and written by new, init writes the round budget | passed | yes |  |  |
| loops | outcome | The budget is shown with where it is set | The budget is shown with where it is set | passed | yes |  |  |
| loops | criterion | The loop command answers with an exit code | Continue while the checks have not passed, Stop before the approval, After a reopen both steps are printed, The answer as JSON, Through the built binary | passed |  |  |  |
| loops | scenario | Continue while the checks have not passed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Stop before the approval | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | After a reopen both steps are printed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | The answer as JSON | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Through the built binary | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | The answer follows from the state of the change | Each state has its answer, An archived change | passed |  |  |  |
| loops | scenario | Each state has its answer | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | An archived change | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | Rounds and stops are recorded by the CLI | Events are numbered and kept in order, A round names the latest verify run, Asking again while waiting for the owner | passed |  |  |  |
| loops | scenario | Events are numbered and kept in order | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | A round names the latest verify run | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Asking again while waiting for the owner | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | A broken loop file is never an answer | A file edited by hand or cut short, Wrong usage of the loop command | passed |  |  |  |
| loops | scenario | A file edited by hand or cut short | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | Wrong usage of the loop command | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | The budget is read from the change and written by new | Reading the key, A new change gets a budget, A budget written before the new default | passed | yes |  |  |
| loops | scenario | Reading the key | `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed |  | regression | regression |
| loops | scenario | A new change gets a budget | `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | yes | new | run 2 |
| loops | scenario | A budget written before the new default | `npx vitest run tests/commands/loop.test.ts -t "a budget written before the new default is kept"` | passed | yes | baseline | baseline |
| loops | criterion | The owner approves the budget and grants rounds by approving again | Rounds count since the owner's latest record, The budget is spent at the limit, A spent budget is the owner's step, The prompt states the budget, Approving again grants rounds, Nothing to approve while the loop runs, A stopped loop is approved only by a person who confirms | passed |  |  |  |
| loops | scenario | Rounds count since the owner's latest record | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | The budget is spent at the limit | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A spent budget is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | scenario | The prompt states the budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | Approving again grants rounds | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | Nothing to approve while the loop runs | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A stopped loop is approved only by a person who confirms | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | criterion | The budget is covered by the approval | A change without a budget hashes as before, The budget is part of the approval, An agent that raises the budget, This repository's recorded approvals | passed |  |  |  |
| loops | scenario | A change without a budget hashes as before | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | regression |
| loops | scenario | The budget is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | regression |
| loops | scenario | An agent that raises the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | This repository's recorded approvals | `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| loops | criterion | A passing change is never stopped for the budget | The checks pass on the last round of the budget, A spent budget on a passing change, Not a reason to approve | passed |  |  |  |
| loops | scenario | The checks pass on the last round of the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A spent budget on a passing change | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | scenario | Not a reason to approve | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | criterion | A block hands the change to the owner until it is answered | A block is recorded and stops the loop, A lift ends it, An approval ends it, Answering a block by approving, A block answered and then a second block, Refused and wrong uses of block, A block is the owner's step | passed |  |  |  |
| loops | scenario | A block is recorded and stops the loop | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | A lift ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | An approval ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | Answering a block by approving | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A block answered and then a second block | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | Refused and wrong uses of block | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | A block is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | criterion | status shows the loop and writes nothing | The loop line, A blocked change in the list, Status writes nothing | passed |  |  |  |
| loops | scenario | The loop line | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | scenario | A blocked change in the list | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | scenario | Status writes nothing | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | criterion | status and loop read one decision | Generated sequences with loop steps | passed |  |  |  |
| loops | scenario | Generated sequences with loop steps | `npx vitest run tests/invariants/loop-sequences.test.ts` | passed |  | regression | regression |
| loops | criterion | The archive line records what the loop cost | A change that looped, A change that never asked the loop, The rounds column | passed |  |  |  |
| loops | scenario | A change that looped | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | regression |
| loops | scenario | A change that never asked the loop | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | regression |
| loops | scenario | The rounds column | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | regression |
| loops | criterion | Lines without the loop keys read as unknown | An earlier archive line, Shown as unknown | passed |  |  |  |
| loops | scenario | An earlier archive line | `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed |  | regression | regression |
| loops | scenario | Shown as unknown | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | regression |
| loops | criterion | Blocks and the budget change no gate | A blocked change with a spent budget | passed |  |  |  |
| loops | scenario | A blocked change with a spent budget | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | criterion | instructions loop prints the contract | The loop instructions, The spec instructions | passed |  |  |  |
| loops | scenario | The loop instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | regression |
| loops | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | regression |
| loops | criterion | The loop file is written only by the CLI | The hook, The guard | passed |  |  |  |
| loops | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed |  | regression | regression |
| loops | scenario | The guard | `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed |  | regression | regression |
| loops | criterion | The README holds recipes that were run and the limits | The section and its limits, The walkthrough loops | passed |  |  |  |
| loops | scenario | The section and its limits | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | The walkthrough loops | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| loops | criterion | The narrowed checks of this spec name tests that exist | A check that names a test | passed |  |  |  |
| loops | scenario | A check that names a test | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | criterion | init writes the round budget | A new project, An existing config | passed | yes |  |  |
| loops | scenario | A new project | `npx vitest run tests/commands/init.test.ts -t "init writes the round budget"` | passed | yes | new | run 2 |
| loops | scenario | An existing config | `npx vitest run tests/commands/init.test.ts -t "init adds no round budget to an existing config"` | passed | yes | new | run 2 |
| loops | criterion | The budget is shown with where it is set | The prompt names the change's own budget, The help gives the default, The documentation gives the default and the places | passed | yes |  |  |
| loops | scenario | The prompt names the change's own budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt names the change's own budget"` | passed | yes | new | run 2 |
| loops | scenario | The help gives the default | `npx vitest run tests/commands/new.test.ts -t "the max-rounds help gives the default 3"` | passed | yes | new | run 2 |
| loops | scenario | The documentation gives the default and the places | `npx vitest run tests/docs.test.ts -t "the round budget default is 3 and where to set it"` | passed | yes | new | run 2 |
| loops | constraint | No harness code in the product | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | constraint | Existing approvals hold | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A passing loop asks the owner nothing new | A passing change is never stopped for the budget | passed |  |  |  |
| loops | constraint | An agent cannot give itself rounds | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A loop never ends only by passing | The owner approves the budget and grants rounds by approving again, A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | constraint | Blocks and budgets are not gates | Blocks and the budget change no gate | passed |  |  |  |
| loops | constraint | Earlier ledger lines stay readable | Lines without the loop keys read as unknown | passed |  |  |  |
| loops | constraint | The project's conventions | A broken loop file is never an answer, The narrowed checks of this spec name tests that exist | passed |  |  |  |
| loops | constraint | Budgets already set stay as they are | The budget is read from the change and written by new | passed | yes |  |  |
| loops | assumption | Which checks run a whole file and which name tests |  |  |  |  |  |
| loops | assumption | Recipes are checked by what the README says, not by running a harness |  |  |  |  |  |
| loops | assumption | What counts as harness code |  |  |  |  |  |
| loops | assumption | A round at the same instant as an approval |  |  |  |  |  |
| loops | assumption | A block does not outrank a closed intent gate |  |  |  |  |  |
| loops | assumption | A review decision also answers a block |  |  |  |  |  |
| loops | assumption | Who may lift a block |  |  |  |  |  |
| loops | assumption | The loop of a change that is refused elsewhere |  |  |  |  |  |
| loops | assumption | spec_versions counts the archive's own run |  |  |  |  |  |
| loops | assumption | The reference model gets its own sequence test |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Supersedes criterion: loops#R5 "The budget is read from the change and written by new" by "The budget is read from the change and written by new" (it serves other items)

## Baselines

- loops / scenario / A budget written before the new default: a change has always read its own `loop.max_rounds` as written; the check keeps it so once the default is 3

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/loop.test.ts` | passed | 0 | 5671 ms | 15 |
| `npx vitest run tests/loop` | passed | 0 | 5491 ms | 69 |
| `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed | 0 | 1125 ms | 9 |
| `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | 0 | 1497 ms | 3 |
| `npx vitest run tests/commands/loop.test.ts -t "a budget written before the new default is kept"` | passed | 0 | 1383 ms | 1 |
| `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | 0 | 1162 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | 0 | 6994 ms | 7 |
| `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | 0 | 1188 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 1690 ms | 3 |
| `npx vitest run tests/commands/block.test.ts` | passed | 0 | 3615 ms | 9 |
| `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | 0 | 4435 ms | 5 |
| `npx vitest run tests/invariants/loop-sequences.test.ts` | passed | 0 | 75443 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | 0 | 1515 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | 0 | 881 ms | 2 |
| `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed | 0 | 1108 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | 0 | 1539 ms | 2 |
| `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed | 0 | 1688 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed | 0 | 2777 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 12523 ms | 4 |
| `npx vitest run tests/commands/init.test.ts -t "init writes the round budget"` | passed | 0 | 1556 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "init adds no round budget to an existing config"` | passed | 0 | 1802 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt names the change's own budget"` | passed | 0 | 1369 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the max-rounds help gives the default 3"` | passed | 0 | 1275 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the round budget default is 3 and where to set it"` | passed | 0 | 1323 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1633 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 2448 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1268 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 1207 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1887 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 1264 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2800 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 1208 ms | 1 |

## Dropped checks

None.

## Failures

None.
