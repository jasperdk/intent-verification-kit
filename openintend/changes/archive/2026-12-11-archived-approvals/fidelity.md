# Fidelity: archived-approvals

Verified: run 5 at 2026-12-11T00:05:08.736Z, 31 of 31 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed |  |  |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed |  |  |  |
| guard-hardening | outcome | An approval is compared when its change is archived | The records of an archived change are compared with the base | passed | yes |  |  |
| guard-hardening | outcome | A linked change folder hides nothing | A linked change folder is judged | passed | yes |  |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed |  |  |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed |  | regression | regression |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed |  | regression | regression |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed |  | regression | regression |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed |  |  |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed |  | regression | regression |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed |  |  |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed |  | regression | regression |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed |  | regression | regression |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed |  |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression | regression |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression | regression |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation says what binds | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed |  | regression | regression |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails still refuses the build, Nothing widens the build commands | passed |  |  |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed |  | regression | regression |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed |  | regression | regression |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed |  | regression | regression |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that loads and then fails still refuses the build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed |  | regression | regression |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed |  | regression | regression |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, Stopping | passed |  |  |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed |  | regression | regression |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed |  | regression | regression |
| guard-hardening | criterion | An archive and a moved item are the only exceptions | Every other closed gate is a finding, Every other approved file is protected | passed |  |  |  |
| guard-hardening | scenario | Every other closed gate is a finding | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed |  | regression | regression |
| guard-hardening | scenario | Every other approved file is protected | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed |  | regression | regression |
| guard-hardening | criterion | The records of an archived change are compared with the base | An approval, an acceptance or a review added on the way, A record altered or removed on the way, An approval added after an undone archive, A change the base does not have | passed | yes |  |  |
| guard-hardening | scenario | An approval, an acceptance or a review added on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed | yes | new | run 1, replayed |
| guard-hardening | scenario | A record altered or removed on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed | yes | new | run 1, replayed |
| guard-hardening | scenario | An approval added after an undone archive | `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed | yes | new | run 1, replayed |
| guard-hardening | scenario | A change the base does not have | `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed | yes | baseline | baseline |
| guard-hardening | criterion | A linked change folder is judged | An approval behind a link | passed | yes |  |  |
| guard-hardening | scenario | An approval behind a link | `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed | yes | new | run 1, replayed |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | constraint | Archiving approved work needs no label | `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed | yes | baseline | baseline |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- guard-hardening / scenario / A change the base does not have: an archive of a change the base does not have open is already reported as changed outside an archive, which the label does not cover; the check keeps it so
- guard-hardening / constraint / Archiving approved work needs no label: these pull requests pass today because the guard compares nothing; the check keeps them passing once it does

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 1070 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 989 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 1088 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 1075 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 894 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 1112 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 2854 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 877 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 826 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 739 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 896 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 929 ms | 5 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 1644 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 1468 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 1068 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 971 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | 0 | 910 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 948 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 806 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | 0 | 612 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed | 0 | 3116 ms | 3 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed | 0 | 1130 ms | 3 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed | 0 | 843 ms | 3 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed | 0 | 975 ms | 6 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed | 0 | 1157 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed | 0 | 772 ms | 2 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 607 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed | 0 | 1225 ms | 3 |

## Dropped checks

None.

## Failures

None.
