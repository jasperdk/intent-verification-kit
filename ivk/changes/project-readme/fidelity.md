# Fidelity: project-readme

Verified: run 4 at 2026-12-15T16:27:30.552Z, 34 of 34 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| project-readme | outcome | The README gives the overview | The README lists the purpose, the rules, the capabilities and the current decisions | passed | yes |  |  |
| project-readme | outcome | The purpose is the owner's, approved once | The purpose is the Intent section of the project rule set | passed | yes |  |  |
| project-readme | outcome | The tool writes it and keeps it current | init, archive and undo write the README and keep it current | passed | yes |  |  |
| project-readme | outcome | A stale README is reported | validate warns about a README that is not current | passed | yes |  |  |
| project-readme | outcome | Nobody edits it by hand | Only the tool changes the README | passed | yes |  |  |
| project-readme | outcome | Agents are told to read it | The instructions block points agents to the README | passed | yes |  |  |
| project-readme | outcome | The documentation describes it | The documentation describes the README | passed | yes |  |  |
| project-readme | criterion | The README lists the purpose, the rules, the capabilities and the current decisions | A project with every part, A superseded decision, Links, The first sentence, The length limit | passed | yes |  |  |
| project-readme | scenario | A project with every part | `npx vitest run tests/project-readme/render.test.ts -t "the README gives the purpose, the rules, the capabilities by context and the current decisions, in that order"` | passed | yes | new | run 2 |
| project-readme | scenario | A superseded decision | `npx vitest run tests/project-readme/render.test.ts -t "a superseded decision is not listed"` | passed | yes | new | run 2 |
| project-readme | scenario | Links | `npx vitest run tests/project-readme/render.test.ts -t "each entry links to the file it comes from"` | passed | yes | new | run 2 |
| project-readme | scenario | The first sentence | `npx vitest run tests/project-readme/render.test.ts -t "a capability's line is the first sentence of its intent"` | passed | yes | new | run 2 |
| project-readme | scenario | The length limit | `npx vitest run tests/project-readme/render.test.ts -t "a first sentence of 200 characters is kept and a longer one is cut at a word"` | passed | yes | new | run 2 |
| project-readme | criterion | The purpose is the Intent section of the project rule set | A project rule set, No project rule set | passed | yes |  |  |
| project-readme | scenario | A project rule set | `npx vitest run tests/project-readme/render.test.ts -t "the purpose is the Intent section of the project rule set, as written"` | passed | yes | new | run 2 |
| project-readme | scenario | No project rule set | `npx vitest run tests/project-readme/render.test.ts -t "without a project rule set the README says where the purpose is written"` | passed | yes | new | run 2 |
| project-readme | criterion | init, archive and undo write the README and keep it current | init in a new folder, init again, init shows what it would do, A README ivk did not write, The merge line, Archive, Undo, Archive and another format, status after a format change, Nothing of a machine, Format 1 | passed | yes |  |  |
| project-readme | scenario | init in a new folder | `npx vitest run tests/project-readme/init.test.ts -t "init creates the README with the other project files"` | passed | yes | new | run 2 |
| project-readme | scenario | init again | `npx vitest run tests/project-readme/init.test.ts -t "init rewrites a stale README and says so, and leaves a current one"` | passed | yes | new | run 2 |
| project-readme | scenario | init shows what it would do | `npx vitest run tests/project-readme/init.test.ts -t "init --dry-run and --json list the README"` | passed | yes | new | run 2 |
| project-readme | scenario | A README ivk did not write | `npx vitest run tests/project-readme/init.test.ts -t "init leaves a README that ivk did not write"` | passed | yes | new | run 2 |
| project-readme | scenario | The merge line | `npx vitest run tests/project-readme/init.test.ts -t "init names the merge=union line when .gitattributes lacks it"` | passed | yes | new | run 2 |
| project-readme | scenario | Archive | `npx vitest run tests/project-readme/archive.test.ts -t "archive rewrites the README from the canonical files it leaves"` | passed | yes | new | run 2 |
| project-readme | scenario | Undo | `npx vitest run tests/project-readme/archive.test.ts -t "archive --undo rewrites the README from the canonical files it restores"` | passed | yes | new | run 2 |
| project-readme | scenario | Archive and another format | `npx vitest run tests/project-readme/archive.test.ts -t "archive leaves a README of another format as it is and says so"` | passed | yes | new | run 2 |
| project-readme | scenario | status after a format change | `npx vitest run tests/project-readme/report.test.ts -t "status tells the agent to run init when the README has an older format"` | passed | yes | new | run 2 |
| project-readme | scenario | Nothing of a machine | `npx vitest run tests/project-readme/render.test.ts -t "two projects with the same canonical files at different paths and times get the same README"` | passed | yes | new | run 2 |
| project-readme | scenario | Format 1 | `npx vitest run tests/project-readme/render.test.ts -t "format 1: the README of the fixture project"` | passed | yes | new | run 2 |
| project-readme | criterion | validate warns about a README that is not current | Missing, stale and older, Current | passed | yes |  |  |
| project-readme | scenario | Missing, stale and older | `npx vitest run tests/project-readme/report.test.ts -t "validate warns about a stale, a missing and an older-format README and names ivk init"` | passed | yes | new | run 2 |
| project-readme | scenario | Current | `npx vitest run tests/project-readme/report.test.ts -t "validate reports nothing about a current README"` | passed | yes | new | run 2 |
| project-readme | criterion | Only the tool changes the README | The hook, A hand edit, Written by archive, or left alone, A newer format | passed | yes |  |  |
| project-readme | scenario | The hook | `npx vitest run tests/project-readme/protect.test.ts -t "the hook refuses an edit of the project README"` | passed | yes | new | run 2 |
| project-readme | scenario | A hand edit | `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a pull request that edits the README by hand"` | passed | yes | new | run 2 |
| project-readme | scenario | Written by archive, or left alone | `npx vitest run tests/project-readme/protect.test.ts -t "the guard accepts a README the archive wrote, and one left unchanged"` | passed | yes | new | run 2 |
| project-readme | scenario | A newer format | `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a README the base branch's tool does not write and says to rewrite it after the change is merged"` | passed | yes | new | run 2 |
| project-readme | criterion | The instructions block points agents to the README | The block | passed | yes |  |  |
| project-readme | scenario | The block | `npx vitest run tests/project-readme/init.test.ts -t "the instructions block tells agents to read ivk/README.md"` | passed | yes | new | run 2 |
| project-readme | criterion | The documentation describes the README | The pages | passed | yes |  |  |
| project-readme | scenario | The pages | `npx vitest run tests/project-readme/docs.test.ts -t "the documentation describes the project README"` | passed | yes | new | run 2 |
| project-readme | constraint | An empty project gets a valid README | `npx vitest run tests/project-readme/render.test.ts -t "an empty project gets a README that says each part is empty, and validate passes"` | passed | yes | new | run 2 |
| project-readme | constraint | No new step for a person | `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"` | passed | yes | baseline | baseline |
| project-readme | constraint | Decisions already made keep their state | `npx vitest run tests/project-readme/archive.test.ts -t "writing the README closes no gate and changes no ledger line"` | passed | yes | new | run 2 |
| project-readme | constraint | Nothing gets weaker | `npx vitest run tests/decisions/protect.test.ts`, `npx vitest run tests/contexts/protect.test.ts`, `npx vitest run tests/inherited-rules/protect.test.ts` | passed | yes | baseline | baseline |
| project-readme | constraint | No new runtime dependency | `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| project-readme | assumption | The title is fixed |  |  | yes |  |  |
| project-readme | assumption | A README ivk did not write is left alone |  |  | yes |  |  |
| project-readme | assumption | A newer format counts as stale for validate |  |  | yes |  |  |
| project-readme | assumption | The archive rewrites after a merge too |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | added | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | red |

## Baselines

- project-readme / constraint / No new step for a person: the commands and options of today are the ones this test lists, and this change adds none
- project-readme / constraint / Nothing gets weaker: the hooks, the guard and the ledger check protect decision records, contexts and rule sets today as these tests expect
- project-readme / constraint / No new runtime dependency: the package depends on commander and yaml today

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/project-readme/render.test.ts -t "the README gives the purpose, the rules, the capabilities by context and the current decisions, in that order"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "a superseded decision is not listed"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "each entry links to the file it comes from"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "a capability's line is the first sentence of its intent"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "a first sentence of 200 characters is kept and a longer one is cut at a word"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "the purpose is the Intent section of the project rule set, as written"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "without a project rule set the README says where the purpose is written"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/project-readme/init.test.ts -t "init creates the README with the other project files"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/project-readme/init.test.ts -t "init rewrites a stale README and says so, and leaves a current one"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/project-readme/init.test.ts -t "init --dry-run and --json list the README"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/project-readme/init.test.ts -t "init leaves a README that ivk did not write"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/project-readme/init.test.ts -t "init names the merge=union line when .gitattributes lacks it"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/project-readme/archive.test.ts -t "archive rewrites the README from the canonical files it leaves"` | passed | 0 | 803 ms | 1 |
| `npx vitest run tests/project-readme/archive.test.ts -t "archive --undo rewrites the README from the canonical files it restores"` | passed | 0 | 981 ms | 1 |
| `npx vitest run tests/project-readme/archive.test.ts -t "archive leaves a README of another format as it is and says so"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/project-readme/report.test.ts -t "status tells the agent to run init when the README has an older format"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "two projects with the same canonical files at different paths and times get the same README"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "format 1: the README of the fixture project"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/project-readme/report.test.ts -t "validate warns about a stale, a missing and an older-format README and names ivk init"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/project-readme/report.test.ts -t "validate reports nothing about a current README"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/project-readme/protect.test.ts -t "the hook refuses an edit of the project README"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a pull request that edits the README by hand"` | passed | 0 | 696 ms | 1 |
| `npx vitest run tests/project-readme/protect.test.ts -t "the guard accepts a README the archive wrote, and one left unchanged"` | passed | 0 | 795 ms | 1 |
| `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a README the base branch's tool does not write and says to rewrite it after the change is merged"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/project-readme/init.test.ts -t "the instructions block tells agents to read ivk/README.md"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/project-readme/docs.test.ts -t "the documentation describes the project README"` | passed | 0 | 582 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "an empty project gets a README that says each part is empty, and validate passes"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/project-readme/archive.test.ts -t "writing the README closes no gate and changes no ledger line"` | passed | 0 | 756 ms | 1 |
| `npx vitest run tests/decisions/protect.test.ts` | passed | 0 | 851 ms | 3 |
| `npx vitest run tests/contexts/protect.test.ts` | passed | 0 | 1203 ms | 12 |
| `npx vitest run tests/inherited-rules/protect.test.ts` | passed | 0 | 776 ms | 3 |
| `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 652 ms | 1 |

## Dropped checks

None.

## Failures

None.
