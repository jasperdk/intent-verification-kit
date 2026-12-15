# Fidelity: verdict-sitting

Verified: run 5 at 2026-12-15T01:13:34.308Z, 17 of 17 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| verdict-sitting | outcome | Waiting changes are named | The overview names the changes waiting for a verdict | passed | yes |  |  |
| verdict-sitting | outcome | Several verdicts in one sitting | A sitting asks about each waiting change | passed | yes |  |  |
| verdict-sitting | outcome | One pull request for the sitting | A sitting is published as one pull request | passed | yes |  |  |
| verdict-sitting | criterion | The overview names the changes waiting for a verdict | Waiting changes, oldest first, At most five are named, Nothing waits | passed | yes |  |  |
| verdict-sitting | scenario | Waiting changes, oldest first | `npx vitest run tests/verdict-sitting/status.test.ts -t "the overview ends with the changes waiting for a verdict, oldest first"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | At most five are named | `npx vitest run tests/verdict-sitting/status.test.ts -t "at most five waiting changes are named, with a count of the rest"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | Nothing waits | `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "with nothing waiting the overview is as without a ledger"` | passed | yes | baseline | run 1 |
| verdict-sitting | criterion | A sitting asks about each waiting change | Each in turn, with skip, The sitting and the list agree, Nothing waits, --all takes no change | passed | yes |  |  |
| verdict-sitting | scenario | Each in turn, with skip | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "each waiting change is asked about in turn, and a skipped one gets no line"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | The sitting and the list agree | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "the sitting asks about the changes the list counts, and no other"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | Nothing waits | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "with nothing waiting the sitting writes nothing"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | --all takes no change | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "verdict --all with a change is wrong usage"` | passed | yes | new | run 1 |
| verdict-sitting | criterion | A sitting is published as one pull request | Two verdicts, one pull request, Nothing recorded | passed | yes |  |  |
| verdict-sitting | scenario | Two verdicts, one pull request | `npx vitest run tests/verdict-sitting/publish.test.ts -t "the verdicts of a sitting are one commit and one pull request"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | Nothing recorded | `npx vitest run tests/verdict-sitting/publish.test.ts -t "a sitting that records nothing publishes nothing"` | passed | yes | new | run 1 |
| verdict-sitting | criterion | Nothing depends on a verdict | Waiting changes change no answer | passed | yes |  |  |
| verdict-sitting | scenario | Waiting changes change no answer | `npx vitest run tests/verdict-sitting/status.test.ts -t "waiting changes change no exit code and no other answer"` | passed | yes | new | run 1 |
| verdict-sitting | criterion | Each verdict of a sitting keeps the rules of one | No terminal, The same line as one verdict, Incomplete answers, The ledger changed while asked, The hook refuses a sitting to an agent, The guard reports each verdict line | passed | yes |  |  |
| verdict-sitting | scenario | No terminal | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "without a terminal the sitting exits 2 and writes nothing"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | The same line as one verdict | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "a verdict of a sitting is the line one verdict writes"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | Incomplete answers | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "incomplete answers record nothing for any change"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | The ledger changed while asked | `npx vitest run tests/verdict-sitting/sitting.test.ts -t "a ledger changed while the owner was asked records nothing"` | passed | yes | new | run 1 |
| verdict-sitting | scenario | The hook refuses a sitting to an agent | `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "the hook refuses a sitting to an agent"` | passed | yes | baseline | baseline |
| verdict-sitting | scenario | The guard reports each verdict line | `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "the guard reports each verdict line of a sitting"` | passed | yes | baseline | baseline |
| verdict-sitting | criterion | The list is the owner's | Not a step for an agent | passed | yes |  |  |
| verdict-sitting | scenario | Not a step for an agent | `npx vitest run tests/verdict-sitting/status.test.ts -t "the list is for the owner and no agent's answer names it"` | passed | yes | new | run 1 |
| verdict-sitting | constraint | Nothing waits for a verdict | Nothing depends on a verdict | passed | yes |  |  |
| verdict-sitting | constraint | A verdict is still only the owner's | Each verdict of a sitting keeps the rules of one | passed | yes |  |  |
| verdict-sitting | constraint | Only the owner is reminded | The list is the owner's | passed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- verdict-sitting / scenario / Nothing waits: the overview never listed archived changes before this change
- verdict-sitting / scenario / The hook refuses a sitting to an agent: the hook refused every `ivk verdict` before this change, whatever its arguments
- verdict-sitting / scenario / The guard reports each verdict line: the guard reported every added verdict line before this change

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verdict-sitting/status.test.ts -t "the overview ends with the changes waiting for a verdict, oldest first"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/verdict-sitting/status.test.ts -t "at most five waiting changes are named, with a count of the rest"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "with nothing waiting the overview is as without a ledger"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "each waiting change is asked about in turn, and a skipped one gets no line"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "the sitting asks about the changes the list counts, and no other"` | passed | 0 | 777 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "with nothing waiting the sitting writes nothing"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "verdict --all with a change is wrong usage"` | passed | 0 | 1105 ms | 1 |
| `npx vitest run tests/verdict-sitting/publish.test.ts -t "the verdicts of a sitting are one commit and one pull request"` | passed | 0 | 1666 ms | 1 |
| `npx vitest run tests/verdict-sitting/publish.test.ts -t "a sitting that records nothing publishes nothing"` | passed | 0 | 1556 ms | 1 |
| `npx vitest run tests/verdict-sitting/status.test.ts -t "waiting changes change no exit code and no other answer"` | passed | 0 | 970 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "without a terminal the sitting exits 2 and writes nothing"` | passed | 0 | 1331 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "a verdict of a sitting is the line one verdict writes"` | passed | 0 | 1206 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "incomplete answers record nothing for any change"` | passed | 0 | 1274 ms | 1 |
| `npx vitest run tests/verdict-sitting/sitting.test.ts -t "a ledger changed while the owner was asked records nothing"` | passed | 0 | 981 ms | 1 |
| `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "the hook refuses a sitting to an agent"` | passed | 0 | 962 ms | 1 |
| `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "the guard reports each verdict line of a sitting"` | passed | 0 | 1009 ms | 1 |
| `npx vitest run tests/verdict-sitting/status.test.ts -t "the list is for the owner and no agent's answer names it"` | passed | 0 | 991 ms | 1 |

## Dropped checks

None.

## Failures

None.
