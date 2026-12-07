# Fidelity: decision-words

Verified: run 1 at 2026-12-07T12:09:30.855Z, 28 of 28 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| decision-words | outcome | Each decision has one word | The second decision is recorded with accept, Status, gate and the instructions name accept, The documents use the three words | passed | yes |
| decision-words | outcome | The word says when and what | Each command's help says when and what | passed | yes |
| decision-words | outcome | An answer says what happens next | The answers say what happens next | passed | yes |
| decision-words | outcome | The old word leads to the new one | The old command names the new one | passed | yes |
| decision-words | criterion | The second decision is recorded with accept | Accepting with an unchecked row, The refusals use the new word | passed | yes |
| decision-words | scenario | Accepting with an unchecked row | `npx vitest run tests/commands/review.test.ts -t "accept-deviation opens the review gate, keeps a snapshot"` | passed | yes |
| decision-words | scenario | The refusals use the new word | `npx vitest run tests/commands/review.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed | yes |
| decision-words | criterion | Status, gate and the instructions name accept | A change waiting for the owner, The instructions, Status walks a change through every answer | passed | yes |
| decision-words | scenario | A change waiting for the owner | `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed | yes |
| decision-words | scenario | The instructions | `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed | yes |
| decision-words | scenario | Status walks a change through every answer | `npx vitest run tests/commands/status.test.ts -t "walked through the review, a correction and a reopen to archive"` | passed | yes |
| decision-words | criterion | The documents use the three words | The documents | passed | yes |
| decision-words | scenario | The documents | `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`, `npx vitest run tests/walkthrough.test.ts` | passed | yes |
| decision-words | criterion | Each command's help says when and what | The list of commands | passed | yes |
| decision-words | scenario | The list of commands | `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`, `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed | yes |
| decision-words | criterion | The answers say what happens next | The prompt, Each answer leads where it says, The README table | passed | yes |
| decision-words | scenario | The prompt | `npx vitest run tests/commands/review.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed | yes |
| decision-words | scenario | Each answer leads where it says | `npx vitest run tests/commands/review.test.ts -t "correct, then refused until a newer run\|reopen offers the outcomes and constraints"`, `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed | yes |
| decision-words | scenario | The README table | `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed | yes |
| decision-words | criterion | The old command names the new one | review on an intent-first change | passed | yes |
| decision-words | scenario | review on an intent-first change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-first change\|the old word through the CLI"` | passed | yes |
| decision-words | criterion | Earlier acceptances are read as before | The three earlier words, Records stay as written | passed | yes |
| decision-words | scenario | The three earlier words | `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed | yes |
| decision-words | scenario | Records stay as written | `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"`, `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed | yes |
| decision-words | criterion | The guards refuse accept | The hook, The CI guard, The guard table | passed | yes |
| decision-words | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed | yes |
| decision-words | scenario | The CI guard | `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed | yes |
| decision-words | scenario | The guard table | `npx vitest run tests/evals/guards.test.ts`, `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed | yes |
| decision-words | constraint | Decisions already recorded still count | Earlier acceptances are read as before | passed | yes |
| decision-words | constraint | Only the words change | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts`, `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed | yes |
| decision-words | constraint | A person's act still needs a terminal | `npx vitest run tests/commands/review.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed | yes |
| decision-words | constraint | The guards know the new word | The guards refuse accept | passed | yes |
| decision-words | constraint | The earlier workflow is unchanged | `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`, `npx vitest run tests/fidelity/review.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed | yes |
| decision-words | constraint | The project's conventions | `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"`, `npx vitest run tests/invariants/command-exits.test.ts` | passed | yes |
| decision-words | assumption | The record keeps its keys |  |  | yes |
| decision-words | assumption | Old records are shown in the new words |  |  | yes |
| decision-words | assumption | The old gate step and command exit 2 |  |  | yes |
| decision-words | assumption | Test titles named by other specs stay |  |  | yes |

## Failures

None.
