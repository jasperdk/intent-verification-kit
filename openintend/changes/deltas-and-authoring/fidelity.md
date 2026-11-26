# Fidelity: deltas-and-authoring

Implementation: commit 658676f on main

| Capability | Kind | Item | Status | Evidence |
|---|---|---|---|---|
| change-authoring | criterion | A change can be started with one command | met | tests/commands/new.test.ts "A change can be started with one command" (5 tests), "capabilities" (2 tests); src/commands/new.ts |
| change-authoring | scenario | A change can be started with one command › A new capability | met | tests/commands/new.test.ts "a new capability gets an intent template with the six element headings" |
| change-authoring | scenario | A change can be started with one command › An existing capability | met | tests/commands/new.test.ts "an existing capability gets a delta template with every operation commented" |
| change-authoring | scenario | A change can be started with one command › Risk and implementer | met | tests/commands/new.test.ts "risk and implementer are recorded with an empty approvals list" |
| change-authoring | criterion | Starting never overwrites | met | tests/commands/new.test.ts "Starting never overwrites": open ID, ledger ID, archive folder (exit 1) and invalid ID, risk, implementer, capability (exit 2), each with the project snapshot unchanged |
| change-authoring | scenario | Starting never overwrites › The ID was archived before | met | tests/commands/new.test.ts "an ID in the ledger" (exit 1, says the ID was used, snapshot unchanged) |
| change-authoring | criterion | A fresh change is not yet valid | partial | The templates fail validate: tests/commands/new.test.ts "A fresh change is not yet valid" (4 tests); smoke test below. Not met: "cannot be approved by accident". runApprove (src/commands/approve.ts) goes through approvalTargets and approvalBlocker (src/change/approvals.ts), which check earlier gates and the review decision but not validation errors, so approve on an untouched scaffold records all three plan approvals (see Findings) |
| change-authoring | scenario | A fresh change is not yet valid › Validating straight after `new` | met | tests/commands/new.test.ts "a new capability fails validate with empty required elements"; smoke test: 5 empty-element errors |
| change-authoring | criterion | Status says where a change stands and what is next | met | tests/commands/status.test.ts "human output shows gates, review, scores and tasks done", "--json has gates, review, report, progress and next in a stable order"; tests/status.test.ts "nextStep, first rule that applies" |
| change-authoring | scenario | Status says where a change stands and what is next › Plan not approved | met | tests/commands/status.test.ts "no approvals: the owner approves the plan" |
| change-authoring | scenario | Status says where a change stands and what is next › Plan approved, no report | met | tests/commands/status.test.ts "plan approved, no report: the implementer implements and runs fidelity" |
| change-authoring | scenario | Status says where a change stands and what is next › Work accepted | met | tests/commands/status.test.ts "work accepted: the owner approves the archive, then the implementer archives" |
| change-authoring | scenario | Status says where a change stands and what is next › Intent reopened | met | tests/commands/status.test.ts "intent reopened: shows the reason, revise the intent, then the owner approves again" |
| change-authoring | scenario | Status says where a change stands and what is next › The plan does not validate | met | tests/commands/status.test.ts "an intent with validation errors: fix them first", "a delta that does not fit: fix it first" |
| change-authoring | criterion | Status lists open changes | met | tests/commands/status.test.ts "the list form with no open changes", "the list form with one open change" |
| change-authoring | scenario | Status lists open changes › Two open changes | met | tests/commands/status.test.ts "the list form with two open changes, sorted by ID" |
| change-authoring | criterion | Instructions come from the tool | met | tests/commands/instructions.test.ts "%s prints its template" (every artefact), "the intent template is the one `new` writes"; src/templates.ts |
| change-authoring | scenario | Instructions come from the tool › Asking about a delta | met | tests/commands/instructions.test.ts "delta names every operation and every delta issue code"; the example of each operation is checked by hand in the smoke test (see Findings) |
| change-authoring | scenario | Instructions come from the tool › An unknown artefact | met | tests/commands/instructions.test.ts "an unknown artefact is a usage error that lists the artefacts" |
| change-authoring | criterion | An intent can be seen in outline | met | tests/commands/show.test.ts (13 tests); tests/outline.test.ts (7 tests) |
| change-authoring | scenario | An intent can be seen in outline › A scenario under the wrong criterion | met | tests/outline.test.ts "a misplaced scenario is listed under the criterion it sits in"; tests/commands/show.test.ts "a misplaced scenario is shown under the criterion it sits in" |
| change-authoring | scenario | An intent can be seen in outline › Outline of a change with a delta | met | tests/commands/show.test.ts "a change with a delta: markers for added, removed and unchanged items"; tests/outline.test.ts "an added criterion and a removed constraint are marked; the rest is blank" |
| change-authoring | criterion | Agents can read every answer | met | --json: tests/commands/status.test.ts "--json has gates, review, report, progress and next in a stable order", tests/commands/instructions.test.ts "--json prints the instructions object with keys in order", tests/commands/show.test.ts "--json for a capability", "--json for a change". Exit 2: new.test.ts "outside a project exits 2", status.test.ts "an unknown ID and a folder outside a project exit 2", instructions.test.ts "outside a project is a usage error", show.test.ts "an unknown name is a usage error", "outside a project is a usage error" |
| change-authoring | scenario | Agents can read every answer › Status as JSON | met | tests/commands/status.test.ts "--json has gates, review, report, progress and next in a stable order", "the built binary prints status as JSON" |
| change-authoring | constraint | Read or scaffold only | met | instructions.test.ts "writes nothing", show.test.ts "writes nothing", every status.test.ts call compares a project snapshot before and after; new.test.ts refusals leave the snapshot unchanged; no command calls recordApproval, recordReview or the ledger writer (src/commands/new.ts, status.ts, instructions.ts, show.ts) |
| change-authoring | constraint | Guidance lives in the code | met | src/templates.ts holds the templates and instructions; tests/commands/instructions.test.ts "the intent template is the one `new` writes" |
| change-authoring | constraint | Plain files and existing dependencies | met | package.json dependencies are commander and yaml only |
| change-authoring | constraint | Runtime | met | package.json engines node >=26; verified on Node v26.13.0 (Verification below) |
| change-authoring | ethical | Ethical Considerations | met | tests/status.test.ts "an owner's step is never reported as the implementer's"; tests/commands/new.test.ts "--implementer Jasper" is a usage error and writes nothing; change.yaml from new has no performers key (new.test.ts "risk and implementer are recorded with an empty approvals list"). See Findings for status on a change with no intents |
| governed-workflow | criterion | The fidelity report follows the intent | partial | tests/fidelity/report.test.ts changedRows tests (12); tests/fidelity/review.test.ts "a delta modifying one criterion reports that criterion and its scenarios only"; this report's own row list, checked against the heading diff (Verification). Not met: "keep the status and evidence already entered for rows that still exist". mergeRows (src/fidelity/report.ts) carries evidence over by the exact item text while names match case-insensitively, so renaming "Criterion: C" to "Criterion: c" and running fidelity again resets that criterion and its scenario rows to not addressed with no evidence (see Findings) |
| governed-workflow | scenario | The fidelity report follows the intent › Report for a change with scenarios | met | tests/fidelity/review.test.ts "fidelity writes a report with rows and computed scores" |
| governed-workflow | scenario | The fidelity report follows the intent › A delta that modifies one criterion | met | tests/fidelity/review.test.ts "a delta modifying one criterion reports that criterion and its scenarios only" |
| governed-workflow | scenario | The fidelity report follows the intent › A complete file that changes one constraint | met | tests/fidelity/review.test.ts "a complete file differing from the canonical intent in one constraint reports one row" |
| governed-workflow | scenario | The fidelity report follows the intent › No scenarios | met | tests/fidelity/review.test.ts "no scenarios: correctness and overall are null"; tests/fidelity/report.test.ts "no scenarios: correctness is null" |
| governed-workflow | scenario | The fidelity report follows the intent › Intent gains a criterion | met | tests/fidelity/review.test.ts "a criterion added to the intent appears as not addressed" |
| governed-workflow | criterion | A person decides what happens to the work | met | tests/fidelity/review.test.ts accept, accept-deviation and reopen tests; src/fidelity/review.ts ACCEPT_NEEDS_MET |
| governed-workflow | scenario | A person decides what happens to the work › Accept | met | tests/fidelity/review.test.ts "accept records scores, overall and a revision snapshot" |
| governed-workflow | scenario | A person decides what happens to the work › Accept with a row that is not met | met | tests/fidelity/review.test.ts "accept with a row %s is refused and names accept-deviation" (unmet, partial), "interactively, accept with a row not met is asked again and the corrected answer recorded". With a row "not addressed", the same question also recommends accept-deviation, which recordReview then refuses after the reason and name are asked (see Findings) |
| governed-workflow | criterion | Archive publishes the reviewed result once | met | tests/archive/archive.test.ts delta tests (7); src/archive/preflight.ts uses mergedIntents |
| governed-workflow | scenario | Archive publishes the reviewed result once › A delta | met | tests/archive/archive.test.ts "a delta adding a criterion archives the merged text with earlier criteria byte-identical"; tests/walkthrough.test.ts (second change with a one-criterion delta) |
| governed-workflow | constraint | The approved text is what is merged | met | tests/change/approvals.test.ts "editing delta.md makes the intent approval stale"; tests/archive/archive.test.ts "a delta is refused when the canonical base changed after archive approval", "a delta that no longer fits is refused and leaves the project unchanged" |
| intent-format | criterion | Deltas describe item-level changes | met | tests/intent/delta.test.ts "every operation is parsed with its items"; src/intent/delta.ts parseDelta |
| intent-format | scenario | Deltas describe item-level changes › One criterion added, one modified | met | tests/intent/delta.test.ts "one criterion added and one modified come back under their operations with scenarios" |
| intent-format | scenario | Deltas describe item-level changes › A removal | met | tests/intent/delta.test.ts "a removal keeps its name and reason" |
| intent-format | criterion | A delta is applied to the canonical intent | met | tests/intent/delta-apply.test.ts (18 tests, each checking every untouched line byte for byte) |
| intent-format | scenario | A delta is applied to the canonical intent › Modify one criterion | met | tests/intent/delta-apply.test.ts "modifies the second criterion and leaves the others byte-identical" |
| intent-format | scenario | A delta is applied to the canonical intent › Replace a prose element | met | tests/intent/delta-apply.test.ts replaces each of Intent, Domain Context, Validation and Ethical Considerations (test.each) |
| intent-format | criterion | Deltas that do not fit are reported | met | tests/intent/delta.test.ts one test per code (delta-item-exists, delta-item-missing, delta-removal-without-reason, delta-unknown-operation, delta-replace-not-allowed, delta-for-new-capability, intent-and-delta); tests/commands/validate.test.ts delta tests |
| intent-format | scenario | Deltas that do not fit are reported › Modifying something that is not there | met | tests/commands/validate.test.ts "delta issues are reported against the delta file with their line" (delta-item-missing names the criterion) |
| intent-format | scenario | Deltas that do not fit are reported › Delta for a new capability | met | tests/commands/validate.test.ts "a delta for a capability that does not exist is reported"; message "a new capability needs a complete intent.md" (src/intent/delta.ts) |
| intent-format | criterion | The merged intent is what is validated | met | tests/commands/validate.test.ts "the merged intent is validated at the higher of change and stored risk", "the merged intent is not validated while the delta has errors" |
| intent-format | scenario | The merged intent is what is validated › A delta that removes the only constraint | met | tests/commands/validate.test.ts "a delta that removes the only constraint is reported for the merged intent" |
| intent-format | constraint | Complete files remain valid | met | Every pre-existing test passes unchanged; tests/change/approvals.test.ts pins this repository's plan approval digests; tests/change/merged.test.ts "a complete file is merged as it is"; tests/archive/archive.test.ts "one change with a delta for one capability and a complete file for another" |
| intent-format | constraint | Applying is text surgery, not regeneration | met | src/intent/delta.ts applyDelta splices line ranges of the canonical text; tests/intent/delta-apply.test.ts helper `untouched` checks every line outside the touched ranges, line endings included; "CRLF canonical with an LF delta keeps CRLF throughout" |

## Scores

- Completeness: 100
- Correctness: 100

## Review

Not reviewed.

## Deviations

Collected from the task pull requests. Each pull request lists its own in full.

**Planner's calls (*My call* in the implementation notes)**

- Task 3 (#20): `checkDelta` reports `duplicate-item` (a name twice among one target's
  ADDED, MODIFIED and REMOVED items). The design does not list it.
- Task 5 (#27): "a modified criterion" is read as "a criterion whose statement
  changed". A changed statement brings all its scenarios; a changed set of scenarios
  alone brings the criterion row and only its new or changed scenarios.
- Task 8 (#23): each segment of a `--capability` path must match the change-ID
  pattern, except that `archive` is allowed as a capability name.
- Task 10 (#41): the `ARTEFACTS` list, the `Instructions` shape and key order, and the
  `show` human and `--json` formats come from the implementation notes, not the design;
  `instructions` exits `2` outside a project although it reads no project files; when
  a change's file for a capability has an error-level issue, `show` lists the issues
  and the canonical outline unmarked.

**Done differently from the design or the notes**

- Task 1 (#16): `endLine` excludes trailing blank lines. A duplicated element's range is
  its first occurrence. `Range` and `Element` types are exported.
- Task 2 (#17): `checkDelta` takes `canonical: IntentDoc | null` (the design has
  `IntentDoc`) and reports `delta-for-new-capability` for `null`. New export
  `capabilityFileIssues` raises `intent-and-delta`. Misplaced item headings in a delta
  are reported as `mislevelled-heading`. `delta-empty` also covers an empty operation
  section. Content under an unknown operation heading is ignored after it is reported.
- Task 3 (#20): REPLACED keeps the blank lines directly under the element heading.
  Additions go after the last item that is not removed (or after the element's own text
  if every item is removed). Operations that do not fit are skipped; the first
  occurrence of a repeated name is applied. An element appended at the end gets a blank
  line after its heading.
- Task 4 (#21): touched `src/commands/fidelity.ts` (task 5's file) with an interim guard,
  later replaced; `storedRisk` takes `Pick<Change, 'root' | 'risk'>`; `mergedIntent` is
  exported; an explicit path to a `delta.md` outside a change is skipped. Added after
  review: delta digest entries carry a marker (`delta: true`, hashed as
  `[path, content, 'delta']`) so a delta cannot share a digest with a nested capability
  folder named `delta.md`; `readIfExists` reads regular files only. Archive refused any
  delta until task 6.
- Task 5 (#27): `changedRows` takes a `capability` argument; `fidelity` refuses (exit 1)
  while a merged intent has an error-level issue. Both are from the notes, not the
  design.
- Task 7 (#15): `tests/helpers/workflow.ts` needed no change.
- Task 8 (#23): `isChangeId` and `isPerformer` exported from files the task did not own;
  example headings inside template comments are fenced; new fixture
  `tests/fixtures/delta-one-criterion.md`.
- Task 9 (#26): `nextStep` unit tests in `tests/status.test.ts` as well as the command
  tests; plain-text wording of the review, report and note lines chosen by the
  implementer; a folder counts as an open change only if it holds `change.yaml`.
- Task 10 (#41): new `src/outline.ts` and `tests/outline.test.ts` (asked for by the
  notes, not in the file list); the "both a change and a capability" note is human
  output only; a change with no intents prints `<id>: no intents`; issues use
  `validate`'s line format; a capability name with an invalid segment is unknown;
  `instructions` prints the template with its trailing newline.
- Task 11 (#40): `README.md` unchanged, as it already documented `new`, `status` and
  deltas.
- `README.md` was updated by tasks 4, 5, 6, 8, 9 and 10 although only task 11 owns
  documentation, because `CLAUDE.md` requires the README to change with behaviour.

**Process**

- The `change/deltas-and-authoring` branch was merged into `main` (#22) and retired by
  the owner (#24). Tasks 5, 6, 8, 9, 10 and 11 were opened against `main`; the change was
  built partly on `main` while the gates were open.
- Independent review before merge: the native reviewer ran on #20, #21 (first pass
  only; its two fix commits merged unreviewed), #40 and #41. #15, #16, #17, #23, #25,
  #26 and #27 merged with no review.
- Statuses and evidence in this report were filled in by `agent:claude` from the test
  names and a reading of the tests; no person has checked them yet.

## Findings for later changes

- **`approve` does not check validation (found in review of #45).** "A fresh change is
  not yet valid" says the templates fail `validate` "so that an unfilled template
  cannot be approved by accident". The templates do fail `validate`, but `runApprove`
  checks only `approvalTargets` and `approvalBlocker`, and neither looks at validation
  errors. An owner who runs `openintend approve <id>` straight after `new` can approve
  intent, design and tasks on the untouched scaffold. Only `status`, which names
  `openintend validate` first, steers away from it. The criterion row is `partial`, so a
  plain `accept` is refused. The owner can choose `correct` (the intent is right, the
  implementation is not: fix `approve`, update `Implementation:` and review again,
  keeping the plan approvals), `accept-deviation` with a reason, or `reopen` (which
  supersedes the plan approvals and is meant for an intent that is wrong). A fix would refuse a plan approval while the change's merged intents have
  error-level issues.
- **`status` sends the owner to approve a change with no intent files.** The intent's
  Validation lists "a change with no intent files" as an edge case but does not say what
  should happen, and no test covers it for `status`. `approve` does not refuse it, and
  `archive` later refuses with "the change has no intent files". `status` could name
  `openintend validate` or "add an intent" as the implementer's step instead.
- **The delta instructions test checks names, not examples.** "Asking about a delta"
  asks for an example of each operation. The template has one (REPLACED shown once, for
  Validation, with a note that it applies to the other three elements), but
  `tests/commands/instructions.test.ts` only checks that each operation is named.
- **Statuses and evidence are still typed into a Markdown table by hand** (carried from
  the earlier report).
- **`status` names the fidelity approval for a report no review has accepted (found in
  after-the-fact review of #26).** The design's row "No accepting review of the current
  report" sends the owner to `openintend fidelity <id> --review`, but `nextStep`
  (`src/status.ts:75`) checks only that the latest review is an acceptance, not that it
  accepted the report on disk. An accepting review also records the fidelity approval,
  so when `fidelity.md` changes afterwards (a new `Implementation:` line, edited rows) the
  gate goes `stale` and `status` names `openintend approve <id> fidelity`. Going by
  the code, `approve` would accept it: `approvalBlocker` also looks only at the latest
  decision. The owner is sent to approve a report that no review has seen. Rule 5
  already compares `review.implementation` with `report.implementation`; rule 6 does not,
  and no test changes the report after an acceptance.
- **`new` writes `--implementer` into `change.yaml` unquoted (found in after-the-fact
  review of #23).** `isPerformer` is `/^agent:\S+/` with no end anchor, so anything after
  `agent:x` passes, and `changeYaml` writes the value as plain YAML. A newline in the
  value lets `new` write a `reviews:` entry that `status` then shows as `Review 1`, which
  "Read or scaffold only" rules out ("None of them records an approval, a review or a
  ledger event"). `agent:x: y` exits `0` and leaves a `change.yaml` that no command can
  read, and `agent:x Jane Doe` stores a person's name. The Claude hook does not refuse
  `new`; only CI's guard would see the `reviews:` lines. A fix would anchor the pattern
  and quote the values `changeYaml` writes.
- **`new` accepts IDs that YAML reads as numbers or keywords (found in after-the-fact
  review of #23).** `isChangeId` allows `123`, `1.0`, `true` and `null`, and `changeYaml`
  writes `id: 123` unquoted. YAML reads that as a number, so `loadChange` refuses the
  change it just created ("has id "123" but its folder is "123""). `new 123` exits `0`,
  then `status 123` and `gate 123 intent` exit `2`. A numeric ID such as an issue number
  is a natural choice.
- **Colliding `--capability` paths crash `new` and leave a partial change (found in
  after-the-fact review of #23).** `new` removes exact duplicates only, then writes file
  by file. `--capability a --capability a/intent.md`, or `Foo` and `foo` on a
  case-insensitive file system, throws an uncaught `EEXIST`. The result is a Node stack
  trace and exit `1`, with only `change.yaml` and one intent written. A second `new` is
  refused because the folder now exists. That breaks the exit-code convention and
  "SHALL write nothing when it refuses". The task's test of duplicate and nested
  capabilities covers only exact duplicates and paths that do not overlap.
- **One unreadable `change.yaml` stops the whole `status` list (found in after-the-fact
  review of #26).** `status` with no change loads every open change and stops at the
  first `UsageError`. A change from the previous findings, or any bad `change.yaml`,
  makes `openintend status` print that one error and exit `2`, so no open change is
  listed. "Status lists open changes" asks for every open change with its next step. A
  fix would list such a change with the path of its `change.yaml` and the load error, as
  the implementer's step: correct the manifest, then run `status` again. `openintend
  validate` is not that step. It reads intent and delta files only, so after `new 123`
  it reports `0 file(s), 0 error(s)` and exits `0`.
- **The review recommends `accept-deviation` while rows are `not addressed`, then
  refuses it (found in after-the-fact review of #15).** "Answers are checked as they
  are typed" says an interactive command "SHALL check each answer when it is given".
  When a report row is `not addressed` and the reviewer answers `accept`, the decision
  question refuses it with "accept-deviation is needed, with a reason for the rows not
  met". The decision parser (`src/commands/fidelity.ts`) counts `not addressed` as not
  met. `recordReview` refuses both acceptances while any row is `not addressed`, but it
  runs only after the reason and the name have been asked. A reviewer who follows the
  advice gets exit `1` and "the work cannot be accepted while rows are "not addressed""
  at the end, and loses the whole review. Nothing is written. The interactive tests
  cover only `unmet` and `partial` rows. A fix would refuse both acceptances in the
  decision question while any row is `not addressed`, and say the rows must be
  addressed first.
- **Report evidence is lost when only the case of a name changes (found in
  after-the-fact review of #27).** "The fidelity report follows the intent" says
  `fidelity` keeps "the status and evidence already entered for rows that still exist",
  and names match case-insensitively. `changedRows` matches names case-insensitively,
  but `mergeRows` carries evidence over by the exact item text. Renaming
  `Criterion: C` to `Criterion: c` and running `fidelity` again resets that criterion
  and its scenario rows to `not addressed` with no evidence. A `MODIFIED` delta that
  writes an existing name in another case does the same. A fix would compare the item
  name in lower case and keep the capability path and the kind as written: on a
  case-sensitive file system `API` and `api` are different capability folders, and
  lowercasing the whole key would let one inherit the other's status and evidence.
- **Archive can lower a stored risk when the canonical folder has no `intent.md`
  (found in after-the-fact review of #25).** "Stored risk never falls" says the stored
  risk is the higher of the risk the capability "already had" and the change's.
  `storedRisk` (`src/change/merged.ts`) ignores `capability.yaml` unless a canonical
  `intent.md` exists. With `openintend/intents/cap/capability.yaml` at `high` and no
  `intent.md`, archiving a `low` change holding `intents/cap/intent.md` rewrites it as
  `risk: low`. The CLI does not produce that folder state; it needs a hand deletion or
  an interrupted archive, which this change does not recover from. A fix would read an
  existing `capability.yaml` whether or not `intent.md` is there.
- **The review asks every question before refusing an empty `Implementation:` line or
  an unchanged reference after `correct` (found in after-the-fact review of #15; the
  checks predate this change).** "Answers are checked as they are typed" says an
  interactive command "SHALL check each answer when it is given". `fidelity --review`
  asks for both scores, both notes, the decision, the reason and the name before
  `recordReview` (`src/fidelity/review.ts`) checks the report. Two refusals that depend
  only on the report therefore come at the end. With no implementation reference it
  exits `1` with "fidelity.md has no implementation reference". After a `correct`
  decision, if the reference has not changed, it exits `1` with "the last review asked
  for a correction, and the implementation reference has not changed since". Either
  way the reviewer's answers are lost; nothing is written. A fix would run both checks
  before the first question, next to the list of rows that are not met.

## Verification

Run on Node v26.13.0 at commit 658676f (`main`, 2026-11-22).

Step 1:

- `npm ci && npm run build`: no errors.
- `npm test`: 27 files, 455 tests, all passing.
- `node bin/openintend.js validate`: `6 file(s), 0 error(s), 0 warning(s)`, exit 0.
- `node bin/openintend.js gate deltas-and-authoring tasks`: open.
- `node bin/openintend.js fidelity deltas-and-authoring`: 54 rows. `change-authoring`
  in full (29 rows); `intent-format` 13 rows and `governed-workflow` 12 rows, which
  match the heading and text diff of each against its canonical intent: the new
  criteria and constraints, the criterion whose statement changed with all five of its
  scenarios, the criteria that gained or changed a scenario with only those scenarios,
  and no rows for the removed constraints ("Full files only", "Complete files only")
  or the Domain Context additions.

Step 2, installed-binary smoke test: `npm pack` (the package holds `README.md`, `bin`,
`dist` and `package.json`), installed into a fresh folder with `npm install
../openintend-0.1.0.tgz`. The project there has a `config.yaml` (`default_risk:
standard`), an empty ledger and a copy of this repository's canonical `intent-format`
intent.

```text
$ node --version
v26.13.0
$ npx openintend --version
0.1.0
$ npx openintend new smoke-change --capability intent-format --capability brand-new
openintend/changes/smoke-change/change.yaml
openintend/changes/smoke-change/intents/intent-format/delta.md
openintend/changes/smoke-change/intents/brand-new/intent.md
openintend/changes/smoke-change/design.md
openintend/changes/smoke-change/tasks.md
openintend/changes/smoke-change/progress.md
exit 0
$ npx openintend status smoke-change
smoke-change (risk standard)
  intent: closed (no approval)
  design: closed (no approval)
  tasks: closed (no approval)
  fidelity: closed (no approval)
  archive: closed (no approval)
Review: none
Report: none
Tasks done: 0
Next (implementer): openintend validate
exit 0
$ npx openintend instructions delta | head -12
A delta names only what a change alters in a capability that already has a canonical intent. It lives at openintend/changes/<id>/intents/<capability>/delta.md, instead of an intent.md, and is applied to the canonical intent when the change is archived.

A good one contains:
- A title "# Delta: <capability>".
- One section per operation that is needed, holding the items it applies to.
- For an added or modified criterion, the whole criterion as it should read, with all its scenarios.
- For a removed item, the reason it is removed.

Rules:
- Operations: ADDED Criteria, MODIFIED Criteria, REMOVED Criteria, ADDED Constraints, MODIFIED Constraints, REMOVED Constraints, and REPLACED <element> for Intent, Domain Context, Validation or Ethical Considerations. Any other operation heading is delta-unknown-operation; REPLACED of another element is delta-replace-not-allowed.
- ADDED needs a name the canonical intent does not have (delta-item-exists); MODIFIED and REMOVED need one it has (delta-item-missing). Names match case-insensitively.
- A removal must give its reason (delta-removal-without-reason).
exit 0
$ npx openintend show smoke-change
brand-new
intent-format
  openintend/changes/smoke-change/intents/intent-format/delta.md error delta-empty The delta has no operations, such as "## ADDED Criteria".
  Criterion: Six elements recognised
    Scenario: Windows line endings and lower-case heading
  Criterion: Itemised criteria and constraints
    Scenario: A criterion with two scenarios
  Criterion: Code blocks ignored
    Scenario: An example inside a fence
  Criterion: Requirements scale with risk
    Scenario: Two elements at low risk
    Scenario: The same file at standard risk
  Criterion: Canonical capabilities keep their validation risk
    Scenario: A low-risk capability in a standard-default project
    Scenario: A capability without stored risk
    Scenario: Stored risk that is not a risk class
  Criterion: Stored risk never falls
    Scenario: A low-risk edit to a standard capability
  Criterion: Criteria are testable
    Scenario: A criterion without a scenario
  Criterion: Structural mistakes reported
    Scenario: A scenario with three hashes
    Scenario: An unfilled template
  Criterion: Machine-readable results
    Scenario: Run outside a project
    Scenario: Warnings only
  Criterion: Self-validation
    Scenario: The repository checks itself
  Constraint: Pure core
  Constraint: No Markdown library
  Constraint: Full files only
exit 0
$ npx openintend validate
openintend/changes/smoke-change/intents/brand-new/intent.md:3 error empty-element "## Intent" is required at risk "standard" and is empty.
openintend/changes/smoke-change/intents/brand-new/intent.md:10 error empty-element "## Domain Context" is required at risk "standard" and is empty.
openintend/changes/smoke-change/intents/brand-new/intent.md:17 error empty-element "## Success Criteria" is required at risk "standard" and is empty.
openintend/changes/smoke-change/intents/brand-new/intent.md:34 error empty-element "## Validation" is required at risk "standard" and is empty.
openintend/changes/smoke-change/intents/brand-new/intent.md:41 error empty-element "## Constraints" is required at risk "standard" and is empty.
openintend/changes/smoke-change/intents/intent-format/delta.md error delta-empty The delta has no operations, such as "## ADDED Criteria".
3 file(s), 6 error(s), 0 warning(s)
exit 1
# templates filled: delta.md <- tests/fixtures/delta-one-criterion.md (title set to intent-format), brand-new/intent.md <- tests/fixtures/complete.md
$ npx openintend validate
3 file(s), 0 error(s), 0 warning(s)
exit 0
$ npx openintend show smoke-change
brand-new
+ Criterion: First
+   Scenario: Happy path
+   Scenario: Failure
+ Criterion: Second
+   Scenario: Only one
+ Constraint: Node 20
+ Constraint: No network
intent-format
  Criterion: Six elements recognised
    Scenario: Windows line endings and lower-case heading
  Criterion: Itemised criteria and constraints
    Scenario: A criterion with two scenarios
  Criterion: Code blocks ignored
    Scenario: An example inside a fence
  Criterion: Requirements scale with risk
    Scenario: Two elements at low risk
    Scenario: The same file at standard risk
  Criterion: Canonical capabilities keep their validation risk
    Scenario: A low-risk capability in a standard-default project
    Scenario: A capability without stored risk
    Scenario: Stored risk that is not a risk class
  Criterion: Stored risk never falls
    Scenario: A low-risk edit to a standard capability
  Criterion: Criteria are testable
    Scenario: A criterion without a scenario
  Criterion: Structural mistakes reported
    Scenario: A scenario with three hashes
    Scenario: An unfilled template
  Criterion: Machine-readable results
    Scenario: Run outside a project
    Scenario: Warnings only
  Criterion: Self-validation
    Scenario: The repository checks itself
+ Criterion: Third
+   Scenario: Asked for the third thing
  Constraint: Pure core
  Constraint: No Markdown library
  Constraint: Full files only
exit 0
$ npx openintend status smoke-change | tail -1
Next (owner): openintend approve smoke-change
exit 0
```

Both `show` transcripts are complete. After filling, `Third` is marked `+` under
`intent-format`, the capability the delta was written for; `brand-new` holds the
`complete.md` fixture (First, Second and two constraints). The full delta template
printed by `instructions delta` has a fenced example of each operation.

Not verified: `approve` and `fidelity --review` in a real terminal (owner's steps).
