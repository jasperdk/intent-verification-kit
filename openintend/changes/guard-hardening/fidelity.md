# Fidelity: guard-hardening

Verified: run 2 at 2026-12-08T15:42:14.882Z, 14 of 14 checks passed

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed | yes |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed | yes |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed | passed | yes |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed | yes |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed | yes |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed | yes |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed | yes |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | yes | new |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | yes | new |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | yes | new |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed | yes |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | yes | new |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | yes | new |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | yes | new |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed | yes |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | yes | new |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | yes | new |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | yes | new |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed | yes |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | yes | new |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | yes | new |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed | yes |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | yes | new |
| guard-hardening | criterion | The documentation says what binds | The texts | passed | yes |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed | yes | new |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed | yes |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand | passed | yes |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed | passed | yes |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed | yes |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | new |

## Baselines

None.

## Failures

None.
