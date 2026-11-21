# Fidelity: streamlined-approval

Implementation: commit 5b74e80 on branch change/streamlined-approval

| Capability | Kind | Item | Status | Evidence |
|---|---|---|---|---|
| governed-workflow | criterion | A Red gate needs a current approval | met | tests/commands/gate.test.ts: all six tests |
| governed-workflow | scenario | A Red gate needs a current approval › Unapproved draft | met | tests/commands/gate.test.ts "no approval exits 1 and names the step and reason" |
| governed-workflow | scenario | A Red gate needs a current approval › Edited after approval | met | tests/commands/gate.test.ts "stale approval exits 1" |
| governed-workflow | criterion | Approval is a person's act | met | tests/commands/approve.test.ts; src/cli.ts registers approve with no options |
| governed-workflow | scenario | Approval is a person's act › No terminal | met | tests/commands/approve.test.ts "without a terminal it exits 2 and changes nothing", "the built binary refuses piped input" |
| governed-workflow | scenario | Approval is a person's act › Blank reviewer | met | tests/commands/approve.test.ts "with no git name a name must be typed" |
| governed-workflow | scenario | Approval is a person's act › Confirmation declined | met | tests/commands/approve.test.ts "\"n\" declines and records nothing" and the three other declining answers |
| governed-workflow | scenario | Approval is a person's act › Archiving a high-risk change | met | tests/commands/approve.test.ts "the archive of a high-risk change needs the change ID typed", "no step: a high-risk archive still needs the change ID" |
| governed-workflow | scenario | Approval is a person's act › Approving out of order | met | tests/commands/approve.test.ts "approving a named step out of order is refused and names the missing step" |
| governed-workflow | criterion | One approval covers the plan | met | tests/commands/approve.test.ts: the eight "no step" tests; approvalTargets in src/change/approvals.ts |
| governed-workflow | scenario | One approval covers the plan › A new change | met | tests/commands/approve.test.ts "no step: one confirmation approves the whole plan" |
| governed-workflow | scenario | One approval covers the plan › Only the design changed | met | tests/commands/approve.test.ts "no step: a stale design re-approves design and tasks only" |
| governed-workflow | scenario | One approval covers the plan › The plan is approved and the work accepted | met | tests/commands/approve.test.ts "no step: with the work accepted it asks for the archive approval" |
| governed-workflow | scenario | One approval covers the plan › Nothing to approve | met | tests/commands/approve.test.ts "no step: with the plan approved and no accepting review, nothing is recorded" |
| governed-workflow | criterion | A single step can still be approved | met | tests/commands/approve.test.ts "approving a named step out of order ...", "fidelity cannot be approved before an accepting review" |
| governed-workflow | scenario | A single step can still be approved › One step by name | met | tests/commands/approve.test.ts "a named step approves exactly that step" |
| governed-workflow | criterion | The reviewer's name is offered, not retyped | met | tests/git.test.ts; askName in src/prompt.ts |
| governed-workflow | scenario | The reviewer's name is offered, not retyped › Git name present | met | tests/commands/approve.test.ts "Enter accepts the git name"; tests/git.test.ts "returns the configured name of a repository" |
| governed-workflow | scenario | The reviewer's name is offered, not retyped › A different name typed | met | tests/commands/approve.test.ts "a typed name replaces the default" |
| governed-workflow | criterion | Answers are checked as they are typed | met | tests/prompt.test.ts; tests/fidelity/review.test.ts "out-of-range scores and empty notes are asked again" |
| governed-workflow | scenario | Answers are checked as they are typed › A word where a score belongs | met | tests/fidelity/review.test.ts "a word where a score belongs is explained and asked again at once" |
| governed-workflow | scenario | Answers are checked as they are typed › Corrected on the second try | met | tests/fidelity/review.test.ts "a word where a score belongs ..." (consistency recorded as 90) |
| governed-workflow | scenario | Answers are checked as they are typed › Three invalid answers | met | tests/fidelity/review.test.ts "three invalid decisions exit 1 and leave the project unchanged"; tests/prompt.test.ts "three invalid answers give up" |
| governed-workflow | criterion | Upstream changes close downstream gates | met | tests/change/approvals.test.ts "each input changes its own step and every later one, and nothing earlier" |
| governed-workflow | scenario | Upstream changes close downstream gates › Intent revised after everything was approved | met | tests/change/approvals.test.ts "editing intent closes every gate" |
| governed-workflow | scenario | Upstream changes close downstream gates › Risk raised | met | tests/change/approvals.test.ts "raising risk closes the intent gate" |
| governed-workflow | criterion | Task progress leaves approvals intact | met | progress.md is not a digest input (src/change/digest.ts) |
| governed-workflow | scenario | Task progress leaves approvals intact › A task is completed | met | tests/change/approvals.test.ts "progress.md does not affect any gate" |
| governed-workflow | criterion | The fidelity report follows the intent | met | tests/fidelity/report.test.ts; this report was produced by the command |
| governed-workflow | scenario | The fidelity report follows the intent › Report for a change with scenarios | met | tests/fidelity/report.test.ts "one row per criterion, scenario, constraint and ethical element", "scores: ..." |
| governed-workflow | scenario | The fidelity report follows the intent › No scenarios | met | tests/fidelity/report.test.ts "no scenarios: correctness is null"; tests/fidelity/review.test.ts "no scenarios: correctness and overall are null" |
| governed-workflow | scenario | The fidelity report follows the intent › Intent gains a criterion | met | tests/fidelity/review.test.ts "a criterion added to the intent appears as not addressed" |
| governed-workflow | criterion | A person decides what happens to the work | met | tests/fidelity/review.test.ts: 11 refusal cases and the interactive flow |
| governed-workflow | scenario | A person decides what happens to the work › Accept | met | tests/fidelity/review.test.ts "accept records scores, overall and a revision snapshot" |
| governed-workflow | scenario | A person decides what happens to the work › Missing note | met | tests/fidelity/review.test.ts "refused: empty consistency note", "refused: empty alignment note"; interactively the note is asked again ("out-of-range scores and empty notes are asked again") and input ending records nothing |
| governed-workflow | scenario | A person decides what happens to the work › No terminal | met | tests/fidelity/review.test.ts "--review without a terminal exits 2 and writes nothing" |
| governed-workflow | criterion | An accepting review approves the fidelity step | met | recordReview in src/fidelity/review.ts records the approval after writing the review |
| governed-workflow | scenario | An accepting review approves the fidelity step › Accepted | met | tests/fidelity/review.test.ts "accept opens the fidelity gate for the reviewer", "accept-deviation opens ..."; "plan approval, an accepting review and the archive approval are enough to archive" |
| governed-workflow | scenario | An accepting review approves the fidelity step › Not accepted | met | tests/fidelity/review.test.ts "correct records no fidelity approval", "reopen records no fidelity approval" |
| governed-workflow | scenario | An accepting review approves the fidelity step › Report edited after the review | met | tests/fidelity/review.test.ts "editing the report after an accepted review closes the fidelity gate" |
| governed-workflow | criterion | The reviewer sees what is not met | met | tests/fidelity/review.test.ts "when every row is met the review says so" |
| governed-workflow | scenario | The reviewer sees what is not met › Two rows unmet | partial | tests/fidelity/review.test.ts "rows that are not met are shown before the first question" covers one unmet row, not two |
| governed-workflow | criterion | Reopening intent sends the change back | met | tests/fidelity/review.test.ts; tests/archive/archive.test.ts "refused when the latest review decided reopen" |
| governed-workflow | scenario | Reopening intent sends the change back › Passing tests miss the goal | met | tests/fidelity/review.test.ts "reopen closes the intent gate with no file edited and keeps the first intent"; tests/walkthrough.test.ts |
| governed-workflow | criterion | A correction keeps the approved intent | met | tests/fidelity/review.test.ts; tests/archive/archive.test.ts "refused when the latest review decided correct" |
| governed-workflow | scenario | A correction keeps the approved intent › Implementation fixed | met | tests/fidelity/review.test.ts "correct keeps earlier gates open and needs a different implementation next time" |
| governed-workflow | criterion | An accepted deviation stays visible | met | tests/fidelity/review.test.ts "refused: accept-deviation without a reason" |
| governed-workflow | scenario | An accepted deviation stays visible › Deviation accepted | met | tests/archive/archive.test.ts "an accepted deviation is in the event and the archived review" |
| governed-workflow | criterion | Every review is kept | met | src/fidelity/review.ts snapshots each review to reviews/NN |
| governed-workflow | scenario | Every review is kept › Two reviews | met | tests/archive/archive.test.ts "both revisions are archived after a reopen" |
| governed-workflow | criterion | Archive checks before it writes | met | tests/archive/archive.test.ts: every refusal compares the project before and after |
| governed-workflow | scenario | Archive checks before it writes › Missing archive approval | met | tests/archive/archive.test.ts "refused without a current archive approval" |
| governed-workflow | scenario | Archive checks before it writes › Last decision was not an acceptance | met | tests/archive/archive.test.ts "refused when the latest review decided correct" |
| governed-workflow | scenario | Archive checks before it writes › Stale base | met | tests/archive/archive.test.ts "refused when the canonical base changed after archive approval" |
| governed-workflow | criterion | Archive publishes the reviewed result once | met | tests/archive/archive.test.ts |
| governed-workflow | scenario | Archive publishes the reviewed result once › A new capability | met | tests/archive/archive.test.ts "a new capability is published with its risk, history and one ledger event" |
| governed-workflow | scenario | Archive publishes the reviewed result once › Archive run twice | met | tests/archive/archive.test.ts "archiving again exits 0 and writes nothing" |
| governed-workflow | scenario | Archive publishes the reviewed result once › Replacing an existing capability | met | tests/archive/archive.test.ts "replacing one capability and adding another" |
| governed-workflow | criterion | The ledger keeps its history | met | tests/ledger.test.ts |
| governed-workflow | scenario | The ledger keeps its history › The first change's row | met | tests/ledger.test.ts "this repository's first ledger line is read as a legacy row"; tests/archive/archive.test.ts "existing ledger lines are untouched ..." |
| governed-workflow | scenario | The ledger keeps its history › Unscored change | met | tests/archive/archive.test.ts "low risk without scenarios archives unscored and validates in a standard project" |
| governed-workflow | criterion | The walkthrough shows a person changing the outcome | met | examples/handover/README.md, rewritten to the three-decision flow; not yet run end to end by a person |
| governed-workflow | scenario | The walkthrough shows a person changing the outcome › First implementation | met | tests/walkthrough.test.ts (round one assertions) |
| governed-workflow | scenario | The walkthrough shows a person changing the outcome › After the intent is revised | met | tests/walkthrough.test.ts (round two assertions) |
| governed-workflow | scenario | The walkthrough shows a person changing the outcome › Finished walkthrough | met | tests/walkthrough.test.ts (two revisions, one event, validate exits 0) |
| governed-workflow | constraint | Plain files and existing dependencies | met | package.json runtime dependencies are still commander and yaml |
| governed-workflow | constraint | No approval bypass in the product | met | tests/commands/approve.test.ts "the published package contains no test helpers", "the built binary refuses piped input"; smoke test: approve and fidelity --review exit 2 with no terminal |
| governed-workflow | constraint | Complete files only | met | no delta parsing in src/; archive writes whole intent files |
| governed-workflow | constraint | Not safe against interruption or concurrent use | met | examples/handover/README.md "Limits you should know about"; no lock or recovery code |
| governed-workflow | constraint | Risk is declared, not derived | met | force_high is not read anywhere in src/ |
| governed-workflow | constraint | All dials are Red | met | gateStatus requires an approval for every step; dials.yaml is not read |
| governed-workflow | constraint | Example data stays separate | met | tests/walkthrough.test.ts asserts this repository's ledger is unchanged |
| governed-workflow | constraint | Existing records stay valid | met | the archive tests and tests/walkthrough.test.ts pass unchanged; approvals recorded by the earlier approve still open their gates (the three plan approvals of this change did until the intent was corrected) |
| governed-workflow | constraint | Git is optional | met | tests/git.test.ts "returns null without a name, outside a repository, or for a blank name", "returns null when git cannot be run"; tests/commands/approve.test.ts "with no git name a name must be typed" |
| governed-workflow | constraint | Runtime | met | package.json engines.node ">=26"; suite, build and smoke test run on v26.13.0 |
| governed-workflow | ethical | Ethical Considerations | met | tests/commands/approve.test.ts "no step: one confirmation approves the whole plan" shows all three artefacts before the single confirmation; high-risk archive keeps the typed ID; the offered name is shown in the question and in the confirmation; ledger still holds no names (tests/archive/archive.test.ts) |

## Scores

- Completeness: 100
- Correctness: 98

## Review

- Revision: 1
- Reviewer: Jasper Arildslund
- Date: 2026-11-21T18:15:26.990Z
- Implementation: commit 5b74e80 on branch change/streamlined-approval
- Completeness: 100
- Correctness: 98
- Consistency: 100 — x
- Alignment: 100 — x
- Overall: 98
- Decision: accept

## Verification

Run on Node v26.13.0 at commit 5b74e80:

- `npm run build`: no errors.
- `npm test`: 16 files, 195 tests, all passing.
- `openintend validate` in this repository: 4 files, 0 errors, 0 warnings.
- Installed-binary smoke test: `npm pack`, installed into an empty folder. The
  package contains only `bin`, `dist` and `package.json`. `openintend --version`
  prints 0.1.0; `validate` exits 0; `approve <change>` and `fidelity <change> --review`
  with no terminal both exit 2.

Not verified: the new prompts in a real terminal. The owner's review and archive
approval of this change are their first real run.

## Deviations

- **The approved intent was corrected after approval.** When the report was generated
  it showed two scenarios, "Missing note" and "No terminal", under the criterion "The
  reviewer sees what is not met". They belong to "A person decides what happens to
  the work"; the implementer had inserted new criteria in the wrong place when
  drafting. The intent was edited to move them back, and the wording of "Missing
  note" was aligned with the new ask-again behaviour. This made the three plan
  approvals stale, so the owner approves the plan again.
- The README count test checks the whole walkthrough (three approvals, two reviews)
  rather than "round one", because round one ends in a reopen and has no archive
  approval. The task wording was imprecise.
- `approve` also gained an explicit message for "everything is approved" (exit 0),
  which the intent's scenarios do not cover but the design's table does.
- When an accepting review cannot open the fidelity gate because the plan is stale,
  the command names the first plan step that needs approval; the tasks said "the plan
  step".
- No independent review of the code was run.

## Prompts answered by the owner

To be filled in at close: the number of commands and prompts the owner answered for
this change, compared with governed-walkthrough (6 commands, 17 prompts).

## Findings for later changes

- **Scenario placement is easy to get wrong in a long intent file.** `validate`
  cannot tell that a scenario sits under the wrong criterion. A listing command
  (`show`) that prints criteria with their scenarios would make it visible before
  approval.
- Carried over: `accept` is allowed with unmet or partial rows; replacing a
  capability reports every row; `fidelity` (prepare) has no `--json`; row statuses
  are typed into the Markdown table by hand.
- The review notes of the previous change were recorded as "x". A minimum length
  would not make a note meaningful; this is left as it is.
