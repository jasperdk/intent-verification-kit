# Fidelity: pending-reinstall-judge

Verified: run 2 at 2026-12-26T01:04:56.602Z, 60 of 61 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | failed | yes |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through, A broken merge is undone through the recovery commands | passed |  |  |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed |  |  |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed |  |  |  |
| guard-hardening | outcome | An approval is compared when its change is archived | The records of an archived change are compared with the base | passed |  |  |  |
| guard-hardening | outcome | A linked change folder hides nothing | A linked change folder is judged | passed |  |  |  |
| guard-hardening | outcome | A broken merge can be undone without a person | A broken merge is undone through the recovery commands | passed |  |  |  |
| guard-hardening | outcome | An override can bring the spec edit it calls for | An override shares its pull request with the spec edit | passed |  |  |  |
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
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree, A pending entry is sound, An overdue entry warns, An overdue entry stops only hook work, A pending date does not move later, An until that is not a date counts as later, A listed tool stays listed until the reinstall, A newly listed tool is due within 14 days, The base branch's copy judges a pull request, A pending reinstall is reported | failed | yes |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression | regression |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression | regression |
| guard-hardening | scenario | A pending entry is sound | `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: pending"` | passed |  | regression | regression |
| guard-hardening | scenario | An overdue entry warns | `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: warning"` | passed |  | regression | regression |
| guard-hardening | scenario | An overdue entry stops only hook work | `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: overdue"` | passed |  | regression | regression |
| guard-hardening | scenario | A pending date does not move later | `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-renewal: later"` | passed |  | regression | regression |
| guard-hardening | scenario | An until that is not a date counts as later | `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: not a date"` | passed | yes | baseline | baseline |
| guard-hardening | scenario | A listed tool stays listed until the reinstall | `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: relisting"` | passed | yes | new | run 1 |
| guard-hardening | scenario | A newly listed tool is due within 14 days | `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: new entry"` | passed | yes | new | run 1 |
| guard-hardening | scenario | The base branch's copy judges a pull request | `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: base"` | failed | yes | new | run 1 |
| guard-hardening | scenario | A pending reinstall is reported | `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: status"` | passed |  | regression | regression |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation says what binds | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed |  | regression | regression |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails lets the recovery through, Nothing widens the build commands | passed |  |  |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed |  | regression | regression |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed |  | regression | regression |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed |  | regression | regression |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that loads and then fails lets the recovery through | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: a deciding failure lets the recovery through"` | passed |  | regression | regression |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed |  | regression | regression |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, The message of a deciding failure, Stopping | passed |  |  |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed |  | regression | regression |
| guard-hardening | scenario | The message of a deciding failure | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the deciding message names the route"` | passed |  | regression | regression |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-recovery"` | passed |  | regression | regression |
| guard-hardening | criterion | An archive and a moved item are the only exceptions | Every other closed gate is a finding, Every other approved file is protected | passed |  |  |  |
| guard-hardening | scenario | Every other closed gate is a finding | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed |  | regression | regression |
| guard-hardening | scenario | Every other approved file is protected | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed |  | regression | regression |
| guard-hardening | criterion | The records of an archived change are compared with the base | An approval or an acceptance added on the way, A record altered or removed on the way, An approval added after an undone archive, A change the base does not have | passed |  |  |  |
| guard-hardening | scenario | An approval or an acceptance added on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed |  | regression | regression |
| guard-hardening | scenario | A record altered or removed on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed |  | regression | regression |
| guard-hardening | scenario | An approval added after an undone archive | `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed |  | regression | regression |
| guard-hardening | scenario | A change the base does not have | `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed |  | regression | regression |
| guard-hardening | criterion | A linked change folder is judged | An approval behind a link | passed |  |  |  |
| guard-hardening | scenario | An approval behind a link | `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed |  | regression | regression |
| guard-hardening | criterion | A broken merge is undone through the recovery commands | Conflict markers in the adapter, Plain paths outside the protected ones | passed |  |  |  |
| guard-hardening | scenario | Conflict markers in the adapter | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: conflict markers are undone"` | passed |  | regression | regression |
| guard-hardening | scenario | Plain paths outside the protected ones | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: plain paths pass"` | passed |  | regression | regression |
| guard-hardening | criterion | The recovery commands cannot hide another call | Chained, piped, redirected or substituted, Paths that reach the protected ones, What stays a person's | passed |  |  |  |
| guard-hardening | scenario | Chained, piped, redirected or substituted | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: nothing hides behind a recovery command"` | passed |  | regression | regression |
| guard-hardening | scenario | Paths that reach the protected ones | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: protected paths are refused"` | passed |  | regression | regression |
| guard-hardening | scenario | What stays a person's | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the rest stays refused"` | passed |  | regression | regression |
| guard-hardening | criterion | An override shares its pull request with the spec edit | Override and spec edit together, A second approved file beside the override, A spec edit that closes the gate itself, A file beyond the companions | passed |  |  |  |
| guard-hardening | scenario | Override and spec edit together | `npx vitest run tests/ci-guard.test.ts -t "an override with a spec edit beside it is an owner step"` | passed |  | regression | regression |
| guard-hardening | scenario | A second approved file beside the override | `npx vitest run tests/ci-guard.test.ts -t "two approved files beside a spec edit are no owner step"` | passed |  | regression | regression |
| guard-hardening | scenario | A spec edit that closes the gate itself | `npx vitest run tests/ci-guard.test.ts -t "a companion edit that closes the gate on its own is no owner step"` | passed |  | regression | regression |
| guard-hardening | scenario | A file beyond the companions | `npx vitest run tests/ci-guard.test.ts -t "a file beyond the companions beside an override is no owner step"` | passed |  | regression | regression |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed, An archive and a moved item are the only exceptions, The recovery commands cannot hide another call | passed |  |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | failed |  |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through, The recovery commands cannot hide another call | passed |  |  |  |
| guard-hardening | constraint | Archiving approved work needs no label | `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed |  | regression | regression |
| guard-hardening | constraint | The recovery set trades reach for safety | The recovery commands cannot hide another call | passed |  |  |  |
| guard-hardening | constraint | The label covers nothing more | An override shares its pull request with the spec edit | passed |  |  |  |
| guard-hardening | constraint | Intent and spec still agree both ways | `npx vitest run tests/intent/serves.test.ts -t "a spec serving a removed outcome and an unserved outcome stay errors"` | passed |  | regression | regression |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: guard-hardening#R4 "The matcher covers every shell tool"

## Baselines

- guard-hardening / scenario / An until that is not a date counts as later: the renewal rule has refused an `until` that is not a date since pending-reinstall-renewal; this change writes it into the criterion

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 4269 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 4729 ms | 2 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 4140 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 4518 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 3879 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 4438 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 10039 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 3129 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 2820 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 3117 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 3045 ms | 2 |
| `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: pending"` | passed | 0 | 2957 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: warning"` | passed | 0 | 3668 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: overdue"` | passed | 0 | 5803 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-renewal: later"` | passed | 0 | 4208 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: not a date"` | passed | 0 | 3893 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: relisting"` | passed | 0 | 4542 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: new entry"` | passed | 0 | 4293 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: base"` | failed | 1 | 2997 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "hook-reinstall-lag: status"` | passed | 0 | 5509 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 3401 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 2155 ms | 7 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 4743 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 4401 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 2835 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 3637 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: a deciding failure lets the recovery through"` | passed | 0 | 4122 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 2767 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 2603 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the deciding message names the route"` | passed | 0 | 3002 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 2793 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-recovery"` | passed | 0 | 2144 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed | 0 | 14690 ms | 3 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed | 0 | 5451 ms | 3 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed | 0 | 5096 ms | 2 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed | 0 | 6447 ms | 6 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed | 0 | 5544 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed | 0 | 3829 ms | 2 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed | 0 | 3123 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: conflict markers are undone"` | passed | 0 | 4873 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: plain paths pass"` | passed | 0 | 3836 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: nothing hides behind a recovery command"` | passed | 0 | 5771 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: protected paths are refused"` | passed | 0 | 8868 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the rest stays refused"` | passed | 0 | 5428 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "an override with a spec edit beside it is an owner step"` | passed | 0 | 4537 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "two approved files beside a spec edit are no owner step"` | passed | 0 | 3413 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "a companion edit that closes the gate on its own is no owner step"` | passed | 0 | 3505 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "a file beyond the companions beside an override is no owner step"` | passed | 0 | 3987 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 2804 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed | 0 | 7166 ms | 3 |
| `npx vitest run tests/intent/serves.test.ts -t "a spec serving a removed outcome and an unserved outcome stay errors"` | passed | 0 | 2666 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 6345 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 5919 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 3721 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 4832 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 9125 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 4219 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 5675 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 4188 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 5609 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 4141 ms | 1 |

## Dropped checks

None.

## Failures

### `npx vitest run tests/hooks/coverage.test.ts -t "pending-reinstall-judge: base"`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/hooks/coverage.test.ts > pending-reinstall-judge: base: on a pull request CI runs the base branch's copy of the script
AssertionError: expected undefined to be '${{ runner.temp }}/ivk-judge' // Object.is equality

- Expected:
"${{ runner.temp }}/ivk-judge"

+ Received:
undefined

 ❯ tests/hooks/coverage.test.ts:349:27
    347|   expect(at).toBeGreaterThan(scope);
    348|   const step = steps[at];
    349|   expect(step.env?.JUDGE).toBe(steps[scope].env?.JUDGE);
       |                           ^
    350|   expect(step.env?.BASE_REF).toBe('${{ github.base_ref }}');
    351|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```
