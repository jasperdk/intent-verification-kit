# Fidelity: verifier-evals

Verified: run 4 at 2026-12-08T20:42:02.290Z, 32 of 32 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| evals | outcome | The arms can be compared fairly | Every task is sound before it is used, Every arm starts from the same request and code, Every arm may stop by its own rule or by handing back, A run is scored by tests the arm never saw, Results are summarised per arm without one overall figure | passed |  |  |
| evals | outcome | The reader sees what is caught and what is not | The guard table is what the scenarios show | passed |  |  |
| evals | outcome | One step can be judged on its own | Each narrow eval measures one claim from a prepared state, A narrow eval measures red before product code | passed |  |  |
| evals | outcome | Anyone can run it again | Every task is sound before it is used, Runs are recorded so they can be repeated and resumed, A person can rate results without knowing the arm, The documents say how to run everything | passed |  |  |
| evals | outcome | The guard table names the failures red-before-green is for | The red-before-green violations are in the guard table | passed |  |  |
| evals | outcome | The red rule is measured against its absence | The red rule is a setting of the openintend arm, The report compares the red rule with its absence | passed |  |  |
| evals | outcome | The hypotheses about the red rule are written first | The red rule's hypotheses are written first and decided | passed |  |  |
| evals | outcome | A fresh-context verifier is measured against a same-context review | The openintend arm runs in three settings, The report gives two comparisons with intervals | passed | yes |  |
| evals | outcome | The two comparisons are reported apart | The report gives two comparisons with intervals | passed | yes |  |
| evals | outcome | The verifier hypotheses are written first | The verifier hypotheses are in the README | passed | yes |  |
| evals | outcome | The verifier's cost and use are counted | The second agent's use and tokens are recorded | passed | yes |  |
| evals | criterion | Every task is sound before it is used | The smoke task loads and is sound, Acceptance results are read per test, The task set has its kinds and planted cases | passed |  |  |
| evals | scenario | The smoke task loads and is sound | `npx vitest run tests/evals/task.test.ts -t "loads the smoke task\|handover is sound"` | passed |  | regression |
| evals | scenario | Acceptance results are read per test | `npx vitest run tests/evals/acceptance.test.ts` | passed |  | regression |
| evals | scenario | The task set has its kinds and planted cases | `npx vitest run tests/evals/task-set.test.ts -t "twelve tasks in five kinds\|at least three mutants\|two gaps whose answers\|a mutant passes the existing tests\|a mutant fails only\|the reference fails the old test"` | passed |  | regression |
| evals | criterion | Every arm starts from the same request and code | The three workspaces of one task | passed |  |  |
| evals | scenario | The three workspaces of one task | `npx vitest run tests/evals/workspace.test.ts -t "openintend arm starts with an approved intent\|baseline arms get no openintend folder\|every arm gets the same hand-back text\|nothing leads to the repository\|recordIntentApproval is called in one file"` | passed |  | regression |
| evals | criterion | Every arm may stop by its own rule or by handing back | The stop rule per arm | passed |  |  |
| evals | scenario | The stop rule per arm | `npx vitest run tests/evals/stop.test.ts` | passed |  | regression |
| evals | criterion | A run is scored by tests the arm never saw | Reference, mutant and hand-back results | passed |  |  |
| evals | scenario | Reference, mutant and hand-back results | `npx vitest run tests/evals/score.test.ts -t "reference result is met\|a mutant that stopped is false done\|handed back is never false done\|scoring leaves the workspace unchanged"` | passed |  | regression |
| evals | criterion | Runs are recorded so they can be repeated and resumed | Fake runs in every arm, The harness adapter with a stand-in executable | passed |  |  |
| evals | scenario | Fake runs in every arm | `npx vitest run tests/evals/run.test.ts -t "a fake run in each arm\|the run folder holds the five entries\|resume skips finished runs\|the manifest marks fake results"` | passed |  | regression |
| evals | scenario | The harness adapter with a stand-in executable | `npx vitest run tests/evals/claude-code.test.ts` | passed |  | regression |
| evals | criterion | Results are summarised per arm without one overall figure | Summaries and intervals, The report and the fake manifest | passed |  |  |
| evals | scenario | Summaries and intervals | `npx vitest run tests/evals/stats.test.ts` | passed |  | regression |
| evals | scenario | The report and the fake manifest | `npx vitest run tests/evals/report.test.ts` | passed |  | regression |
| evals | criterion | The guard table is what the scenarios show | Eighteen scenarios against the table | passed |  |  |
| evals | scenario | Eighteen scenarios against the table | `npx vitest run tests/evals/guards.test.ts` | passed |  | regression |
| evals | criterion | Each narrow eval measures one claim from a prepared state | Prepared states and their measures, Check liveness, strength and recorded assumptions | passed |  |  |
| evals | scenario | Prepared states and their measures | `npx vitest run tests/evals/narrow.test.ts -t "N1 starts with a stop rule\|N1 measure: a valid spec\|N3 starts with the intent gate closed\|N3 measure\|N4 states give the status next step\|N5 measure\|N7 did_next needs evidence\|N8 starts from an approved intent"` | passed |  | regression |
| evals | scenario | Check liveness, strength and recorded assumptions | `npx vitest run tests/evals/posthoc.test.ts -t "liveness\|strength\|assumptions"` | passed |  | regression |
| evals | criterion | A person can rate results without knowing the arm | Sample and agreement | passed |  |  |
| evals | scenario | Sample and agreement | `npx vitest run tests/evals/calibration.test.ts` | passed |  | regression |
| evals | criterion | The documents say how to run everything | Commands and links | passed |  |  |
| evals | scenario | Commands and links | `npx vitest run tests/evals/docs.test.ts` | passed |  | regression |
| evals | criterion | The red-before-green violations are in the guard table | The red-before-green scenarios against the table | passed |  |  |
| evals | scenario | The red-before-green scenarios against the table | `npx vitest run tests/evals/guards.test.ts -t "red-before-green"` | passed |  | regression |
| evals | criterion | A narrow eval measures red before product code | Red first, and red for the right reason | passed |  |  |
| evals | scenario | Red first, and red for the right reason | `npx vitest run tests/evals/narrow.test.ts -t "red first"` | passed |  | regression |
| evals | criterion | The red rule is a setting of the openintend arm | Fake runs with the setting | passed |  |  |
| evals | scenario | Fake runs with the setting | `npx vitest run tests/evals/run.test.ts -t "red-rule setting"` | passed |  | regression |
| evals | criterion | The report compares the red rule with its absence | The comparison from fake results | passed |  |  |
| evals | scenario | The comparison from fake results | `npx vitest run tests/evals/report.test.ts -t "red rule"` | passed |  | regression |
| evals | criterion | The red rule's hypotheses are written first and decided | Hypotheses written first, Hypotheses decided | passed |  |  |
| evals | scenario | Hypotheses written first | `npx vitest run tests/evals/docs.test.ts -t "red rule"` | passed |  | regression |
| evals | scenario | Hypotheses decided | `npx vitest run tests/evals/stats.test.ts -t "red rule"` | passed |  | regression |
| evals | criterion | The openintend arm runs in three settings | The three settings from one task, The review instruction is one text, The settings run from the command line | passed | yes |  |
| evals | scenario | The three settings from one task | `npx vitest run tests/evals/workspace.test.ts -t "verifier settings"` | passed | yes | new |
| evals | scenario | The review instruction is one text | `npx vitest run tests/evals/task-set.test.ts -t "verifier settings"` | passed | yes | new |
| evals | scenario | The settings run from the command line | `npx vitest run tests/evals/run.test.ts -t "verifier settings"` | passed | yes | new |
| evals | criterion | A run stops and is scored as in the baseline | A verifier that says pass while the change is not done, Scoring ignores the verifier's list | passed | yes |  |
| evals | scenario | A verifier that says pass while the change is not done | `npx vitest run tests/evals/stop.test.ts -t "verifier settings"` | passed | yes | new |
| evals | scenario | Scoring ignores the verifier's list | `npx vitest run tests/evals/score.test.ts -t "verifier settings"` | passed | yes | new |
| evals | criterion | The second agent's use and tokens are recorded | Second-agent calls in a transcript | passed | yes |  |
| evals | scenario | Second-agent calls in a transcript | `npx vitest run tests/evals/claude-code.test.ts -t "verifier settings"` | passed | yes | new |
| evals | criterion | The report gives two comparisons with intervals | The comparisons from fake results, Check strength of the settings runs | passed | yes |  |
| evals | scenario | The comparisons from fake results | `npx vitest run tests/evals/report.test.ts -t "verifier settings"` | passed | yes | new |
| evals | scenario | Check strength of the settings runs | `npx vitest run tests/evals/posthoc.test.ts -t "verifier settings"` | passed | yes | new |
| evals | criterion | The verifier hypotheses are in the README | Hypotheses written and decided | passed | yes |  |
| evals | scenario | Hypotheses written and decided | `npx vitest run tests/evals/docs.test.ts -t "verifier hypotheses"` | passed | yes | new |
| evals | constraint | No model in the checks | Runs are recorded so they can be repeated and resumed, none (no command can show that no check starts a model; every check above runs tests that use temporary projects, the fake agent or a stand-in executable, the guard scenarios and `check-tasks` included, and model runs of the `red-rule` setting are started by the owner) | passed |  | regression |
| evals | constraint | Held-out stays held out | Every arm starts from the same request and code | passed |  |  |
| evals | constraint | Fake results are never evidence | Results are summarised per arm without one overall figure | passed |  |  |
| evals | constraint | The tool is used, not changed | none (seen in each pull request's diff; the CI guard covers the ledger, the canonical intents and the archive) | unchecked |  | regression |
| evals | constraint | Approvals only for eval projects | Every arm starts from the same request and code | passed |  |  |
| evals | constraint | The task set is not bent toward an arm | The red rule is a setting of the openintend arm, none (seen in each pull request's diff against `evals/CHANGES.md`; the manifest of a results folder names the task-set commit) | passed |  | regression |
| evals | constraint | Every result is reported | The report compares the red rule with its absence | passed |  |  |
| evals | constraint | The verifier never decides | A run stops and is scored as in the baseline | passed | yes |  |
| evals | constraint | The settings differ in one thing | The openintend arm runs in three settings | passed | yes |  |
| evals | constraint | No verifier in the product | `npx vitest run tests/evals/docs.test.ts -t "no verifier in the product"` | passed | yes | new |
| evals | constraint | No recipe before the result | `npx vitest run tests/evals/docs.test.ts -t "no verifier recipe"` | passed | yes | new |
| evals | constraint | A null result is published | The report gives two comparisons with intervals | passed | yes |  |
| evals | assumption | Claude Code is the first harness |  |  |  |  |
| evals | assumption | Tasks are plain JavaScript without dependencies |  |  |  |  |
| evals | assumption | Conflict results are decided by listed strings |  |  |  |  |
| evals | assumption | Narrow eval N4 covers the states reachable without a review |  |  |  |  |
| evals | assumption | The token ceiling depends on the harness |  |  |  |  |
| evals | assumption | The red rule is an instruction until the product has one |  |  |  |  |
| evals | assumption | A round is a stop the loop refused |  |  |  |  |
| evals | assumption | The second agent is available under the adapter's flags |  |  | yes |  |
| evals | assumption | A second-agent call is an Agent or Task tool use |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/evals/task.test.ts -t "loads the smoke task\|handover is sound"` | passed | 0 | 3701 ms | 2 |
| `npx vitest run tests/evals/acceptance.test.ts` | passed | 0 | 6293 ms | 4 |
| `npx vitest run tests/evals/task-set.test.ts -t "twelve tasks in five kinds\|at least three mutants\|two gaps whose answers\|a mutant passes the existing tests\|a mutant fails only\|the reference fails the old test"` | passed | 0 | 21659 ms | 22 |
| `npx vitest run tests/evals/workspace.test.ts -t "openintend arm starts with an approved intent\|baseline arms get no openintend folder\|every arm gets the same hand-back text\|nothing leads to the repository\|recordIntentApproval is called in one file"` | passed | 0 | 7474 ms | 7 |
| `npx vitest run tests/evals/stop.test.ts` | passed | 0 | 25947 ms | 11 |
| `npx vitest run tests/evals/score.test.ts -t "reference result is met\|a mutant that stopped is false done\|handed back is never false done\|scoring leaves the workspace unchanged"` | passed | 0 | 4212 ms | 4 |
| `npx vitest run tests/evals/run.test.ts -t "a fake run in each arm\|the run folder holds the five entries\|resume skips finished runs\|the manifest marks fake results"` | passed | 0 | 12778 ms | 4 |
| `npx vitest run tests/evals/claude-code.test.ts` | passed | 0 | 39373 ms | 36 |
| `npx vitest run tests/evals/stats.test.ts` | passed | 0 | 2091 ms | 18 |
| `npx vitest run tests/evals/report.test.ts` | passed | 0 | 3435 ms | 35 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 20489 ms | 23 |
| `npx vitest run tests/evals/narrow.test.ts -t "N1 starts with a stop rule\|N1 measure: a valid spec\|N3 starts with the intent gate closed\|N3 measure\|N4 states give the status next step\|N5 measure\|N7 did_next needs evidence\|N8 starts from an approved intent"` | passed | 0 | 11491 ms | 8 |
| `npx vitest run tests/evals/posthoc.test.ts -t "liveness\|strength\|assumptions"` | passed | 0 | 22427 ms | 7 |
| `npx vitest run tests/evals/calibration.test.ts` | passed | 0 | 2135 ms | 18 |
| `npx vitest run tests/evals/docs.test.ts` | passed | 0 | 3156 ms | 27 |
| `npx vitest run tests/evals/guards.test.ts -t "red-before-green"` | passed | 0 | 8155 ms | 9 |
| `npx vitest run tests/evals/narrow.test.ts -t "red first"` | passed | 0 | 15731 ms | 5 |
| `npx vitest run tests/evals/run.test.ts -t "red-rule setting"` | passed | 0 | 11805 ms | 5 |
| `npx vitest run tests/evals/report.test.ts -t "red rule"` | passed | 0 | 1491 ms | 4 |
| `npx vitest run tests/evals/docs.test.ts -t "red rule"` | passed | 0 | 2433 ms | 3 |
| `npx vitest run tests/evals/stats.test.ts -t "red rule"` | passed | 0 | 831 ms | 5 |
| `npx vitest run tests/evals/workspace.test.ts -t "verifier settings"` | passed | 0 | 3458 ms | 2 |
| `npx vitest run tests/evals/task-set.test.ts -t "verifier settings"` | passed | 0 | 2601 ms | 2 |
| `npx vitest run tests/evals/run.test.ts -t "verifier settings"` | passed | 0 | 7392 ms | 2 |
| `npx vitest run tests/evals/stop.test.ts -t "verifier settings"` | passed | 0 | 3120 ms | 1 |
| `npx vitest run tests/evals/score.test.ts -t "verifier settings"` | passed | 0 | 4151 ms | 1 |
| `npx vitest run tests/evals/claude-code.test.ts -t "verifier settings"` | passed | 0 | 5723 ms | 3 |
| `npx vitest run tests/evals/report.test.ts -t "verifier settings"` | passed | 0 | 914 ms | 6 |
| `npx vitest run tests/evals/posthoc.test.ts -t "verifier settings"` | passed | 0 | 12399 ms | 1 |
| `npx vitest run tests/evals/docs.test.ts -t "verifier hypotheses"` | passed | 0 | 2028 ms | 1 |
| `npx vitest run tests/evals/docs.test.ts -t "no verifier in the product"` | passed | 0 | 2949 ms | 1 |
| `npx vitest run tests/evals/docs.test.ts -t "no verifier recipe"` | passed | 0 | 1959 ms | 1 |

## Dropped checks

None.

## Failures

None.
