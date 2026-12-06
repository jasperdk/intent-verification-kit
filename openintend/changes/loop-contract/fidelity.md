# Fidelity: loop-contract

Verified: run 3 at 2026-12-06T12:24:03.418Z, 14 of 18 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| loops | outcome | One command says whether the agent may stop | The loop command answers with an exit code, The answer follows from the state of the change | failed | yes |
| loops | outcome | A loop ends in one of four ways and each is recorded | The answer follows from the state of the change, Rounds and stops are recorded by the CLI, The loop file is written only by the CLI | failed | yes |
| loops | outcome | The owner sets how many rounds a loop gets | The budget is read from the change and written by new, The owner approves the budget and grants rounds by approving again | failed | yes |
| loops | outcome | An agent that is stuck can hand back to the owner | A block hands the change to the owner until it is answered | failed | yes |
| loops | outcome | status and loop agree | status shows the loop and writes nothing, status and loop read one decision | passed | yes |
| loops | outcome | The ledger shows what the loop cost | The archive line records what the loop cost | passed | yes |
| loops | outcome | The agent is told the contract | instructions loop prints the contract | passed | yes |
| loops | outcome | Recipes that were run | The README holds recipes that were run and the limits | failed | yes |
| loops | criterion | The loop command answers with an exit code | Continue while the checks have not passed, Stop before the approval, After a reopen both steps are printed, The answer as JSON, Through the built binary | failed | yes |
| loops | scenario | Continue while the checks have not passed | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | Stop before the approval | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | After a reopen both steps are printed | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | The answer as JSON | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | Through the built binary | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | criterion | The answer follows from the state of the change | Each state has its answer, An archived change | failed | yes |
| loops | scenario | Each state has its answer | `npx vitest run tests/loop` | passed | yes |
| loops | scenario | An archived change | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | criterion | Rounds and stops are recorded by the CLI | Events are numbered and kept in order, A round names the latest verify run, Asking again while waiting for the owner | failed | yes |
| loops | scenario | Events are numbered and kept in order | `npx vitest run tests/loop` | passed | yes |
| loops | scenario | A round names the latest verify run | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | Asking again while waiting for the owner | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | criterion | A broken loop file is never an answer | A file edited by hand or cut short, Wrong usage of the loop command | failed | yes |
| loops | scenario | A file edited by hand or cut short | `npx vitest run tests/loop` | passed | yes |
| loops | scenario | Wrong usage of the loop command | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | criterion | The budget is read from the change and written by new | Reading the key, A new change gets a budget | passed | yes |
| loops | scenario | Reading the key | `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed | yes |
| loops | scenario | A new change gets a budget | `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | yes |
| loops | criterion | The owner approves the budget and grants rounds by approving again | Rounds count since the owner's latest record, The budget is spent at the limit, A spent budget is the owner's step, The prompt states the budget, Approving again grants rounds, Nothing to approve while the loop runs, A stopped loop is approved only by a person who confirms | failed | yes |
| loops | scenario | Rounds count since the owner's latest record | `npx vitest run tests/loop` | passed | yes |
| loops | scenario | The budget is spent at the limit | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | A spent budget is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | yes |
| loops | scenario | The prompt states the budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | yes |
| loops | scenario | Approving again grants rounds | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | yes |
| loops | scenario | Nothing to approve while the loop runs | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | yes |
| loops | scenario | A stopped loop is approved only by a person who confirms | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | yes |
| loops | criterion | The budget is covered by the approval | A change without a budget hashes as before, The budget is part of the approval, An agent that raises the budget, This repository's recorded approvals | failed | yes |
| loops | scenario | A change without a budget hashes as before | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | yes |
| loops | scenario | The budget is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | yes |
| loops | scenario | An agent that raises the budget | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | This repository's recorded approvals | `npx vitest run tests/self.test.ts` | passed | yes |
| loops | criterion | A passing change is never stopped for the budget | The checks pass on the last round of the budget, A spent budget on a passing change, Not a reason to approve | failed | yes |
| loops | scenario | The checks pass on the last round of the budget | `npx vitest run tests/commands/loop.test.ts` | failed | yes |
| loops | scenario | A spent budget on a passing change | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | yes |
| loops | scenario | Not a reason to approve | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | yes |
| loops | criterion | A block hands the change to the owner until it is answered | A block is recorded and stops the loop, A lift ends it, An approval ends it, Answering a block by approving, A block answered and then a second block, Refused and wrong uses of block, A block is the owner's step | failed | yes |
| loops | scenario | A block is recorded and stops the loop | `npx vitest run tests/commands/block.test.ts` | failed | yes |
| loops | scenario | A lift ends it | `npx vitest run tests/commands/block.test.ts` | failed | yes |
| loops | scenario | An approval ends it | `npx vitest run tests/commands/block.test.ts` | failed | yes |
| loops | scenario | Answering a block by approving | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | yes |
| loops | scenario | A block answered and then a second block | `npx vitest run tests/loop` | passed | yes |
| loops | scenario | Refused and wrong uses of block | `npx vitest run tests/commands/block.test.ts` | failed | yes |
| loops | scenario | A block is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | yes |
| loops | criterion | status shows the loop and writes nothing | The loop line, A blocked change in the list, Status writes nothing | passed | yes |
| loops | scenario | The loop line | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | yes |
| loops | scenario | A blocked change in the list | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | yes |
| loops | scenario | Status writes nothing | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | yes |
| loops | criterion | status and loop read one decision | Generated sequences with loop steps | passed | yes |
| loops | scenario | Generated sequences with loop steps | `npx vitest run tests/invariants/loop-sequences.test.ts` | passed | yes |
| loops | criterion | The archive line records what the loop cost | A change that looped, A change that never asked the loop, The rounds column | passed | yes |
| loops | scenario | A change that looped | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | yes |
| loops | scenario | A change that never asked the loop | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | yes |
| loops | scenario | The rounds column | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | yes |
| loops | criterion | Lines without the loop keys read as unknown | An earlier archive line, Shown as unknown | passed | yes |
| loops | scenario | An earlier archive line | `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed | yes |
| loops | scenario | Shown as unknown | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | yes |
| loops | criterion | Blocks and the budget change no gate | A blocked change with a spent budget | passed | yes |
| loops | scenario | A blocked change with a spent budget | `npx vitest run tests/loop` | passed | yes |
| loops | criterion | instructions loop prints the contract | The loop instructions, The spec instructions | passed | yes |
| loops | scenario | The loop instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | yes |
| loops | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | yes |
| loops | criterion | The loop file is written only by the CLI | The hook, The guard | failed | yes |
| loops | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed | yes |
| loops | scenario | The guard | `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | failed | yes |
| loops | criterion | The README holds recipes that were run and the limits | The section and its limits, The walkthrough loops | failed | yes |
| loops | scenario | The section and its limits | `npx vitest run tests/loop` | passed | yes |
| loops | scenario | The walkthrough loops | `npx vitest run tests/walkthrough.test.ts` | failed | yes |
| loops | criterion | The narrowed checks of this spec name tests that exist | A check that names a test | passed | yes |
| loops | scenario | A check that names a test | `npx vitest run tests/loop` | passed | yes |
| loops | constraint | No harness code in the product | `npx vitest run tests/loop` | passed | yes |
| loops | constraint | Existing approvals hold | The budget is covered by the approval | failed | yes |
| loops | constraint | A passing loop asks the owner nothing new | A passing change is never stopped for the budget | failed | yes |
| loops | constraint | An agent cannot give itself rounds | The budget is covered by the approval | failed | yes |
| loops | constraint | A loop never ends only by passing | The owner approves the budget and grants rounds by approving again, A block hands the change to the owner until it is answered | failed | yes |
| loops | constraint | Blocks and budgets are not gates | Blocks and the budget change no gate | passed | yes |
| loops | constraint | Earlier ledger lines stay readable | Lines without the loop keys read as unknown | passed | yes |
| loops | constraint | The project's conventions | A broken loop file is never an answer, The narrowed checks of this spec name tests that exist | failed | yes |
| loops | assumption | Which checks run a whole file and which name tests |  |  | yes |
| loops | assumption | Recipes are checked by what the README says, not by running a harness |  |  | yes |
| loops | assumption | What counts as harness code |  |  | yes |
| loops | assumption | A round at the same instant as an approval |  |  | yes |
| loops | assumption | A block does not outrank a closed intent gate |  |  | yes |
| loops | assumption | A review decision also answers a block |  |  | yes |
| loops | assumption | Who may lift a block |  |  | yes |
| loops | assumption | The loop of a change that is refused elsewhere |  |  | yes |
| loops | assumption | spec_versions counts the archive's own run |  |  | yes |
| loops | assumption | The reference model gets its own sequence test |  |  | yes |

## Failures

### `npx vitest run tests/commands/loop.test.ts`: failed (exit 1)

```

 Test Files  1 failed (1)
      Tests  1 failed | 13 passed (14)
   Start at  13:25:28
   Duration  22.73s (tests 79%, transform 18%, import 3%)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/commands/loop.test.ts > through the built binary: 1 while there is work, 0 after the archive
TestTimeoutError: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/commands/loop.test.ts:237:1
    235| });
    236|
    237| test('through the built binary: 1 while there is work, 0 after the arc…
       | ^
    238|   const root = project(flow2Files('x', budget(20)));
    239|   approveIntentAs(root, 'x', 'test:reviewer', T(0));

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/commands/block.test.ts`: failed (exit 1)

```

 Test Files  1 failed (1)
      Tests  1 failed | 8 passed (9)
   Start at  13:28:22
   Duration  18.64s (tests 94%, transform 3%, import 2%)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/commands/block.test.ts > through the built binary, without a terminal
TestTimeoutError: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/commands/block.test.ts:150:1
    148| });
    149|
    150| test('through the built binary, without a terminal', () => {
       | ^
    151|   const root = approved();
    152|   const r = cli(root, ['block', 'x', '--reason', 'A and B conflict', '…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding|appending loop events is not a finding|an archived loop.yaml is not a finding"`: failed (exit 1)

```

 Test Files  1 failed (1)
      Tests  1 failed | 2 passed | 24 skipped (27)
   Start at  13:33:00
   Duration  53.74s (tests 98%, import 1%, transform 1%)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/ci-guard.test.ts > appending loop events is not a finding
TestTimeoutError: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/ci-guard.test.ts:327:1
    325| }, 60_000);
    326|
    327| test('appending loop events is not a finding', () => {
       | ^
    328|   const head = loopedProject();
    329|   const base = baseOf(head);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/walkthrough.test.ts`: failed (exit 1)

```

 Test Files  1 failed (1)
      Tests  1 failed | 3 passed (4)
   Start at  13:34:11
   Duration  187.03s (tests 99%)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/walkthrough.test.ts > the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change
TestTimeoutError: Test timed out in 60000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/walkthrough.test.ts:82:1
     80| // and real checks. Where the README has a person approve or give a ve…
     81| // uses a labelled test reviewer and a scripted terminal.
     82| test(
       | ^
     83|   'the handover walkthrough: intent, spec, verify, archive, a partly v…
     84|   async () => {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```
