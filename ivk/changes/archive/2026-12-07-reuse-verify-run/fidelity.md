# Fidelity: reuse-verify-run

Verified: run 2 at 2026-12-07T07:23:23.786Z, 34 of 34 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| check-reuse | outcome | Archive reuses a passing run of the same checked state | Archive publishes on the latest passing run without running a check | passed | yes |
| check-reuse | outcome | Archive runs the checks when the checked state differs | Archive runs the checks when the run is not of the files as they are | passed | yes |
| check-reuse | outcome | The record says which run was published on | The record names the run a change was published on | passed | yes |
| check-reuse | outcome | The owner can ask for a fresh run | An option runs the checks again | passed | yes |
| check-reuse | criterion | Archive publishes on the latest passing run without running a check | Nothing changed since a passing verify, A run records its checked state | passed | yes |
| check-reuse | scenario | Nothing changed since a passing verify | `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed"` | passed | yes |
| check-reuse | scenario | A run records its checked state | `npx vitest run tests/archive/reuse.test.ts -t "a run records the checked state it was made of"`, `npx vitest run tests/verify/state.test.ts` | passed | yes |
| check-reuse | criterion | Archive runs the checks when the run is not of the files as they are | A file changed, added or removed, The design or the spec of the change edited, A run that recorded no checked state, Any generated sequence of steps | passed | yes |
| check-reuse | scenario | A file changed, added or removed | `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when a file was"` | passed | yes |
| check-reuse | scenario | The design or the spec of the change edited | `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when the design of the change was edited\|archive runs the checks when the spec was edited"` | passed | yes |
| check-reuse | scenario | A run that recorded no checked state | `npx vitest run tests/archive/reuse.test.ts -t "a run whose checks changed a file records no checked state"` | passed | yes |
| check-reuse | scenario | Any generated sequence of steps | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | yes |
| check-reuse | criterion | The record names the run a change was published on | A reused run and a run archive made, The ledger line keeps its key order, The walkthrough shows it | passed | yes |
| check-reuse | scenario | A reused run and a run archive made | `npx vitest run tests/archive/reuse.test.ts -t "a reused run is the run the record names\|archive --json says whether the run was reused\|archive reuses a passing run when no file has changed"`, `npx vitest run tests/archive/verified.test.ts -t "a standard change archives"` | passed | yes |
| check-reuse | scenario | The ledger line keeps its key order | `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"` | passed | yes |
| check-reuse | scenario | The walkthrough shows it | `npx vitest run tests/walkthrough.test.ts` | passed | yes |
| check-reuse | criterion | An option runs the checks again | Fresh although the run could be reused | passed | yes |
| check-reuse | scenario | Fresh although the run could be reused | `npx vitest run tests/archive/reuse.test.ts -t "archive --fresh"` | passed | yes |
| check-reuse | constraint | What is published is what was verified | `npx vitest run tests/archive/verified.test.ts -t "while the checks run"`, `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when"`, `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | yes |
| check-reuse | constraint | A review still binds to its run | `npx vitest run tests/archive/reuse.test.ts -t "a high change is reused after its review\|a high change without a review is refused"`, `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | yes |
| check-reuse | constraint | Reuse never hides a failure | `npx vitest run tests/archive/reuse.test.ts -t "a failed latest run"` | passed | yes |
| check-reuse | constraint | Existing records stay valid | `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`, `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"`, `npx vitest run tests/verify/record.test.ts` | passed | yes |
| check-reuse | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"` | passed | yes |
| check-reuse | assumption | What the checked state leaves out |  |  | yes |
| check-reuse | assumption | A run of files that changed under it records no state |  |  | yes |
| check-reuse | assumption | Only the latest run is looked at |  |  | yes |
| check-reuse | assumption | The published run is written into verify.yaml |  |  | yes |
| check-reuse | assumption | The option is named --fresh |  |  | yes |
| check-reuse | assumption | The invariant tests change with the rule |  |  | yes |
| invariant-tests | outcome | The rules are written down as rules | The invariants are listed in one file | passed |  |
| invariant-tests | outcome | Gates hold for step sequences nobody wrote by hand | The intent gate follows what the approval covers, A later gate is never open while an earlier one is closed | passed |  |
| invariant-tests | outcome | Nothing unverified is published | Archive publishes only what was approved, verified and reviewed, A refused archive publishes nothing, The ledger only grows and stored risk never falls | passed |  |
| invariant-tests | outcome | Parsers survive any text | Parsers never throw, Commands that read generated files exit 0, 1 or 2 | passed |  |
| invariant-tests | outcome | A failure can be replayed and is kept | A failure reports its seed and its smallest case, Failing cases are kept as pinned cases | passed |  |
| invariant-tests | outcome | A passing run says how much it tried | A run reports how much it exercised and fails when that is too little | passed |  |
| invariant-tests | criterion | The invariants are listed in one file | Every listed invariant has a test, A test for an unlisted invariant | passed |  |
| invariant-tests | scenario | Every listed invariant has a test | `npx vitest run tests/invariants/list.test.ts` | passed |  |
| invariant-tests | scenario | A test for an unlisted invariant | `npx vitest run tests/invariants/list.test.ts` | passed |  |
| invariant-tests | criterion | The intent gate follows what the approval covers | An edit to something the approval covers, An edit to something the approval does not cover, After a reopen | passed |  |
| invariant-tests | scenario | An edit to something the approval covers | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  |
| invariant-tests | scenario | An edit to something the approval does not cover | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  |
| invariant-tests | scenario | After a reopen | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  |
| invariant-tests | criterion | A later gate is never open while an earlier one is closed | Generated records, not generated steps, Along a generated sequence of steps | passed |  |
| invariant-tests | scenario | Generated records, not generated steps | `npx vitest run tests/invariants/gate-order.test.ts` | passed |  |
| invariant-tests | scenario | Along a generated sequence of steps | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  |
| invariant-tests | criterion | Archive publishes only what was approved, verified and reviewed | Archive attempted at every point of a sequence, What is published is what was approved, Archive on an earlier run, and on its own | passed | yes |
| invariant-tests | scenario | Archive attempted at every point of a sequence | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  |
| invariant-tests | scenario | What is published is what was approved | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  |
| invariant-tests | scenario | Archive on an earlier run, and on its own | `npx vitest run tests/invariants/archive-sequences.test.ts`, `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed | yes |
| invariant-tests | criterion | A refused archive publishes nothing | Refused before any check ran, Refused because a check failed | passed |  |
| invariant-tests | scenario | Refused before any check ran | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  |
| invariant-tests | scenario | Refused because a check failed | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  |
| invariant-tests | criterion | The ledger only grows and stored risk never falls | Two changes on one capability at generated risks, Steps that are not an archive | passed |  |
| invariant-tests | scenario | Two changes on one capability at generated risks | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  |
| invariant-tests | scenario | Steps that are not an archive | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  |
| invariant-tests | criterion | Parsers never throw | Arbitrary text, Ledger text, Nearly valid files | passed |  |
| invariant-tests | scenario | Arbitrary text | `npx vitest run tests/invariants/parsers.test.ts` | passed |  |
| invariant-tests | scenario | Ledger text | `npx vitest run tests/invariants/parsers.test.ts` | passed |  |
| invariant-tests | scenario | Nearly valid files | `npx vitest run tests/invariants/parsers.test.ts` | passed |  |
| invariant-tests | criterion | Commands that read generated files exit 0, 1 or 2 | Read-only commands on a damaged project | passed |  |
| invariant-tests | scenario | Read-only commands on a damaged project | `npx vitest run tests/invariants/command-exits.test.ts` | passed |  |
| invariant-tests | criterion | A failure reports its seed and its smallest case | A deliberately broken rule, Replaying the seed | passed |  |
| invariant-tests | scenario | A deliberately broken rule | `npx vitest run tests/invariants/harness.test.ts` | passed |  |
| invariant-tests | scenario | Replaying the seed | `npx vitest run tests/invariants/harness.test.ts` | passed |  |
| invariant-tests | criterion | Failing cases are kept as pinned cases | An approval that ties with a reopen | passed |  |
| invariant-tests | scenario | An approval that ties with a reopen | `npx vitest run tests/invariants/pinned.test.ts` | passed |  |
| invariant-tests | criterion | A run reports how much it exercised and fails when that is too little | A property whose cases are nearly all skipped, A sequence test that never archives, The real tests print their line | passed |  |
| invariant-tests | scenario | A property whose cases are nearly all skipped | `npx vitest run tests/invariants/harness.test.ts` | passed |  |
| invariant-tests | scenario | A sequence test that never archives | `npx vitest run tests/invariants/harness.test.ts` | passed |  |
| invariant-tests | scenario | The real tests print their line | `npx vitest run tests/invariants/report.test.ts` | passed |  |
| invariant-tests | criterion | The same seed gives the same cases | Generating twice, A sequence replayed under another clock | passed |  |
| invariant-tests | scenario | Generating twice | `npx vitest run tests/invariants/determinism.test.ts` | passed |  |
| invariant-tests | scenario | A sequence replayed under another clock | `npx vitest run tests/invariants/determinism.test.ts` | passed |  |
| invariant-tests | constraint | Tests only | none (it is a property of this change's pull requests, not of the code: each pull request's file list shows that nothing under src/, bin/ or scripts/ changed, and a command comparing against a branch would mean nothing once the spec is canonical) | unchecked |  |
| invariant-tests | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  |
| invariant-tests | constraint | The model is not a copy of the code | `npx vitest run tests/invariants/model-independence.test.ts` | passed |  |
| invariant-tests | constraint | Approvals in tests stay labelled | `npx vitest run tests/invariants/labelled.test.ts` | passed |  |
| invariant-tests | constraint | Deterministic and within the time CI has | The same seed gives the same cases, `node tests/invariants/support/budget.mjs` | passed |  |
| invariant-tests | assumption | What a refused archive leaves alone |  |  |  |
| invariant-tests | assumption | One check per test file |  |  |  |
| invariant-tests | assumption | A fresh seed on every run |  |  |  |
| invariant-tests | assumption | The list lives beside the tests |  |  |  |
| invariant-tests | assumption | Commands run in process |  |  |  |
| invariant-tests | assumption | The ledger reader may refuse |  |  |  |
| invariant-tests | assumption | Interactive commands are outside the sequences |  |  |  |
| invariant-tests | assumption | What "not a copy" can be checked for |  |  |  |
| invariant-tests | assumption | Two minutes is measured on the suite alone |  |  |  |
| invariant-tests | assumption | The library is fast-check, used without its vitest plug-in |  |  |  |
| invariant-tests | assumption | The model's checked state is the files a sequence edits |  |  | yes |

## Failures

None.
