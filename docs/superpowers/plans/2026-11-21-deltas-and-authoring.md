# Deltas and Authoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a change describe item-level edits to an existing intent (`delta.md`), limit fidelity reports to what changed, refuse `accept` while a row is not met, and add the `new`, `status`, `instructions` and `show` commands.

**Architecture:** Three pure modules carry the new logic: `src/intent/delta.ts` (parse, check, apply), `src/change/merged.ts` (the one answer to "what will this capability's intent be?") and `src/status.ts` (next-step decision). `validate`, the digest, `approve`, `fidelity` and `archive` stop reading `intent.md` directly and ask `mergedIntents` instead. The four new commands follow the existing `run<Name>(opts): CommandResult` pattern and are registered in `src/cli.ts`.

**Tech Stack:** TypeScript 7 (NodeNext, strict), Node 26, vitest 5, commander 15, yaml 2. No new dependency.

**Spec:** `openintend/changes/deltas-and-authoring/` — `design.md`, `tasks.md` and the three files under `intents/`. They are approved; this plan adds the decisions they leave open. Task numbers here match `tasks.md`.

## State on 2026-11-21

Each task is a GitHub issue in Simplicitdk/OpenIntend, worked by Agent Orchestrator with pull requests against `main` (the `change/deltas-and-authoring` branch was merged into `main` and retired during the change).

| Task | Issue | State |
|---|---|---|
| 1 | #3 | **Merged** (PR #16); matches this plan's `endLine` definition |
| 2 | #4 | **Merged** (PR #17). Task 2 below records the interface as merged |
| 7 | #9 | **Merged** (PR #15); matches this plan |
| 3, 4, 5, 6 | #5, #6, #7, #8 | open |
| 8, 9, 10, 11, 12 | #10, #11, #12, #13, #14 | open |

## Global Constraints

- **Do not edit** `design.md`, `tasks.md`, `change.yaml` or anything under `intents/` in `openintend/changes/deltas-and-authoring/`. Any edit makes the owner's plan approval stale. If one of them looks wrong, stop and report.
- After every task: `npm test` passes, `npm run build` passes, and `node bin/openintend.js validate` exits `0` in the repository root.
- After every task: append `- <n>. <task title>` to `openintend/changes/deltas-and-authoring/progress.md` and include it in the task's commit.
- Every task is test-first: write the tests, see them fail, then implement.
- Existing complete-file projects behave exactly as before. In particular the step digests of a change that has only `intent.md` files must not change (Task 4 pins this).
- No new runtime dependency. Node 26 or later.
- Commands return a `CommandResult`; they never print or call `process.exit`. `UsageError` → exit `2`, `Refusal` → exit `1`.
- `status`, `instructions` and `show` write nothing. `new` only creates files inside a folder that did not exist.
- Names of criteria, scenarios and constraints match case-insensitively everywhere.
- Commit messages: `feat: <what>` for code, `docs: <what>` for Task 11, with the project's Co-Authored-By trailer.
- `approve` and `fidelity --review` are the owner's. No task runs them, scripts them, or calls `recordApproval`/`recordReview` outside `tests/`.

## Review Focus

Inputs the spec implies but does not list a test for. Each has its test in the task named.

1. **One item named in two operations of the same delta** (for example MODIFIED and REMOVED). Expected: an error, not a silent choice of one. → Task 3 (Task 2 merged without it).
2. **An item heading the delta cannot place** (`### Constraint:` under `## ADDED Criteria`, or an item before the first operation). Expected: reported, never dropped from the merge unnoticed. → Task 2 (covered as merged).
3. **A CRLF canonical file with an LF delta.** Expected: the merged file is CRLF throughout and untouched lines are byte-identical. → Task 3.
4. **Approvals recorded before this change.** Expected: this repository's own plan approval is still current after the digest learns about `delta.md`. → Task 4.
5. **`status` or `show` on a change whose delta has errors.** Expected: the errors are shown and the next step is to fix them; no exception. → Tasks 9 and 10.

## File Structure

| File | Responsibility |
|---|---|
| `src/intent/types.ts` (modify) | `endLine` on items and elements |
| `src/intent/parse.ts` (modify) | fill `endLine` |
| `src/intent/delta.ts` (create) | `parseDelta`, `checkDelta`, `applyDelta` — pure |
| `src/change/merged.ts` (create) | `mergedIntents`, `storedRisk` |
| `src/change/load.ts` (modify) | `capabilitiesUnder` finds `delta.md` too |
| `src/change/digest.ts` (modify) | intent digest covers `delta.md` |
| `src/commands/validate.ts` (modify) | discover and validate deltas; export `validateFiles` |
| `src/commands/approve.ts` (modify) | list `delta.md` |
| `src/fidelity/report.ts` (modify) | `changedRows`, `sameText` |
| `src/commands/fidelity.ts` (modify) | rows from `changedRows`; `accept` re-asked |
| `src/fidelity/review.ts` (modify) | refuse `accept` with rows not met |
| `src/archive/preflight.ts` (modify) | merged intents |
| `src/templates.ts` (create) | templates and instructions text |
| `src/commands/new.ts`, `status.ts`, `instructions.ts`, `show.ts` (create) | the four commands |
| `src/status.ts` (create) | `nextStep` — pure |
| `src/outline.ts` (create) | `outline`, `changeOutline` — pure |
| `src/cli.ts` (modify) | register the four commands |

Tests mirror `src/` under `tests/`: `tests/intent/delta.test.ts`, `tests/change/merged.test.ts`, `tests/commands/new.test.ts`, `tests/status.test.ts`, `tests/commands/status.test.ts`, `tests/commands/instructions.test.ts`, `tests/outline.test.ts`, `tests/commands/show.test.ts`. Use the helpers in `tests/helpers/` (`project`, `changeFiles`, `write`, `snapshot`, `cli`, `approveAs`, `fillReport`, `reviewAs`, `makeReady`).

---

### Task 1: End lines in the parser

**Files:**
- Modify: `src/intent/types.ts`, `src/intent/parse.ts`
- Test: `tests/intent/parse.test.ts`

**Interfaces:**
- Produces: `endLine: number` on `Scenario`, `Criterion`, `Constraint`, and on each entry of `IntentDoc.elements` (`{ body, line, endLine }`).

**Decisions:**
- `endLine` is the **last non-blank line** that belongs to the thing, 1-based; if it has no body, `endLine === line`. Blank lines between items belong to nobody, so replacing `[line, endLine]` keeps the spacing.
- A criterion's range includes its scenarios. A scenario ends before the next `#### Scenario:` or any heading of level ≤ 3. A criterion or constraint ends before the next heading of level ≤ 3. An element ends before the next heading of level ≤ 2.
- Lines inside a fenced block are never headings and count as body (non-blank ones extend `endLine`).
- For a duplicated element, `endLine` is that of the first occurrence.

- [ ] **Step 1: Write the failing tests** in `tests/intent/parse.test.ts`:

```ts
const DOC = [
  '# T',                      // 1
  '## Success Criteria',      // 2
  '### Criterion: First',     // 3
  'It SHALL a.',              // 4
  '#### Scenario: S1',        // 5
  'WHEN a THEN b',            // 6
  '',                         // 7
  '### Criterion: Middle',    // 8
  'It SHALL b.',              // 9
  '',                         // 10
  '### Criterion: Last',      // 11
  'It SHALL c.',              // 12
  '```',                      // 13
  '## Not a heading',         // 14
  '```',                      // 15
  '',                         // 16
  '## Constraints',           // 17
  '### Constraint: Only',     // 18
  'x',                        // 19
].join('\n');

test('endLine covers first, middle and last items and their element', () => {
  const doc = parseIntent(DOC);
  expect(doc.criteria.map((c) => [c.line, c.endLine])).toEqual([[3, 6], [8, 9], [11, 15]]);
  expect(doc.criteria[0].scenarios[0]).toMatchObject({ line: 5, endLine: 6 });
  expect(doc.elements['Success Criteria']).toMatchObject({ line: 2, endLine: 15 });
  expect(doc.constraints[0]).toMatchObject({ line: 18, endLine: 19 });
  expect(doc.elements.Constraints).toMatchObject({ line: 17, endLine: 19 });
});
test('endLine is the same with CRLF, and with a trailing newline', () => {
  for (const text of [DOC.replace(/\n/g, '\r\n'), `${DOC}\n`, `${DOC}\n\n`]) {
    expect(parseIntent(text).constraints[0].endLine).toBe(19);
  }
});
test('an item with no body ends on its own heading', () => {
  expect(parseIntent('# T\n## Constraints\n### Constraint: A\n\n### Constraint: B\nx\n').constraints[0])
    .toMatchObject({ line: 3, endLine: 3 });
});
```

- [ ] **Step 2:** `npx vitest run tests/intent/parse.test.ts` — expected: the three new tests fail (`endLine` undefined).
- [ ] **Step 3:** Add `endLine` to the types and fill it in `parseIntent`. Track the open scenario, item and element; on each non-blank line that belongs to them set their `endLine` to that line.
- [ ] **Step 4:** `npm test` — expected: all pass.
- [ ] **Step 5:** Append to `progress.md`; commit `feat: end lines for intent items and elements`.

---

### Task 2: Parse and check deltas — merged (PR #17)

Done. Later tasks use the interface as it was merged in `src/intent/delta.ts`:

```ts
export type ItemAction = 'ADDED' | 'MODIFIED' | 'REMOVED';
export type ItemTarget = 'Criteria' | 'Constraints';
export interface DeltaScenario { name: string; body: string; line: number; endLine: number }
export interface DeltaItem {
  name: string;
  body: string;               // for a removal, the reason; for a criterion, the text before its first scenario
  scenarios: DeltaScenario[]; // always empty for constraints
  line: number; endLine: number;   // in the delta file
  text: string;               // the item's lines [line, endLine] joined with '\n': what gets inserted
}
export interface ItemOperation { kind: 'items'; action: ItemAction; target: ItemTarget; items: DeltaItem[]; line: number; endLine: number }
export interface ReplaceOperation { kind: 'replace'; action: 'REPLACED'; target: ElementName; body: string; line: number; endLine: number }
export type DeltaOperation = ItemOperation | ReplaceOperation;
export interface Delta { title: string | null; capability: string | null; operations: DeltaOperation[]; otherHeadings: Heading[] }

export function parseDelta(markdown: string): Delta;
export function checkDelta(delta: Delta, canonical: IntentDoc | null): Issue[];
/** `intent-and-delta` (no line) when a capability folder's file names include both. */
export function capabilityFileIssues(fileNames: readonly string[]): Issue[];
```

As merged: an empty operation section reports `delta-empty`; an item heading no operation holds reports `mislevelled-heading`; with `canonical === null` the result has `delta-for-new-capability` (no line) plus any structural issues.

**Not covered by the merge (Review Focus 1):** one item named in two operations of the same delta is not reported. Task 3 adds that check, since it owns `src/intent/delta.ts` next.

---

### Task 3: Apply deltas

**Files:**
- Modify: `src/intent/delta.ts`
- Test: `tests/intent/delta-apply.test.ts` (new), `tests/intent/delta.test.ts` (one test for the `duplicate-item` check)

**Interfaces:**
- Consumes: `Delta` as merged (Task 2), `parseIntent` with `endLine` (Task 1, PR #16).
- Produces: `export function applyDelta(canonicalText: string, delta: Delta): string;`

**Decisions:**
- Work on the canonical file's lines **with their line endings kept** (split after each `\n`). Parse the canonical text once for ranges. Compute every edit against the original line numbers, then apply the edits from the bottom of the file upwards; this gives the result the design's order describes without renumbering.
- MODIFIED: replace lines `[line, endLine]` of the matched item with the delta item's `text`.
- REMOVED: delete lines `[line, endLine]` and the blank lines directly after them.
- ADDED: insert a blank line and the item's `text` after the `endLine` of the last existing item of that element; if the element has no items, after the element's `endLine`. Several additions keep delta order, one blank line between them.
- REPLACED: replace lines `[line + 1, endLine]` of the element with the operation's `body` (heading kept).
- An ADDED or REPLACED target element the canonical file lacks is appended at the end of the file: blank line, `## Success Criteria` / `## Constraints` / `## <Element>`, then the content.
- Inserted lines use the canonical file's line ending: `\r\n` if the canonical text contains `\r\n`, else `\n`. The result ends with a newline if the canonical text did, or if anything was appended at the end.
- An operation that does not fit (item missing or already present, disallowed REPLACED) is skipped. `applyDelta` never throws; `checkDelta` is what reports.
- **Addition to `checkDelta` (Review Focus 1):** a name that appears twice among one target's ADDED + MODIFIED + REMOVED items is an error `duplicate-item` at the second item's line, message naming the item in double quotes. *(My call, not in the design.)*

- [ ] **Step 1: Write the failing tests.** Use a canonical fixture with three criteria (each with a scenario), two constraints, and Intent, Domain Context, Validation, Ethical Considerations. A helper `untouched(before, after, ranges)` asserts every canonical line outside the given 1-based ranges appears in `after`, in order, byte-identical. Tests:
  - add a criterion → `parseIntent(result).criteria.map(c => c.name)` is `[..., 'New']`; `untouched` with no ranges
  - modify the second criterion → its body and scenarios are the delta's; first and third byte-identical
  - remove a criterion → names lack it; no run of two blank lines is introduced (`/\n\n\n/` does not match if it did not before)
  - add, modify, remove a constraint → same assertions on `constraints`
  - replace each of the four prose elements → `parseIntent(result).elements[name].body` equals the new text; the heading line is unchanged
  - several operations in one delta: canonical with criteria `Kept`, `Old` and constraints `Old rule`, `Stays`; the delta adds criterion `New`, modifies `old` (lower case), removes constraint `Old rule` and replaces Validation with `new validation` → criteria `['Kept', 'old', 'New']`, constraints `['Stays']`, Validation `new validation`
  - addition to an element the canonical lacks (canonical without `## Constraints`, delta `## ADDED Constraints`) → result ends with the new element and `parseIntent(result).constraints` has the item
  - canonical without a trailing newline, one addition → result ends with `\n`, parses to the expected names
  - **Review Focus 3:** canonical converted to CRLF, LF delta that modifies one criterion → `result.includes('\n') && !/[^\r]\n/.test(result)`; `untouched` holds
  - the repository's own `openintend/intents/governed-workflow/intent.md` with a one-criterion ADDED delta → `validateIntent(parseIntent(result), 'high')` has no errors and every original line is byte-identical and in order
  - a delta that does not fit (MODIFIED `Nope`) → result `===` canonical text
  - in `delta.test.ts`: MODIFIED `Old` and REMOVED `Old` criteria in one delta → `checkDelta` reports `duplicate-item` at the second

- [ ] **Step 2:** Run the file — expected: `applyDelta` is not exported.
- [ ] **Step 3:** Implement `applyDelta` and the `duplicate-item` check.
- [ ] **Step 4:** `npm test`.
- [ ] **Step 5:** Progress; commit `feat: apply deltas to a canonical intent`.

---

### Task 4: Merged intents in validate and digest

**Files:**
- Create: `src/change/merged.ts`
- Modify: `src/change/load.ts`, `src/change/digest.ts`, `src/commands/validate.ts`, `src/commands/approve.ts`, `src/archive/preflight.ts` (only to move `storedRisk` out)
- Test: `tests/change/merged.test.ts`, `tests/commands/validate.test.ts`, `tests/change/approvals.test.ts`, `tests/commands/approve.test.ts`

**Interfaces:**
- Consumes: `parseDelta`, `checkDelta`, `capabilityFileIssues`, `applyDelta`.
- Produces:

```ts
// src/change/merged.ts
export interface MergedIntent {
  capability: string;
  source: 'intent' | 'delta';
  file: string;       // project-relative, '/'-separated: openintend/changes/<id>/intents/<cap>/delta.md
  text: string;       // complete file, or canonical with the delta applied ('' when there is no canonical)
  canonical: string | null;   // canonical intent text as it is now
  issues: Issue[];    // delta issues; [] for complete files
  exists: boolean;    // canonical !== null
}
export function mergedIntents(change: Change): MergedIntent[];   // sorted by capability
/** The risk a capability will be stored with: never lower than it has now. Moved from preflight.ts. */
export function storedRisk(change: Change, capability: string, exists: boolean): Risk;

// src/commands/validate.ts
export interface FileReport { path: string; risk: Risk; issues: Issue[] }
export function validateFiles(root: string, files: string[], risk?: Risk):
  { reports: FileReport[]; errors: number; warnings: number };
```

**Decisions:**
- `capabilitiesUnder` returns a capability that has `intent.md` **or** `delta.md` (once each).
- A folder with both files: `source: 'intent'`, `text` is `intent.md`, `file` is the `delta.md` path, and `issues` is what `capabilityFileIssues(['intent.md', 'delta.md'])` returns (`intent-and-delta`, no line).
- **Digest compatibility:** in `readDigestInputs`, an `intent.md` keeps its entry `{ path: <capability>, content }` exactly as now. A `delta.md` adds `{ path: '<capability>/delta.md', content }`. `base` covers every capability found by either file.
- `validate` discovery: `delta.md` is looked for under `openintend/changes/<id>/intents/` only, never under `openintend/intents/`. An explicit `validate <path>` to a `delta.md` or a folder works the same way.
- For a `delta.md` report: `path` is the delta file; `risk` is `--risk` if given, else `storedRisk`; `issues` are the delta issues with their delta-file lines. **Only when the delta has no errors**, the merged text is also validated at that risk and its issues are added **without a line number**, each message ending ` (in the merged intent)`.
- `approve`'s "This approval covers" list names each capability's actual file (`intent.md` or `delta.md`).
- `runValidate` is rewritten on top of `validateFiles`; its output for complete-file projects is unchanged.

- [ ] **Step 1: Pin the digest (Review Focus 4).** Before changing any code, add to `tests/change/approvals.test.ts`:

```ts
// Skips itself once the change is archived, so nobody has to delete it.
const OWN = join(REPO, 'openintend/changes/deltas-and-authoring');   // REPO from tests/helpers/build.js
test.skipIf(!existsSync(OWN))("this repository's approved plan is still current", () => {
  const change = loadChange(REPO, 'deltas-and-authoring');
  const digests = changeDigests(change);
  for (const step of ['intent', 'design', 'tasks'] as const) {
    expect(gateStatus(change, digests, step)).toMatchObject({ ok: true });
  }
});
```

  Run it — expected: PASS now. It must still pass at the end of this task.

- [ ] **Step 2: Write the failing tests.**
  - `merged.test.ts`: complete file → `source 'intent'`, `issues []`, `text` equals the file; delta over a canonical → `text` equals `applyDelta(...)`, `exists true`; delta with no canonical → `delta-for-new-capability`, `exists false`; both files → `intent-and-delta`; one change with a delta for `a` and a complete file for `b` → two entries sorted.
  - `validate.test.ts` (temporary projects; canonical `cap` = `STANDARD_OK`, `capability.yaml` `risk: standard`):
    - a change with only `intents/cap/delta.md` is found: `files` has one entry whose `path` ends `/delta.md`
    - MODIFIED `Nope` (item heading on line 3 of the delta) → exit `1`, human output has `openintend/changes/x/intents/cap/delta.md:3 error delta-item-missing` and names `"Nope"`
    - canonical `capability.yaml` `risk: high`, change `risk: low` → the report's `risk` is `high` and `missing-element` for Ethical Considerations is reported
    - delta removing constraint `A` (the only one) → an error for the merged intent with no line, message ends `(in the merged intent)`
    - `intent.md` and `delta.md` together → `intent-and-delta`
    - delta for capability `ghost` → `delta-for-new-capability`
    - a canonical `openintend/intents/cap/delta.md` is ignored
    - the existing tests in this file pass unmodified
  - `approvals.test.ts`: approve `intent`, then edit `delta.md` → `gateStatus(...intent)` is `{ ok: false, reason: 'stale' }`.
  - `approve.test.ts`: the terminal output of a plan approval contains `intents/cap/delta.md`.

- [ ] **Step 3:** Run the four files — expected: new tests fail, Step 1's test passes.
- [ ] **Step 4:** Implement in this order: `capabilitiesUnder`; `merged.ts` (move `storedRisk`, re-import it in `preflight.ts`); `digest.ts`; `validateFiles` and `runValidate`; `approve.ts`.
- [ ] **Step 5:** `npm test` — expected: all pass, including Step 1's test and `tests/self.test.ts`.
- [ ] **Step 6:** Progress; commit `feat: merged intents in validate, digest and approve`.

---

### Task 5: Reports limited to changed items

**Files:**
- Modify: `src/fidelity/report.ts`, `src/commands/fidelity.ts`
- Test: `tests/fidelity/report.test.ts`, `tests/fidelity/review.test.ts`

**Interfaces:**
- Consumes: `mergedIntents`.
- Produces:

```ts
/** Equal after dropping trailing whitespace on each line and all blank lines. */
export function sameText(a: string, b: string): boolean;
export function changedRows(capability: string, canonical: IntentDoc | null, merged: IntentDoc): Row[];
```

  (The design's signature has no `capability`; `Row` needs it, so it is passed in.)

**Decisions:**
- `canonical === null` → `rowsFromIntents([{ capability, doc: merged }])`, unchanged behaviour.
- Otherwise, in merged-document order, matching names case-insensitively:
  - criterion new, or its statement (`body`) differs → the criterion row and **all** its scenario rows;
  - statement same but the set of scenario names differs → the criterion row and rows for new or changed scenarios only;
  - statement and names same → no criterion row; a row for each scenario whose body differs;
  - constraint new or body differs → a row;
  - `Ethical Considerations` body differs and is non-empty in merged → the ethical row.
- Removed items produce no row. Reordering produces no row.
- `prepare` in `fidelity.ts` builds rows from `mergedIntents(change)`. If any merged intent has an error-level issue it refuses (exit `1`): `"<id>" has delta errors: run "openintend validate"`.
- *(My call: the split between "statement differs → all scenarios" and "only the scenario set differs → new/changed scenarios" reads the design's "a modified criterion" as "a criterion whose statement changed".)*

- [ ] **Step 1: Write the failing tests** (`report.test.ts`, docs built with `parseIntent`):
  - `changedRows('cap', null, doc)` equals `rowsFromIntents([{ capability: 'cap', doc }])`
  - identical docs → `[]`; differing only in trailing spaces and blank lines → `[]`
  - ten criteria, the third's statement changed → rows are exactly that criterion and its scenarios
  - one scenario body changed, statement same → exactly one `scenario` row, item `C › S`
  - a scenario added to an unchanged criterion → the criterion row and the new scenario row
  - one constraint changed → one `constraint` row; one constraint added → one row
  - ethical text changed → one `ethical` row; removed criterion only → `[]`
  - `sameText('a  \n\nb', 'a\nb')` is `true`
- [ ] **Step 2: Command tests** (`review.test.ts` or a new block there):
  - a change with a delta that modifies one of the canonical criteria → `fidelity.md` has rows for that criterion and its scenarios only
  - a complete file differing from canonical in one constraint → one row
  - a change for a new capability → every row, as before
  - a delta that only removes a constraint → the report has no rows, `- Completeness: 100`, `- Correctness: N/A (no scenarios)`; after `approveAs` the plan, set the implementation line, `reviewAs(root, id)` records a review with `correctness: null`, `overall: null`; `approveAs(['archive'])` then `runArchive` exits `0`
  - evidence entered for a row survives a second `runFidelity`
  - a delta with an error → `runFidelity` exits `1`, message contains `validate`, no `fidelity.md` written
- [ ] **Step 3:** Run — expected: fail. **Step 4:** Implement. **Step 5:** `npm test`.
- [ ] **Step 6:** Progress; commit `feat: fidelity reports limited to changed items`.

---

### Task 6: Archive with deltas

**Files:**
- Modify: `src/archive/preflight.ts` (`publish.ts` needs no change: it writes `plan.capabilities[].intent`)
- Test: `tests/archive/archive.test.ts`, `tests/walkthrough.test.ts` (unchanged, must pass)

**Interfaces:**
- Consumes: `mergedIntents`, `storedRisk`.
- Produces: `ArchivePlan.capabilities[].intent` is the merged text.

**Decisions:**
- `preflight` iterates `mergedIntents(change)`. "No intent files" is refused when it returns `[]`.
- For each error-level issue in `issues`: refusal `<capability>: <code>: <message>`. A capability with such an issue is not validated further.
- Otherwise `validateIntent(parseIntent(text), storedRisk(...))` errors are refused as now.

- [ ] **Step 1: Write the failing tests** (`archive.test.ts`; canonical `cap` = `STANDARD_OK` with `capability.yaml`):
  - delta adding criterion `New` with a scenario, `makeReady`, `runArchive` → exit `0`; canonical `intent.md` equals `applyDelta(STANDARD_OK, delta)`; it starts with the text of `STANDARD_OK` up to the insertion point byte-for-byte; `parseIntent(...).criteria` names are `['C', 'New']`
  - a delta that modifies criterion `C`, taken through `makeReady`; then the canonical `intent.md` is rewritten with `C` renamed, so the delta no longer fits → `runArchive` exits `1`, stderr names `delta-item-missing`, `snapshot(root)` is identical before and after (`fidelity` refuses a delta with errors, so the error has to appear after the report exists)
  - after `makeReady`, edit the canonical `intent.md` → exit `1`, refusal contains `the canonical base changed`
  - canonical `risk: high`, change `risk: standard`, delta → archived `capability.yaml` is `risk: high`
  - one change with a delta for `a` and a complete `intent.md` for new capability `b` → both canonical files written, one ledger event
  - the archived change folder still holds `delta.md` (history keeps the delta, not the merge)
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test` (walkthrough included).
- [ ] **Step 5:** Progress; commit `feat: archive publishes merged intents`.

---

### Task 7: `accept` needs every row met — merged (PR #15)

PR #15 implements this with the constant `ACCEPT_NEEDS_MET` in `src/fidelity/review.ts`; its wording replaces the messages below.

**Files:**
- Modify: `src/fidelity/review.ts`, `src/commands/fidelity.ts`
- Test: `tests/fidelity/review.test.ts`, `tests/archive/archive.test.ts` (update)

**Decisions:**
- In `recordReview`, after the `not addressed` check: `accept` with any row whose status is not `met` throws `Refusal('No review recorded: "accept" needs every row met; use "accept-deviation" with a reason')`.
- In the interactive review, the decision parser returns `{ invalid: 'Not every row is met: use accept-deviation (with a reason), correct or reopen.' }` for `accept` in that state, so `askValid` asks again and counts the attempt.

- [ ] **Step 1: Write the failing tests:**
  - `recordReview` with one `unmet` row and `accept` → throws `Refusal` matching `/accept-deviation/`; `change.yaml` has no review; same for a `partial` row
  - same report, `accept-deviation` with a reason → recorded, `decision: 'accept-deviation'`
  - interactive (`fakeTerminal`): answers `…, 'accept', 'accept-deviation', 'known gap', name` → exit `0`, recorded decision `accept-deviation`, output contains `Not every row is met`
  - interactive: `accept` three times → exit `1`, `No review recorded`, `change.yaml` unchanged
- [ ] **Step 2:** Run — expected: the new tests fail.
- [ ] **Step 3:** Implement both changes.
- [ ] **Step 4:** `npm test`. Fix the existing tests that accepted with a row not met — `tests/archive/archive.test.ts:174` and `tests/fidelity/review.test.ts:214` are the known ones — by deciding `accept-deviation` with a reason where the test's point allows, and adjusting the asserted ledger `decision` accordingly.
- [ ] **Step 5:** Progress; commit `feat: accept is refused while a row is not met`.

---

### Task 8: `new`

**Files:**
- Create: `src/templates.ts`, `src/commands/new.ts`
- Modify: `src/cli.ts`
- Test: `tests/commands/new.test.ts`, `tests/fixtures/` (filled templates)

**Interfaces:**
- Produces:

```ts
// src/templates.ts
export function changeYaml(o: { id: string; risk: Risk; implementer: string; created: string }): string;
export function intentTemplate(capability: string): string;
export function deltaTemplate(capability: string): string;
export function designTemplate(id: string): string;
export function tasksTemplate(id: string): string;
export function progressTemplate(id: string): string;

// src/commands/new.ts
export interface NewOptions { cwd: string; id: string; risk?: string; implementer?: string; capabilities?: string[]; now?: Date }
export function runNew(opts: NewOptions): CommandResult;
```

**Decisions:**
- CLI: `new <id>` with `--risk <class>`, `--implementer <who>`, repeatable `--capability <path>`.
- ID rule is `loadChange`'s: `/^[A-Za-z0-9][A-Za-z0-9._-]*$/` and not `archive`. Export it from `src/change/load.ts` as `isChangeId(id): boolean` and use it in both places.
- A capability path is one or more `/`-separated segments, each passing the same rule. Anything else (`../x`, `/abs`, `a//b`, trailing `/`) is a usage error. Duplicates are created once. `billing/invoices` creates nested folders.
- Usage errors, exit `2`, nothing written: invalid ID, invalid `--risk`, `--implementer` that is not `human` or `agent:<name>` (`isPerformer` from `preflight.ts`, exported), invalid capability path.
- Refusals, exit `1`, nothing written: `openintend/changes/<id>` exists (`"<id>" is already an open change`); the ledger has the ID (`"<id>" was used by an archived change`); a folder `openintend/changes/archive/YYYY-MM-DD-<id>` exists (same message).
- `change.yaml`: `id`, `risk`, `implementer`, `created` (date from `now`), `approvals: []`. No `performers` key; no person's name anywhere.
- A capability gets `delta.md` when `openintend/intents/<capability>/intent.md` exists, else `intent.md`.
- `intentTemplate`: `# <capability>` then the six `## ` element headings, each followed only by an HTML comment of guidance. The Success Criteria and Constraints comments show the item heading shapes.
- `deltaTemplate`: `# Delta: <capability>` then **one HTML comment** containing an example of every operation (ADDED / MODIFIED / REMOVED for Criteria and Constraints, and REPLACED). No live `## ` heading, so it fails as `delta-empty`.
- `progressTemplate`: `# Progress: <id>\n\nTasks done (see tasks.md):\n\n`.
- stdout on success: the created paths, one per line, project-relative.

- [ ] **Step 1: Write the failing tests:**
  - new capability `reports` → `intents/reports/intent.md` exists and `parseIntent` of it has all six elements; `change.yaml`, `design.md`, `tasks.md`, `progress.md` exist; `loadChange` reads it with `approvals: []`
  - existing canonical `reports` → `intents/reports/delta.md` exists, contains `ADDED Criteria`, `MODIFIED Criteria`, `REMOVED Criteria`, `ADDED Constraints`, `MODIFIED Constraints`, `REMOVED Constraints`, `REPLACED`; no `intent.md`
  - `--risk high --implementer agent:claude` → `loadChange` gives `risk: 'high'`, `implementer: 'agent:claude'`; defaults are the project default risk and `human`
  - open ID, ledger ID, archive-folder-only ID → exit `1`, `snapshot(root)` identical before and after
  - IDs `'a b'`, `'.hidden'`, `'archive'`; `--risk extreme`; `--implementer Jasper`; `--capability ../x`, `/abs`, `a//b` → exit `2`, snapshot identical
  - `--capability a --capability a` → one folder, exit `0`; `--capability billing/invoices` → nested file exists
  - straight after `new x --capability reports`: `runValidate` exits `1` with `empty-element`; with an existing capability: `delta-empty`
  - overwrite the templates with `tests/fixtures/complete.md` (and a one-criterion delta fixture) → `runValidate` exits `0`
  - built binary: `cli(root, ['new', 'x', '--capability', 'reports'])` exits `0`; outside a project exits `2`
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement and register in `src/cli.ts`. **Step 4:** `npm test`.
- [ ] **Step 5:** Progress; commit `feat: new command and templates`.

---

### Task 9: `status`

**Files:**
- Create: `src/status.ts`, `src/commands/status.ts`
- Modify: `src/cli.ts`
- Test: `tests/status.test.ts`, `tests/commands/status.test.ts`

**Interfaces:**
- Consumes: `gateStatus`, `changeDigests`, `latestReview`, `validateFiles`, `parseReport`, `scoreRows`, ledger readers.
- Produces:

```ts
// src/status.ts
export type Who = 'implementer' | 'owner';
export interface Next { command: string; who: Who; then?: { command: string; who: Who }; note?: string }
export interface StatusInput {
  id: string;
  validationErrors: number;
  gates: Record<Step, GateStatus>;
  review: ReviewRecord | undefined;                         // latest
  report: { implementation: string; rows: number; notAddressed: number;
            completeness: number; correctness: number | null } | null;
}
export function nextStep(input: StatusInput): Next;

// src/commands/status.ts
export function runStatus(opts: { cwd: string; change?: string; json?: boolean }): CommandResult;
```

**Decisions — `nextStep`, first rule that applies** (`<id>` substituted):

| # | Condition | `command` | `who` | `then` |
|---|---|---|---|---|
| 1 | `validationErrors > 0` | `openintend validate` | implementer | — |
| 2 | `review?.decision === 'reopen'` and a plan gate has reason `superseded by reopen` | `revise the intent` | implementer | `openintend approve <id>`, owner; `note` is the review's reason |
| 3 | any of intent, design, tasks not ok | `openintend approve <id>` | owner | — |
| 4 | `report === null` or `notAddressed > 0` | `openintend fidelity <id>` | implementer | — (`note`: `implement the tasks, then fill the report`) |
| 5 | `review?.decision === 'correct'` and `review.implementation === report.implementation` | `correct the implementation and update the reference in fidelity.md` | implementer | — (`note`: the reason) |
| 6 | no review, or the latest review is not an acceptance | `openintend fidelity <id> --review` | owner | — |
| 7 | fidelity gate not ok | `openintend approve <id> fidelity` | owner | — |
| 8 | archive gate not ok | `openintend approve <id>` | owner | — |
| 9 | otherwise | `openintend archive <id>` | implementer | — |

- Any `command` containing `approve` or `--review` has `who: 'owner'`; the tests assert this over every rule.
- `validationErrors` comes from `validateFiles` over the files under the change's `intents/` (Review Focus 5: delta errors land in rule 1).
- Progress: the lines of `progress.md` that start with `- `, with the marker removed.
- `--json`, keys in this order: `change`, `risk`, `gates` (`{ intent: { open, reason? }, … }` in step order), `review` (`{ n, decision, reason?, by, at, overall }` or `null`), `report` (the `StatusInput.report` object or `null`), `progress` (string array), `next` (`{ command, who, then?, note? }`).
- Human output: one line `<id> (risk <risk>)`, one line per gate (`  intent: open` / `  design: closed (stale)`), the review line, the scores line, `Tasks done: <n>`, then `Next (<who>): <command>` and, when present, `Then (<who>): <command>` and the note.
- No change argument: one line per open change, sorted by ID: `<id>  <risk>  <who>: <command>`; `No open changes.` when there are none. `--json`: `{ changes: [{ change, risk, next }] }`.
- An ID that is not open but is in the ledger: stdout `<id>: archived on <date>`, exit `0` (`--json`: `{ change, archived: true, date }`). Unknown ID: exit `2`.

- [ ] **Step 1: Write the failing unit tests** (`tests/status.test.ts`): one per table row, building a `StatusInput` by hand and asserting `command` and `who` exactly as in the table (and `then` for row 2); row 5 with a changed implementation falls through to row 6; a loop over all nine results asserting the owner rule above.
- [ ] **Step 2: Write the failing command tests** (temporary projects, helpers to move the change along):
  - no approvals → `next` is `{ command: 'openintend approve x', who: 'owner' }`
  - plan approved, no report → implementer, `openintend fidelity x`
  - `makeReady(root, 'x', 'fidelity')` → owner, `openintend approve x`; after `approveAs(['archive'])` → implementer, `openintend archive x`
  - `reviewAs(root, 'x', 'reopen', 'wrong goal')` → human output contains `wrong goal`, `revise the intent`, and `Then (owner): openintend approve x`
  - an intent with a validation error, and a delta with `delta-item-missing` → rule 1, exit `0`, no exception
  - list form with zero, one and two open changes (sorted)
  - archived ID → `archived on`, exit `0`; unknown ID → exit `2`; outside a project → exit `2`
  - `--json` parses and `Object.keys(out)` equals `['change','risk','gates','review','report','progress','next']`; `out.next.command` and `out.next.who` are strings
  - `snapshot(root)` identical before and after every call
  - built binary: `cli(root, ['status', 'x', '--json'])`
- [ ] **Step 3:** Run — expected: fail. **Step 4:** Implement, register. **Step 5:** `npm test`.
- [ ] **Step 6:** Progress; commit `feat: status command`.

---

### Task 10: `instructions` and `show`

**Files:**
- Modify: `src/templates.ts`, `src/cli.ts`
- Create: `src/outline.ts`, `src/commands/instructions.ts`, `src/commands/show.ts`
- Test: `tests/commands/instructions.test.ts`, `tests/outline.test.ts`, `tests/commands/show.test.ts`

**Interfaces:**
- Produces:

```ts
// src/templates.ts
export const ARTEFACTS = ['intent', 'delta', 'design', 'tasks', 'fidelity'] as const;
export type Artefact = (typeof ARTEFACTS)[number];
export interface Instructions { artefact: Artefact; purpose: string; contains: string[]; rules: string[]; template: string }
export function instructionsFor(artefact: Artefact): Instructions;

// src/outline.ts
export type Marker = '+' | '~' | '-' | '';
export interface OutlineItem { marker: Marker; kind: 'criterion' | 'constraint'; name: string;
                               scenarios: Array<{ marker: Marker; name: string }> }
export function outline(doc: IntentDoc): OutlineItem[];                                 // all markers ''
export function changeOutline(canonical: IntentDoc | null, merged: IntentDoc): OutlineItem[];
```

**Decisions:**
- `instructionsFor(a).template` is the same function `new` uses (`intentTemplate('<capability>')`, `deltaTemplate('<capability>')`, `designTemplate('<id>')`, `tasksTemplate('<id>')`); for `fidelity` it is `renderReport(newReport('<id>', []))`. The `delta` rules name every operation and every `delta-*` issue code.
- `instructions <artefact>`: human output is `purpose`, then `A good one contains:` bullets, `Rules:` bullets, `Template:` and the template. `--json` prints the `Instructions` object in the key order above. Unknown artefact: exit `2`, message lists `ARTEFACTS`. Outside a project: exit `2`.
- `changeOutline` markers use `sameText` from `src/fidelity/report.ts` (Task 5). If Task 5 is not merged yet, add `sameText` to `report.ts` exactly as Task 5 defines it and nothing else from that task. Same matching as `changedRows`: `+` not in canonical; `~` criterion whose statement or any scenario differs, constraint whose body differs, scenario whose body differs; `-` in canonical but not merged, listed after the merged items of its kind (removed scenarios after the criterion's merged scenarios). `canonical === null` → every item `+`.
- A scenario is listed under the criterion it sits in. Scenarios the parser could not place (in `otherHeadings`) are not listed.
- `show <name>`: an open change of that name wins over a capability; when both exist the first line is `"<name>" is both a change and a capability; showing the change.` Neither → exit `2`.
- Human format, one capability block after another, marker in column 1:

```
reports
+ Criterion: Totals are rounded
+   Scenario: Half up
  Criterion: Totals are shown
    Scenario: One month
- Constraint: Old rule
```

  For a capability (no change) the marker column is blank.
- `--json`: `{ kind: 'capability' | 'change', name, capabilities: [{ capability, source?, issues?, items: OutlineItem[] }] }`. For a change, `source` and `issues` come from `mergedIntents`; a delta with errors is shown with its issues listed under the capability name and the canonical outline unmarked (Review Focus 5).

- [ ] **Step 1: Write the failing tests:**
  - every artefact: `runInstructions` exits `0` and stdout contains `instructionsFor(a).template`; `intent`'s template equals `intentTemplate('<capability>')`
  - `delta`: output contains each of `ADDED Criteria`, `MODIFIED Criteria`, `REMOVED Criteria`, `ADDED Constraints`, `MODIFIED Constraints`, `REMOVED Constraints`, `REPLACED`
  - `instructions plan` → exit `2`, stderr lists `intent, delta, design, tasks, fidelity`; `--json` → `Object.keys` is `['artefact','purpose','contains','rules','template']`
  - `outline`: names in order; a scenario written under criterion B appears in B's `scenarios`
  - `changeOutline`: delta adding one criterion and removing one constraint → that criterion `+` (its scenarios `+`), that constraint `-`, everything else `''`; a modified criterion → `~`; `null` canonical → all `+`
  - `show cap` (capability), `show x` (change with a complete file), `show x` (change with a delta: output has lines starting `+ Criterion:` and `- Constraint:` and an unmarked line starting two spaces)
  - a name that is both → first line says so and the change is shown
  - a change whose delta has `delta-item-missing` → exit `0`, output names the code, no exception
  - unknown name → exit `2`; `--json` for both forms parses with the keys above
  - `snapshot(root)` identical before and after; built binary for one `instructions` and one `show` case
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement, register. **Step 4:** `npm test`.
- [ ] **Step 5:** Progress; commit `feat: instructions and show commands`.

---

### Task 11: Documentation and example

**Files:**
- Modify: `examples/handover/README.md`, `README.md`, `tests/walkthrough.test.ts`

**Decisions:**
- `examples/handover/README.md`: say `openintend status shift-handover` shows what is next at any point, and that a later change to the handover capability would start with `openintend new <id> --capability shift-handover` and a delta. **Do not add any line that begins `openintend approve` or ends `--review`**: the existing README test counts them (3 and 2).
- Root `README.md`: the command list becomes `validate`, `gate`, `approve`, `fidelity`, `archive`, `new`, `status`, `instructions` and `show`, with one sentence on delta files.

- [ ] **Step 1: Extend the walkthrough test.** After the existing archive assertions and before the repository-ledger assertion:

```ts
// A later change to the same capability uses `new` and a delta.
expect(cli(dir, ['new', 'handover-count', '--capability', ID]).exitCode).toBe(0);
const second = 'openintend/changes/handover-count';
writeFileSync(join(dir, second, 'intents', ID, 'delta.md'),
  '# Delta: shift-handover\n\n## ADDED Criteria\n\n### Criterion: The list is counted\n' +
  'The handover SHALL say how many tasks are outstanding.\n\n#### Scenario: Two outstanding\n' +
  '- GIVEN two outstanding tasks\n- WHEN the handover is printed\n- THEN it says 2\n');
const before = parseIntent(read(`openintend/intents/${ID}/intent.md`));
expect(cli(dir, ['validate']).exitCode).toBe(0);
expect(JSON.parse(cli(dir, ['status', 'handover-count', '--json']).stdout).next)
  .toMatchObject({ who: 'owner', command: 'openintend approve handover-count' });
makeReady(dir, 'handover-count');
expect(cli(dir, ['archive', 'handover-count']).exitCode).toBe(0);
const after = parseIntent(read(`openintend/intents/${ID}/intent.md`));
expect(after.criteria.map((c) => c.name)).toEqual([...before.criteria.map((c) => c.name), 'The list is counted']);
expect(after.constraints.map((c) => [c.name, c.body])).toEqual(before.constraints.map((c) => [c.name, c.body]));
expect(readLedger(read('openintend/ledger.jsonl'))).toHaveLength(2);
```

  If `new` leaves `design.md`/`tasks.md` templates that block nothing, no further filling is needed; the report for this change has two rows (the criterion and its scenario).
- [ ] **Step 2:** Run the walkthrough — expected: PASS already if Tasks 1–10 are right; a failure here is a bug in an earlier task, not something to work around in the test.
- [ ] **Step 3:** Edit both READMEs. **Step 4:** `npm test`.
- [ ] **Step 5:** Progress; commit `docs: status, new and deltas in the handover walkthrough`.

---

### Task 12: Close this change

**Files:**
- Create: `openintend/changes/deltas-and-authoring/fidelity.md`

- [ ] **Step 1 (agent):** `npm run build && npm test && node bin/openintend.js validate` — expected: all exit `0`.
- [ ] **Step 2 (agent):** Installed-binary smoke test on Node 26: `npm pack`, install the tarball into a fresh temporary folder, then run `openintend new`, `status`, `instructions delta`, `show` and `validate` there. Keep the output.
- [ ] **Step 3 (agent):** `node bin/openintend.js fidelity deltas-and-authoring`. Expected: the first report limited to changed items — `change-authoring` in full, and only the changed criteria, scenarios and constraints of `intent-format` and `governed-workflow`. Check the row list against the heading diff of those two intents; a missing or extra row is a Task 5 bug.
- [ ] **Step 4 (agent):** Fill every row with status and evidence (test name or file). Set `Implementation:` to the commit. Under `## Deviations`, record the calls marked *My call* in Tasks 3, 5 and 8, and anything found on the way, **before** the review. Paste the Step 1 and 2 output under a `## Verification` section after `## Deviations`. Commit `change: fidelity report for deltas-and-authoring, ready for review`.
- [ ] **Step 5 (owner — stop and hand over):** `openintend fidelity deltas-and-authoring --review`, then `openintend approve deltas-and-authoring`. The agent does not run these.
- [ ] **Step 6 (agent, after the owner's approval):** `node bin/openintend.js archive deltas-and-authoring`. Expected: three canonical intents written, the change under `openintend/changes/archive/`, one new ledger line. Run `npm test` and `node bin/openintend.js validate` (both exit `0`; the pinned test from Task 4 now skips itself) and commit `archive: deltas-and-authoring`.
