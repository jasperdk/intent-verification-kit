# Fidelity: verify-changed-outcomes

Verified: run 2 at 2026-12-05T15:27:49.519Z, 13 of 13 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| change-coverage | outcome | Verify refuses a change with an uncovered changed item | Uncovered changed items are found, Verify refuses before running | passed | yes |
| change-coverage | outcome | The refusal names what is missing | The refusal names each item and the place for its spec | passed | yes |
| change-coverage | outcome | Archive refuses the same change | Archive refuses before running | passed | yes |
| change-coverage | outcome | Status names the spec as the next step | Status sends the implementer to the spec | passed | yes |
| change-coverage | criterion | Uncovered changed items are found | A modified outcome and the canonical spec, Covered by the change's own spec, A new capability, Constraints | passed | yes |
| change-coverage | scenario | A modified outcome and the canonical spec | `npx vitest run tests/change/coverage.test.ts -t "served only by the canonical spec is uncovered\|criterion for another outcome does not cover"` | passed | yes |
| change-coverage | scenario | Covered by the change's own spec | `npx vitest run tests/change/coverage.test.ts -t "covered by a criterion the spec delta\|complete spec.md in the change covers"` | passed | yes |
| change-coverage | scenario | A new capability | `npx vitest run tests/change/coverage.test.ts -t "a new capability"` | passed | yes |
| change-coverage | scenario | Constraints | `npx vitest run tests/change/coverage.test.ts -t "constraint"` | passed | yes |
| change-coverage | criterion | Verify refuses before running | Only the canonical spec serves the modified outcome | passed | yes |
| change-coverage | scenario | Only the canonical spec serves the modified outcome | `npx vitest run tests/commands/verify.test.ts -t "only the canonical spec serves is refused\|intent and no spec is refused"` | passed | yes |
| change-coverage | criterion | The refusal names each item and the place for its spec | One line per item | passed | yes |
| change-coverage | scenario | One line per item | `npx vitest run tests/change/coverage.test.ts -t "the refusals name\|the refusal points at spec.md"` | passed | yes |
| change-coverage | criterion | Archive refuses before running | Archive of the same change | passed | yes |
| change-coverage | scenario | Archive of the same change | `npx vitest run tests/archive/verified.test.ts -t "only the canonical spec serves is refused before anything runs"` | passed | yes |
| change-coverage | criterion | Status sends the implementer to the spec | The rule in the next-step table, Through the command | passed | yes |
| change-coverage | scenario | The rule in the next-step table | `npx vitest run tests/status.test.ts -t "4. no spec\|4b. a changed item"` | passed | yes |
| change-coverage | scenario | Through the command | `npx vitest run tests/commands/status.test.ts -t "the next step is writing the spec\|walked from approval to archive"` | passed | yes |
| change-coverage | constraint | Changes that alter no outcome or constraint are unaffected | `npx vitest run tests/change/coverage.test.ts tests/commands/verify.test.ts -t "only changes the spec\|removed outcome and a replaced element"` | passed | yes |
| change-coverage | constraint | Unchanged items keep their canonical checks | `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec"` | passed | yes |
| change-coverage | constraint | Existing records stay valid | `npx vitest run tests/commands/ledger.test.ts tests/walkthrough.test.ts` | passed | yes |
| change-coverage | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/commands/verify.test.ts -t "an old-flow change is refused"` | passed | yes |
| change-coverage | assumption | A criterion that serves a constraint covers it |  |  | yes |
| change-coverage | assumption | A complete intent.md makes every item a changed item |  |  | yes |
| change-coverage | assumption | The rule holds at risk low |  |  | yes |

## Failures

None.
