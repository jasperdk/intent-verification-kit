# Tasks: streamlined-approval

This file is the whole approved task list. Progress is recorded in `progress.md`.
Every task is test-first. After each task the full suite passes and
`openintend validate` exits `0` here.

Starts after `governed-walkthrough` is archived, so that the `governed-workflow`
capability this change replaces is the canonical one.

## 1. Checked answers

- `askValid` in `src/prompt.ts`.
- Tests with fake streams: valid first time; invalid then valid shows the explanation
  once and returns the value; three invalid answers return `null`; input ending
  mid-question returns `null`; the explanation text is the one the parser gave.

## 2. Name and confirmation in `approve`

- `defaultName` option; the two questions as in the design.
- Tests: Enter accepts the default; a typed name replaces it; no default and blank
  three times records nothing; a default that is only spaces counts as no default;
  `y`, `Y` and `yes` confirm; `n`, Enter and other text decline with exit `1` and an
  unchanged `change.yaml`; high-risk archive ignores `y` and needs the exact ID;
  standard-risk archive accepts `y`; high-risk intent accepts `y`.
- The real lookup: returns the configured name in a temporary git repository, and
  `null` in a folder that is not one.

## 3. `approve <change>` without a step

- `approvalTargets`; the command's stepless form.
- Tests for each row of the design's table, plus: one confirmation records three
  approvals with one reviewer; a stale design re-approves design and tasks and leaves
  the earlier intent approval's `seq` and time unchanged; after a `reopen` review all
  three are approved again; the output names every step it approved; without a
  terminal it exits `2` and writes nothing; `approve <change> <step>` still approves
  exactly one step.

## 4. An accepting review opens the fidelity gate

- Tests: `accept` and `accept-deviation` each leave the fidelity gate open with the
  review's reviewer; `correct` and `reopen` record no fidelity approval; editing
  `fidelity.md` afterwards makes the gate stale; with a stale plan the review is
  recorded, no fidelity approval is, and the message names the plan step; the archive
  preflight passes after plan approval, accepting review and archive approval alone.
- Update the test helpers so `makeReady` no longer approves fidelity separately, and
  confirm every existing archive test still passes.

## 5. Review prompts

- Unmet rows shown first; every answer through `askValid`.
- Tests: rows not `met` appear in the output before the consistency question;
  "Every row is met." otherwise; `yes` for a score is explained and asked again;
  a corrected second answer is recorded; three invalid decisions exit `1` with the
  project unchanged; an empty note is asked again.

## 6. Example and README

- Rewrite `examples/handover/README.md` to the three-decision flow.
- Add to the walkthrough test a count of the person steps in the README for round
  one: one plan approval, one review, one archive approval.

## 7. Close this change

- Build, suite, `validate`, and the installed-binary smoke test on Node 26. Record
  the output in `fidelity.md`.
- **Agent:** `fidelity streamlined-approval`, fill every row, set the implementation
  reference.
- **Owner:** `fidelity streamlined-approval --review`, then
  `approve streamlined-approval`.
- **Agent:** `archive streamlined-approval`.
- Record every manual step and every difference from this list as a deviation, and
  count the prompts the owner actually answered.
