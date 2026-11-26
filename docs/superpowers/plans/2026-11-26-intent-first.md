# Intent-First Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the intent-first workflow: a person approves a short intent, the agent derives the spec, `openintend verify` runs the spec's checks, a passing run opens the archive, and the ledger records a verdict afterwards.

**Architecture:** A change carries `flow: 2` in `change.yaml`; every command that differs asks `change.flow` and hands a flow-2 change to new modules, leaving the old flow's code and digests untouched until a later change removes them. One generic sectioned-Markdown parser (`src/intent/sections.ts`) serves both new file formats and their deltas. Running commands is isolated behind a `Runner` function so every test but one uses a fake.

**Tech Stack:** TypeScript (NodeNext, strict), Node 26, vitest, commander, yaml. No new dependency.

**Spec:** `openintend/changes/intent-first/` — `design.md`, `tasks.md` and the files under `intents/` — once approved. The full reasoning is in `docs/superpowers/specs/2026-11-23-intent-first-design.md`. Task numbers here match `tasks.md`; each task is a GitHub issue created by `node scripts/task-issues.mjs intent-first`. Where this plan and the approved `design.md` differ, the design wins.

## Global Constraints

- **Do not edit** `change.yaml`, `design.md`, `tasks.md` or anything under `intents/` in `openintend/changes/intent-first/`. If one looks wrong, stop and say so.
- `node bin/openintend.js gate intent-first tasks` must exit `0` before any task starts.
- After every task: `npm run build`, `npm test` and `node bin/openintend.js validate` exit `0`, and `- <n>. <task title>` is appended to `openintend/changes/intent-first/progress.md` in the same pull request.
- Test-first: write the tests, see them fail, then implement.
- **A change without `flow: 2` behaves exactly as before.** Its step digests, gates, commands, report and `v` 2 ledger line do not change. Task 4 pins this.
- Commands return a `CommandResult` and never print or call `process.exit`. `UsageError` → exit `2`, `Refusal` → exit `1`.
- Parsers never throw; a `validate*` or `check*` function reports problems as an `Issue` with a code and a line.
- Names of outcomes, criteria, scenarios, constraints and assumptions match case-insensitively.
- Runtime dependencies stay `commander` and `yaml`. Relative imports end in `.js`.
- `approve`, `review`, `verdict` and `fidelity --review` are the owner's. No task runs them or calls `recordApproval`, `recordIntentApproval`, `recordDecision` or `recordReview` outside `tests/`.
- People are never named in the ledger: `human` or `agent:<name>`.
- A change that alters a command, option, exit code or file format updates `README.md` in the same pull request (Task 15 does the full rewrite; each task adds at least its command's entry).
- Commit subjects: `feat(<area>): …`, `fix(<area>): …`, `docs: …`, `test: …`.

## Review Focus

Inputs the design implies but does not list a test for. Each has its test in the task named.

1. **A check that never ends or prints megabytes.** Expected: it is stopped at the time limit, reported as `timed out`, and only the end of its output is kept. → Task 7.
2. **A malformed `CHECK` line** (no backticks, two commands, `none` with no reason). Expected: an issue with a line number; nothing is executed. → Tasks 2 and 7.
3. **One command named by many scenarios.** Expected: it runs once and every row shows its result. → Task 7.
4. **This repository's own old-flow approvals.** Expected: still current after `load.ts` learns `flow`. → Task 4.
5. **Verdict lines in the ledger.** Expected: `new` and `archive` still recognise an archived ID, a verdict for an ID that was never archived is refused, and an unknown line type is shown as `unknown`, not a crash. → Tasks 10 and 12.

## File Structure

| File | Responsibility |
|---|---|
| `src/intent/sections.ts` (create) | Generic parser: title, `##` sections, `###` items, `####` child items, fences, ranges. Pure |
| `src/intent/intent-file.ts` (create) | New intent format: schema, typed view, `validateIntentFile`, `isOldFormat` |
| `src/intent/spec-file.ts` (create) | Spec format: schema, `Serves:` and `CHECK:` lines, `validateSpec` |
| `src/intent/section-delta.ts` (create) | Deltas for any sectioned file: parse, check, apply |
| `src/change/load.ts` (modify) | `flow`, `corrects`, `capabilities`, `decisions` on `Change` |
| `src/change/capabilities.ts` (create) | Merged intent and spec per capability; `effectiveRisk` |
| `src/change/hashes.ts` (create) | Flow-2 hashes: approval, base, merged |
| `src/change/gates.ts` (create) | Flow-2 gates; `recordIntentApproval`; `recordDecision` |
| `src/verify/run.ts` (create) | `Runner`, `shellRunner`, `runChecks` |
| `src/verify/report.ts` (create) | Rows, statuses, `fidelity.md` rendering, counts |
| `src/verify/record.ts` (create) | `verify.yaml` |
| `src/verify/verify.ts` (create) | `verifyChange`, `verifyProject`: the one path `verify` and `archive` share |
| `src/archive/verified.ts` (create) | Flow-2 preflight and publish |
| `src/ledger.ts` (modify) | `v` 3 archive and verdict lines; `summarise` |
| `src/commands/verify.ts`, `review.ts`, `verdict.ts`, `ledger.ts` (create) | The four new commands |
| `src/commands/gate.ts`, `approve.ts`, `archive.ts`, `status.ts`, `validate.ts`, `new.ts`, `show.ts` (modify) | Dispatch on `change.flow` |
| `src/status.ts` (modify) | `nextStepVerified` |
| `src/templates.ts` (modify) | New templates and instructions |
| `src/cli.ts` (modify) | Register `verify`, `review`, `verdict`, `ledger`; `new --corrects` |
| `scripts/ci-guard.mjs`, `scripts/claude-hook.mjs`, `.github/workflows/ci.yml`, `CLAUDE.md` (modify) | Rules for flow 2 |
| `README.md`, `examples/handover/`, `tests/walkthrough.test.ts` (modify) | Documentation and the walkthrough |

`src/cli.ts`, `README.md` and `tests/helpers/` are touched by several tasks. Add your lines and leave the rest alone.

---

### Task 1: Sections parser and the intent file

**Files:**
- Create: `src/intent/sections.ts`, `src/intent/intent-file.ts`
- Test: `tests/intent/sections.test.ts`, `tests/intent/intent-file.test.ts`

**Interfaces — produces:**

```ts
// src/intent/sections.ts
export interface Schema {
  /** Required start of the `#` title, e.g. 'Spec:'. Omit for any title. */
  titlePrefix?: string;
  sections: Array<{ name: string; item?: { kind: string; child?: string } }>;
}
export interface SItem extends Range { kind: string; name: string; body: string; children: SItem[] }
export interface Section extends Range { name: string; body: string; items: SItem[] }
export interface SectionDoc {
  title: string | null;
  sections: Section[];            // first occurrence of each, in file order
  duplicates: string[];           // section names that appear more than once
  otherHeadings: Heading[];       // everything that could not be placed
}
export function parseSections(markdown: string, schema: Schema): SectionDoc;
export function section(doc: SectionDoc, name: string): Section | undefined;   // case-insensitive
export function isEmptyBody(body: string): boolean;                             // HTML comments do not count

// src/intent/intent-file.ts
export const INTENT_SCHEMA: Schema;   // Intent, Domain Context, Outcomes{Outcome}, Constraints{Constraint}, Out of Scope, Ethical Considerations
export interface IntentFile { doc: SectionDoc; outcomes: SItem[]; constraints: SItem[] }
export function parseIntentFile(markdown: string): IntentFile;
export function isOldFormat(markdown: string): boolean;   // has a "## Success Criteria" or "## Validation" heading outside a fence
export function validateIntentFile(file: IntentFile, risk: Risk): Issue[];
```

**Decisions:**
- `parseSections` follows `parseIntent` in `src/intent/parse.ts` rule for rule: same heading and fence regexes, `line`/`endLine` as defined on `Range`, item body is the text before its first child, a duplicated section's text is appended to the first, headings that do not fit go to `otherHeadings`. Do not change `parse.ts`.
- `validateIntentFile` codes (errors unless marked):

| Code | When |
|---|---|
| `missing-title` | no `#` title |
| `missing-element` / `empty-element` | a required section is absent / holds no text |
| `duplicate-element` | a section appears twice |
| `duplicate-item` | two outcomes, or two constraints, share a name |
| `no-outcome` | `standard` or `high` and no `### Outcome:` item |
| `no-outcome-or-constraint` | `low` and neither an outcome nor a constraint |
| `scenario-in-intent` | a `#### Scenario:` heading, or a list line starting `GIVEN`, `WHEN` or `THEN` in capitals, outside a fence. Message ends: `Scenarios belong in the spec.` |
| `mislevelled-heading` | `Outcome:` or `Constraint:` heading at the wrong level or in the wrong section |
| `unknown-heading` (warning) | another `##` heading |

- Required sections: `low` Intent; `standard` plus Domain Context; `high` all six.
- Issues are sorted by line, then code, as `validateIntent` does.

- [ ] **Step 1: Failing tests for `parseSections`** — with a two-section schema (`A` with items `Thing`/child `Part`, `B` prose): title; item and child names, bodies and ranges for the first, middle and last item; a heading inside a ``` fence and inside a ~~~ fence is body text; CRLF input gives the same names and ranges; a file with no final newline; section names in any case; a duplicated section lands in `duplicates` and its text is appended; `### Thing: x` under `B` lands in `otherHeadings`; `titlePrefix: 'Spec:'` with title `Other` leaves `title` set and reports nothing (validation judges it).
- [ ] **Step 2: Failing tests for the intent file** — the example intent in the design parses to one outcome `The next shift knows what is left` and one constraint `Read only`; one test per code in the table with the exact code and line; `low` with only `## Intent` and one constraint has no errors; `standard` without Domain Context → `missing-element`; `high` with an empty Out of Scope → `empty-element`; `- WHEN x` inside a fence is not `scenario-in-intent`; `isOldFormat` is true for `tests/fixtures/complete.md` and false for the design's example.
- [ ] **Step 3:** `npx vitest run tests/intent/sections.test.ts tests/intent/intent-file.test.ts` — expected: fail, modules missing.
- [ ] **Step 4:** Implement both modules.
- [ ] **Step 5:** `npm test` — expected: pass. Commit `feat(intent): sections parser and the intent-first intent file`.

---

### Task 2: The spec file

**Files:**
- Create: `src/intent/spec-file.ts`
- Test: `tests/intent/spec-file.test.ts`

**Interfaces:**
- Consumes: `parseSections`, `Schema`, `SItem`, `IntentFile` (Task 1).
- Produces:

```ts
export const SPEC_SCHEMA: Schema;   // titlePrefix 'Spec:'; Criteria{Criterion, child Scenario}, Constraint Checks{Constraint}, Assumptions{Assumption}
export type Check = { line: number } & ({ command: string } | { none: string } | { malformed: string });
export interface SpecScenario extends Range { name: string; body: string; checks: Check[] }
export interface SpecCriterion extends Range { name: string; body: string; serves: string[]; servesLine: number | null; scenarios: SpecScenario[] }
export interface ConstraintCheck extends Range { name: string; checks: Check[] }
export interface SpecFile { doc: SectionDoc; criteria: SpecCriterion[]; constraintChecks: ConstraintCheck[]; assumptions: SItem[] }
export function parseSpec(markdown: string): SpecFile;
export function validateSpec(spec: SpecFile, intent: IntentFile, risk: Risk): Issue[];
export function commands(spec: SpecFile): string[];   // distinct commands, first-seen order
```

**Decisions:**
- `Serves:` is the first line of a criterion's body matching `/^serves:\s*(.*)$/i`; names are split on commas and trimmed.
- A check is a list line matching `/^\s*[-*]\s*check:\s*(.*)$/i`. The rest is a command when it is exactly one backtick-quoted span, `none` when it matches `/^none\s*\((.+)\)$/i`, otherwise `malformed` with the raw text.
- Codes (errors unless marked):

| Code | When |
|---|---|
| `missing-title` | no title, or it does not start with `Spec:` |
| `criterion-without-serves` | no `Serves:` line, or it names nothing |
| `unknown-serves` | a served name is neither an outcome nor a constraint of the intent |
| `outcome-not-served` | `standard` or `high`: an outcome no criterion serves (reported at line 1 with the outcome's name) |
| `criterion-without-scenario` | a criterion has no scenario |
| `scenario-not-testable` | a scenario lacks `WHEN` or `THEN` |
| `scenario-without-check` | a scenario has no check |
| `scenario-check-none` | a scenario's check is `none` |
| `check-malformed` | a `malformed` check |
| `constraint-not-covered` | a constraint of the intent is neither served by a criterion nor listed under Constraint Checks |
| `unknown-constraint` | Constraint Checks names a constraint the intent does not have |
| `constraint-without-check` | an entry under Constraint Checks has no check |
| `duplicate-item` | two criteria, two scenarios of one criterion, two constraint checks or two assumptions share a name |
| `criterion-not-normative` (warning) | a criterion body without `SHALL` or `MUST` |

- [ ] **Step 1: Failing tests** — the design's example spec parses to one criterion serving `The next shift knows what is left`, one scenario with the command `npx vitest run tests/handover.test.ts -t "one done, one open"`, one constraint check and one assumption; `Serves: a, B ,c` → `['a','B','c']`; each of the three check shapes; `CHECK` in lower case; a check line inside a fence is ignored; one test per code with its line; served names match without regard to case; at `low` an unserved outcome is not an error; `commands` returns each command once in first-seen order.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`.
- [ ] **Step 5:** Commit `feat(intent): spec files with Serves and CHECK lines`.

---

### Task 3: Deltas for sectioned files

**Files:**
- Create: `src/intent/section-delta.ts`
- Test: `tests/intent/section-delta.test.ts`

**Interfaces:**
- Consumes: `Schema`, `parseSections`, `INTENT_SCHEMA`, `SPEC_SCHEMA`.
- Produces:

```ts
export interface SectionDelta { title: string | null; capability: string | null; operations: SectionOperation[]; otherHeadings: Heading[] }
export type SectionOperation =
  | { kind: 'items'; action: 'ADDED' | 'MODIFIED' | 'REMOVED'; section: string; items: DeltaItem[]; line: number; endLine: number }
  | { kind: 'replace'; action: 'REPLACED'; section: string; body: string; line: number; endLine: number };
export function parseSectionDelta(markdown: string, schema: Schema): SectionDelta;
export function checkSectionDelta(delta: SectionDelta, canonicalText: string | null, schema: Schema): Issue[];
export function applySectionDelta(canonicalText: string, delta: SectionDelta, schema: Schema): string;
```

**Decisions:**
- This is `src/intent/delta.ts` with its two hard-coded targets replaced by the schema. Item operations are allowed on sections that have `item` (`## ADDED Outcomes`, `## MODIFIED Criteria`, `## REMOVED Constraint Checks`, `## ADDED Assumptions`); `REPLACED` on sections that do not. Reuse `DeltaItem` from `delta.ts`.
- The delta title is `# Delta: <capability>` for an intent and `# Spec delta: <capability>` for a spec; `capability` is read from either.
- Same issue codes, same messages (with the schema's names), same line-range algorithm, same line-ending and final-newline behaviour as `delta.ts`. Do not change `delta.ts`.

- [ ] **Step 1: Failing tests** — port `tests/intent/delta.test.ts` as a table over the two schemas: add, modify and remove an outcome and a constraint (intent), and a criterion with its scenarios, a constraint check and an assumption (spec); replace each prose section of the intent; `REPLACED Outcomes` and `ADDED Intent` are reported; one item named in two operations → `duplicate-item`; a missing item → `delta-item-missing`; an existing item added → `delta-item-exists`; canonical `null` → `delta-for-new-capability`; CRLF canonical with LF delta gives CRLF throughout; lines outside touched ranges are byte-identical; applying then parsing gives the expected names in order.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`.
- [ ] **Step 5:** Commit `feat(intent): deltas for intent-first intents and specs`.

---

### Task 4: Flow, merged capabilities and hashes

**Files:**
- Modify: `src/change/load.ts`
- Create: `src/change/capabilities.ts`, `src/change/hashes.ts`
- Test: `tests/change/load.test.ts`, `tests/change/capabilities.test.ts`, `tests/change/hashes.test.ts`, `tests/self.test.ts`
- Modify: `tests/helpers/project.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:

```ts
// src/change/load.ts — added to Change
flow: 1 | 2;                 // 2 only when change.yaml has `flow: 2`
corrects: string[];          // from `corrects:`; [] when absent
capabilities: string[];      // from `capabilities:`; [] when absent
decisions: Decision2[];      // flow 2: the entries of `reviews:`; [] for flow 1 (whose `reviews` stay as today)
export interface Decision2 { seq: number; n: number; by: string; at: string; decision: Decision; reason?: string; intent: string; spec: string }
// saveChange writes `reviews:` from `decisions` when flow is 2.

// src/change/capabilities.ts
export interface MergedFile { source: 'file' | 'delta' | 'canonical' | 'none'; file: string | null; text: string | null; canonical: string | null; issues: Issue[] }
export interface MergedCapability { capability: string; exists: boolean; oldFormat: boolean; intent: MergedFile; spec: MergedFile }
export function touchedCapabilities(change: Change): string[];        // intents/ ∪ specs/ ∪ change.capabilities, sorted
export function mergedCapabilities(change: Change): MergedCapability[];
export function effectiveRisk(change: Change): Risk;                  // higher of change.risk and each existing capability's stored risk
export function canonicalCapabilities(root: string): string[];        // every folder under openintend/intents with an intent.md

// src/change/hashes.ts
export interface Hashes { approval: string; base: string; intent: string; spec: string }
export function changeHashes(change: Change): Hashes;
```

**Decisions:**
- `mergedCapabilities`: the change's `intents/<cap>/intent.md` or `delta.md` gives the intent, else the canonical one (`source: 'canonical'`). The change's `specs/<cap>/spec.md` or `delta.md` gives the spec, else the canonical `spec.md`, else `none`. Both a complete file and a delta in one folder → the existing `intent-and-delta` issue.
- A canonical intent for which `isOldFormat` is true sets `oldFormat`. Then a `delta.md` in either folder is the error `delta-against-old-format`, and a missing complete `intent.md` or `spec.md` is `old-format-needs-complete-files`.
- A capability under `specs/` or `capabilities:` that has neither a change intent nor a canonical one → `spec-without-intent`.
- `Hashes.approval` = sha256 of `['intent-first', id, risk, corrects, capabilities, the files under intents/ as [path, content, 'delta'?] sorted]`. `implementer` and `performers` are not covered, as today.
- `Hashes.base` = sha256 of `[capability, canonical intent.md text or null]` for every capability under the change's `intents/`, sorted. *My call:* the design ties this to deltas; a complete replacement of an existing intent is covered too, so it cannot overwrite a canonical file that moved.
- `Hashes.intent` and `Hashes.spec` = sha256 of `[capability, merged text]` over `mergedCapabilities`, sorted.
- `tests/helpers/project.ts` gains `INTENT_OK` (a `standard`-valid new intent with outcome `O` and constraint `A`), `SPEC_OK` (a spec for it: criterion `C` serving `O`, scenario `S` with ``CHECK: `check-s` ``, constraint check `A` with ``CHECK: `check-a` ``) and `flow2Files(id, options)` mirroring `changeFiles` with `flow: 2`.

- [ ] **Step 1: Failing tests** — `loadChange` reads `flow: 2`, `corrects`, `capabilities`, and gives `flow: 1`, `[]`, `[]` without them; `flow: 3` → `UsageError`; `saveChange` keeps `flow`, `corrects` and comments; merged: new capability with complete files, existing capability with an intent delta and a spec delta, spec-only change (`capabilities: [cap]`, only `specs/cap/spec.md`) takes the canonical intent, each of the three issue codes above; `effectiveRisk` is `high` for a `low` change touching a capability stored `high`; hashes: editing an intent file, `risk`, `corrects` or `capabilities` changes `approval`; editing `implementer`, `design.md`, `tasks.md` or a spec file does not; editing the canonical intent changes `base` only; editing a spec file changes `spec` only.
- [ ] **Step 2: Pin the old flow** (Review Focus 4) — in `tests/self.test.ts`: for every open change in this repository without `flow: 2`, each recorded approval's digest equals `changeDigests(change)[step]` or was already stale on `main` (record the list when writing the test). In `tests/change/load.test.ts`: `changeDigests` of a `changeFiles` project is byte-identical to a value captured before this task.
- [ ] **Step 3:** Run — expected: fail. **Step 4:** Implement. **Step 5:** `npm test`, `node bin/openintend.js validate`, `node bin/openintend.js status` (same output as before).
- [ ] **Step 6:** Commit `feat(change): flow 2 changes, merged capabilities and hashes`.

---

### Task 5: `validate` reads the new files

**Files:**
- Modify: `src/commands/validate.ts`
- Test: `tests/commands/validate.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 2, 4.
- Produces: no new export; `validateFiles` keeps its signature and also accepts `spec.md` and spec `delta.md` paths.

**Decisions:**
- Project-wide discovery adds `openintend/intents/**/spec.md` and, for each open change, `specs/**/{spec,delta}.md`.
- Which validator: a file of a change is new-format when that change has `flow: 2`; a canonical `intent.md` is new-format unless `isOldFormat`. A new-format file inside an old-flow change, and the reverse, is the error `wrong-format-for-flow`.
- An old-format canonical intent in a project is validated as today and also gets the warning `old-format` (line 1): `This intent is in the old format; the next change to it must supply a complete intent.md and spec.md.`
- A flow-2 change's intent is validated merged, at `storedRisk`, as deltas are today; its spec is validated merged against the merged intent; `MergedFile.issues` are reported against the change's file.
- A flow-2 change with an intent and no spec is not an error here.

- [ ] **Step 1: Failing tests** — a flow-2 project with `INTENT_OK` and `SPEC_OK` → exit `0`, 2 files; a scenario in the intent → `scenario-in-intent`, exit `1`; `unknown-serves` reported against the spec path with its line; a spec delta that removes the only criterion serving `O` → `outcome-not-served` in the merged spec; an intent delta against an old-format canonical → `delta-against-old-format`; an old-format canonical alone → exit `0` with one `old-format` warning; a new-format intent in an old-flow change → `wrong-format-for-flow`; no spec yet → exit `0`; `--json` lists the spec file; this repository still exits `0`.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`, `node bin/openintend.js validate`.
- [ ] **Step 5:** README: add the two formats' rules under "Intent files". Commit `feat(validate): intent-first intents and specs`.

---

### Task 6: The intent gate and `approve`

**Files:**
- Create: `src/change/gates.ts`
- Modify: `src/commands/gate.ts`, `src/commands/approve.ts`, `tests/helpers/cli.ts`
- Test: `tests/change/gates.test.ts`, `tests/commands/gate.test.ts`, `tests/commands/approve.test.ts`

**Interfaces:**
- Consumes: `Change.flow`, `changeHashes`, `effectiveRisk` (Task 4); `VerifyRun` (Task 7; until it lands, declare the type in `gates.ts` and move it in Task 7).
- Produces:

```ts
// src/change/gates.ts
export const FLOW2_STEPS = ['intent', 'review', 'archive'] as const;
export type Step2 = (typeof FLOW2_STEPS)[number];
export type Gate2 = { open: true; by?: string; at?: string; note?: string } | { open: false; reason: string };
export function flowGates(change: Change, hashes: Hashes, runs: VerifyRun[]): Record<Step2, Gate2>;
export function recordIntentApproval(change: Change, by: string, now: Date): Approval;
```

**Decisions:**
- `intent` is open when the latest `intent` approval has `digest === hashes.approval`, `base === hashes.base`, and a `seq` above the latest `reopen` decision. Closed reasons: `no approval`, `stale`, `canonical changed`, `superseded by reopen`.
- `review`: when `effectiveRisk(change) !== 'high'` it is open with `note: 'not asked at this risk'`. Otherwise open when the latest decision is `accept` or `accept-deviation` and its `intent` and `spec` equal the current hashes. Closed reasons: `intent closed`, `no review`, `stale`, `decided <decision>`.
- `archive` is open when `intent` and `review` are open and the latest run has `ok: true` with the current `intent` and `spec` hashes. Closed reasons: the reason of the first closed gate, or `no verify run`, `last verify run failed`, `verified against other files`. `archive` itself runs the checks again (Task 10); this gate reports the last recorded run.
- `runGate` for a flow-2 change accepts `intent`, `review`, `archive`, and `design` and `tasks`, which answer as `intent`. `fidelity` → `UsageError`: `"fidelity" is not a step of this change: use intent, review or archive`.
- `runApprove` for a flow-2 change: an explicit step other than `intent` → `UsageError`. It lists `change.yaml` (ID, risk, effective risk when higher, `corrects`, `capabilities`) and each file under `intents/`, then one line: at `low` and `standard`, `You will not be asked again: the change is archived when its checks pass.`; at `high`, `You will be asked once more, to review the result before it is archived.` Confirmation is `[y/N]` at every risk. Nothing to approve → exit `0` with `nothing to approve`.
- `tests/helpers/cli.ts` gains `approveIntentAs(root, id, by = 'test:reviewer')`.

- [ ] **Step 1: Failing tests** — every closed reason above for each gate, built from hand-made runs and decisions; `intent` closes after editing an intent file, `risk`, or the canonical intent (`canonical changed`), and stays open after editing a spec, `design.md` and `tasks.md`; `gate x design` equals `gate x intent`; `gate x fidelity` exits `2`; `approve` without a terminal exits `2` and writes nothing; the prompt contains the `standard` sentence, and the `high` one for a `low` change on a `high` capability; `approve x archive` exits `2`; answering `n` records nothing; an old-flow change's `gate` and `approve` behave as before (existing tests untouched).
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`.
- [ ] **Step 5:** README: `gate` and `approve` entries. Commit `feat(change): one approval gate for intent-first changes`.

---

### Task 7: `verify <change>`

**Files:**
- Create: `src/verify/run.ts`, `src/verify/report.ts`, `src/verify/record.ts`, `src/verify/verify.ts`, `src/commands/verify.ts`
- Modify: `src/cli.ts`, `src/project.ts`
- Test: `tests/verify/run.test.ts`, `tests/verify/report.test.ts`, `tests/verify/record.test.ts`, `tests/commands/verify.test.ts`

**Interfaces:**
- Consumes: Tasks 2, 4, 6.
- Produces:

```ts
// src/verify/run.ts
export type CheckStatus = 'passed' | 'failed' | 'timed out';
export interface CheckResult { command: string; status: CheckStatus; exitCode: number | null; durationMs: number; tail: string }
export type Runner = (command: string, cwd: string, timeoutMs: number) => CheckResult;
export const shellRunner: Runner;
export function runChecks(commands: string[], cwd: string, timeoutMs: number, runner: Runner): Map<string, CheckResult>;

// src/verify/report.ts
export type RowKind = 'outcome' | 'criterion' | 'scenario' | 'constraint' | 'assumption';
export type RowStatus = CheckStatus | 'unchecked' | '';
export interface VRow { capability: string; kind: RowKind; item: string; via: string; status: RowStatus; changed: boolean }
export interface Counts { outcomes: number; criteria: number; checks: number; unchecked: number; assumptions: number }
export function buildRows(merged: MergedCapability[], results: Map<string, CheckResult>): VRow[];
export function countChanged(merged: MergedCapability[]): Counts;
export function renderFidelity(id: string, rows: VRow[], run: VerifyRun, failures: CheckResult[]): string;

// src/verify/record.ts
export interface VerifyRun { n: number; at: string; by: 'verify' | 'archive'; intent: string; spec: string; checks: number; passed: number; failed: number; unchecked: number; ok: boolean }
export function readRuns(changeDir: string): VerifyRun[];
export function appendRun(changeDir: string, run: Omit<VerifyRun, 'n'>): VerifyRun;

// src/verify/verify.ts
export interface Verification { ok: boolean; issues: Array<{ file: string; issue: Issue }>; rows: VRow[]; run: VerifyRun | null; failures: CheckResult[]; refusal?: string }
export function verifyChange(change: Change, by: 'verify' | 'archive', now: Date, runner: Runner): Verification;

// src/project.ts
export function verifyTimeoutMs(root: string): number;   // config.yaml verify.timeout_seconds, default 600

// src/commands/verify.ts
export function runVerify(opts: { cwd: string; change?: string; json?: boolean; now?: Date; runner?: Runner }): CommandResult;
```

**Decisions:**
- `shellRunner`: `spawnSync(command, { shell: true, cwd, timeout, encoding: 'utf8', maxBuffer: 16 MiB })`. `timed out` when the process was killed by the timeout or overran the buffer; `tail` is the last 20 lines of stdout then stderr.
- `runChecks` runs each distinct command once, in first-seen order, one at a time.
- Order in `verifyChange`: an old-flow change → refusal `"<id>" is not an intent-first change: use "openintend fidelity <id>"`. A capability with no spec → refusal `<cap> has an intent but no spec: write openintend/changes/<id>/specs/<cap>/spec.md`. Validation errors (as Task 5 reports them) → `ok: false`, **no command is run**, nothing is written. Otherwise run the commands of the whole merged spec of every touched capability, write `fidelity.md`, append the run.
- `ok` = no validation error, at least one command ran, every command passed.
- Row statuses: a scenario takes the worst of its checks (`timed out` > `failed` > `passed`); a criterion the worst of its scenarios; an outcome the worst of the criteria serving it; a constraint the worst of the criteria serving it and its constraint checks, `unchecked` when all it has is `none`; an assumption `''`. `via` is what serves the row (criteria names, or the command).
- `changed` is true when the item is absent from the canonical file or its text differs under `sameText` (`src/fidelity/report.ts`). `countChanged` counts changed outcomes, criteria and assumptions, the distinct commands of changed scenarios and constraint checks, and changed constraints that are `unchecked`.
- `fidelity.md`: `# Fidelity: <id>`, a line `Verified: run <n> at <at>, <passed> of <checks> checks passed`, a table `| Capability | Kind | Item | Served by | Status | Changed |`, then `## Failures` with each failed command and its tail in a fence, or `None.`
- `verify.yaml` is a YAML list under `runs:`. A broken file is a `UsageError`.
- `verify.timeout_seconds` must be a positive number, else `UsageError`.
- Exit `0` when `ok`; `1` otherwise, with validation issues or failures on stderr. `--json`: `{ change, ok, run, rows, failures, issues }`.
- `runVerify` without a change is Task 8; until then it is a `UsageError`.

- [ ] **Step 1: Failing tests, fake runner** — all pass → exit `0`, `fidelity.md` has one row per outcome, criterion, scenario and constraint of `SPEC_OK`, `verify.yaml` has run `1` with `checks: 2, passed: 2, ok: true`; one failing → exit `1`, the scenario, its criterion and its outcome are `failed`, the tail is in the output; the same command on three scenarios is called once (Review Focus 3); a `none` constraint → `unchecked`, exit `0`; a spec whose only check is `none` → exit `1` (`no check ran`); a validation error → exit `1`, the fake runner was never called, no file written (Review Focus 2); no spec → refusal; old-flow change → refusal; a delta change runs the untouched criterion's command too and marks only the modified row `Changed`; a second run appends run `2`; `countChanged` for a delta that adds one criterion with one scenario; `timeout_seconds: 0` → exit `2`.
- [ ] **Step 2: One failing test with `shellRunner`** (Review Focus 1) — `node -e "process.exit(0)"` passes; `node -e "process.exit(3)"` fails with `exitCode: 3`; `node -e "setInterval(()=>{},1000)"` with a 300 ms limit is `timed out` in under 5 s; a command printing 100 000 lines gives a `tail` of 20 lines.
- [ ] **Step 3:** Run — expected: fail. **Step 4:** Implement, register `verify [change]` with `--json`. **Step 5:** `npm test`.
- [ ] **Step 6:** README: `verify` entry and the two limits (commands run with your permissions; a passing check proves only what it tests). Commit `feat(verify): run a change's checks`.

---

### Task 8: Project-wide `verify` and CI

**Files:**
- Modify: `src/verify/verify.ts`, `src/commands/verify.ts`, `.github/workflows/ci.yml`
- Test: `tests/commands/verify.test.ts`

**Interfaces:**
- Consumes: Tasks 6, 7.
- Produces: `export function verifyProject(root: string, runner: Runner): { ok: boolean; capabilities: Array<{ capability: string; state: 'passed' | 'failed' | 'pending' | 'skipped'; note?: string }>; failures: CheckResult[] }`.

**Decisions:**
- For every canonical capability: old-format → `skipped`, note `old format`; no `spec.md` → `skipped`, note `no spec`; otherwise run its commands.
- A capability with a failing check is `pending`, note `<change>`, when an open flow-2 change whose `intent` gate is open touches it; otherwise `failed`.
- `ok` is false only when a capability is `failed`. Nothing to check → stdout `Nothing to verify.`, exit `0`.
- Writes nothing.
- CI: add `- run: node bin/openintend.js verify` after the `validate` step.

- [ ] **Step 1: Failing tests** — two canonical capabilities passing → exit `0`, each command once; one failing → exit `1` naming it; the same failure with an approved flow-2 change touching it → `pending x`, exit `0`; with that change unapproved → exit `1`; an old-format capability → `skipped`; an empty project → `Nothing to verify.`, exit `0`; `snapshot(root)` identical before and after; this repository → exit `0`.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`, `node bin/openintend.js verify`.
- [ ] **Step 5:** README; commit `feat(verify): project-wide verify, run in CI`.

---

### Task 9: `review`

**Files:**
- Modify: `src/change/gates.ts`, `src/cli.ts`, `tests/helpers/workflow.ts`
- Create: `src/commands/review.ts`
- Test: `tests/commands/review.test.ts`, `tests/change/gates.test.ts`

**Interfaces:**
- Consumes: Tasks 6, 7; `askName`, `askValid`, `Terminal`.
- Produces:

```ts
// src/change/gates.ts
export function recordDecision(change: Change, input: { by: string; decision: Decision; reason?: string }, now: Date): Decision2;
// src/commands/review.ts
export function runReview(opts: { cwd: string; change: string; terminal: Terminal; defaultName?: () => string | null; now?: Date }): Promise<CommandResult>;
```

**Decisions:**
- Refusals, in order: no terminal (exit `2`, `review ${NEEDS_TERMINAL}`); old-flow change (`use "openintend fidelity <id> --review"`); effective risk not `high` (`no review is asked at risk "<risk>"`); `intent` gate closed; no run, or the latest run is not `ok` or was made against other hashes (`run "openintend verify <id>" first`); the latest decision is `correct` and no run is newer than it (same message).
- `accept` is refused while any row is `unchecked`: `accept-deviation` with a reason is needed (*my call*, mirroring `ACCEPT_NEEDS_MET`). `accept-deviation`, `correct` and `reopen` need a reason.
- `recordDecision` stores the current `intent` and `spec` hashes and copies `fidelity.md` and `verify.yaml` to `reviews/<NN>/`.
- `reopen` closes the `intent` gate (`superseded by reopen`).
- The terminal shows the rows that are not `passed`, the failures section, and the counts, then asks for the name, the decision and the reason.
- `tests/helpers/workflow.ts` gains `decideAs(root, id, decision = 'accept', reason?)` and `makeVerified(root, id)` (approve the intent, verify with a passing fake runner, and accept when the effective risk is `high`).

- [ ] **Step 1: Failing tests** — every refusal above with its exit code; `accept` on a clean high change opens the `review` gate and creates `reviews/01/fidelity.md`; `accept` with an `unchecked` row is refused and `accept-deviation` with a reason is recorded; `correct` then a new passing run then `accept` works; `reopen` closes `intent`; editing a spec after `accept` closes `review` (`stale`); running `verify` again after `accept` leaves it open; `review` on a `standard` change exits `1`.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement, register `review <change>`. **Step 4:** `npm test`.
- [ ] **Step 5:** README; commit `feat(review): the high-risk review of a verified change`.

---

### Task 10: Ledger lines and `archive`

**Files:**
- Modify: `src/ledger.ts`, `src/commands/archive.ts`, `src/archive/preflight.ts` (move the destination checks into `destinationRefusals`, add `spec.md` to `WHAT`; the old flow's behaviour and messages are unchanged), `src/change/gates.ts` (an optional `risk` parameter for `flowGates` only)
- Create: `src/archive/verified.ts`
- Test: `tests/ledger.test.ts`, `tests/archive/verified.test.ts`

**Interfaces:**
- Consumes: Tasks 4, 6, 7, 9.
- Produces:

```ts
// src/ledger.ts
export interface ArchiveEvent3 {
  v: 3; type: 'archive'; id: string; date: string; risk: Risk; implementer: string; performers: Record<string, string>;
  outcomes: number; criteria: number; checks: number; unchecked: number; assumptions: number;
  verify_runs: number; failed_runs: number;
  review: { decision: 'accept' | 'accept-deviation'; revisions: number } | null;
  corrects: string[];
}
export interface VerdictEvent { v: 3; type: 'verdict'; id: string; date: string; verdict: 'met' | 'partly' | 'missed'; note: string }
export function formatLine(event: LedgerEvent | ArchiveEvent3 | VerdictEvent): string;   // fixed key order as above
export function appendLine(file: string, event: LedgerEvent | ArchiveEvent3 | VerdictEvent): void;
// LedgerEntry.kind becomes 'legacy' | 'event' | 'verdict' | 'unknown'; findEntry skips 'verdict' and 'unknown'.

// src/archive/verified.ts
export function archiveVerified(change: Change, now: Date, runner: Runner): { refusals: string[]; event?: ArchiveEvent3; capabilities: string[] };

// src/archive/preflight.ts: exported since #81, used as is
export function blockedTargets(root: string, capability: string, names: readonly string[]): BlockedTarget[];
// src/archive/preflight.ts: new, the destination checks of #80 and #83 moved out of preflight() with their messages unchanged
export function destinationRefusals(root: string, id: string, now: Date): string[];
// src/change/gates.ts: Task 6's flowGates gains an optional last parameter; omitted, it is effectiveRisk(change) and nothing else changes
export function flowGates(change: Change, hashes: Hashes, runs: VerifyRun[], risk?: Risk): Record<Step2, Gate2>;
```

**Decisions:**
- `risk` in the event is `effectiveRisk(change)`.
- Before running anything, collect every refusal below and report them all; any refusal → nothing is run or written:
  1. Publish targets, for every touched capability: `blockedTargets(root, capability, names)`, where `names` is the files publish writes for it: `intent.md` when the change touches its intent, then `spec.md` and `capability.yaml`. Add `'spec.md': 'spec'` to `WHAT` so the refusal names the spec. When an entry is `unreadable` and its `name` is `capability.yaml` or undefined (the capability folder or an ancestor), that capability's stored risk is unreadable: never read it (no `storedRisk` for it, no `effectiveRisk(change)`, no `flowGates` without `risk`), and report the refusal, as `preflight` does with `riskUnreadable`.
  1a. The effective risk, without reading a blocked path. With no capability's stored risk unreadable it is `effectiveRisk(change)`. Otherwise take the known risk: the higher of `change.risk` and `storedRisk` of every touched capability whose stored risk is readable. Risk only rises, so when the known risk is `high` the effective risk is `high` whatever the blocked file holds: pass `'high'` to `flowGates`, and a missing, stale or rejecting decision is reported alongside the target refusal. When the known risk is below `high`, the effective risk is unknown, because the blocked file may hold `high`: do not evaluate the `review` gate (call `flowGates` with the known risk and ignore its `review` entry) and report `review not checked: the risk stored for <capability> cannot be read` in its place, never `review` open.
  2. The destination: `destinationRefusals(root, change.id, now)`, the checks `preflight` makes today for `openintend/changes`, `openintend/changes/archive` and the dated folder, moved into that function and called from both flows.
  3. The `intent` and `review` gates are open, evaluated with the risk from 1a.
  4. `implementer` and the performers of `intent`, `spec`, `implement` are `human` or `agent:<name>`.
  5. Every ID in `corrects` is an archived change.
- Then `verifyChange(change, 'archive', now, runner)`. Not `ok` → refused; the run stays in `verify.yaml` and `fidelity.md` is rewritten (the one case in which a refused archive writes).
- Publish: for each touched capability write the merged `intent.md` and `spec.md` (a capability whose intent the change did not touch keeps its `intent.md`), `capability.yaml` with `storedRisk`; move the folder; append the event last.
- `review` is `null` unless the effective risk is `high`; `revisions` is the number of decisions.
- `runArchive` dispatches on `change.flow`; an already archived ID stays a no-op for both flows.

- [ ] **Step 1: Failing tests** — `formatLine` gives exactly the design's two example lines; `readLedger` marks a verdict line `verdict`, a `{"v":3,"type":"x"}` line `unknown`, and `findEntry` returns the archive line when a verdict for the same ID follows (Review Focus 5); a `standard` change after `makeVerified` archives: canonical `intent.md` and `spec.md` equal the merged texts, the folder moved, one line with `checks: 2`, `verify_runs: 2`, `failed_runs: 0`, `review: null`; a failed earlier run gives `failed_runs: 1`; a check failing at archive time → exit `1`, canonical files and ledger untouched; `high` without a decision → refused, runner never called; `corrects: [nope]` → refused; a spec-only change leaves the canonical `intent.md` byte-identical; a second `archive` → `already archived`; an old-flow change archives exactly as before. Publish targets and destination: for each of `intent.md`, `spec.md` and `capability.yaml`, a folder at the canonical target → exit `1` with a refusal naming the path, the runner never called, and `snapshot(root)` identical before and after; a link to nothing at `spec.md` → refused the same way; a folder at `capability.yaml` together with a missing decision on a change with `risk: high` → both reported, no exception; the same on a `standard` change that also touches a readable capability stored `high` → both reported; a folder at `capability.yaml` on a `standard` change whose other capabilities are not `high` → the target refusal and `review not checked: …`, no `no review` refusal and no exception; a spec-only change does not check `intent.md`; an unwritable `openintend/changes` and an occupied dated archive folder → refused with the old flow's messages. The existing archive tests pass untouched.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`.
- [ ] **Step 5:** README: `archive` and the ledger section. Commit `feat(archive): archive on passing checks, v3 ledger lines`.

---

### Task 11: `new`, templates, `instructions` and `show`

**Files:**
- Modify: `src/templates.ts`, `src/commands/new.ts`, `src/commands/instructions.ts`, `src/commands/show.ts`, `src/outline.ts`, `src/cli.ts`
- Modify: `tests/walkthrough.test.ts`, the later-change part only (from `new handover-count`); Task 15 rewrites the file
- Modify: `README.md`, the entries for `new`, `instructions` and `show` only; Task 15 rewrites the README and `examples/handover/`
- Test: `tests/commands/new.test.ts`, `tests/commands/instructions.test.ts`, `tests/commands/show.test.ts`, `tests/outline.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5, 10 (so a change made by `new` can be finished).
- Produces: `NewOptions.corrects?: string[]`; `ARTEFACTS` becomes `['intent', 'delta', 'spec', 'design', 'tasks', 'fidelity']`.

**Decisions:**
- `changeYaml` writes `flow: 2` after `risk`, and `corrects:` when given. `new` can no longer create an old-flow change.
- `--corrects <id>` (repeatable): each must be an archived change (in the ledger), else exit `1`: `"<id>" is not an archived change`.
- Per `--capability`: no canonical intent, or an old-format one → the new complete `intent.md` template; a new-format one → the new `delta.md` template. No `specs/` folder is created.
- Templates validate: every template `new` writes passes `validate` at `low` once its comments are replaced by one line of text each (test this).
- `instructions intent|delta|spec|fidelity` describe the new formats; `spec` explains `Serves:`, `CHECK:`, `none (reason)` and Assumptions, and says a scenario may not use `none`. `fidelity` says the report is written by `verify`.
- `show <capability>` on a new-format capability lists outcomes, constraints, and the criteria of its spec with what they serve; `show <change>` on a flow-2 change marks added, modified and removed outcomes, constraints and criteria. Old-format and old-flow output is unchanged.

- [ ] **Step 1: Failing tests** — `new x --capability a` writes `flow: 2` and an intent with `## Outcomes` and `## Out of Scope`; with a new-format canonical → `delta.md` with `## ADDED Outcomes`; with an old-format canonical → complete `intent.md`; `--corrects done` after archiving `done` writes `corrects: [done]`; `--corrects nope` exits `1` and writes nothing; `instructions spec --json` has a template containing `CHECK:`; `show` on a new-format capability lists `Outcome O` and `Criterion C → O`; existing old-format `show` tests pass untouched.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`.
- [ ] **Step 5:** README; commit `feat(new): start intent-first changes`.

---

### Task 12: `verdict` and `ledger`

**Files:**
- Create: `src/commands/verdict.ts`, `src/commands/ledger.ts`
- Modify: `src/ledger.ts`, `src/cli.ts`
- Test: `tests/commands/verdict.test.ts`, `tests/commands/ledger.test.ts`

**Interfaces:**
- Consumes: Task 10.
- Produces:

```ts
// src/ledger.ts
export interface LedgerRow { id: string; date: string; v: number | null; risk: string; implementer: string; checks: number | null; unchecked: number | null; assumptions: number | null; failedRuns: number | null; overall: number | null; verdict: 'met' | 'partly' | 'missed' | null; verdictNote: string | null; correctedBy: string[] }
export function summarise(entries: LedgerEntry[]): { rows: LedgerRow[]; totals: { met: number; partly: number; missed: number; none: number; corrected: number } };
// src/commands/verdict.ts
export function runVerdict(opts: { cwd: string; change: string; verdict: string; terminal: Terminal; now?: Date }): Promise<CommandResult>;
// src/commands/ledger.ts
export function runLedger(opts: { cwd: string; json?: boolean }): CommandResult;
```

**Decisions:**
- `verdict` needs an interactive terminal (exit `2` otherwise). A value other than `met`, `partly`, `missed` → exit `2`. A change that is not archived → exit `1` (`"<id>" is not an archived change`). It asks for a one-line note (required for `partly` and `missed`; a line break ends it), then `[y/N]`. It records no name.
- The latest verdict for an ID wins; all lines stay.
- `correctedBy` lists the archived changes whose `corrects` names the row.
- `ledger` prints rows in ledger order: `<id>  <date>  <risk>  <implementer>  checks <n>  unchecked <n>  assumptions <n>  failed runs <n>  <verdict or ->  [corrected by <ids>]`; a `v` 1 or 2 row prints `overall <n>` in place of the counts. Then `met <n>, partly <n>, missed <n>, no verdict <n>, corrected <n>`. Empty ledger → `No archived changes.` `--json`: `{ rows, totals }`.

- [ ] **Step 1: Failing tests** — `verdict` without a terminal exits `2`, ledger untouched; `verdict x great` exits `2`; an open change → exit `1`; `met` with an empty note is recorded, `missed` with an empty note is refused; the appended line equals the design's example shape; two verdicts → `summarise` uses the second; a change with `corrects: [a]` makes row `a` show `correctedBy: ['b']` and `corrected: 1`; a `v` 2 line appears with its `overall`; a verdict for an ID with no archive line is ignored by `summarise`; `ledger --json` parses.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement, register both. **Step 4:** `npm test`.
- [ ] **Step 5:** README; commit `feat(ledger): verdicts and the ledger summary`.

---

### Task 13: `status`

**Files:**
- Modify: `src/status.ts`, `src/commands/status.ts`
- Test: `tests/status.test.ts`, `tests/commands/status.test.ts`

**Interfaces:**
- Consumes: Tasks 5, 6, 7, 9.
- Produces:

```ts
export interface VerifiedInput { id: string; validationErrors: number; gates: Record<Step2, Gate2>; reviewAsked: boolean; hasSpec: boolean; lastRun: VerifyRun | null; runCurrent: boolean; decision: Decision2 | undefined }
export function nextStepVerified(input: VerifiedInput): Next;
```

**Decisions — first rule that applies:**

| # | Condition | `command` | `who` |
|---|---|---|---|
| 1 | `validationErrors > 0` | `openintend validate` | implementer |
| 2 | latest decision is `reopen` and `intent` is closed | `revise the intent`, then `openintend approve <id>` (owner); note: the reason | implementer |
| 3 | `intent` closed | `openintend approve <id>` | owner |
| 4 | `!hasSpec` | `openintend verify <id>`; note: `derive the spec and implement it first` | implementer |
| 5 | latest decision is `correct` and no newer run | `correct the implementation, then openintend verify <id>`; note: the reason | implementer |
| 6 | no run, or the last run failed or is not current | `openintend verify <id>` | implementer |
| 7 | `reviewAsked` and `review` closed | `openintend review <id>` | owner |
| 8 | otherwise | `openintend archive <id>` | implementer |

- Human output for a flow-2 change: the three gates, the last run line, `Tasks done: <n>`, `Next (<who>): …`. `--json` keys: `change`, `risk`, `flow`, `gates`, `run`, `decision`, `progress`, `next`. The list form works for both flows.

- [ ] **Step 1: Failing tests** — one per row; every command containing `approve` or `review` has `who: 'owner'`; command tests walking a `standard` change (approve → verify → archive) and a `high` one through each rule; `snapshot` identical before and after; old-flow `status` tests untouched.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`.
- [ ] **Step 5:** README; commit `feat(status): next step for intent-first changes`.

---

### Task 14: Guard, hook and `CLAUDE.md`

**Files:**
- Modify: `scripts/ci-guard.mjs`, `scripts/claude-hook.mjs`, `CLAUDE.md`
- Delete: `openintend/dials.yaml`
- Test: `tests/ci-guard.test.ts`, `tests/claude-hook.test.ts`

**Decisions:**
- Guard, for a flow-2 change: finding A is "the `intent` gate was open at the base and is closed at the head"; edits to `design.md`, `tasks.md` and `specs/` are not findings. Finding B also covers `reviews:` of a flow-2 change. Finding C also covers canonical `spec.md` and ledger verdict lines: a pull request may add ledger lines only together with an archive folder for the same ID (verdict lines are always a finding without `owner-step`).
- Hook: also refuses `openintend review` and `openintend verdict`; add `verify`, `review`, `verdict`, `ledger` to its command list; for a flow-2 change with an approval it protects `change.yaml` and `intents/**` only.
- `openintend/dials.yaml` is deleted: the CLI never read it and the design drops dials.
- `CLAUDE.md`: rule 1 names `review` and `verdict`; rule 2 lists, for a flow-2 change, `change.yaml` and `intents/`; rule 3 becomes `gate <change> intent`; "Closing a change" gains the flow-2 form (`verify`, then `archive`; at `high` risk stop for `openintend review` in between); the commands block gains `verify`. Keep the old-flow wording beside it, marked "changes without `flow: 2`".

- [ ] **Step 1: Failing tests** — guard: editing a spec of an approved flow-2 change passes; editing its intent fails; adding a decision fails; a pull request that archives a flow-2 change passes; one that only appends a verdict line fails, and passes as a notice with `GUARD_ALLOW_OWNER_STEP=1`; every existing guard test passes untouched. Hook: `openintend review x` and `openintend verdict x met` are blocked, `openintend verify x` passes, an edit to `specs/cap/spec.md` of an approved flow-2 change passes, an edit to its `intents/cap/intent.md` is blocked.
- [ ] **Step 2:** Run — expected: fail. **Step 3:** Implement. **Step 4:** `npm test`, `node scripts/ci-guard.mjs origin/main`.
- [ ] **Step 5:** Commit `feat(ci): guard and hook rules for intent-first changes`.

---

### Task 15: README and walkthrough

**Files:**
- Modify: `README.md`, `examples/handover/**`, `tests/walkthrough.test.ts`

**Decisions:**
- README leads with the intent-first workflow: who owns which file, the two formats, risk table, gates table, every command (`new`, `validate`, `gate`, `status`, `instructions`, `show`, `approve`, `verify`, `review`, `archive`, `verdict`, `ledger`), `verify.yaml`, the report, the ledger with both `v` 3 lines, and Limits (the three from the design). One section, "Changes opened before the intent-first workflow", keeps the old flow's commands in short form. "Not built yet" drops dials and lists the removal of the old flow and the conversion of this repository's intents.
- The walkthrough in `examples/handover/` becomes: a ten-line intent for the handover note; the agent's spec with checks that run `node --test handover.test.js` by test name; `approve`; `verify`; `archive`; a `partly` verdict (`Cancelled tasks should have been listed.`); a correcting change opened with `--corrects`, amending the outcome, verified and archived; `openintend ledger` showing one `partly`, one corrected.
- `tests/walkthrough.test.ts` replays every `openintend …` line of the walkthrough README as today, with `approveIntentAs` in place of `approve` and a scripted terminal for `verdict`, and uses `shellRunner` for real.

- [ ] **Step 1:** Rewrite the walkthrough README and files; update the test to replay it. Run — expected: fail where the README and the tool disagree; fix whichever is wrong.
- [ ] **Step 2:** Rewrite `README.md`. Check every command and option against `node bin/openintend.js <command> --help`.
- [ ] **Step 3:** `npm test`, `node bin/openintend.js validate`. Commit `docs: the intent-first workflow in the README and the walkthrough`.

---

### Task 16: Close this change

`intent-first` is an old-flow change, so it closes the old way.

- [ ] **Step 1 (agent):** `npm run build && npm test && node bin/openintend.js validate && node bin/openintend.js verify` — expected: all exit `0`.
- [ ] **Step 2 (agent):** Installed-binary smoke test: `npm pack`, install the tarball in a fresh temporary folder, create a project there and run `new`, `instructions spec`, `validate`, `verify <change>` (after writing a one-criterion spec), `status <change>`, `gate <change> intent` (expected: closed, no approval) and `ledger`. Keep the output.
- [ ] **Step 3 (agent):** `node bin/openintend.js fidelity intent-first`; fill every row with status and evidence; set `Implementation:`; record under `## Deviations` every *My call* in this plan and anything done differently; paste the Step 1 and 2 output in full under `## Verification`. Commit `change: fidelity report for intent-first, ready for review`. This pull request holds `fidelity.md` only.
- [ ] **Step 4 (owner — stop):** `openintend fidelity intent-first --review`, then `openintend approve intent-first`.
- [ ] **Step 5 (agent, after the approval):** `node bin/openintend.js archive intent-first`; append the progress line; commit `archive: intent-first`.
