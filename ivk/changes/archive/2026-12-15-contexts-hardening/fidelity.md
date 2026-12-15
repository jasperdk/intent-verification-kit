# Fidelity: contexts-hardening

Verified: run 7 at 2026-12-15T08:43:17.147Z, 42 of 42 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| contexts | outcome | A capability can live in a context | A capability in a context is canonical | passed |  |  |  |
| contexts | outcome | A context says what it is | Validate checks contexts | passed |  |  |  |
| contexts | outcome | A capability keeps its name wherever it lives | A change finds a capability by its name | passed |  |  |  |
| contexts | outcome | Contexts change only through an approved change | Only an approved change alters contexts | passed |  |  |  |
| contexts | outcome | The context's language reaches its capabilities | The language comes with the capability | passed |  |  |  |
| contexts | outcome | A change says which contexts it touches | A change names its contexts | passed |  |  |  |
| contexts | outcome | The documentation describes contexts | The documentation covers contexts | passed |  |  |  |
| contexts | outcome | A capability has one canonical place | A copy outside the recorded place is reported | passed | yes |  |  |
| contexts | outcome | The layout folders are named exactly | A layout folder in another case is reported | passed | yes |  |  |
| contexts | outcome | Undo keeps the default branch's records in a context | Undo refuses the default branch's record in a context | passed | yes |  |  |
| contexts | outcome | Archive refuses an invalid context file | Archive refuses an invalid context file | passed | yes |  |  |
| contexts | criterion | A capability in a context is canonical | Shown and verified in a context, Published in place, Both layouts in one project | passed |  |  |  |
| contexts | scenario | Shown and verified in a context | `npx vitest run tests/contexts/layout.test.ts -t "a capability in a context is shown and its checks run"` | passed |  | regression | regression |
| contexts | scenario | Published in place | `npx vitest run tests/contexts/layout.test.ts -t "archive publishes to a capability where it lives"` | passed |  | regression | regression |
| contexts | scenario | Both layouts in one project | `npx vitest run tests/contexts/layout.test.ts -t "both layouts in one project"` | passed |  | regression | regression |
| contexts | criterion | Validate checks contexts | An unreadable or incomplete context file, A path two contexts claim, Two contexts with paths apart, A name twice | passed |  |  |  |
| contexts | scenario | An unreadable or incomplete context file | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a context file it cannot read or that is incomplete"` | passed |  | regression | regression |
| contexts | scenario | A path two contexts claim | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a path two contexts claim"` | passed |  | regression | regression |
| contexts | scenario | Two contexts with paths apart | `npx vitest run tests/contexts/validate.test.ts -t "contexts with separate paths pass"` | passed |  | regression | regression |
| contexts | scenario | A name twice | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a capability name that exists twice"` | passed |  | regression | regression |
| contexts | criterion | A change finds a capability by its name | A delta for a capability in a context, A place nobody knows | passed |  |  |  |
| contexts | scenario | A delta for a capability in a context | `npx vitest run tests/contexts/archive.test.ts -t "a change names a capability by its name wherever it lives"` | passed |  | regression | regression |
| contexts | scenario | A place nobody knows | `npx vitest run tests/contexts/validate.test.ts -t "validate reports a place to an unknown context or capability"` | passed |  | regression | regression |
| contexts | criterion | Only an approved change alters contexts | A context is created and a new capability placed in it, A context file is altered, A move in and back, The approved files cover contexts, The ledger line records them, Approve shows them, Undo takes it back | passed |  |  |  |
| contexts | scenario | A context is created and a new capability placed in it | `npx vitest run tests/contexts/archive.test.ts -t "a change creates a context and places a new capability in it"` | passed |  | regression | regression |
| contexts | scenario | A context file is altered | `npx vitest run tests/contexts/archive.test.ts -t "a change alters a context file"` | passed |  | regression | regression |
| contexts | scenario | A move in and back | `npx vitest run tests/contexts/archive.test.ts -t "a move keeps the text and the stored risk"` | passed |  | regression | regression |
| contexts | scenario | The approved files cover contexts | `npx vitest run tests/contexts/archive.test.ts -t "context files and place are approved files"` | passed |  | regression | regression |
| contexts | scenario | The ledger line records them | `npx vitest run tests/contexts/archive.test.ts -t "the ledger line records the context files, the moves and where each capability lives"` | passed |  | regression | regression |
| contexts | scenario | Approve shows them | `npx vitest run tests/contexts/show.test.ts -t "the approval summary shows the context files and the moves"` | passed |  | regression | regression |
| contexts | scenario | Undo takes it back | `npx vitest run tests/contexts/archive.test.ts -t "archive --undo takes back a move and a context file"` | passed |  | regression | regression |
| contexts | criterion | The language comes with the capability | Show gives the language, The summary gives the language, No Domain Context of its own, A flat capability still needs it | passed |  |  |  |
| contexts | scenario | Show gives the language | `npx vitest run tests/contexts/show.test.ts -t "show gives the language of a capability's context"` | passed |  | regression | regression |
| contexts | scenario | The summary gives the language | `npx vitest run tests/contexts/show.test.ts -t "the approval summary gives the language of the context"` | passed |  | regression | regression |
| contexts | scenario | No Domain Context of its own | `npx vitest run tests/contexts/validate.test.ts -t "a capability in a context needs no Domain Context of its own"` | passed |  | regression | regression |
| contexts | scenario | A flat capability still needs it | `npx vitest run tests/contexts/validate.test.ts -t "a flat capability still needs its Domain Context"` | passed |  | regression | regression |
| contexts | criterion | A change names its contexts | Status and show name the contexts | passed |  |  |  |
| contexts | scenario | Status and show name the contexts | `npx vitest run tests/contexts/show.test.ts -t "status and show of a change name the context of each capability"` | passed |  | regression | regression |
| contexts | criterion | The documentation covers contexts | The pages say it | passed |  |  |  |
| contexts | scenario | The pages say it | `npx vitest run tests/contexts/docs.test.ts -t "the documentation describes contexts"` | passed |  | regression | regression |
| contexts | criterion | The protections reach contexts | The hook refuses canonical context files, The hook refuses an approved context file, The guard reports hand edits, The guard passes a real archive, The guard checks the archive against the approval, The ledger check covers contexts | passed |  |  |  |
| contexts | scenario | The hook refuses canonical context files | `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit under ivk/contexts"` | passed |  | regression | regression |
| contexts | scenario | The hook refuses an approved context file | `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit of an approved change's context file"` | passed |  | regression | regression |
| contexts | scenario | The guard reports hand edits | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports context files changed outside an archive"` | passed |  | regression | regression |
| contexts | scenario | The guard passes a real archive | `npx vitest run tests/contexts/protect.test.ts -t "the guard passes an archive that creates a context and moves a capability"` | passed |  | regression | regression |
| contexts | scenario | The guard checks the archive against the approval | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an archive that differs from what the change gives"` | passed |  | regression | regression |
| contexts | scenario | The ledger check covers contexts | `npx vitest run tests/contexts/protect.test.ts -t "ledger --check reports context files and capabilities in contexts that differ"` | passed |  | regression | regression |
| contexts | criterion | A copy outside the recorded place is reported | A flat copy of a capability in a context, in an archiving pull request, A flat copy of a capability already in a context, A copy in a second context, in an archiving pull request | passed | yes |  |  |
| contexts | scenario | A flat copy of a capability in a context, in an archiving pull request | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a flat copy of a capability that an archive places in a context"` | passed | yes | new | run 1, replayed |
| contexts | scenario | A flat copy of a capability already in a context | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a flat copy of a capability that lives in a context"` | passed | yes | new | run 1, replayed |
| contexts | scenario | A copy in a second context, in an archiving pull request | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a copy in a second context in an archiving pull request"` | passed | yes | baseline | baseline |
| contexts | criterion | A layout folder in another case is reported | A contexts folder in another case, An intents folder in another case | passed | yes |  |  |
| contexts | scenario | A contexts folder in another case | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a contexts folder in another case without one on the base"` | passed | yes | new | run 1, replayed |
| contexts | scenario | An intents folder in another case | `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an intents folder in another case without either on the base"` | passed | yes | new | run 1, replayed |
| contexts | criterion | Undo refuses the default branch's record in a context | The default branch holds the same record, An archive of a rule set is taken back | passed | yes |  |  |
| contexts | scenario | The default branch holds the same record | `npx vitest run tests/contexts/archive.test.ts -t "undo refuses a record of the default branch in a context"` | passed | yes | new | run 1, replayed |
| contexts | scenario | An archive of a rule set is taken back | `npx vitest run tests/contexts/archive.test.ts -t "undo takes back an archive of a rule set"` | passed | yes | new | run 4, replayed |
| contexts | criterion | Archive refuses an invalid context file | A context file under an invalid name, An incomplete context file | passed | yes |  |  |
| contexts | scenario | A context file under an invalid name | `npx vitest run tests/contexts/archive.test.ts -t "archive refuses a context file under an invalid name"` | passed | yes | new | run 1, replayed |
| contexts | scenario | An incomplete context file | `npx vitest run tests/contexts/archive.test.ts -t "archive refuses an incomplete context file"` | passed | yes | new | run 1, replayed |
| contexts | constraint | Without contexts nothing changes | `npx vitest run tests/contexts/layout.test.ts -t "a project without contexts writes and prints what it did before"` | passed |  | regression | regression |
| contexts | constraint | A move alters no text and ends no decision | Only an approved change alters contexts, `npx vitest run tests/contexts/archive.test.ts -t "a move ends no decision of another open change"` | passed |  | regression | regression |
| contexts | constraint | Nothing gets weaker | The protections reach contexts | passed |  |  |  |
| contexts | constraint | Existing records stay valid | `npx vitest run tests/contexts/protect.test.ts -t "records written before contexts read as before"` | passed |  | regression | regression |
| contexts | constraint | No new step for a person | `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"` | passed |  | regression | regression |
| contexts | constraint | No new runtime dependency | `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| contexts | assumption | Covering patterns count as claimed twice |  |  |  |  |  |
| contexts | assumption | A move rewrites capability.yaml with the same risk |  |  |  |  |  |
| contexts | assumption | A context folder is never removed by a change |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- contexts / scenario / A copy in a second context, in an archiving pull request: the guard reported a copy under another context before this change; the scenario keeps that from weakening while the flat case is fixed

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/contexts/layout.test.ts -t "a capability in a context is shown and its checks run"` | passed | 0 | 816 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "archive publishes to a capability where it lives"` | passed | 0 | 823 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "both layouts in one project"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a context file it cannot read or that is incomplete"` | passed | 0 | 788 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a path two contexts claim"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "contexts with separate paths pass"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a capability name that exists twice"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a change names a capability by its name wherever it lives"` | passed | 0 | 795 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "validate reports a place to an unknown context or capability"` | passed | 0 | 853 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a change creates a context and places a new capability in it"` | passed | 0 | 750 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a change alters a context file"` | passed | 0 | 892 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a move keeps the text and the stored risk"` | passed | 0 | 819 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "context files and place are approved files"` | passed | 0 | 780 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "the ledger line records the context files, the moves and where each capability lives"` | passed | 0 | 918 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "the approval summary shows the context files and the moves"` | passed | 0 | 1371 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "archive --undo takes back a move and a context file"` | passed | 0 | 1414 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "show gives the language of a capability's context"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "the approval summary gives the language of the context"` | passed | 0 | 854 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "a capability in a context needs no Domain Context of its own"` | passed | 0 | 938 ms | 1 |
| `npx vitest run tests/contexts/validate.test.ts -t "a flat capability still needs its Domain Context"` | passed | 0 | 988 ms | 1 |
| `npx vitest run tests/contexts/show.test.ts -t "status and show of a change name the context of each capability"` | passed | 0 | 1321 ms | 1 |
| `npx vitest run tests/contexts/docs.test.ts -t "the documentation describes contexts"` | passed | 0 | 1015 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit under ivk/contexts"` | passed | 0 | 1170 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit of an approved change's context file"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports context files changed outside an archive"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard passes an archive that creates a context and moves a capability"` | passed | 0 | 977 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an archive that differs from what the change gives"` | passed | 0 | 979 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "ledger --check reports context files and capabilities in contexts that differ"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a flat copy of a capability that an archive places in a context"` | passed | 0 | 820 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a flat copy of a capability that lives in a context"` | passed | 0 | 827 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a copy in a second context in an archiving pull request"` | passed | 0 | 857 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a contexts folder in another case without one on the base"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an intents folder in another case without either on the base"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "undo refuses a record of the default branch in a context"` | passed | 0 | 1472 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "undo takes back an archive of a rule set"` | passed | 0 | 1956 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "archive refuses a context file under an invalid name"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "archive refuses an incomplete context file"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "a project without contexts writes and prints what it did before"` | passed | 0 | 785 ms | 1 |
| `npx vitest run tests/contexts/archive.test.ts -t "a move ends no decision of another open change"` | passed | 0 | 792 ms | 1 |
| `npx vitest run tests/contexts/protect.test.ts -t "records written before contexts read as before"` | passed | 0 | 818 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"` | passed | 0 | 846 ms | 1 |
| `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 758 ms | 1 |

## Dropped checks

None.

## Failures

None.
