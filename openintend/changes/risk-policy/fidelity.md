# Fidelity: risk-policy

Verified: run 5 at 2026-12-09T15:19:18.894Z, 29 of 29 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| risk-policy | outcome | The required sections per class are a setting | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists | passed | yes |  |  |
| risk-policy | outcome | A project can add its own section | A project section is read, required, written and shown like the others | passed | yes |  |  |
| risk-policy | outcome | When an acceptance is asked is a setting per class | The policy is read per class with today's rules as defaults, The acceptance rule decides when a person is asked | passed | yes |  |  |
| risk-policy | outcome | The policy is checked | validate reports a policy it cannot use | passed | yes |  |  |
| risk-policy | outcome | A weaker policy needs the owner | A weaker policy is a finding only the owner's label waives | passed | yes |  |  |
| risk-policy | outcome | The README documents the policy | The documentation describes the policy | passed | yes |  |  |
| risk-policy | criterion | The policy is read per class with today's rules as defaults | No map, A partial map, Names | passed | yes |  |  |
| risk-policy | scenario | No map | `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | yes | new | - |
| risk-policy | scenario | A partial map | `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"`, `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | yes | new | - |
| risk-policy | scenario | Names | `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | yes | new | - |
| risk-policy | criterion | validate requires the sections the policy lists | Without a map the issues are today's, A listed section, A shorter list and the outcome rule | passed | yes |  |  |
| risk-policy | scenario | Without a map the issues are today's | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | yes | new | - |
| risk-policy | scenario | A listed section | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | yes | new | - |
| risk-policy | scenario | A shorter list and the outcome rule | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | yes | new | - |
| risk-policy | criterion | A project section is read, required, written and shown like the others | Read and required, A delta, new, show and approve | passed | yes |  |  |
| risk-policy | scenario | Read and required | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | yes | new | - |
| risk-policy | scenario | A delta | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | yes | new | - |
| risk-policy | scenario | new | `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"`, `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | yes | new | - |
| risk-policy | scenario | show and approve | `npx vitest run tests/project-sections.test.ts -t "show: a project section"`, `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | yes | new | - |
| risk-policy | criterion | The acceptance rule decides when a person is asked | always, never, when-unchecked at another class, No map, What approve says | passed | yes |  |  |
| risk-policy | scenario | always | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | yes | new | - |
| risk-policy | scenario | never | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | yes | new | - |
| risk-policy | scenario | when-unchecked at another class | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | yes | new | - |
| risk-policy | scenario | No map | `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | yes | new | - |
| risk-policy | scenario | What approve says | `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | yes | new | - |
| risk-policy | criterion | validate reports a policy it cannot use | Each bad value with its line, Through validate | passed | yes |  |  |
| risk-policy | scenario | Each bad value with its line | `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"`, `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | yes | new | - |
| risk-policy | scenario | Through validate | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | yes | new | - |
| risk-policy | criterion | A weaker policy is a finding only the owner's label waives | Weaker, Not weaker, The owner's label | passed | yes |  |  |
| risk-policy | scenario | Weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"`, `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"`, `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | yes | new | - |
| risk-policy | scenario | Not weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | yes | new | - |
| risk-policy | scenario | The owner's label | `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | yes | new | - |
| risk-policy | criterion | Approved and canonical intents stay valid under a stricter policy | Settled intents | passed | yes |  |  |
| risk-policy | scenario | Settled intents | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | yes | new | - |
| risk-policy | criterion | The documentation describes the policy | The pages | passed | yes |  |  |
| risk-policy | scenario | The pages | `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | yes | new | - |
| risk-policy | constraint | A project without a risk map behaves as before | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists, The acceptance rule decides when a person is asked | passed | yes |  |  |
| risk-policy | constraint | The three classes stay | validate reports a policy it cannot use | passed | yes |  |  |
| risk-policy | constraint | Existing records stay valid | Approved and canonical intents stay valid under a stricter policy | passed | yes |  |  |
| risk-policy | constraint | No new step for a person unless the project asks for one | The acceptance rule decides when a person is asked | passed | yes |  |  |
| risk-policy | constraint | Never an agent-settable bypass | A weaker policy is a finding only the owner's label waives | passed | yes |  |  |
| risk-policy | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | new | - |
| risk-policy | assumption | The README's part is in docs/ |  |  | yes |  |  |
| risk-policy | assumption | An unusable value is weaker if it lowers the bar |  |  | yes |  |  |
| risk-policy | assumption | The ledger records an acceptance where the rule may ask for one |  |  | yes |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | 0 | 2111 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"` | passed | 0 | 2520 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | 0 | 1907 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | 0 | 1957 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | 0 | 1633 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | 0 | 2036 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | 0 | 1613 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | 0 | 1510 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | 0 | 1657 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"` | passed | 0 | 1600 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | 0 | 1570 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "show: a project section"` | passed | 0 | 1410 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | 0 | 1329 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | 0 | 1565 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | 0 | 1181 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | 0 | 1348 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | 0 | 1427 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | 0 | 1274 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"` | passed | 0 | 1066 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | 0 | 1082 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | 0 | 1329 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"` | passed | 0 | 1230 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"` | passed | 0 | 1370 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | 0 | 1305 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | 0 | 1406 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | 0 | 1659 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | 0 | 1413 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | 0 | 1108 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 1130 ms | 1 |

## Dropped checks

None.

## Failures

None.
