# Fidelity: serves-comma-names

Verified: run 1 at 2026-12-07T13:36:07.480Z, 16 of 16 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| spec-serves | outcome | A criterion can serve a comma name | A Serves line is read against the intent's names, Validate accepts a served comma name | passed | yes |
| spec-serves | outcome | A comma name can be served together with other names | A Serves line is read against the intent's names | passed | yes |
| spec-serves | outcome | Every command reads a Serves line the same way | Coverage, the report and show agree with validate | passed | yes |
| spec-serves | outcome | A name the intent lacks is still reported | An unknown part is still reported | passed | yes |
| spec-serves | criterion | A Serves line is read against the intent's names | A comma name alone, A comma name between other names, Case and whitespace, The longest name wins, No comma names, A quoted name | passed | yes |
| spec-serves | scenario | A comma name alone | `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed | yes |
| spec-serves | scenario | A comma name between other names | `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed | yes |
| spec-serves | scenario | Case and whitespace | `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed | yes |
| spec-serves | scenario | The longest name wins | `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed | yes |
| spec-serves | scenario | No comma names | `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed | yes |
| spec-serves | scenario | A quoted name | `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed | yes |
| spec-serves | criterion | Validate accepts a served comma name | The loop-contract outcome as first approved, A comma constraint served by a criterion, A comma name in the intent itself | passed | yes |
| spec-serves | scenario | The loop-contract outcome as first approved | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed | yes |
| spec-serves | scenario | A comma constraint served by a criterion | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed | yes |
| spec-serves | scenario | A comma name in the intent itself | `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed | yes |
| spec-serves | criterion | An unknown part is still reported | A misspelt comma name | passed | yes |
| spec-serves | scenario | A misspelt comma name | `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed | yes |
| spec-serves | criterion | Coverage, the report and show agree with validate | Coverage, The fidelity report, show | passed | yes |
| spec-serves | scenario | Coverage | `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed | yes |
| spec-serves | scenario | The fidelity report | `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed | yes |
| spec-serves | scenario | show | `npx vitest run tests/outline.test.ts -t "comma name"` | passed | yes |
| spec-serves | constraint | Comma names stay valid | Validate accepts a served comma name | passed | yes |
| spec-serves | constraint | Specs that are valid today read the same | `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts`, `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | yes |
| spec-serves | constraint | The project's conventions | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`, none (that the parser and validator stay pure and that README.md describes the rule is read in review) | passed | yes |
| spec-serves | assumption | The longest name wins |  |  | yes |
| spec-serves | assumption | The matching lives outside the parser |  |  | yes |

## Failures

None.
