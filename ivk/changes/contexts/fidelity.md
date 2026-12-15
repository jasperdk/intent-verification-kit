# Fidelity: contexts

Verified: run 3 at 2026-12-15T01:32:42.789Z, 33 of 33 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| contexts | outcome | A capability can live in a context | A capability in a context is canonical | passed | yes |  |  |
| contexts | outcome | A context says what it is | Validate checks contexts | passed | yes |  |  |
| contexts | outcome | A capability keeps its name wherever it lives | A change finds a capability by its name | passed | yes |  |  |
| contexts | outcome | Contexts change only through an approved change | Only an approved change alters contexts | passed | yes |  |  |
| contexts | outcome | The context's language reaches its capabilities | The language comes with the capability | passed | yes |  |  |
| contexts | outcome | A change says which contexts it touches | A change names its contexts | passed | yes |  |  |
| contexts | outcome | The documentation describes contexts | The documentation covers contexts | passed | yes |  |  |
| contexts | criterion | A capability in a context is canonical | Shown and verified in a context, Published in place, Both layouts in one project | passed | yes |  |  |
| contexts | scenario | Shown and verified in a context | `npx vitest run tests/contexts/layout.test.ts -t "a capability in a context is shown and its checks run"` | passed | yes | new | run 2 |
| contexts | scenario | Published in place | `npx vitest run tests/contexts/layout.test.ts -t "archive publishes to a capability where it lives"` | passed | yes | new | run 2 |
| contexts | scenario | Both layouts in one project | `npx vitest run tests/contexts/layout.test.ts -t "both layouts in one project"` | passed | yes | new | run 2 |
| contexts | criterion | Validate checks contexts | An unreadable or incomplete context file, A path two contexts claim, Two contexts with paths apart, A name twice | passed | yes |  |  |
| contexts | scenario | An unreadable or incomplete context file | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a context file it cannot read or that is incomplete"` | passed | yes | new | run 2 |
| contexts | scenario | A path two contexts claim | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a path two contexts claim"` | passed | yes | new | run 2 |
| contexts | scenario | Two contexts with paths apart | `npx vitest run tests/contexts/validate.test.ts -t "contexts with separate paths pass"` | passed | yes | new | run 2 |
| contexts | scenario | A name twice | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a capability name that exists twice"` | passed | yes | new | run 2 |
| contexts | criterion | A change finds a capability by its name | A delta for a capability in a context, A place nobody knows | passed | yes |  |  |
| contexts | scenario | A delta for a capability in a context | `npx vitest run tests/contexts/archive.test.ts -t "a change names a capability by its name wherever it lives"` | passed | yes | new | run 2 |
| contexts | scenario | A place nobody knows | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a place to an unknown context or capability"` | passed | yes | new | run 2 |
| contexts | criterion | Only an approved change alters contexts | A context is created and a new capability placed in it, A context file is altered, A move in and back, The approved files cover contexts, The ledger line records them, Approve shows them, Undo takes it back | passed | yes |  |  |
| contexts | scenario | A context is created and a new capability placed in it | `npx vitest run tests/contexts/archive.test.ts -t "a change creates a context and places a new capability in it"` | passed | yes | new | run 2 |
| contexts | scenario | A context file is altered | `npx vitest run tests/contexts/archive.test.ts -t "a change alters a context file"` | passed | yes | new | run 2 |
| contexts | scenario | A move in and back | `npx vitest run tests/contexts/archive.test.ts -t "a move keeps the text and the stored risk"` | passed | yes | new | run 2 |
| contexts | scenario | The approved files cover contexts | `npx vitest run tests/contexts/archive.test.ts -t "context files and place are approved files"` | passed | yes | new | run 2 |
| contexts | scenario | The ledger line records them | `npx vitest run tests/contexts/archive.test.ts -t "the ledger line records the context files, the moves and where each capability lives"` | passed | yes | new | run 2 |
| contexts | scenario | Approve shows them | `npx vitest run tests/contexts/show.test.ts -t "the approval summary shows the context files and the moves"` | passed | yes | new | run 2 |
| contexts | scenario | Undo takes it back | `npx vitest run tests/contexts/archive.test.ts -t "archive --undo takes back a move and a context file"` | passed | yes | new | run 2 |
| contexts | criterion | The language comes with the capability | Show gives the language, The summary gives the language, No Domain Context of its own, A flat capability still needs it | passed | yes |  |  |
| contexts | scenario | Show gives the language | `npx vitest run tests/contexts/show.test.ts -t "show gives the language of a capability's context"` | passed | yes | new | run 2 |
| contexts | scenario | The summary gives the language | `npx vitest run tests/contexts/show.test.ts -t "the approval summary gives the language of the context"` | passed | yes | new | run 2 |
| contexts | scenario | No Domain Context of its own | `npx vitest run tests/contexts/validate.test.ts -t "a capability in a context needs no Domain Context of its own"` | passed | yes | new | run 2 |
| contexts | scenario | A flat capability still needs it | `npx vitest run tests/contexts/validate.test.ts -t "a flat capability still needs its Domain Context"` | passed | yes | baseline | baseline |
| contexts | criterion | A change names its contexts | Status and show name the contexts | passed | yes |  |  |
| contexts | scenario | Status and show name the contexts | `npx vitest run tests/contexts/show.test.ts -t "status and show of a change name the context of each capability"` | passed | yes | new | run 2 |
| contexts | criterion | The documentation covers contexts | The pages say it | passed | yes |  |  |
| contexts | scenario | The pages say it | `npx vitest run tests/contexts/docs.test.ts -t "the documentation describes contexts"` | passed | yes | new | run 2 |
| contexts | criterion | The protections reach contexts | The hook refuses canonical context files, The hook refuses an approved context file, The guard reports hand edits, The guard passes a real archive, The guard checks the archive against the approval, The ledger check covers contexts | passed | yes |  |  |
| contexts | scenario | The hook refuses canonical context files | `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit under ivk/contexts"` | passed | yes | new | run 2 |
| contexts | scenario | The hook refuses an approved context file | `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit of an approved change's context file"` | passed | yes | new | run 2 |
| contexts | scenario | The guard reports hand edits | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports context files changed outside an archive"` | passed | yes | new | run 2 |
| contexts | scenario | The guard passes a real archive | `npx vitest run tests/contexts/protect.test.ts -t "the guard passes an archive that creates a context and moves a capability"` | passed | yes | new | run 2 |
| contexts | scenario | The guard checks the archive against the approval | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an archive that differs from what the change gives"` | passed | yes | new | run 2 |
| contexts | scenario | The ledger check covers contexts | `npx vitest run tests/contexts/protect.test.ts -t "ledger --check reports context files and capabilities in contexts that differ"` | passed | yes | new | run 2 |
| contexts | constraint | Without contexts nothing changes | `npx vitest run tests/contexts/layout.test.ts -t "a project without contexts writes and prints what it did before"` | passed | yes | baseline | baseline |
| contexts | constraint | A move alters no text and ends no decision | Only an approved change alters contexts, `npx vitest run tests/contexts/archive.test.ts -t "a move ends no decision of another open change"` | passed | yes | new | run 2 |
| contexts | constraint | Nothing gets weaker | The protections reach contexts | passed | yes |  |  |
| contexts | constraint | Existing records stay valid | `npx vitest run tests/contexts/protect.test.ts -t "records written before contexts read as before"` | passed | yes | baseline | baseline |
| contexts | constraint | No new step for a person | `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"` | passed | yes | baseline | baseline |
| contexts | constraint | No new runtime dependency | `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| contexts | assumption | Covering patterns count as claimed twice |  |  | yes |  |  |
| contexts | assumption | A move rewrites capability.yaml with the same risk |  |  | yes |  |  |
| contexts | assumption | A context folder is never removed by a change |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- contexts / scenario / A flat capability still needs it: validate requires Domain Context at standard risk today; the check keeps it so for the flat layout
- contexts / constraint / Without contexts nothing changes: a project without contexts is archived and shown today exactly as this test expects
- contexts / constraint / Existing records stay valid: approvals, ledger lines and archive folders written today read as this test expects
- contexts / constraint / No new step for a person: the commands and options of today are the ones this test lists
- contexts / constraint / No new runtime dependency: the package depends on commander and yaml today

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/contexts/layout.test.ts -t "a capability in a context is shown and its checks run"` | passed | 0 | 819 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "archive publishes to a capability where it lives"` | passed | 0 | 1189 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "both layouts in one project"` | passed | 0 | 819 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a context file it cannot read or that is incomplete"` | passed | 0 | 803 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a path two contexts claim"` | passed | 0 | 979 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "contexts with separate paths pass"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a capability name that exists twice"` | passed | 0 | 788 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a change names a capability by its name wherever it lives"` | passed | 0 | 762 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a place to an unknown context or capability"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a change creates a context and places a new capability in it"` | passed | 0 | 830 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a change alters a context file"` | passed | 0 | 816 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a move keeps the text and the stored risk"` | passed | 0 | 1080 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "context files and place are approved files"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "the ledger line records the context files, the moves and where each capability lives"` | passed | 0 | 808 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "the approval summary shows the context files and the moves"` | passed | 0 | 920 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "archive --undo takes back a move and a context file"` | passed | 0 | 1222 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "show gives the language of a capability's context"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "the approval summary gives the language of the context"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "a capability in a context needs no Domain Context of its own"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "a flat capability still needs its Domain Context"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "status and show of a change name the context of each capability"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/contexts/docs.test.ts -t "the documentation describes contexts"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit under ivk/contexts"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit of an approved change's context file"` | passed | 0 | 862 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports context files changed outside an archive"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard passes an archive that creates a context and moves a capability"` | passed | 0 | 848 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an archive that differs from what the change gives"` | passed | 0 | 854 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "ledger --check reports context files and capabilities in contexts that differ"` | passed | 0 | 785 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "a project without contexts writes and prints what it did before"` | passed | 0 | 801 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a move ends no decision of another open change"` | passed | 0 | 780 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "records written before contexts read as before"` | passed | 0 | 937 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"` | passed | 0 | 1010 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 885 ms | 1 |

## Dropped checks

None.

## Failures

None.
