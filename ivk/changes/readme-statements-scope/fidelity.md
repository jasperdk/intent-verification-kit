# Fidelity: readme-statements-scope

Verified: run 6 at 2026-12-19T14:53:47.907Z, 29 of 29 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| documentation | outcome | The README is an overview | The README is a short overview | passed |  |  |  |
| documentation | outcome | Nothing documented is lost | Every documented detail is still documented | passed |  |  |  |
| documentation | outcome | Each detail has one home | The README summarises and links | passed |  |  |  |
| documentation | outcome | Every link resolves | Every link resolves | passed |  |  |  |
| documentation | outcome | The documentation can be browsed | The pages have an index | passed |  |  |  |
| documentation | outcome | Checks follow the text | The checks read the page the text moved to | passed |  |  |  |
| documentation | outcome | The documentation rule names the README and docs | The rule names the README and the pages | passed |  |  |  |
| documentation | outcome | Canonical intents point at the documentation | The canonical intents point at the documentation | passed | yes |  |  |
| documentation | criterion | The README is a short overview | The overview's sections and links, Exactly at the line limit and just over it, A row for every command, The limits stay on the first page | passed |  |  |  |
| documentation | scenario | The overview's sections and links | `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed |  | regression | regression |
| documentation | scenario | Exactly at the line limit and just over it | `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed |  | regression | regression |
| documentation | scenario | A row for every command | `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed |  | regression | regression |
| documentation | scenario | The limits stay on the first page | `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed |  | regression | regression |
| documentation | criterion | Every documented detail is still documented | Every option is on its command's page, Output blocks keep their exact text | passed |  |  |  |
| documentation | scenario | Every option is on its command's page | `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed |  | regression | regression |
| documentation | scenario | Output blocks keep their exact text | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`, `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed |  | regression | regression |
| documentation | criterion | The README summarises and links | The summaries link to the detail | passed |  |  |  |
| documentation | scenario | The summaries link to the detail | `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed |  | regression | regression |
| documentation | criterion | Every link resolves | Links and anchors | passed |  |  |  |
| documentation | scenario | Links and anchors | `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed |  | regression | regression |
| documentation | criterion | The pages have an index | The index, File names | passed |  |  |  |
| documentation | scenario | The index | `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed |  | regression | regression |
| documentation | scenario | File names | `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed |  | regression | regression |
| documentation | criterion | The checks read the page the text moved to | The re-pointed checks pass on the pages, No canonical check selects nothing | passed |  |  |  |
| documentation | scenario | The re-pointed checks pass on the pages | `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"`, `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed |  | regression | regression |
| documentation | scenario | No canonical check selects nothing | `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed |  | regression | regression |
| documentation | criterion | The rule names the README and the pages | CLAUDE.md | passed |  |  |  |
| documentation | scenario | CLAUDE.md | `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed |  | regression | regression |
| documentation | criterion | The canonical intents point at the documentation | Each README statement is re-pointed or met, Another file named README | passed | yes |  |  |
| documentation | scenario | Each README statement is re-pointed or met | `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | yes | new | run 1, not replayed: its test is beside its code: the rule this change makes is the test's own reading of the README, so on the code at red the present test file is already the new code |
| documentation | scenario | Another file named README | `npx vitest run tests/docs.test.ts -t "names README.md still names the README"` | passed | yes | new | run 1, not replayed: its test is beside its code: the rule this change makes is the test's own reading of the README, so on the code at red the present test file is already the new code |
| documentation | constraint | History is unchanged | `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"`, `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed |  | regression | regression |
| documentation | constraint | Documentation only | `npx vitest run tests/walkthrough.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed |  | regression | regression |
| documentation | constraint | Plain Markdown, no new dependency | Every link resolves | passed |  |  |  |
| documentation | constraint | Page names hold no product name | The pages have an index | passed |  |  |  |
| documentation | constraint | The limits stay in the README | The README is a short overview | passed |  |  |  |
| documentation | assumption | "Archived after this one" counts from the day the intent was drafted |  |  |  |  |  |
| documentation | assumption | Zones belong to the workflow page |  |  |  |  |  |
| documentation | assumption | Nothing documented is lost is measured once, at build time |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: documentation#R8 "The canonical intents point at the documentation"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed | 0 | 800 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | 0 | 6623 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed | 0 | 6615 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 1137 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 1137 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed | 0 | 6629 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed | 0 | 804 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed | 0 | 785 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts` | passed | 0 | 3271 ms | 113 |
| `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | 0 | 821 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed | 0 | 770 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed | 0 | 834 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | 0 | 814 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "names README.md still names the README"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"` | passed | 0 | 791 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed | 0 | 971 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 8949 ms | 4 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1015 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1354 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1049 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 949 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1276 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 844 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2007 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 769 ms | 1 |

## Dropped checks

None.

## Failures

None.
