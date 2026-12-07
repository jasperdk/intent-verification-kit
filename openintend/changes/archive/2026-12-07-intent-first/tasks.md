# Tasks: intent-first

This file is the whole approved task list. Progress is recorded in `progress.md`.
Every task is test-first. After each task `npm run build`, `npm test` and
`node bin/openintend.js validate` exit `0` here, and a change without `flow: 2`
behaves exactly as before. Interfaces and full test lists per task are in
`docs/superpowers/plans/2026-11-26-intent-first.md`.

## 1. Sections parser and the intent file

- `src/intent/sections.ts`, `src/intent/intent-file.ts`.
- Tests: titles, sections, items, child items and their line ranges; fences; CRLF;
  duplicates; one test per issue code of the intent validator; required elements per
  risk; `isOldFormat`.

## 2. The spec file

- `src/intent/spec-file.ts`.
- Tests: `Serves:` and the three shapes of a `CHECK:` line; one test per issue code
  of the spec validator, with its line; names matched without regard to case; the
  list of distinct commands.

## 3. Deltas for sectioned files

- `src/intent/section-delta.ts`.
- Tests: add, modify and remove outcomes, constraints, criteria, constraint checks
  and assumptions; replace each prose element; every issue code of the existing
  delta checker; CRLF; untouched lines byte-identical.

## 4. Flow, merged capabilities and hashes

- `src/change/load.ts`, `src/change/capabilities.ts`, `src/change/hashes.ts`,
  `tests/helpers/project.ts`.
- Tests: `flow`, `corrects` and `capabilities` are read and kept; merged intent and
  spec for a new capability, a delta, a spec-only change and an old-format
  capability; effective risk; which edits change which hash; the digests of a change
  without `flow: 2` are byte-identical to before.

## 5. `validate` reads the new files

- `src/commands/validate.ts`.
- Tests: intents and specs of a `flow: 2` change; issues reported against the
  change's file with line numbers; merged validation at the stored risk; the
  old-format warning; a delta against an old-format intent; the wrong format for the
  flow; a change with no spec yet is valid.

## 6. The intent gate and `approve`

- `src/change/gates.ts`, `src/commands/gate.ts`, `src/commands/approve.ts`,
  `tests/helpers/cli.ts`.
- Tests: every reason a gate is closed; what closes the `intent` gate and what does
  not; `design` and `tasks` answer as `intent`; `approve` without a terminal; the
  sentence about what is asked next, at each effective risk.

## 7. `verify <change>`

- `src/verify/`, `src/commands/verify.ts`, `src/project.ts`, `src/cli.ts`.
- Tests, with a fake runner: pass, fail, shared command run once, unchecked
  constraint, nothing checked, validation error runs nothing, no spec, deltas run
  the whole merged spec, a second run is appended. With the real runner: pass, fail,
  timeout, large output.

## 8. Project-wide `verify` and CI

- `src/verify/verify.ts`, `src/commands/verify.ts`, `.github/workflows/ci.yml`.
- Tests: passing and failing canonical checks; `pending <change>`; skipped
  old-format capabilities; nothing to verify; nothing is written.

## 9. `review`

- `src/commands/review.ts`, `src/change/gates.ts`, `src/cli.ts`,
  `tests/helpers/workflow.ts`.
- Tests: every refusal; each decision; a decision stays current after another
  verify run and goes stale after an edit to the intent or the spec; the snapshot
  under `reviews/`.

## 10. Ledger lines and `archive`

- `src/ledger.ts`, `src/archive/verified.ts`, `src/commands/archive.ts`.
- Tests: the two `v` 3 line shapes; verdict and unknown lines among archive lines;
  archive at standard and high risk; a check failing at archive time; a spec-only
  change; refusals write nothing; a change without `flow: 2` archives as before.

## 11. `new`, templates, `instructions` and `show`

- `src/templates.ts`, `src/commands/new.ts`, `src/commands/instructions.ts`,
  `src/commands/show.ts`, `src/outline.ts`, `src/cli.ts`.
- Tests: `flow: 2` and the new templates; delta or complete file by the canonical
  format; `--corrects`; `instructions spec`; `show` for a new-format capability and
  a `flow: 2` change.

## 12. `verdict` and `ledger`

- `src/commands/verdict.ts`, `src/commands/ledger.ts`, `src/ledger.ts`, `src/cli.ts`.
- Tests: terminal required; the three verdicts; notes; open and unknown changes;
  the latest verdict wins; corrected-by; rows for `v` 2 lines; totals; `--json`.

## 13. `status`

- `src/status.ts`, `src/commands/status.ts`.
- Tests: one per rule of the next-step table; a standard and a high change walked
  from approval to archive; owner steps are always the owner's; nothing is written.

## 14. Guard, hook and `CLAUDE.md`

- `scripts/ci-guard.mjs`, `scripts/claude-hook.mjs`, `CLAUDE.md`; `openintend/dials.yaml`
  is deleted.
- Tests: spec edits pass and intent edits fail for an approved `flow: 2` change;
  decisions and verdict lines are findings; an archive passes; the hook blocks
  `review` and `verdict` and lets `verify` through.

## 15. README and walkthrough

- `README.md`, `examples/handover/`, `tests/walkthrough.test.ts`.
- Tests: the walkthrough is replayed from its README, from `new` to `ledger`, with
  real checks.

## 16. Close this change

- `openintend/changes/intent-first/fidelity.md`.
- The agent prepares the report with evidence for every row and stops. The owner
  reviews and approves. Then the agent archives.
