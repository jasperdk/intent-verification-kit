# Fidelity: scenario-classes

Verified: run 1 at 2026-12-07T17:55:28.014Z, 19 of 19 checks passed

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| scenario-classes | outcome | Every item of a change has a class | Each item gets exactly one class | passed | yes |  |
| scenario-classes | outcome | A baseline is declared in the spec with a reason | A baseline is declared with a reason, on a changed item | passed | yes |  |
| scenario-classes | outcome | The owner sees the class where they read the result | The fidelity report shows the classes and the reasons, show and status carry the classes | passed | yes |  |
| scenario-classes | outcome | The ledger counts the baselines of a change | The ledger counts baselines | passed | yes |  |
| scenario-classes | outcome | A capability archived for the first time can adopt existing tests | A first archive can adopt existing tests | passed | yes |  |
| scenario-classes | criterion | Each item gets exactly one class | A capability without a canonical spec, An unchanged item is a regression, a changed check is not, A declared baseline, A published baseline line | passed | yes |  |
| scenario-classes | scenario | A capability without a canonical spec | `npx vitest run tests/change/classes.test.ts -t "without a canonical spec every item is new"` | passed | yes | new |
| scenario-classes | scenario | An unchanged item is a regression, a changed check is not | `npx vitest run tests/change/classes.test.ts -t "unchanged item is a regression\|changed CHECK line makes"` | passed | yes | new |
| scenario-classes | scenario | A declared baseline | `npx vitest run tests/change/classes.test.ts -t "BASELINE line makes a changed item a baseline"` | passed | yes | new |
| scenario-classes | scenario | A published baseline line | `npx vitest run tests/change/classes.test.ts -t "canonical BASELINE line keeps"` | passed | yes | new |
| scenario-classes | criterion | A baseline is declared with a reason, on a changed item | Errors in a complete spec, A baseline on an unchanged item, in a delta, A valid baseline | passed | yes |  |
| scenario-classes | scenario | Errors in a complete spec | `npx vitest run tests/commands/validate.test.ts -t "baseline without a reason\|misplaced and repeated baselines"` | passed | yes | new |
| scenario-classes | scenario | A baseline on an unchanged item, in a delta | `npx vitest run tests/commands/validate.test.ts -t "baseline on an unchanged item"` | passed | yes | new |
| scenario-classes | scenario | A valid baseline | `npx vitest run tests/commands/validate.test.ts -t "a baseline with a reason on a new item is valid"` | passed | yes | new |
| scenario-classes | criterion | The fidelity report shows the classes and the reasons | Rows and baselines | passed | yes |  |
| scenario-classes | scenario | Rows and baselines | `npx vitest run tests/verify/report.test.ts -t "fidelity shows the class\|fidelity lists each baseline"` | passed | yes | new |
| scenario-classes | criterion | show and status carry the classes | show, status | passed | yes |  |
| scenario-classes | scenario | show | `npx vitest run tests/commands/show.test.ts -t "show marks the class"` | passed | yes | new |
| scenario-classes | scenario | status | `npx vitest run tests/commands/status.test.ts -t "status carries the classes"` | passed | yes | new |
| scenario-classes | criterion | The ledger counts baselines | Archive and ledger | passed | yes |  |
| scenario-classes | scenario | Archive and ledger | `npx vitest run tests/archive/verified.test.ts -t "archive line counts the baselines"`, `npx vitest run tests/commands/ledger.test.ts -t "ledger shows the baselines"` | passed | yes | new |
| scenario-classes | criterion | A first archive can adopt existing tests | Adopting a passing test | passed | yes |  |
| scenario-classes | scenario | Adopting a passing test | `npx vitest run tests/archive/verified.test.ts -t "a first archive adopts a passing test as a baseline"` | passed | yes | new |
| scenario-classes | constraint | Classes change no gate | `npx vitest run tests/archive/verified.test.ts -t "any mix of classes verifies and archives"`, `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed | yes | new |
| scenario-classes | constraint | A spec without a baseline behaves as before | `npx vitest run tests/archive/verified.test.ts tests/commands/validate.test.ts` | passed | yes | baseline |
| scenario-classes | constraint | Existing records stay valid | `npx vitest run tests/commands/ledger.test.ts -t "a line without baselines shows -"`, `npx vitest run tests/ledger.test.ts` | passed | yes | new |
| scenario-classes | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/commands/validate.test.ts -t "a change without flow 2 ignores BASELINE lines"` | passed | yes | new |
| scenario-classes | constraint | No new step for a person | `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed | yes | baseline |
| scenario-classes | assumption | Baseline lines stay in the canonical spec |  |  | yes |  |
| scenario-classes | assumption | A baseline is not a reason for a review |  |  | yes |  |
| scenario-classes | assumption | Baseline errors stop verify and archive |  |  | yes |  |

## Baselines

- scenario-classes / constraint / A spec without a baseline behaves as before: archive and validate of specs without a BASELINE line were tested before this change; these tests must keep passing unchanged in what they accept and refuse
- scenario-classes / constraint / No new step for a person: nothing here adds a step for a person; the test passed before the classes were built, and shows the next steps stay verify then archive with baselines present

## Failures

None.
