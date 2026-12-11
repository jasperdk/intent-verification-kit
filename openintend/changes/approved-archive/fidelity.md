# Fidelity: approved-archive

Verified: run 8 at 2026-12-11T01:11:14.956Z, 15 of 15 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| approved-archive | outcome | What is archived is what was approved | An archived change is covered by its approval | passed | yes |  |  |
| approved-archive | outcome | An acceptance that was asked for is there | An asked acceptance is in the archive | passed | yes |  |  |
| approved-archive | outcome | The canonical intent is what the approved intent gives | The canonical files are what the archives give | passed | yes |  |  |
| approved-archive | outcome | A link is compared by its content | A protected link is compared by its content | passed | yes |  |  |
| approved-archive | criterion | An archived change is covered by its approval | The approved content was changed and the approval put back, A change that was never approved, A change of the earlier workflow, Approved again in the same pull request | passed | yes |  |  |
| approved-archive | scenario | The approved content was changed and the approval put back | `npx vitest run tests/guard/approved-archive.test.ts -t "approval put back"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | A change that was never approved | `npx vitest run tests/guard/approved-archive.test.ts -t "never approved"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | A change of the earlier workflow | `npx vitest run tests/guard/approved-archive.test.ts -t "earlier workflow whose"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | Approved again in the same pull request | `npx vitest run tests/guard/approved-archive.test.ts -t "approved again"` | passed | yes | baseline | baseline |
| approved-archive | criterion | An asked acceptance is in the archive | An acceptance that was never given, The question is avoided, Accepted in the same pull request | passed | yes |  |  |
| approved-archive | scenario | An acceptance that was never given | `npx vitest run tests/guard/approved-archive.test.ts -t "never accepted"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | The question is avoided | `npx vitest run tests/guard/approved-archive.test.ts -t "question is avoided"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | Accepted in the same pull request | `npx vitest run tests/guard/approved-archive.test.ts -t "accepted in the same"` | passed | yes | baseline | baseline |
| approved-archive | criterion | The canonical files are what the archives give | A canonical file edited after the archive, A capability the archive does not touch, A canonical file made a link, One of several archives | passed | yes |  |  |
| approved-archive | scenario | A canonical file edited after the archive | `npx vitest run tests/guard/approved-archive.test.ts -t "edited after the archive"` | passed | yes | new | run 4, replayed |
| approved-archive | scenario | A capability the archive does not touch | `npx vitest run tests/guard/approved-archive.test.ts -t "does not touch"` | passed | yes | new | run 4, replayed |
| approved-archive | scenario | A canonical file made a link | `npx vitest run tests/guard/approved-archive.test.ts -t "made a link"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | One of several archives | `npx vitest run tests/guard/approved-archive.test.ts -t "one of several"` | passed | yes | new | run 1, replayed |
| approved-archive | criterion | A protected link is compared by its content | The target of a link is edited, What a link leads to is not in the project | passed | yes |  |  |
| approved-archive | scenario | The target of a link is edited | `npx vitest run tests/guard/linked-files.test.ts -t "target edited"` | passed | yes | new | run 1, replayed |
| approved-archive | scenario | What a link leads to is not in the project | `npx vitest run tests/guard/linked-files.test.ts -t "not in the project"` | passed | yes | baseline | baseline |
| approved-archive | criterion | What cannot be judged is a finding | An archived change that cannot be read | passed | yes |  |  |
| approved-archive | scenario | An archived change that cannot be read | `npx vitest run tests/guard/approved-archive.test.ts -t "cannot be judged"` | passed | yes | new | run 1, replayed |
| approved-archive | constraint | Approved work passes as before | `npx vitest run tests/guard/approved-archive.test.ts -t "passes as before"` | passed | yes | baseline | baseline |
| approved-archive | constraint | Doubt is a finding | What cannot be judged is a finding | passed | yes |  |  |
| approved-archive | assumption | The canonical spec and the stored risk are compared too |  |  | yes |  |  |
| approved-archive | assumption | The base branch decides the policy |  |  | yes |  |  |
| approved-archive | assumption | A link out of the project is compared by where it points |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- approved-archive / scenario / Approved again in the same pull request: the added approval is already the only finding, and the label covers it; the check keeps the new rule from adding another
- approved-archive / scenario / Accepted in the same pull request: the added acceptance is already the only finding, and the label covers it; the check keeps the new rule from adding another
- approved-archive / scenario / What a link leads to is not in the project: such a link is compared by where it points today; the check keeps it so
- approved-archive / constraint / Approved work passes as before: these pull requests pass today; the check keeps the new rule from failing honest work

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/approved-archive.test.ts -t "approval put back"` | passed | 0 | 1617 ms | 3 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "never approved"` | passed | 0 | 937 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "earlier workflow whose"` | passed | 0 | 1136 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "approved again"` | passed | 0 | 975 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "never accepted"` | passed | 0 | 1798 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "question is avoided"` | passed | 0 | 1318 ms | 3 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "accepted in the same"` | passed | 0 | 878 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "edited after the archive"` | passed | 0 | 1219 ms | 5 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "does not touch"` | passed | 0 | 1324 ms | 2 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "made a link"` | passed | 0 | 947 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "one of several"` | passed | 0 | 932 ms | 1 |
| `npx vitest run tests/guard/linked-files.test.ts -t "target edited"` | passed | 0 | 920 ms | 10 |
| `npx vitest run tests/guard/linked-files.test.ts -t "not in the project"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "cannot be judged"` | passed | 0 | 902 ms | 3 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "passes as before"` | passed | 0 | 2199 ms | 10 |

## Dropped checks

None.

## Failures

None.
