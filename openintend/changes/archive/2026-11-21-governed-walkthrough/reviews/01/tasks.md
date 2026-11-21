# Tasks: governed-walkthrough

This file is the whole approved task list. Progress is recorded in `progress.md`,
not here. Every task is test-first: write the test, see it fail, make it pass.
After each task the full suite passes and `openintend validate` exits `0` here.

## 1. Runtime and change loading

- Set `engines.node` to `>=26` in `package.json` and refresh the lockfile metadata.
- `src/change/load.ts`: find a change by ID under `openintend/changes/` (not in
  `archive/`), read and write `change.yaml` without disturbing unknown keys.
- Tests: unknown ID; unparseable `change.yaml`; ID in the file differs from the folder
  name. Each is a usage error (exit `2`) when reached from a command.

## 2. Digests and approval currency

- `src/change/digest.ts` and `src/change/approvals.ts` as in the design.
- Tests: each digest changes when, and only when, one of its inputs changes; editing
  intent makes design, tasks, fidelity and archive digests change; changing risk or
  ID changes the intent digest; editing `progress.md` changes nothing; an approval
  recorded before a `reopen` review is not current; an intent file deleted after
  approval makes the approval stale.

## 3. `gate`

- `openintend gate <change> <step> [--json]`.
- Tests through `runGate`: no approval; stale; superseded by reopen; current; unknown
  step; unknown change. Exit codes `1`, `1`, `1`, `0`, `2`, `2`.

## 4. Prompts and `approve`

- `src/prompt.ts` with injected streams; `openintend approve <change> <step>`.
- Tests: not a terminal → exit `2`, `change.yaml` byte-identical; blank or
  whitespace-only name → nothing recorded; typed change ID does not match → nothing
  recorded; previous step not approved → refused, naming it; a valid session appends
  one approval with name, time and the current digest; approving `fidelity` when the
  latest review is not an acceptance → refused.
- One acceptance test runs the built binary with piped input and expects exit `2`.
- Check `npm pack --dry-run` lists nothing from `tests/`.

## 5. Fidelity report

- `src/fidelity/report.ts`; `openintend fidelity <change>`.
- Tests: rows for criteria, scenarios, constraints and ethical considerations;
  re-running keeps entered status and evidence, drops removed rows, adds new ones as
  `not addressed`; completeness and correctness as defined in the design; zero
  scenarios gives `null` correctness and overall, shown as "N/A (no scenarios)"; the
  review block is never altered by a re-run.

## 6. Review and revisions

- `src/fidelity/review.ts`; `openintend fidelity <change> --review`.
- Tests: not a terminal → exit `2`, nothing written; no implementation reference →
  refused; score outside 0–100 or empty note → not recorded; `accept` with a row
  `not addressed` → refused; `accept-deviation`, `correct` and `reopen` without a
  reason → refused; each recorded review creates `reviews/NN/` holding the intents,
  design, tasks and report as they were; after `reopen`, the intent gate is closed
  with no file edited; after `correct`, intent, design and tasks gates stay open and
  a review of the same implementation reference is refused.

## 7. Stored capability risk in `validate`

- Read `capability.yaml` for canonical files; fall back to the project default;
  `--risk` overrides.
- Tests: the three scenarios of "Canonical capabilities keep their validation risk";
  existing projects with no `capability.yaml` behave exactly as before.

## 8. Ledger

- `src/ledger.ts`: read legacy and v2 lines, append one event, find an event by ID.
- Tests: the real first line of this repository's ledger is read as a legacy row;
  after an append the earlier bytes of the file are unchanged; a malformed line is
  reported with its line number.

## 9. Archive

- `src/archive/preflight.ts`, `src/archive/publish.ts`; `openintend archive <change>`.
- Preflight tests, each asserting the project folder is byte-identical afterwards:
  any step without a current approval; latest review `correct` or `reopen`; no
  review; stale canonical base; an intent that fails validation at its stored risk.
- Publish tests: one new capability; replacing one capability and adding another;
  stored risk is the change's risk for a new capability and never lower than before
  for a replaced one; the low-risk, no-scenario case archives with `null` scores and
  validates afterwards in a standard-default project; an `accept-deviation` decision
  appears in the event; both revisions are in the archived folder; running archive
  again exits `0` and leaves the ledger unchanged.

## 10. The handover example

- `examples/handover/`: `tasks.json` with "Restock gloves" (open) and "Count stock"
  (done), `handover.js`, its tests, starter `openintend/` files with an empty ledger,
  and `README.md` as the walkthrough.
- The README states that archive is not safe against interruption or concurrent use
  and what to check by hand, and that an approval is a record, not proof.
- Acceptance test: in a temporary folder with the built binary, replay the
  walkthrough. Assert the first output contains both titles and its scenario passes;
  a direct `archive` before acceptance exits `1` with an empty ledger; after the
  `reopen` review the intent gate is closed; the revised scenario fails on the first
  implementation and passes on the corrected one; the final output has "Restock
  gloves" and not "Count stock"; the archive holds two revisions; the ledger has one
  event; `validate` exits `0`; this repository's ledger is unchanged.

## 11. Close this change with its own commands

- Run the build, the suite, `openintend validate` here, and an installed-binary smoke
  test (`npm pack`, install into a temporary folder, run `openintend --version` and
  `validate`), all on Node 26. Record the output in `fidelity.md`.
- **Owner:** re-record the intent, design and tasks approvals with `approve`.
- **Agent:** run `fidelity`, fill in status and evidence for every row, set the
  implementation reference to the commit.
- **Owner:** run `fidelity --review`, then `approve` for `fidelity` and `archive`,
  then `archive`.
- Record every manual step and every difference from this list as a deviation.
