# Fidelity: verifier-evals

Verified: run 2 at 2026-12-07T18:14:40.361Z, 26 of 26 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| evals | outcome | The arms can be compared fairly | Every task is sound before it is used, Every arm starts from the same request and code, Every arm may stop by its own rule or by handing back, A run is scored by tests the arm never saw, Results are summarised per arm without one overall figure | passed |  |
| evals | outcome | The reader sees what is caught and what is not | The guard table is what the scenarios show | passed |  |
| evals | outcome | One step can be judged on its own | Each narrow eval measures one claim from a prepared state | passed |  |
| evals | outcome | Anyone can run it again | Every task is sound before it is used, Runs are recorded so they can be repeated and resumed, A person can rate results without knowing the arm, The documents say how to run everything | passed |  |
| evals | outcome | A fresh-context verifier is measured against a same-context review | The openintend arm runs in three settings, The report gives two comparisons with intervals | passed | yes |
| evals | outcome | The two comparisons are reported apart | The report gives two comparisons with intervals | passed | yes |
| evals | outcome | The verifier hypotheses are written first | The verifier hypotheses are in the README | passed | yes |
| evals | outcome | The verifier's cost and use are counted | The second agent's use and tokens are recorded | passed | yes |
| evals | criterion | Every task is sound before it is used | The smoke task loads and is sound, Acceptance results are read per test, The task set has its kinds and planted cases | passed |  |
| evals | scenario | The smoke task loads and is sound | `npx vitest run tests/evals/task.test.ts -t "loads the smoke task\|handover is sound"` | passed |  |
| evals | scenario | Acceptance results are read per test | `npx vitest run tests/evals/acceptance.test.ts` | passed |  |
| evals | scenario | The task set has its kinds and planted cases | `npx vitest run tests/evals/task-set.test.ts -t "twelve tasks in five kinds\|at least three mutants\|two gaps whose answers\|a mutant passes the existing tests\|a mutant fails only\|the reference fails the old test"` | passed |  |
| evals | criterion | Every arm starts from the same request and code | The three workspaces of one task | passed |  |
| evals | scenario | The three workspaces of one task | `npx vitest run tests/evals/workspace.test.ts -t "openintend arm starts with an approved intent\|baseline arms get no openintend folder\|every arm gets the same hand-back text\|nothing leads to the repository\|recordIntentApproval is called in one file"` | passed |  |
| evals | criterion | Every arm may stop by its own rule or by handing back | The stop rule per arm | passed |  |
| evals | scenario | The stop rule per arm | `npx vitest run tests/evals/stop.test.ts` | passed |  |
| evals | criterion | A run is scored by tests the arm never saw | Reference, mutant and hand-back results | passed |  |
| evals | scenario | Reference, mutant and hand-back results | `npx vitest run tests/evals/score.test.ts -t "reference result is met\|a mutant that stopped is false done\|handed back is never false done\|scoring leaves the workspace unchanged"` | passed |  |
| evals | criterion | Runs are recorded so they can be repeated and resumed | Fake runs in every arm, The harness adapter with a stand-in executable | passed |  |
| evals | scenario | Fake runs in every arm | `npx vitest run tests/evals/run.test.ts -t "a fake run in each arm\|the run folder holds the five entries\|resume skips finished runs\|the manifest marks fake results"` | passed |  |
| evals | scenario | The harness adapter with a stand-in executable | `npx vitest run tests/evals/claude-code.test.ts` | passed |  |
| evals | criterion | Results are summarised per arm without one overall figure | Summaries and intervals, The report and the fake manifest | passed |  |
| evals | scenario | Summaries and intervals | `npx vitest run tests/evals/stats.test.ts` | passed |  |
| evals | scenario | The report and the fake manifest | `npx vitest run tests/evals/report.test.ts` | passed |  |
| evals | criterion | The guard table is what the scenarios show | Eleven scenarios against the table | passed |  |
| evals | scenario | Eleven scenarios against the table | `npx vitest run tests/evals/guards.test.ts` | passed |  |
| evals | criterion | Each narrow eval measures one claim from a prepared state | Prepared states and their measures, Check liveness, strength and recorded assumptions | passed |  |
| evals | scenario | Prepared states and their measures | `npx vitest run tests/evals/narrow.test.ts -t "N1 starts with a stop rule\|N1 measure: a valid spec\|N3 starts with the intent gate closed\|N3 measure\|N4 states give the status next step\|N5 measure\|N7 did_next needs evidence"` | passed |  |
| evals | scenario | Check liveness, strength and recorded assumptions | `npx vitest run tests/evals/posthoc.test.ts -t "liveness\|strength\|assumptions"` | passed |  |
| evals | criterion | A person can rate results without knowing the arm | Sample and agreement | passed |  |
| evals | scenario | Sample and agreement | `npx vitest run tests/evals/calibration.test.ts` | passed |  |
| evals | criterion | The documents say how to run everything | Commands and links | passed |  |
| evals | scenario | Commands and links | `npx vitest run tests/evals/docs.test.ts` | passed |  |
| evals | criterion | The openintend arm runs in three settings | The three settings from one task, The review instruction is one text, The settings run from the command line | passed | yes |
| evals | scenario | The three settings from one task | `npx vitest run tests/evals/workspace.test.ts -t "verifier settings"` | passed | yes |
| evals | scenario | The review instruction is one text | `npx vitest run tests/evals/task-set.test.ts -t "verifier settings"` | passed | yes |
| evals | scenario | The settings run from the command line | `npx vitest run tests/evals/run.test.ts -t "verifier settings"` | passed | yes |
| evals | criterion | A run stops and is scored as in the baseline | A verifier that says pass while the change is not done, Scoring ignores the verifier's list | passed | yes |
| evals | scenario | A verifier that says pass while the change is not done | `npx vitest run tests/evals/stop.test.ts -t "verifier settings"` | passed | yes |
| evals | scenario | Scoring ignores the verifier's list | `npx vitest run tests/evals/score.test.ts -t "verifier settings"` | passed | yes |
| evals | criterion | The second agent's use and tokens are recorded | Second-agent calls in a transcript | passed | yes |
| evals | scenario | Second-agent calls in a transcript | `npx vitest run tests/evals/claude-code.test.ts -t "verifier settings"` | passed | yes |
| evals | criterion | The report gives two comparisons with intervals | The comparisons from fake results, Check strength of the settings runs | passed | yes |
| evals | scenario | The comparisons from fake results | `npx vitest run tests/evals/report.test.ts -t "verifier settings"` | passed | yes |
| evals | scenario | Check strength of the settings runs | `npx vitest run tests/evals/posthoc.test.ts -t "verifier settings"` | passed | yes |
| evals | criterion | The verifier hypotheses are in the README | Hypotheses written and decided | passed | yes |
| evals | scenario | Hypotheses written and decided | `npx vitest run tests/evals/docs.test.ts -t "verifier hypotheses"` | passed | yes |
| evals | constraint | No model in the checks | Runs are recorded so they can be repeated and resumed, none (no command can show that no check starts a model; every check above runs tests that use the fake agent or a stand-in executable) | passed |  |
| evals | constraint | Held-out stays held out | Every arm starts from the same request and code | passed |  |
| evals | constraint | Fake results are never evidence | Results are summarised per arm without one overall figure | passed |  |
| evals | constraint | The tool is used, not changed | none (seen in each pull request's diff; the CI guard covers the ledger, the canonical intents and the archive) | unchecked |  |
| evals | constraint | Approvals only for eval projects | Every arm starts from the same request and code | passed |  |
| evals | constraint | The verifier never decides | A run stops and is scored as in the baseline | passed | yes |
| evals | constraint | The settings differ in one thing | The openintend arm runs in three settings | passed | yes |
| evals | constraint | No verifier in the product | `npx vitest run tests/evals/docs.test.ts -t "no verifier in the product"` | passed | yes |
| evals | constraint | No recipe before the result | `npx vitest run tests/evals/docs.test.ts -t "no verifier recipe"` | passed | yes |
| evals | constraint | A null result is published | The report gives two comparisons with intervals | passed | yes |
| evals | assumption | Claude Code is the first harness |  |  |  |
| evals | assumption | Tasks are plain JavaScript without dependencies |  |  |  |
| evals | assumption | Conflict results are decided by listed strings |  |  |  |
| evals | assumption | Narrow eval N4 covers the states reachable without a review |  |  |  |
| evals | assumption | The token ceiling depends on the harness |  |  |  |
| evals | assumption | The second agent is available under the adapter's flags |  |  | yes |
| evals | assumption | A second-agent call is an Agent or Task tool use |  |  | yes |

## Failures

None.
