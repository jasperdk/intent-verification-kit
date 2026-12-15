# Fidelity: decision-records

Verified: run 5 at 2026-12-15T07:01:08.493Z, 39 of 39 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| decision-records | outcome | A decision is written where it is made | A decision is written in design.md and checked there | passed | yes |  |  |
| decision-records | outcome | Archive publishes each decision as a record | Archive writes one record per decision | passed | yes |  |  |
| decision-records | outcome | A decision can carry checks | Decision checks run with verify | passed | yes |  |  |
| decision-records | outcome | A check that never failed says why | A decision check that passes at red is recorded, not stopped | passed | yes |  |  |
| decision-records | outcome | Reversing a decision is the owner's to see | A reversal is named in change.yaml and shown to the owner | passed | yes |  |  |
| decision-records | outcome | A decision can give the reason for a rule | A decision can name the rule it gives the reason for | passed | yes |  |  |
| decision-records | outcome | Decisions can be found | The current decisions can be listed | passed | yes |  |  |
| decision-records | outcome | The documentation describes decisions | The documentation describes decisions | passed | yes |  |  |
| decision-records | criterion | A decision is written in design.md and checked there | A decision is read, A decision without a required line, An unknown context, A name used twice, A heading in a fence, The instructions | passed | yes |  |  |
| decision-records | scenario | A decision is read | `npx vitest run tests/decisions/design.test.ts -t "a decision in design.md is read with its choice, reason, rejected, scope and checks"` | passed | yes | new | run 2 |
| decision-records | scenario | A decision without a required line | `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision without a reason, a rejected choice, a scope or a check"` | passed | yes | new | run 2 |
| decision-records | scenario | An unknown context | `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision for a context the project and the change do not have"` | passed | yes | new | run 2 |
| decision-records | scenario | A name used twice | `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision name that is used twice or by a published record"` | passed | yes | new | run 2 |
| decision-records | scenario | A heading in a fence | `npx vitest run tests/decisions/design.test.ts -t "a decision heading inside a fence is not read"` | passed | yes | new | run 2 |
| decision-records | scenario | The instructions | `npx vitest run tests/decisions/design.test.ts -t "instructions design describes how a decision is written"` | passed | yes | new | run 2 |
| decision-records | criterion | Archive writes one record per decision | A project decision and a context decision, Two archives write no shared file, The ledger line, Undo | passed | yes |  |  |
| decision-records | scenario | A project decision and a context decision | `npx vitest run tests/decisions/archive.test.ts -t "archive writes each decision as its own record with the change and the date"` | passed | yes | new | run 2 |
| decision-records | scenario | Two archives write no shared file | `npx vitest run tests/decisions/archive.test.ts -t "two archives that add decisions write no shared file"` | passed | yes | new | run 2 |
| decision-records | scenario | The ledger line | `npx vitest run tests/decisions/archive.test.ts -t "the ledger line holds the hash of every record the archive wrote"` | passed | yes | new | run 2 |
| decision-records | scenario | Undo | `npx vitest run tests/decisions/archive.test.ts -t "archive --undo removes the records it wrote and restores those it marked"` | passed | yes | new | run 2 |
| decision-records | criterion | Decision checks run with verify | The decisions a change runs, A failing decision check, A superseded decision is not run, The project, A decision no check can show, A decision added after the run | passed | yes |  |  |
| decision-records | scenario | The decisions a change runs | `npx vitest run tests/decisions/verify.test.ts -t "verify of a change runs the checks of the decisions it adds and of the current decisions where it applies"` | passed | yes | new | run 2 |
| decision-records | scenario | A failing decision check | `npx vitest run tests/decisions/verify.test.ts -t "a failing decision check fails verify of the change"` | passed | yes | new | run 2 |
| decision-records | scenario | A superseded decision is not run | `npx vitest run tests/decisions/verify.test.ts -t "verify of a change skips decisions that are superseded or that it supersedes"` | passed | yes | new | run 2 |
| decision-records | scenario | The project | `npx vitest run tests/decisions/verify.test.ts -t "verify without a change runs the checks of every current decision"` | passed | yes | new | run 2 |
| decision-records | scenario | A decision no check can show | `npx vitest run tests/decisions/verify.test.ts -t "a decision that no check can show gives its reason"` | passed | yes | new | run 2 |
| decision-records | scenario | A decision added after the run | `npx vitest run tests/decisions/verify.test.ts -t "archive does not reuse a run made before a decision was added"` | passed | yes | new | run 2 |
| decision-records | criterion | A decision check that passes at red is recorded, not stopped | The red run, Archive is not stopped, Replay | passed | yes |  |  |
| decision-records | scenario | The red run | `npx vitest run tests/decisions/red.test.ts -t "a decision check that passes in a red run is recorded with its reason"` | passed | yes | new | run 2 |
| decision-records | scenario | Archive is not stopped | `npx vitest run tests/decisions/red.test.ts -t "a decision check that never failed does not stop the change and the fidelity report shows it"` | passed | yes | new | run 2 |
| decision-records | scenario | Replay | `npx vitest run tests/decisions/red.test.ts -t "replay does not ask a decision check to fail at red"` | passed | yes | new | run 2 |
| decision-records | criterion | A reversal is named in change.yaml and shown to the owner | Unnamed supersede, A name that is wrong, The owner approves the names, The approve summary, Marked records | passed | yes |  |  |
| decision-records | scenario | Unnamed supersede | `npx vitest run tests/decisions/reversal.test.ts -t "a supersede not named in change.yaml is refused by validate and archive"` | passed | yes | new | run 2 |
| decision-records | scenario | A name that is wrong | `npx vitest run tests/decisions/reversal.test.ts -t "validate reports a named decision that is not current or not superseded"` | passed | yes | new | run 2 |
| decision-records | scenario | The owner approves the names | `npx vitest run tests/decisions/reversal.test.ts -t "decisions in change.yaml are part of what the owner approves"` | passed | yes | new | run 2 |
| decision-records | scenario | The approve summary | `npx vitest run tests/decisions/reversal.test.ts -t "the approve summary shows one line for each decision the change supersedes or removes"` | passed | yes | new | run 2 |
| decision-records | scenario | Marked records | `npx vitest run tests/decisions/reversal.test.ts -t "archive marks a superseded record with its successor and a removed one with the change"` | passed | yes | new | run 2 |
| decision-records | criterion | A decision can name the rule it gives the reason for | A decision names a rule, An unknown rule | passed | yes |  |  |
| decision-records | scenario | A decision names a rule | `npx vitest run tests/decisions/rules.test.ts -t "a decision that names a rule of the change is listed with the rule"` | passed | yes | new | run 2 |
| decision-records | scenario | An unknown rule | `npx vitest run tests/decisions/rules.test.ts -t "validate reports a decision that names an unknown rule"` | passed | yes | new | run 2 |
| decision-records | criterion | The current decisions can be listed | The list of the project, A context and a change, Unknown names, Status | passed | yes |  |  |
| decision-records | scenario | The list of the project | `npx vitest run tests/decisions/list.test.ts -t "ivk decisions lists the current decisions and with --all a superseded one with its successor"` | passed | yes | new | run 2 |
| decision-records | scenario | A context and a change | `npx vitest run tests/decisions/list.test.ts -t "ivk decisions lists the decisions of a context and of a change"` | passed | yes | new | run 2 |
| decision-records | scenario | Unknown names | `npx vitest run tests/decisions/list.test.ts -t "ivk decisions refuses an unknown context or change"` | passed | yes | new | run 2 |
| decision-records | scenario | Status | `npx vitest run tests/decisions/list.test.ts -t "status names the current decisions where the change applies"` | passed | yes | new | run 2 |
| decision-records | criterion | The documentation describes decisions | The pages | passed | yes |  |  |
| decision-records | scenario | The pages | `npx vitest run tests/decisions/docs.test.ts -t "the README and the pages describe how a decision is written, published, checked, superseded and found"` | passed | yes | new | run 2 |
| decision-records | constraint | Adding a decision asks nothing of a person | `npx vitest run tests/decisions/verify.test.ts -t "adding a decision keeps the approval and asks no acceptance"` | passed | yes | new | run 2 |
| decision-records | constraint | The tool runs checks, not an architecture tool | `npx vitest run tests/decisions/verify.test.ts -t "a decision check runs any command as a spec check does"` | passed | yes | new | run 2 |
| decision-records | constraint | Published records change only through archive | `npx vitest run tests/decisions/protect.test.ts -t "the hook refuses an edit of a decision record"`, `npx vitest run tests/decisions/protect.test.ts -t "the guard refuses a decision record changed outside an archive and accepts one an archive wrote"`, `npx vitest run tests/decisions/protect.test.ts -t "ledger --check reports a decision record that differs from its ledger line"` | passed | yes | new | run 2 |
| decision-records | constraint | Existing designs stay valid | `npx vitest run tests/decisions/design.test.ts -t "a design without decisions is valid and archives as before"` | passed | yes | baseline | baseline |
| decision-records | constraint | Nobody is named | `npx vitest run tests/decisions/archive.test.ts -t "a decision record names its change and no person"` | passed | yes | new | run 2 |
| decision-records | constraint | No new runtime dependency | `npx vitest run tests/decisions/design.test.ts -t "the runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| decision-records | assumption | Decision names are unique in the project for good |  |  | yes |  |  |
| decision-records | assumption | A decision's checks are the CHECK lines of its record |  |  | yes |  |  |
| decision-records | assumption | A removed decision keeps its record |  |  | yes |  |  |
| decision-records | assumption | Where a change applies |  |  | yes |  |  |
| decision-records | assumption | Decisions come within a change that touches a capability |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- decision-records / constraint / Existing designs stay valid: a design.md without decisions is valid in open and archived changes today, as this test expects
- decision-records / constraint / No new runtime dependency: the package depends on commander and yaml today

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/decisions/design.test.ts -t "a decision in design.md is read with its choice, reason, rejected, scope and checks"` | passed | 0 | 781 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision without a reason, a rejected choice, a scope or a check"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision for a context the project and the change do not have"` | passed | 0 | 710 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "validate reports a decision name that is used twice or by a published record"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "a decision heading inside a fence is not read"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "instructions design describes how a decision is written"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/decisions/archive.test.ts -t "archive writes each decision as its own record with the change and the date"` | passed | 0 | 876 ms | 1 |
| `npx vitest run tests/decisions/archive.test.ts -t "two archives that add decisions write no shared file"` | passed | 0 | 877 ms | 1 |
| `npx vitest run tests/decisions/archive.test.ts -t "the ledger line holds the hash of every record the archive wrote"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/decisions/archive.test.ts -t "archive --undo removes the records it wrote and restores those it marked"` | passed | 0 | 1071 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "verify of a change runs the checks of the decisions it adds and of the current decisions where it applies"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "a failing decision check fails verify of the change"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "verify of a change skips decisions that are superseded or that it supersedes"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "verify without a change runs the checks of every current decision"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "a decision that no check can show gives its reason"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "archive does not reuse a run made before a decision was added"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/decisions/red.test.ts -t "a decision check that passes in a red run is recorded with its reason"` | passed | 0 | 1300 ms | 1 |
| `npx vitest run tests/decisions/red.test.ts -t "a decision check that never failed does not stop the change and the fidelity report shows it"` | passed | 0 | 1946 ms | 1 |
| `npx vitest run tests/decisions/red.test.ts -t "replay does not ask a decision check to fail at red"` | passed | 0 | 1819 ms | 1 |
| `npx vitest run tests/decisions/reversal.test.ts -t "a supersede not named in change.yaml is refused by validate and archive"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/decisions/reversal.test.ts -t "validate reports a named decision that is not current or not superseded"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/decisions/reversal.test.ts -t "decisions in change.yaml are part of what the owner approves"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/decisions/reversal.test.ts -t "the approve summary shows one line for each decision the change supersedes or removes"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/decisions/reversal.test.ts -t "archive marks a superseded record with its successor and a removed one with the change"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/decisions/rules.test.ts -t "a decision that names a rule of the change is listed with the rule"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/decisions/rules.test.ts -t "validate reports a decision that names an unknown rule"` | passed | 0 | 826 ms | 1 |
| `npx vitest run tests/decisions/list.test.ts -t "ivk decisions lists the current decisions and with --all a superseded one with its successor"` | passed | 0 | 1126 ms | 1 |
| `npx vitest run tests/decisions/list.test.ts -t "ivk decisions lists the decisions of a context and of a change"` | passed | 0 | 2038 ms | 1 |
| `npx vitest run tests/decisions/list.test.ts -t "ivk decisions refuses an unknown context or change"` | passed | 0 | 1230 ms | 1 |
| `npx vitest run tests/decisions/list.test.ts -t "status names the current decisions where the change applies"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/decisions/docs.test.ts -t "the README and the pages describe how a decision is written, published, checked, superseded and found"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "adding a decision keeps the approval and asks no acceptance"` | passed | 0 | 2029 ms | 1 |
| `npx vitest run tests/decisions/verify.test.ts -t "a decision check runs any command as a spec check does"` | passed | 0 | 1208 ms | 1 |
| `npx vitest run tests/decisions/protect.test.ts -t "the hook refuses an edit of a decision record"` | passed | 0 | 828 ms | 1 |
| `npx vitest run tests/decisions/protect.test.ts -t "the guard refuses a decision record changed outside an archive and accepts one an archive wrote"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/decisions/protect.test.ts -t "ledger --check reports a decision record that differs from its ledger line"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "a design without decisions is valid and archives as before"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/decisions/archive.test.ts -t "a decision record names its change and no person"` | passed | 0 | 955 ms | 1 |
| `npx vitest run tests/decisions/design.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 955 ms | 1 |

## Dropped checks

None.

## Failures

None.
