# Fidelity: governed-walkthrough

Implementation: commit a177edd on branch change/governed-walkthrough

| Capability | Kind | Item | Status | Evidence |
|---|---|---|---|---|
| governed-workflow | criterion | A Red gate needs a current approval | met | tests/commands/gate.test.ts: all six tests |
| governed-workflow | scenario | A Red gate needs a current approval › Unapproved draft | met | tests/commands/gate.test.ts "no approval exits 1 and names the step and reason" |
| governed-workflow | scenario | A Red gate needs a current approval › Edited after approval | met | tests/commands/gate.test.ts "stale approval exits 1" |
| governed-workflow | criterion | Approval is a person's act | met | tests/commands/approve.test.ts; src/cli.ts registers approve with no options |
| governed-workflow | scenario | Approval is a person's act › No terminal | met | tests/commands/approve.test.ts "without a terminal it exits 2 and changes nothing", "the built binary refuses piped input" |
| governed-workflow | scenario | Approval is a person's act › Blank reviewer | met | tests/commands/approve.test.ts "blank or whitespace-only name records nothing" |
| governed-workflow | scenario | Approval is a person's act › Approving out of order | met | tests/commands/approve.test.ts "approving out of order is refused and names the missing step" |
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
| governed-workflow | scenario | A person decides what happens to the work › Missing note | met | tests/fidelity/review.test.ts "refused: empty consistency note", "refused: empty alignment note" |
| governed-workflow | scenario | A person decides what happens to the work › No terminal | met | tests/fidelity/review.test.ts "--review without a terminal exits 2 and writes nothing" |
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
| governed-workflow | criterion | The walkthrough shows a person changing the outcome | met | examples/handover/README.md; not yet run by a person in a real terminal |
| governed-workflow | scenario | The walkthrough shows a person changing the outcome › First implementation | met | tests/walkthrough.test.ts (round one assertions) |
| governed-workflow | scenario | The walkthrough shows a person changing the outcome › After the intent is revised | met | tests/walkthrough.test.ts (round two assertions) |
| governed-workflow | scenario | The walkthrough shows a person changing the outcome › Finished walkthrough | met | tests/walkthrough.test.ts (two revisions, one event, validate exits 0) |
| governed-workflow | constraint | Plain files and existing dependencies | met | package.json runtime dependencies are still commander and yaml |
| governed-workflow | constraint | No approval bypass in the product | met | tests/commands/approve.test.ts "the published package contains no test helpers"; smoke test: installed package holds only bin, dist, package.json |
| governed-workflow | constraint | Complete files only | met | no delta parsing in src/; archive writes whole intent files |
| governed-workflow | constraint | Not safe against interruption or concurrent use | met | examples/handover/README.md "Limits you should know about"; no lock or recovery code |
| governed-workflow | constraint | Risk is declared, not derived | met | force_high is not read anywhere in src/ |
| governed-workflow | constraint | All dials are Red | met | gateStatus requires an approval for every step; dials.yaml is not read |
| governed-workflow | constraint | Example data stays separate | met | tests/walkthrough.test.ts asserts this repository's ledger is unchanged |
| governed-workflow | constraint | Runtime | met | package.json engines.node ">=26"; suite, build and smoke test run on v26.13.0 |
| governed-workflow | ethical | Ethical Considerations | met | tests/archive/archive.test.ts "the ledger holds no reviewer names", "refused when a performer is not ..."; README states approvals are records, not proof; alignment and decision are only collected by fidelity --review |
| intent-format | criterion | Six elements recognised | met | tests/intent/parse.test.ts "title and six elements" |
| intent-format | scenario | Six elements recognised › Windows line endings and lower-case heading | met | tests/intent/parse.test.ts "CRLF, case and trailing space are tolerated" |
| intent-format | criterion | Itemised criteria and constraints | met | tests/intent/parse.test.ts "criteria carry their scenarios", "constraints are itemised" |
| intent-format | scenario | Itemised criteria and constraints › A criterion with two scenarios | met | tests/intent/parse.test.ts "criteria carry their scenarios" |
| intent-format | criterion | Code blocks ignored | met | tests/intent/parse.test.ts "headings in code fences are ignored" |
| intent-format | scenario | Code blocks ignored › An example inside a fence | met | tests/intent/parse.test.ts "headings in code fences are ignored" |
| intent-format | criterion | Requirements scale with risk | met | tests/intent/validate.test.ts "required elements by risk" |
| intent-format | scenario | Requirements scale with risk › Two elements at low risk | met | tests/intent/validate.test.ts "low risk needs only Intent and Constraints" |
| intent-format | scenario | Requirements scale with risk › The same file at standard risk | met | tests/intent/validate.test.ts "low risk needs only Intent and Constraints" |
| intent-format | criterion | Canonical capabilities keep their validation risk | met | tests/commands/validate.test.ts |
| intent-format | scenario | Canonical capabilities keep their validation risk › A low-risk capability in a standard-default project | met | tests/commands/validate.test.ts "a canonical capability is validated at its stored risk" |
| intent-format | scenario | Canonical capabilities keep their validation risk › A capability without stored risk | met | tests/commands/validate.test.ts "a canonical capability without stored risk uses the project default" |
| intent-format | scenario | Canonical capabilities keep their validation risk › Stored risk that is not a risk class | met | tests/commands/validate.test.ts "stored risk that is not a risk class exits 2 and names the file" |
| intent-format | criterion | Stored risk never falls | met | tests/archive/archive.test.ts "a replaced capability with no stored risk keeps at least the project default" |
| intent-format | scenario | Stored risk never falls › A low-risk edit to a standard capability | met | tests/archive/archive.test.ts "stored risk never falls when a capability is replaced" (low-risk change, capability stored at high) |
| intent-format | criterion | Criteria are testable | met | tests/intent/validate.test.ts "scenario without WHEN and THEN" |
| intent-format | scenario | Criteria are testable › A criterion without a scenario | met | tests/intent/validate.test.ts "criterion without scenario at standard" |
| intent-format | criterion | Structural mistakes reported | met | tests/intent/validate.test.ts duplicate, title and empty-element tests |
| intent-format | scenario | Structural mistakes reported › A scenario with three hashes | met | tests/intent/validate.test.ts "three-hash scenario is an error, not silence" |
| intent-format | scenario | Structural mistakes reported › An unfilled template | met | tests/intent/validate.test.ts "comment-only element is empty" |
| intent-format | criterion | Machine-readable results | met | tests/commands/validate.test.ts "json shape is stable and files are sorted" |
| intent-format | scenario | Machine-readable results › Run outside a project | met | tests/commands/validate.test.ts "outside a project exits 2" |
| intent-format | scenario | Machine-readable results › Warnings only | met | tests/commands/validate.test.ts "warnings alone exit 0" |
| intent-format | criterion | Self-validation | met | tests/self.test.ts; openintend validate here: 5 files, 0 errors |
| intent-format | scenario | Self-validation › The repository checks itself | met | tests/self.test.ts "OpenIntend's own repository validates" |
| intent-format | constraint | Pure core | met | src/intent/*.ts import nothing from node: |
| intent-format | constraint | No Markdown library | met | package.json runtime dependencies: commander, yaml |
| intent-format | constraint | Full files only | met | validate reads complete intent files only |
| intent-format | ethical | Ethical Considerations | met | validate output reports counts of structural findings only |
| openintend | criterion | Intent has a repository-local format | met | openintend/intents/; intent-format capability |
| openintend | scenario | Intent has a repository-local format › A capability is described | met | tests/intent/parse.test.ts "title and six elements" |
| openintend | criterion | Changes follow one workflow | met | gate, approve, fidelity and archive now exist; tests/walkthrough.test.ts |
| openintend | scenario | Changes follow one workflow › A change is archived | partial | tests/archive/archive.test.ts "replacing one capability and adding another": a criterion is added by replacing the whole file; item-level deltas are not built |
| openintend | criterion | Red gates are enforced | met | tests/commands/gate.test.ts; tests/archive/archive.test.ts refusals |
| openintend | scenario | Red gates are enforced › Approval is missing | met | tests/commands/gate.test.ts "no approval exits 1 and names the step and reason" |
| openintend | criterion | Every archived change is measured | met | tests/archive/archive.test.ts: archive requires an accepting review and writes its scores to the ledger |
| openintend | scenario | Every archived change is measured › Archive without a fidelity report | met | tests/archive/archive.test.ts "refused with no review" (no report exists; project unchanged) |
| openintend | criterion | Autonomy expands only on evidence | unmet | not built: dial moves and the evidence reader are deferred to a later change |
| openintend | scenario | Autonomy expands only on evidence › Not enough evidence | unmet | not built: there is no dial move command yet |
| openintend | criterion | Specification scales with risk | met | tests/intent/validate.test.ts "required elements by risk" |
| openintend | scenario | Specification scales with risk › A low-risk change | met | tests/commands/validate.test.ts "risk comes from change.yaml" |
| openintend | criterion | OpenIntend is built with itself | met | this change: validated with validate, reported with fidelity, to be closed with approve and archive |
| openintend | scenario | OpenIntend is built with itself › A step is done by hand after its command exists | met | the Deviations section of this report lists each manual step |
| openintend | constraint | No OpenSpec dependency | met | package.json and package-lock.json contain no openspec package |
| openintend | constraint | Platform | met | package.json: type module, engines.node ">=26", bin openintend |
| openintend | constraint | Minimal dependencies | met | package.json: commander, yaml; vitest for tests |
| openintend | constraint | Plain files only | met | all state is under openintend/; no network or database code in src/ |
| openintend | constraint | Agent-drivable | met | validate, gate and archive support --json; outputs are sorted and stable |
| openintend | constraint | Spelling | met | package name, binary and folder are all "openintend" |
| openintend | ethical | Ethical Considerations | met | tests/archive/archive.test.ts "the ledger holds no reviewer names"; README "Limits"; alignment is only entered through fidelity --review |

## Scores

- Completeness: 100
- Correctness: 96

## Review

- Revision: 1
- Reviewer: Jasper
- Date: 2026-11-21T18:06:26.525Z
- Implementation: commit a177edd on branch change/governed-walkthrough
- Completeness: 100
- Correctness: 96
- Consistency: 100 — x
- Alignment: 100 — x
- Overall: 96
- Decision: accept

## Verification

Run on Node v26.13.0 at commit a177edd:

- `npm run build`: no errors.
- `npm test`: 14 files, 154 tests, all passing.
- `openintend validate` in this repository: 5 files, 0 errors, 0 warnings.
- Installed-binary smoke test: `npm pack`, installed into an empty folder. The
  package contains only `bin`, `dist` and `package.json`. `openintend --version`
  prints 0.1.0; `validate` exits 0 in a small project; `gate` on an unknown change
  exits 2; `approve` with no terminal exits 2.

Not verified: `approve` and `fidelity --review` in a real terminal. Their question
flow is tested with injected streams, and the built binary is tested to refuse piped
input. The owner's use of them to close this change is their first real run.

## Deviations

- The intent, design and tasks approvals were first written by hand in the bootstrap
  format, because `approve` did not exist. The owner re-records them with `approve`
  before review.
- The proposal was drafted by `agent:codex` and revised by `agent:claude` before
  approval. After approval, `implementer` was changed to `agent:claude`.
- Approvals and reviews carry a `seq` number, and archive approvals a `base` digest.
  Neither is in the design's `change.yaml` example. `seq` orders approvals against a
  decision to reopen without relying on clock time; `base` lets archive say that the
  canonical base changed.
- No independent review of the code was run.
- `fidelity.md` has a Verification section that the design does not describe. The
  command keeps everything after the review block untouched.

## Findings for later changes

- **Replacing a capability reports every one of its rows, changed or not.** This
  change replaces the project-level `openintend` intent, so its unbuilt criterion
  "Autonomy expands only on evidence" appears here as unmet. Item-level deltas would
  limit the report to what the change touches.
- **`accept` is allowed with unmet or partial rows.** Only `not addressed` blocks an
  acceptance. Consider requiring `accept-deviation` whenever a row is not `met`.
- **`fidelity` (prepare) has no `--json` form.**
- **Statuses and evidence are typed into a Markdown table by hand.** There is no
  command to set a row, and an unknown status silently becomes `not addressed`.
