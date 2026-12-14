# Fidelity: full-rename

Verified: run 3 at 2026-12-14T09:34:34.730Z, 24 of 24 checks passed
Removed: 28 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| product-name | outcome | One name for the product and the command | Everything current has the new name | passed | yes |  |  |
| product-name | outcome | The project folder is ivk | A project lives in ivk | passed | yes |  |  |
| product-name | outcome | No current use of the old name is left | Everything current has the new name | passed | yes |  |  |
| product-name | outcome | An old project is told how to move | An old project gets one clear message | passed | yes |  |  |
| product-name | outcome | The move is judged like any pull request | The guard judges the move by its usual rules | passed | yes |  |  |
| product-name | outcome | The README says what the product was called | The README gives the earlier name once | passed | yes |  |  |
| product-name | outcome | A check keeps the old name out | Everything current has the new name | passed | yes |  |  |
| product-name | criterion | Everything current has the new name | Nothing is left, It comes back, What the package gives, The variables | passed | yes |  |  |
| product-name | scenario | Nothing is left | `npx vitest run tests/full-rename/names.test.ts -t "nothing current has the old name"` | passed | yes | new | run 2 |
| product-name | scenario | It comes back | `npx vitest run tests/full-rename/names.test.ts -t "a returning old name is reported with file and line"` | passed | yes | baseline | baseline |
| product-name | scenario | What the package gives | `npx vitest run tests/full-rename/names.test.ts -t "the package gives the one command ivk"` | passed | yes | new | run 2 |
| product-name | scenario | The variables | `npx vitest run tests/full-rename/names.test.ts -t "only the variables with the new name are read and set"` | passed | yes | new | run 2 |
| product-name | criterion | A project lives in ivk | From nothing to an archive, What is written for agents and CI | passed | yes |  |  |
| product-name | scenario | From nothing to an archive | `npx vitest run tests/full-rename/folder.test.ts -t "a new project lives in ivk from init to archive"` | passed | yes | new | run 2 |
| product-name | scenario | What is written for agents and CI | `npx vitest run tests/full-rename/folder.test.ts -t "everything that is installed names only ivk"` | passed | yes | new | run 2 |
| product-name | criterion | An old project gets one clear message | Every command, The hook events, The message works, Both folders | passed | yes |  |  |
| product-name | scenario | Every command | `npx vitest run tests/full-rename/old-project.test.ts -t "every command stops with the way to move"` | passed | yes | new | run 2 |
| product-name | scenario | The hook events | `npx vitest run tests/full-rename/old-project.test.ts -t "the hook protects the old folder and lets the move be made"` | passed | yes | new | run 2 |
| product-name | scenario | The message works | `npx vitest run tests/full-rename/old-project.test.ts -t "following the message gives a working project"` | passed | yes | new | run 2 |
| product-name | scenario | Both folders | `npx vitest run tests/full-rename/old-project.test.ts -t "two project folders are refused"` | passed | yes | new | run 2 |
| product-name | criterion | The guard judges the move by its usual rules | The move alone, and with an archive, One more change in a moved file, A capability with a new name, Only a plain move counts, Half a move, and back, A branch from before the move | passed | yes |  |  |
| product-name | scenario | The move alone, and with an archive | `npx vitest run tests/full-rename/guard.test.ts -t "a whole move passes, also with an archive in it"` | passed | yes | new | run 2 |
| product-name | scenario | One more change in a moved file | `npx vitest run tests/full-rename/guard.test.ts -t "any other change in a moved file is a finding"` | passed | yes | new | run 2 |
| product-name | scenario | A capability with a new name | `npx vitest run tests/full-rename/guard.test.ts -t "only the one capability may have a new name, and only unchanged"` | passed | yes | new | run 2 |
| product-name | scenario | Only a plain move counts | `npx vitest run tests/full-rename/guard.test.ts -t "only a plain move of plain files counts"` | passed | yes | new | run 2 |
| product-name | scenario | Half a move, and back | `npx vitest run tests/full-rename/guard.test.ts -t "a partial move, a move back and another name fail"` | passed | yes | new | run 2 |
| product-name | scenario | A branch from before the move | `npx vitest run tests/full-rename/guard.test.ts -t "a branch from before the move is told what to do"` | passed | yes | new | run 2 |
| product-name | criterion | The hook protects both folders | Each protected file under each name, The owner's commands under old and new names | passed | yes |  |  |
| product-name | scenario | Each protected file under each name | `npx vitest run tests/full-rename/hook.test.ts -t "a protected file is refused under both folder names"` | passed | yes | new | run 2 |
| product-name | scenario | The owner's commands under old and new names | `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"` | passed | yes | baseline | baseline |
| product-name | criterion | The README gives the earlier name once | A reader of older records | passed | yes |  |  |
| product-name | scenario | A reader of older records | `npx vitest run tests/full-rename/names.test.ts -t "the README gives the earlier name once and nothing more"` | passed | yes | new | run 2 |
| product-name | criterion | Decisions are the same after the move | This repository, A project with every kind of decision, Replay across the move | passed | yes |  |  |
| product-name | scenario | This repository | `npx vitest run tests/full-rename/decisions.test.ts -t "this repository's history kept every byte"` | passed | yes | new | run 2 |
| product-name | scenario | A project with every kind of decision | `npx vitest run tests/full-rename/decisions.test.ts -t "gates, bindings and the ledger are the same after the move"` | passed | yes | new | run 2 |
| product-name | scenario | Replay across the move | `npx vitest run tests/full-rename/decisions.test.ts -t "a move adds no red run to replay"` | passed | yes | new | run 2 |
| product-name | constraint | Every decision survives the move | Decisions are the same after the move | passed | yes |  |  |
| product-name | constraint | History keeps every byte | Decisions are the same after the move | passed | yes |  |  |
| product-name | constraint | No moment without protection | The guard judges the move by its usual rules, The hook protects both folders | passed | yes |  |  |
| product-name | constraint | Every process rule holds under every name | The hook protects both folders | passed | yes |  |  |
| product-name | constraint | Older intents mean the new names | `npx vitest run tests/full-rename/names.test.ts -t "the documentation says how older intents are read"` | passed | yes | new | run 2 |
| product-name | constraint | Nothing else changes | `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts tests/commands/ledger.test.ts` | passed | yes | new | run 2 |
| product-name | assumption | Tests may still name the old folder |  |  | yes |  |  |
| product-name | assumption | A change is red and archived on one side of the move |  |  | yes |  |  |
| product-name | assumption | Earlier eval results keep the name of their arm |  |  | yes |  |  |
| product-name | criterion | Current text uses the new name | Current text passes, The old name comes back, What is not the old name, What the check leaves out | removed | yes |  |  |
| product-name | scenario | Current text passes | `npx vitest run tests/product-name.test.ts -t "names the product and the command by the new names"` | removed | yes |  |  |
| product-name | scenario | The old name comes back | `npx vitest run tests/product-name.test.ts -t "the old name is found with its file and line, also across a line break"` | removed | yes |  |  |
| product-name | scenario | What is not the old name | `npx vitest run tests/product-name.test.ts -t "identifiers, the alias and the old variables beside the new ones are not the old name"` | removed | yes |  |  |
| product-name | scenario | What the check leaves out | `npx vitest run tests/product-name.test.ts -t "canonical text, history and tests are not read"` | removed | yes |  |  |
| product-name | scenario | A reader who knows the old name | `npx vitest run tests/product-name.test.ts -t "the README says once what the product was called"` | removed | yes |  |  |
| product-name | criterion | One program under two names | The same answer under both names, Messages name ivk, The alias through the tests of the commands | removed | yes |  |  |
| product-name | scenario | The same answer under both names | `npx vitest run tests/product-name.test.ts -t "ivk and openintend give the same output and exit code"` | removed | yes |  |  |
| product-name | scenario | Messages name ivk | `npx vitest run tests/product-name.test.ts -t "help and messages name commands as ivk, whichever name started it"` | removed | yes |  |  |
| product-name | scenario | The alias through the tests of the commands | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/block.test.ts tests/commands/fidelity.test.ts tests/commands/gate.test.ts tests/commands/hooks.test.ts tests/commands/init.test.ts tests/commands/instructions.test.ts tests/commands/loop.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts` | removed | yes |  |  |
| product-name | criterion | The package has the new name and both commands | The package file and the install instructions | removed | yes |  |  |
| product-name | scenario | The package file and the install instructions | `npx vitest run tests/product-name.test.ts -t "the package is named ivk, provides both commands and points to the repository"` | removed | yes |  |  |
| product-name | criterion | The environment variables have the new prefix | The Stop hook, The folder of test reports, The starting checkout of a replay, CI sets the new name | removed | yes |  |  |
| product-name | scenario | The Stop hook | `npx vitest run tests/product-name.test.ts -t "IVK_CHANGE names the change of the Stop hook, OPENINTEND_CHANGE still does, and the new one wins"` | removed | yes |  |  |
| product-name | scenario | The folder of test reports | `npx vitest run tests/product-name.test.ts -t "IVK_TEST_RESULTS names the report folder, OPENINTEND_TEST_RESULTS still does, and the new one wins"` | removed | yes |  |  |
| product-name | scenario | The starting checkout of a replay | `npx vitest run tests/verify/replay.test.ts -t "the setup command gets the starting checkout under its new and its old name"` | removed | yes |  |  |
| product-name | scenario | CI sets the new name | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | removed | yes |  |  |
| product-name | criterion | What an earlier version wrote is recognised and updated | The guard workflow and the pre-push hook, The instructions block, The skill file | removed | yes |  |  |
| product-name | scenario | The guard workflow and the pre-push hook | `npx vitest run tests/product-name.test.ts -t "the guard workflow and the pre-push hook are out of date, and one install updates them in place"` | removed | yes |  |  |
| product-name | scenario | The instructions block | `npx vitest run tests/product-name.test.ts -t "init replaces the instructions block in place, once"` | removed | yes |  |  |
| product-name | scenario | The skill file | `npx vitest run tests/product-name.test.ts -t "the skill file is out of date, not foreign, and skills install updates it"` | removed | yes |  |  |
| product-name | criterion | The rules hold under every name | Every owner-only command under every name, The routes the hook covers | removed | yes |  |  |
| product-name | scenario | Every owner-only command under every name | `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"` | removed | yes |  |  |
| product-name | scenario | The routes the hook covers | `npx vitest run tests/claude-hook.test.ts` | removed | yes |  |  |
| product-name | constraint | The project folder and the other identifiers keep their exact text | `npx vitest run tests/product-name.test.ts -t "the folder, the markers and the other identifiers keep their exact text"` | removed | yes |  |  |
| product-name | constraint | Every approval still holds | `npx vitest run tests/change/hashes.test.ts` | removed | yes |  |  |
| product-name | constraint | History stays as it was written | `npx vitest run tests/product-name.test.ts -t "dated documents and the links to earlier CI runs are as they were"`, `npx vitest run tests/docs.test.ts -t "history is unchanged"` | removed | yes |  |  |
| product-name | constraint | Every renamed check still selects a test | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection"` | removed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- product-name / scenario / It comes back: the check is part of its own test file, so it finds the old name before the move as it does after
- product-name / scenario / The owner's commands under old and new names: the names are text to the hook, and it refused them all before

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/full-rename/names.test.ts -t "nothing current has the old name"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/full-rename/names.test.ts -t "a returning old name is reported with file and line"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/full-rename/names.test.ts -t "the package gives the one command ivk"` | passed | 0 | 615 ms | 1 |
| `npx vitest run tests/full-rename/names.test.ts -t "only the variables with the new name are read and set"` | passed | 0 | 2785 ms | 1 |
| `npx vitest run tests/full-rename/folder.test.ts -t "a new project lives in ivk from init to archive"` | passed | 0 | 1029 ms | 1 |
| `npx vitest run tests/full-rename/folder.test.ts -t "everything that is installed names only ivk"` | passed | 0 | 1387 ms | 1 |
| `npx vitest run tests/full-rename/old-project.test.ts -t "every command stops with the way to move"` | passed | 0 | 7710 ms | 1 |
| `npx vitest run tests/full-rename/old-project.test.ts -t "the hook protects the old folder and lets the move be made"` | passed | 0 | 1856 ms | 1 |
| `npx vitest run tests/full-rename/old-project.test.ts -t "following the message gives a working project"` | passed | 0 | 2844 ms | 1 |
| `npx vitest run tests/full-rename/old-project.test.ts -t "two project folders are refused"` | passed | 0 | 1456 ms | 1 |
| `npx vitest run tests/full-rename/guard.test.ts -t "a whole move passes, also with an archive in it"` | passed | 0 | 1802 ms | 1 |
| `npx vitest run tests/full-rename/guard.test.ts -t "any other change in a moved file is a finding"` | passed | 0 | 2986 ms | 6 |
| `npx vitest run tests/full-rename/guard.test.ts -t "only the one capability may have a new name, and only unchanged"` | passed | 0 | 1855 ms | 1 |
| `npx vitest run tests/full-rename/guard.test.ts -t "only a plain move of plain files counts"` | passed | 0 | 5196 ms | 7 |
| `npx vitest run tests/full-rename/guard.test.ts -t "a partial move, a move back and another name fail"` | passed | 0 | 2037 ms | 1 |
| `npx vitest run tests/full-rename/guard.test.ts -t "a branch from before the move is told what to do"` | passed | 0 | 1031 ms | 1 |
| `npx vitest run tests/full-rename/hook.test.ts -t "a protected file is refused under both folder names"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"` | passed | 0 | 605 ms | 17 |
| `npx vitest run tests/full-rename/names.test.ts -t "the README gives the earlier name once and nothing more"` | passed | 0 | 618 ms | 1 |
| `npx vitest run tests/full-rename/decisions.test.ts -t "this repository's history kept every byte"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/full-rename/decisions.test.ts -t "gates, bindings and the ledger are the same after the move"` | passed | 0 | 4487 ms | 1 |
| `npx vitest run tests/full-rename/decisions.test.ts -t "a move adds no red run to replay"` | passed | 0 | 2249 ms | 1 |
| `npx vitest run tests/full-rename/names.test.ts -t "the documentation says how older intents are read"` | passed | 0 | 612 ms | 1 |
| `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts tests/commands/ledger.test.ts` | passed | 0 | 2571 ms | 155 |

## Dropped checks

None.

## Failures

None.
