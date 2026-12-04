# Tasks: generated-invariant-tests

Tasks 2 and 3 can run in parallel once 1 is merged. Task 4 needs 3, task 5 needs 4,
task 6 comes last. Every task adds the rows of its invariants to
`tests/invariants/INVARIANTS.md`; that file merges by hand if two tasks touch it.

## 1. The runner, its own tests and the dependency

- `package.json`, `package-lock.json` (add `fast-check` under `devDependencies`)
- `tests/invariants/support/run.ts`, `tests/invariants/support/clock.ts`
- `tests/invariants/harness.test.ts`, `tests/invariants/dependencies.test.ts`
- `tests/invariants/INVARIANTS.md` (heading, table header, how to replay a seed)
- `README.md` (Development: the generated tests, the list, `INVARIANT_SEED`)
- Read fast-check's run details from the installed types before writing `run.ts`.
- Tests: on toy properties, a failure message holds seed, smallest case and replay
  command; the same seed gives the same failure; a run whose cases are mostly
  skipped fails; a run that never reaches a required outcome fails; a passing run
  prints its line. `dependencies.test.ts`: runtime dependencies are `commander` and
  `yaml`, and `devDependencies` holds only `@types/node`, `typescript`, `vitest` and
  `fast-check`.

## 2. Parsers and exit codes

- `tests/invariants/support/text.ts`
- `tests/invariants/parsers.test.ts`, `tests/invariants/command-exits.test.ts`
- Tests: `parseIntentFile`, `parseIntent`, `parseSpec`, `parseDelta`,
  `parseSectionDelta`, `parseSections` and `readLedger` never throw on arbitrary and
  nearly valid text; `runValidate`, `runStatus`, `runGate`, `runShow`, `runVerify`,
  `runArchive` and `runLedger` return exit `0`, `1` or `2` in a temporary project
  with files replaced by generated text. `runVerify` and `runArchive` get a runner
  that runs nothing.

## 3. The reference model and the gate order

- `tests/invariants/support/model.ts`, `tests/invariants/support/records.ts`
- `tests/invariants/gate-order.test.ts`, `tests/invariants/model-independence.test.ts`,
  `tests/invariants/pinned.test.ts`
- Tests: over generated approvals, decisions, runs and hashes, archive open implies
  review open, and at high risk review open implies intent open; `model.ts` imports
  nothing from `src/` and holds no gate reason string; the pinned case "an approval
  that ties with a reopen leaves the intent gate closed". Unit examples of the model
  itself for each rule in the design.

## 4. Gate sequences

- `tests/invariants/support/steps.ts`
- `tests/invariants/gate-sequences.test.ts`, `tests/invariants/labelled.test.ts`
- `tests/helpers/cli.ts`, `tests/helpers/workflow.ts` (optional `now` on
  `approveIntentAs` and `decideAs`)
- Tests: for generated sequences of steps at generated risk, intent, review and
  archive gates are open or closed as the model says after every step; the run must
  reach an edit after approval, a reopen, and an open archive gate. `labelled.test.ts`:
  no file under `tests/invariants` imports `recordIntentApproval`, `recordDecision`,
  `recordApproval` or `recordReview`, and every project path comes from `project()`.

## 5. Archive, ledger and stored risk

- `tests/invariants/archive-sequences.test.ts`, `tests/invariants/ledger-risk.test.ts`
- `tests/invariants/support/steps.ts` (the archive step and the second change)
- Tests: archive exits `0` exactly when the model says so; a published intent and
  spec equal what was approved and verified; a refusal before the checks changes no
  file; a refusal by a failing check changes only `verify.yaml` and `fidelity.md` of
  the change; the ledger grows by prefix, one line per successful archive; stored
  risk is the higher of old and new. The run must reach a success, a gate refusal
  and a check refusal.

## 6. The list, determinism, the report line and the budget

- `tests/invariants/list.test.ts`, `tests/invariants/determinism.test.ts`,
  `tests/invariants/report.test.ts`, `tests/invariants/support/budget.mjs`
- `tests/invariants/INVARIANTS.md` (complete: every row has its README sentence)
- Tests: every identifier in the list names an existing test file that passes it to
  `checkInvariant`, and every identifier passed is in the list; each generator gives
  equal cases for equal seeds; a sequence gives the same gates and exit codes under
  two different clocks; the sequence tests print a line per invariant; the folder
  runs in under 120 seconds with the default number of cases.
- Measure the folder's time on CI, adjust the default cases, and record the figure
  in the pull request. Then `node bin/openintend.js verify generated-invariant-tests`
  must pass.
