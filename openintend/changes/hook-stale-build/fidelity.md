# Fidelity: hook-stale-build

Verified: run 2 at 2026-12-09T12:31:33.532Z, 23 of 23 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed | yes |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through | passed | yes |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed | yes |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed | yes |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed |  |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed |  | regression |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed |  | regression |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed |  | regression |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed |  |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed |  | regression |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed |  | regression |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed |  | regression |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed | yes |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed |  | regression |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | yes | new |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed |  | regression |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression |
| guard-hardening | criterion | The documentation says what binds | The texts | passed |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed |  | regression |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails still refuses the build, Nothing widens the build commands | passed | yes |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | yes | new |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | yes | new |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | yes | new |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | yes | new |
| guard-hardening | scenario | A hook that loads and then fails still refuses the build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | yes | new |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | yes | new |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, Stopping | passed | yes |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | yes | new |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | yes | new |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed | yes |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | yes | new |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through | passed | yes |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed | passed |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through | passed | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 8169 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 4605 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 5086 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 4939 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 3885 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 4581 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 14221 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 4689 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 4880 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 3925 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 4016 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 3998 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 3184 ms | 5 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 5304 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 5338 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 4160 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 4187 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | 0 | 3504 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 3602 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 3958 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 3429 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | 0 | 2553 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 2656 ms | 1 |

## Dropped checks

None.

## Failures

None.
