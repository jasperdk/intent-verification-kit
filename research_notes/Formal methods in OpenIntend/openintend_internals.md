# OpenIntend internals: how intent is expressed and checked today

Checkout: `main` at 7b932ba (2026-12-04). All citations are `path:line` in the repository. "Inferred" marks anything not read directly. `dist/` was not built in this checkout, so no CLI command was run; everything below is from reading source, docs and data files.

Orientation (needed for every question): the repository holds **two workflows side by side**. The current one is "intent-first", selected by `flow: 2` in `change.yaml`; the earlier one (five approvals, hand-filled `fidelity.md`, scores) remains for changes opened before it (README.md:999-1068). `openintend new` only creates `flow: 2` changes (README.md:394-395). Checks, `verify`, `verify.yaml` and specs exist **only** in `flow: 2`.

## 1. What is the exact file format of an intent and of a spec (flow: 2)? What kinds of checks exist, how is a check declared, and what does `openintend verify` execute?

### Takeaway
An intent is Markdown with six fixed `##` elements and named `### Outcome:` / `### Constraint:` items, no scenarios; a spec is agent-written Markdown with `### Criterion:` (each with a `Serves:` line and `#### Scenario:` children), `## Constraint Checks` and `## Assumptions`. There is exactly **one kind of check**: a `- CHECK: \`<shell command>\`` line whose command is run through the shell from the project root and passes iff it exits `0` (plus the non-check `CHECK: none (reason)` for constraints only). A check has no name, type, parameters or metadata beyond the command string.

### Cited Findings

**Intent file**
- Schema: sections `Intent`, `Domain Context`, `Outcomes` (items of kind `Outcome`), `Constraints` (items of kind `Constraint`), `Out of Scope`, `Ethical Considerations` — src/intent/intent-file.ts:6-15. The other four elements are prose (README.md:186-188).
- Required elements by risk: `low` = Intent; `standard` = Intent + Domain Context; `high` = all six — src/intent/intent-file.ts:17-21. `low` needs at least one outcome or constraint, `standard`/`high` at least one outcome — src/intent/intent-file.ts:104-117; README.md:297-301.
- An intent may hold no scenarios: a list line starting `GIVEN`/`WHEN`/`THEN` (capitals) or a `#### Scenario:` heading is the error `scenario-in-intent` — src/intent/intent-file.ts:23-26, 119-128; README.md:189-190.
- Names unique case-insensitively; headings in fenced code ignored; an element holding only an HTML comment is empty — README.md:191-193.
- Verbatim example (examples/handover/drafts/intent.md:1-17):

```markdown
# Shift handover

## Intent
When a shift ends, the next one must know what is left to do. Today that is passed on by word of mouth, and things get forgotten.

## Domain Context
A task has a title and a status: open, done or cancelled.

## Outcomes

### Outcome: The next shift knows what is left
Someone coming on shift sees what still has to be done without asking anyone.

## Constraints

### Constraint: Read only
The handover never changes the task list.
```

**Spec file**
- Schema: title prefix `Spec:`; sections `Criteria` (item `Criterion`, child `Scenario`), `Constraint Checks` (item `Constraint`), `Assumptions` (item `Assumption`) — src/intent/spec-file.ts:7-14.
- Location: `openintend/changes/<id>/specs/<capability>/spec.md` (or `delta.md`), and `openintend/intents/<capability>/spec.md` once archived — README.md:199-202, 113-123.
- Verbatim example (examples/handover/drafts/spec.md:1-23):

```markdown
# Spec: shift-handover

## Criteria

### Criterion: The note lists open tasks
Serves: The next shift knows what is left
The handover note SHALL list the title of every open task, one per line, and SHALL NOT list a task that is done.

#### Scenario: One task open, one done
- GIVEN the tasks "Restock gloves" (open) and "Count stock" (done)
- WHEN the handover note is printed
- THEN it lists "Restock gloves" and not "Count stock"
- CHECK: `node --test --test-name-pattern="open tasks" handover.test.js`

## Constraint Checks

### Constraint: Read only
- CHECK: `node --test --test-name-pattern="leaves the tasks unchanged" handover.test.js`

## Assumptions

### Assumption: Cancelled tasks are left off
The intent does not mention cancelled tasks. They are left off the note, because nobody on the next shift has to act on them.
```

- Traceability rules enforced by `validateSpec` (src/intent/spec-file.ts:154-316): every criterion needs `Serves:` naming an existing outcome or constraint (`criterion-without-serves`, `unknown-serves`, :176-195); warning if the criterion body lacks `SHALL`/`MUST` (`criterion-not-normative`, :196-203); every criterion needs a scenario (:204-210); every scenario body must contain the words `when` and `then` (regex `\bwhen\b` / `\bthen\b`, case-insensitive — a purely lexical test, `scenario-not-testable`, :212-218); every scenario needs at least one `CHECK:` line (`scenario-without-check`, :219-225) and may not use `none` (`scenario-check-none`, :226-234); at `standard`/`high` every outcome must be served by some criterion (`outcome-not-served`, :245-255); every constraint must be served by a criterion or listed under Constraint Checks (`constraint-not-covered`, :277-286); every Constraint Checks item needs a `CHECK:` line (:269-275).
- Assumptions are free prose items recording a decision the agent made where the intent was silent (README.md:241-242); they are only checked for duplicate names (spec-file.ts:311-313).

**Check declaration (the only definition there is)**
- Type: `Check = { line } & ({ command } | { none } | { malformed })` — src/intent/spec-file.ts:16-19.
- Recognised by regexes: `CHECK = /^\s*[-*]\s*check:\s*(.*)$/i`, `COMMAND = /^`([^`]+)`$/`, `NONE = /^none\s*\((.+)\)$/i` — src/intent/spec-file.ts:54-56; classified in `toCheck` (:60-67). Anything else after `CHECK:` is `malformed` → error `check-malformed` (:288-299).
- Consequences read from the regex: one command per line, wrapped in single backticks, and the command cannot itself contain a backtick (`[^`]+`); `CHECK:` lines inside fenced code are ignored (spec-file.ts:72-89).
- Verbatim check definition: `- CHECK: \`node --test --test-name-pattern="open tasks" handover.test.js\`` (examples/handover/drafts/spec.md:13). The non-check form: `- CHECK: none (<reason>)` (src/templates.ts:169; README.md:238-240).
- A scenario or constraint item can carry several `CHECK:` lines (spec-file.ts:85-89, 117, 127).

**What `verify <change>` executes**
- Order (src/verify/verify.ts:49-89; README.md:688-701): refuse non-`flow: 2`; refuse a capability with an intent but no spec; validate the change's files — any error means **no command runs and nothing is written** (:63-65); hash merged intent and spec *before* running (:66-68); collect every distinct command of the **merged** spec of every touched capability (:70) — for delta changes the whole merged spec, so untouched criteria are re-checked (README.md:696-699); run; build rows; append run to `verify.yaml`; rewrite `fidelity.md`.
- Execution: `spawnSync(command, { shell: true, cwd, timeout, encoding: 'utf8', maxBuffer: 16 MiB })` — src/verify/run.ts:38-51. Status is `passed` iff `r.status === 0`, `failed` on any other exit or spawn error, `timed out` on `ETIMEDOUT` or `ENOBUFS` (output > 16 MiB) — run.ts:44-50. `CheckStatus = 'passed' | 'failed' | 'timed out'` (run.ts:7).
- Commands run sequentially, each **distinct command string once** in first-seen order (run.ts:53-60; spec-file.ts:318-329). Two scenarios with the same command share one result.
- Time limit: `verify.timeout_seconds` in `openintend/config.yaml`, default 600 s, one global value for all checks — src/project.ts:63-77; README.md:142-149.
- Nothing but exit status is interpreted. stdout/stderr are kept only as a 20-line tail for failures (run.ts:21-32). No parsing of test-runner output, no count of tests executed.
- `ok` requires `results.size > 0 && failures.length === 0` (verify.ts:75): a change must run at least one check. Design anti-goal: "A `verify` that passes when it ran nothing" (docs/superpowers/specs/2026-11-23-intent-first-design.md:55).
- The runner is an injectable function type `Runner = (command, cwd, timeoutMs) => CheckResult` (run.ts:19), passed through `runVerify` options (src/commands/verify.ts:7-13) and `archiveVerified` (src/archive/verified.ts:139); tests use a `passingRunner` stub (tests/helpers/workflow.ts:52-53).
- A source comment anticipates more statuses: "a later status such as `no tests` would be added to this union" — src/verify/run.ts:3-6.

**`verify` without a change (project-wide)**
- Runs every distinct command of every canonical `spec.md`, writes nothing; capability states `passed | failed | pending | skipped` — src/verify/verify.ts:91-159. `pending` = a failing capability touched by an open `flow: 2` change whose intent gate is open (:113-128, :151-156); `skipped` for old format, no spec, or no check (:138-147). Exit 1 only when a capability is `failed`; "Nothing to verify." exits 0 (src/commands/verify.ts:20-35; README.md:718-737). CI runs it on every PR and on `main` (.github/workflows/ci.yml:31-32 of that file; README.md:1099).

**Deltas**: a change may carry `delta.md` instead of a whole intent or spec, with `ADDED`/`MODIFIED`/`REMOVED` items and `REPLACED` prose elements; `validate`, `show`, `verify`, the approval hash and `archive` all read the merged file — README.md:248-289; implemented in src/intent/section-delta.ts (parse :95, check :298, apply :458).

### Inferences
- The spec grammar is a traceability graph: outcome/constraint ← (`Serves:`) criterion → scenario → command. The only machine-interpretable leaf is an opaque shell command; GIVEN/WHEN/THEN text is not parsed beyond the presence of the words "when" and "then".
- Because a check is any shell command, a property-based test run, a model checker (`tlc`, `apalache`), an SMT/proof tool or a model-based test harness can already be invoked as a `CHECK` today with zero changes to OpenIntend, provided it exits non-zero on failure and finishes within the global timeout. What OpenIntend cannot do today is *know* that such a check is of a different kind or strength.
- A check has no stable identity other than its command string; renaming a test or changing a flag makes it a "different" check.

### Gaps
- `src/intent/sections.ts` (the shared heading parser, 191 lines) was not read line by line; heading-level rules are taken from README.md and from how intent-file.ts/spec-file.ts use it.
- No CLI command was run (no `dist/`), so output formats are quoted from README.md and source, not observed.

## 2. What does a check result record (verify.yaml, fidelity.md, ledger)? Is there any notion of check kind, strength of evidence, or coverage of criteria/scenarios by checks?

### Takeaway
Records are thin: `verify.yaml` keeps per-run aggregates and two hashes, `fidelity.md` keeps a per-item status table plus failure tails for the latest run only, and the ledger keeps counts. There is **no notion of check kind or evidence strength** anywhere; "coverage" exists only structurally (every scenario has ≥1 check; every outcome/constraint is served or listed) and as the status `unchecked`.

### Cited Findings
- In-memory `CheckResult`: `command`, `status`, `exitCode`, `durationMs`, `tail` — src/verify/run.ts:9-17. `exitCode` and `durationMs` are **not persisted** anywhere except in `--json` output of the command (src/commands/verify.ts:47-50); `exitCode` appears in the failure heading of `fidelity.md` (src/verify/report.ts:192-196).
- `verify.yaml` run record: `n`, `at`, `by` (`verify` | `archive`), `intent` (hash of merged intent), `spec` (hash of merged spec), `checks`, `passed`, `failed`, `unchecked`, `ok` — src/verify/record.ts:7-20; example README.md:929-941. Runs are appended, numbered max+1 (record.ts:52-57); the file is rewritten whole on each append (`writeFileSync`, record.ts:55). No per-check entries.
- `fidelity.md` (flow 2) is regenerated by every `verify`/`archive` run: columns `Capability | Kind | Item | Served by | Status | Changed`; one row per outcome, criterion, scenario, constraint and assumption of every merged capability — src/verify/report.ts:170-190, 131-135; README.md:894-925. Row kinds: `'outcome' | 'criterion' | 'scenario' | 'constraint' | 'assumption'` (report.ts:9). Row status: `CheckStatus | 'unchecked' | ''` (report.ts:10).
- Status roll-up is "worst of what serves it": rank `timed out` 3 > `failed` 2 > `passed` 1 > `unchecked` 0 (report.ts:31-36). Scenario = worst of its commands (:78-83); criterion = worst of its scenarios (:84); outcome = worst of criteria serving it, `unchecked` if none (:97-109); constraint = worst of serving criteria and its own commands, `unchecked` when all it has is `CHECK: none` (:111-121); assumption has no status (:122-127). README.md:915-921 states the same.
- `Changed` = item new or textually different from the canonical file, ignoring blank lines/trailing whitespace (report.ts:40; README.md:922-923).
- `## Failures` holds each non-passing command with the last 20 lines of output (report.ts:182-188; run.ts:21).
- Ledger `v` 3 archive line fields: `v, type, id, date, risk, implementer, performers, outcomes, criteria, checks, unchecked, assumptions, verify_runs, failed_runs, review, corrects` — src/ledger.ts:23-45, key order fixed in `formatLine` (:142-160). `outcomes/criteria/checks/unchecked/assumptions` count only what the change added or modified (src/verify/report.ts:137-159; README.md:958-959). `review` is `null` below `high`, else `{decision, revisions}` (src/archive/verified.ts:196-199).
- Verdict line: `{v:3, type:"verdict", id, date, verdict: met|partly|missed, note}` — src/ledger.ts:47-55; a person's after-the-fact judgement; "The verdict is the measurement" (README.md:985-988).
- The only place evidence quality affects workflow: at `high` risk a review decision `accept` is refused while any row is `unchecked`; `accept-deviation` with a reason is needed — src/change/gates.ts:122-124, 222-224; README.md:767.
- The README states the weakness outright: "A passing check proves only what the command tests. The agent writes both the scenario and the check, so `verify` cannot show that the intent was met. A command that matches no test, such as a mistyped test name, can still exit `0` and pass." — README.md:985-988; same limit in the design doc (docs/superpowers/specs/2026-11-23-intent-first-design.md:379-381).
- Design goal: "Evidence is something the tool runs, not something typed into a report." — docs/superpowers/specs/2026-11-23-intent-first-design.md:34.
- Old flow, for contrast: `fidelity.md` rows had hand-entered status (`met`, `partial`, `unmet`, `not addressed`) and free-text evidence, with completeness/correctness/consistency/alignment scores and `overall` = lowest of four — README.md:1045-1056; v2 ledger line README.md:1064-1066. This is the only place the word "evidence" is a data field, and it is the workflow being retired (README.md:1074-1076).

### Inferences
- No field in spec, `verify.yaml`, `fidelity.md` or ledger distinguishes an example-based unit test from a property test, a model-checking run or a proof. A change that added a check "kind" or "strength" would touch: the `CHECK:` grammar (spec-file.ts:16-19, 53-67), `CheckStatus`/`CheckResult` (run.ts:7-17), the fidelity table (report.ts:170-190), `VerifyRun` (record.ts:7-20), `ArchiveEvent3` + `formatLine` (ledger.ts:23-45, 142-160), `instructions`/templates (src/templates.ts:142-169, 308-322) and README.md (documentation rule, CLAUDE.md "Documentation").
- "Coverage" today is syntactic: a scenario is covered if it names any command. Nothing verifies that the command exercises the scenario (the README's mistyped-test-name example). The source comment about a future `no tests` status (run.ts:3-6) suggests the authors already see vacuous passes as the next gap.
- Per-check history is not retained: `fidelity.md` is overwritten each run (only snapshots under `reviews/<nn>/` at high risk survive, gates.ts:240-245), so flakiness or per-check trends cannot be reconstructed from repository files.

### Gaps
- No `flow: 2` change has yet been archived in this repository's own ledger: `openintend/ledger.jsonl` has three lines, one unversioned and two `v` 2 (openintend/ledger.jsonl:1-3). No real `verify.yaml` or flow-2 `fidelity.md` exists in the repository; examples come from README.md and the walkthrough (examples/handover/README.md, replayed by tests/walkthrough.test.ts — not read in full).

## 3. How do risk levels change the workflow? Where are they defined?

### Takeaway
Risk is one of `low | standard | high`, declared per change, stored per capability at archive and never lowered. It changes exactly two things in `flow: 2`: which intent elements `validate` requires, and whether a human `review` gate sits between a passing `verify` and `archive` (only at effective `high`). It does **not** change what checks are required or how they run, apart from `outcome-not-served` being skipped at `low`.

### Cited Findings
- Type `Risk = 'low' | 'standard' | 'high'` — src/intent/types.ts:12; ordered list `RISKS` and `higherRisk` — src/project.ts:7, 42-44.
- Sources: `risk:` in `change.yaml` (README.md:293-294, 312-317); `default_risk` in `openintend/config.yaml`, `standard` when omitted (src/project.ts:56-61); `openintend/intents/<capability>/capability.yaml` holding the single key `risk`, written by `archive` (README.md:151-152; src/archive/verified.ts:208).
- Effective risk = higher of the change's risk and the stored risk of every existing capability it touches — src/change/capabilities.ts:203-209; stored risk never drops — src/change/merged.ts:69-76; README.md:303-308.
- Effect on intent content: src/intent/intent-file.ts:17-21, 104-117; README.md:297-301.
- Effect on spec: outcomes must be served only when `risk !== 'low'` — src/intent/spec-file.ts:245-255.
- Effect on gates: `reviewGate` returns open with note `not asked at this risk` unless risk is `high` — src/change/gates.ts:49-59; gate table README.md:348-355. At `high`, `archive` also refuses without an open review gate (src/archive/verified.ts:92-102).
- Effect on agent procedure: "At `high` risk the agent stops after a passing `verify` and says the owner needs to run `openintend review <id>`; only after the owner accepts does it run `archive`" — CLAUDE.md, "How work is organised".
- Review decisions at `high`: `accept`, `accept-deviation`, `correct`, `reopen` — src/change/load.ts:10-11; meanings README.md:765-770.
- `force_high` path rules: this repository's own config lists `force_high: ["src/gates/**", "src/ledger/**"]` (openintend/config.yaml:4-6) but the key is ignored by the CLI — README.md:1081-1082. Original design intent for it: docs/superpowers/specs/2026-11-21-openintend-design.md:143-144, deferred at :288-290.
- Dials / earned autonomy were dropped: non-goal "Risk dials and earned autonomy. Risk class alone decides what a person is asked." — docs/superpowers/specs/2026-11-23-intent-first-design.md:42; "Dials are dropped entirely" (:409).
- All three canonical capabilities of this repository are stored at `risk: high` (openintend/intents/governed-workflow/capability.yaml:1, intent-format/capability.yaml:1, openintend/capability.yaml:1).
- Design statement: "Changes to gates, approvals and the ledger are high risk" — docs/superpowers/specs/2026-11-21-openintend-design.md:302-303.

### Inferences
- Risk is currently a dial on *human attention* only. There is no rule of the form "at `high`, a constraint may not be `CHECK: none`" or "at `high`, checks of kind X are required"; the closest is that `accept` is refused while a row is `unchecked` (gates.ts:222-224), which a person can override with `accept-deviation`. Risk class is therefore the natural existing hook for requiring stronger evidence (e.g. a property/model check for constraints at `high`), and it would follow the existing pattern of risk-dependent `validate` rules (intent-file.ts:17-21; spec-file.ts:245).
- Because every existing capability here is stored `high`, any change to OpenIntend itself runs at effective `high`.

### Gaps
- None material; `asRisk` use in `loadChange` beyond line 120 of src/change/load.ts was not read.

## 4. Which parts of OpenIntend itself are state machines or have invariants that could be modelled or property-tested? What tests exist today, and is any property-based or model-based testing used? Which dev dependencies exist?

### Takeaway
The gate logic is a small, pure, explicitly rule-ordered state machine over (approvals, review decisions, verify runs, four content hashes); archive is a check–run–recheck–publish protocol with documented non-atomicity; the ledger is append-only with prefix checking in CI. All of it is tested with example-based vitest tests (46 test files, about 12,400 lines); there is **no property-based, fuzz or model-based testing** and no library for it (`devDependencies`: `@types/node`, `typescript`, `vitest` only).

### Cited Findings

**Hashes (the state the gates read)** — src/change/hashes.ts:11-20, 37-70
- `approval` = sha256 of `['intent-first', id, risk, corrects, capabilities, sorted intent/delta file contents]` (:49-56) — excludes `implementer`, `performers`, the spec, `design.md`, `tasks.md` (README.md:357-364).
- `base` = canonical `intent.md` of every capability under the change's `intents/` as it is now (:57-62).
- `intent`, `spec` = merged intent / merged spec of every touched capability (:63-69).
- Old flow: chained step digests intent → design → tasks → fidelity → archive, each including the previous — src/change/digest.ts:42-57.

**Gate state machine (flow 2)** — src/change/gates.ts
- Steps `['intent', 'review', 'archive']` (:23); `Gate2` is open (with by/at/note) or closed with a reason (:25).
- `intent` (:36-47): closed `no approval` → `superseded by reopen` (latest approval seq must be strictly greater than every `reopen` decision seq, :39-43) → `stale` (digest ≠ `hashes.approval`) → `canonical changed` (base ≠ `hashes.base`) → open.
- `review` (:49-59): open if risk ≠ high; else `intent closed` → `no review` → `decided <decision>` (latest not accept/accept-deviation) → `stale` (decision's intent/spec hashes ≠ current) → open.
- `archive` (:61-71): first closed earlier gate's reason → `no verify run` → `last verify run failed` → `verified against other files` → open.
- Recording invariants: `recordIntentApproval` refuses if the hashes shown to the person no longer hold (:94-120); `recordDecision` refuses if intent/spec hashes, latest run number or `fidelity.md` text changed while asked (:190-218), re-applies `reviewBlocker` (:147-167, :219-220), refuses `accept` with unchecked rows (:222-224), and binds the decision to `hashes.intent`, `hashes.spec` and `run.n` (:226-236). After `correct`, a newer verify run is required before the next review (:161-165).
- Sequence numbers: approvals and decisions share one `seq` counter via `nextSeq(change)` (gates.ts:110, 227; src/change/load.ts imports at gates.ts:18).
- Old-flow gate: `gateStatus` with reasons `no approval | stale | superseded by reopen` — src/change/approvals.ts:7-38. Note the comparison differs: old flow `approval.seq < lastReopen` (:35), flow 2 `approval.seq <= max(reopens)` (gates.ts:41).
- "Next step" is a second, derived state machine: an ordered first-match rule list — src/status.ts:104-139; table README.md:548-557.

**Archive protocol (flow 2)** — src/archive/verified.ts
- `check()` collects every refusal without running anything (reads only): touched capabilities, reserved names, delta issues, missing spec, publish-target and destination blocks, gates at effective risk, performers, `corrects` in ledger; and computes a `fingerprint` over `change.yaml` bytes, hashes, risk, stored risks and merged texts (:48-127).
- `archiveVerified` (:139-215): `before = check` → any refusal: run nothing, write nothing (:140-142) → `verifyChange(..., 'archive', ...)` records a run (:144) → failing: refuse, only the run and `fidelity.md` were written (:153-162) → `after = check`; refuse if fingerprint differs, run hashes differ from `before.hashes`, or risk unreadable (:164-177) → write merged `intent.md` (only if the change supplies it), `spec.md`, `capability.yaml` (:203-209) → `renameSync` change folder into `changes/archive/YYYY-MM-DD-<id>/` (:210-212) → append ledger line last (:213).
- Stated non-atomicity: "Archive is not safe against interruption or concurrent use" — README.md:994-997; src/archive/publish.ts:11-15.
- Idempotence claim: running `archive` again on an archived change does nothing and exits 0 — README.md:846.
- Old-flow archive: `preflight` (reads only) then `publish` — src/archive/preflight.ts:229, src/archive/publish.ts:16-26.

**Ledger invariants** — src/ledger.ts
- "Append one line. Existing bytes are never rewritten." (`appendFileSync`, :163-168). Line kinds `legacy | event | verdict | unknown` (:59-69, :91-98). A verdict or unknown line never makes an ID archived (`findEntry`, :104-107; README.md:970-973). Latest verdict wins; first archive line of an ID wins (:212-252). A non-JSON line is a `UsageError`, exit 2 (:76-84).
- `new` refuses an ID that is open, in the ledger, or has an archive folder (README.md:422-426).

**CI guard invariants** — scripts/ci-guard.mjs (compares base worktree with head)
- A. A gate open at base must still be open at head; for `flow: 2` only `intent` (:26-28, :122-134).
- B. `approvals:` / `reviews:` of any open change unchanged; `reviews/` folder unchanged (:136-151).
- C. Ledger: `after.startsWith(before)` (append-only by prefix, :171-173); no added verdict line (:177-180); every added archive line belongs to a change archived in this PR (:181-184); each archived change has exactly one new ledger line (:188-192); archive folder changes only inside newly created archive folders (:194-199); canonical `intent.md`/`spec.md`/`capability.yaml` changes only when a newly archived change holds the corresponding source file (:201-223).
- `GUARD_ALLOW_OWNER_STEP=1` (label `owner-step`) downgrades findings to notices (:16-17, :225; .github/workflows/ci.yml guard step).
- Local mirror: `scripts/claude-hook.mjs` refuses the owner-only commands and edits to protected files (CLAUDE.md, "Rules that are never broken"; exports at scripts/claude-hook.mjs:51, 211, 232, 314). Stated limit: the hook does not see files written by a shell command (CLAUDE.md).
- Stated trust limit: approvals, reviews and verdicts "are records, not proof"; anyone with write access can edit `change.yaml` or the ledger (README.md:989-993).

**Other invariant-bearing pure functions**
- Delta application: merged = canonical with delta applied; checks for ADDED-exists / MODIFIED-or-REMOVED-missing — src/intent/section-delta.ts:298, 458; README.md:276-285.
- Parsers never throw; they keep what they cannot place and a `validate*`/`check*` function reports `Issue`s with code and line — CLAUDE.md "Conventions"; `Issue` at src/intent/types.ts:61-66.
- Status roll-up lattice — src/verify/report.ts:31-36.
- Risk monotonicity — src/change/merged.ts:69-76.

**Tests today**
- Runner: vitest 5, `include: ['tests/**/*.test.ts']`, `globalSetup: ['tests/helpers/build.ts']` (builds first; tests run the built binary) — vitest.config.ts:1-8; CLAUDE.md "Commands".
- 46 `*.test.ts` files mirroring `src/`, about 12,400 lines including 4 helpers (counted with `wc -l`); roughly 900 `it(`/`test(` call sites (grep count, approximate). Largest: tests/intent/section-delta.test.ts (864 lines), tests/commands/validate.test.ts (742), tests/archive/archive.test.ts (656), tests/intent/delta.test.ts (645), tests/intent/spec-file.test.ts (511).
- Gate/hash/archive tests: tests/change/gates.test.ts (332), tests/change/hashes.test.ts (129), tests/change/approvals.test.ts (278), tests/archive/verified.test.ts (419), tests/ci-guard.test.ts (276), tests/claude-hook.test.ts (292), tests/status.test.ts (288, suites named "nextStep, first rule that applies" :118 and "nextStepVerified, first rule that applies" :225), tests/ledger.test.ts (121).
- Verify tests: tests/verify/run.test.ts (44), record.test.ts (41), report.test.ts (133), tests/commands/verify.test.ts (362).
- Self-hosting tests: the repository's own intents must validate, and no recorded old-flow approval may be stale — tests/self.test.ts:11-17, 26-38. End-to-end: tests/walkthrough.test.ts replays examples/handover/README.md (README.md:66-69).
- Test doubles: temporary projects (tests/helpers/project.ts), `passingRunner` and `makeVerified`/`decideAs` as a labelled `test:reviewer` — tests/helpers/workflow.ts:52-73; CLAUDE.md "Conventions".
- Property/model-based testing: none. `package.json` has no `fast-check` or similar (package.json devDependencies: `@types/node ^26.6.6`, `typescript ^7.0.2`, `vitest ^5.1.1`); `grep -ril` for `fast-check|fuzz|Math.random` over `tests/` found no use (one case-insensitive hit for the word group in tests/commands/review.test.ts is not a PBT use — not inspected further; `Math.random` has zero hits).
- CI: build, test, `validate`, `verify`, and on PRs the guard — .github/workflows/ci.yml (steps `npm ci` … `Workflow guard`).

### Inferences
- Candidate properties directly readable from the code (none is tested as a property today):
  1. *Gate monotonicity under edits*: any byte change to `change.yaml` (`id`/`risk`/`corrects`/`capabilities`) or a file under `intents/` closes `intent`; edits to spec/design/tasks never do (hashes.ts:49-56).
  2. *Gate implication*: `archive.open ⇒ review.open ⇒ intent.open` (at high risk) (gates.ts:49-71).
  3. *No stale publication*: `archive` publishes only if the latest run passed on exactly the hashes approved/reviewed (verified.ts:164-177).
  4. *Reopen supersedes*: after a `reopen` at seq k, `intent` is closed until an approval with seq > k (gates.ts:39-43).
  5. *Ledger prefix/append-only* and "exactly one archive line per archived change" (ledger.ts:163-168; ci-guard.mjs:171-192).
  6. *Risk never decreases* across archives (merged.ts:69-76).
  7. *Parser totality*: `parseSpec`/`parseIntentFile`/`parseSectionDelta` never throw on arbitrary strings (CLAUDE.md convention) — a classic fuzz/PBT target.
  8. *Delta round-trip*: applying a valid delta yields a file that validates and whose changed items equal the delta's items (section-delta.ts:458).
  9. *Roll-up lattice*: row status is the max over served statuses in the order timed out > failed > passed > unchecked (report.ts:31-36).
  10. *`nextStepVerified` agrees with the gates*: e.g. it returns `archive` only when all three gates are open (status.ts:104-139).
- The gate functions are pure over a small `Change` + `Hashes` + `VerifyRun[]` value, and the `Runner` is injectable, so a stateful model-based test (commands: edit intent, edit spec, approve, verify pass/fail, review ×4 decisions, archive) could drive the real code in temp projects using the existing helpers without new production code. A TLA+/Alloy-style model of the three gates plus `reopen`/`correct` loops would be small (inferred from the state above: on the order of a few variables — latest approval seq/digest/base, decisions list, latest run ok/hashes, current four hashes).
- The seq comparison difference between flows (`<` vs `<=`) and the "tied seq" comment (gates.ts:40) show an edge case that was found by reasoning rather than by generated tests.
- Non-atomic archive (three writes: canonical files, rename, ledger append) is an acknowledged crash-consistency gap; it is the part where a model of interleavings/crash points would say something the example tests cannot.

### Gaps
- Test bodies were not read; test counts and focus are from file names, sizes and `describe` titles.
- `src/archive/preflight.ts` (327 lines), `src/commands/approve.ts`, `review.ts`, `archive.ts`, `status.ts` and `scripts/claude-hook.mjs` were not read in full; their behaviour is cited from README.md and CLAUDE.md.

## 5. What constraints would limit integration?

### Takeaway
Hard project rules: only `commander` and `yaml` as runtime dependencies, Node ≥ 26, strict ESM TypeScript, parsers never throw, commands return `CommandResult` with exit codes 0/1/2, test-first, README must document every format/command change in the same PR, and — for work on this repository — changes to gates/approvals/ledger are `high` risk and go through OpenIntend's own gated workflow.

### Cited Findings
- "Runtime dependencies are `commander` and `yaml`. Do not add another." — CLAUDE.md "Conventions"; package.json `dependencies`: `commander ^15.1.0`, `yaml ^2.9.1`. Dev dependencies are not restricted by that sentence (package.json `devDependencies`).
- `engines.node >= 26` — package.json; CI uses Node 26 (.github/workflows/ci.yml).
- Strict ESM (`NodeNext`), relative imports end in `.js`; `dist/` not committed — CLAUDE.md "Conventions".
- Parsers never throw; issues carry a code and a line — CLAUDE.md "Conventions"; restated as a design constraint in docs/superpowers/specs/2026-11-23-intent-first-design.md:61-62 ("no new runtime dependency").
- Commands return `CommandResult` and never print or exit; exit codes `0` success, `1` refusal/check failure, `2` usage or broken project file — CLAUDE.md "Conventions"; src/project.ts:9-16, 79-87.
- Documentation rule: a change that adds/removes/alters a command, option, exit code, file format or the workflow updates README.md in the same PR — CLAUDE.md "Documentation".
- Test-first — CLAUDE.md "Conventions".
- Original-design constraint: plain files, "no database, no network calls, no telemetry" — docs/superpowers/specs/2026-11-21-openintend-design.md:57; "Git stays optional" — docs/superpowers/specs/2026-11-23-intent-first-design.md:64.
- Non-goals of the current design that bound scope: "A second agent that reviews the first"; "A sandbox for the commands `verify` runs" — docs/superpowers/specs/2026-11-23-intent-first-design.md:43-44. Anti-goal: "A file a person approves that describes behaviour case by case. That is a specification under another name." (:53-54).
- Ownership rule that bounds where formal artefacts may live: a person approves only the intent and `change.yaml`; spec, design, tasks are agent-written and unapproved — README.md:93-100; docs/superpowers/specs/2026-11-23-intent-first-design.md:32-33.
- Agents may not record approvals, reviews or verdicts, nor edit approved files, the ledger, canonical intents or the archive — CLAUDE.md "Rules that are never broken" 1-4.
- Backward compatibility: old-format canonical files and `v` 1/2 ledger lines must stay readable — README.md:968-973, 1074-1076; design constraint docs/superpowers/specs/2026-11-23-intent-first-design.md:63.
- Execution constraints on checks: sequential, one global timeout (default 600 s), 16 MiB output cap, run with the caller's permissions, no sandbox — src/verify/run.ts:22, 38-51; src/project.ts:63-77; README.md:980-982. CI job has `timeout-minutes: 10` (.github/workflows/ci.yml).
- Check command syntax cannot contain a backtick — src/intent/spec-file.ts:55.

### Inferences
- A property-testing library (e.g. `fast-check`) for OpenIntend's own test-suite would be a **dev** dependency and so is not excluded by the runtime-dependency rule as written; anything OpenIntend ships to users must work with `commander` + `yaml` + Node built-ins only. External verifiers (TLC, Alloy, Z3, Dafny, etc.) can only be reached as shell commands inside `CHECK:` lines, i.e. as the user's own tooling, not as OpenIntend dependencies.
- The anti-goal against person-approved case-by-case behaviour descriptions (design :53-54) constrains *where* a formal property could sit: a formal invariant attached to an intent **constraint** would be person-approved; a formal model in the spec would be agent-derived and unapproved. The design does not discuss this; the tension is an inference.
- Long-running model checks collide with the single 600 s default and the 10-minute CI job unless timeouts are raised (config supports only one global value).
- Any change to the `CHECK:` grammar, `verify.yaml`, `fidelity.md` or ledger shape is a file-format change and therefore needs README.md updates and (ledger) a new `v` or additive keys with fixed key order (ledger.ts:142-160).

### Gaps
- `tsconfig.json` was not read; strictness is cited from CLAUDE.md.

## 6. Do README.md or docs/superpowers/ mention anything not built yet, or any roadmap item related to checks, evidence, properties or verification?

### Takeaway
Nothing in README.md or docs/superpowers/ mentions formal verification, property-based testing, model checking, mutation testing or check kinds. The "Not built yet" list is about retiring the old workflow, converting this repository's own intents to intent-first specs, `init`/agent skills, and `force_high`/inherited intents. The only forward-looking verification hints are a source comment about a future `no tests` check status and the acknowledged limit that a passing check proves only what the command tests.

### Cited Findings
- README "Not built yet" (README.md:1070-1082): (1) removing the earlier workflow; (2) "Converting this repository's own intents to the intent-first format, with specs whose checks point at the existing tests. Until then they are old-format"; (3) `init` and installed agent skills; (4) `force_high` path rules and inherited intents in `config.yaml` — "The keys may appear in a config file but are ignored."
- Planned "change 2": "Convert this repository's own three intents to the new format, with checks pointing at the existing tests, and remove the old flow … `high` risk: the first run of the experiment" — docs/superpowers/specs/2026-11-23-intent-first-design.md:358.
- Current state consistent with that: `openintend/intents/` holds only `intent.md` + `capability.yaml` for `governed-workflow`, `intent-format`, `openintend` (no `spec.md`; `git ls-files`), and the intents are old-format with `### Criterion:` items inside the intent (e.g. openintend/intents/governed-workflow/intent.md:53-355 criterion headings, :400-436 constraint headings).
- Open changes on `main`: `intent-first` (old flow, `risk: high`, approvals for intent/design/tasks only — openintend/changes/intent-first/change.yaml:1-25; all 15 tasks listed in progress.md) and `deltas-and-authoring` (has a `fidelity.md`). Neither has `flow: 2`.
- Future status hint: "a later status such as `no tests` would be added to this union" — src/verify/run.ts:3-6.
- Deferred from the original target design: "per-agent dials, the evidence reader, per-step review scores, `force_high`, locking and recovery from an interrupted archive … are the target design and are deferred to later changes" — docs/superpowers/specs/2026-11-21-openintend-design.md:288-290. An open question there: "Whether correctness evidence is read from a test reporter or entered by hand in the first version" (:312-313). The intent-first design then dropped dials entirely (2026-11-23 design :42, :409) and made evidence "something the tool runs" (:34).
- Hierarchy/inherited intents: "`config.yaml` may list `inherits:` paths to domain or organisation intent folders. Inherited constraints and ethical considerations are merged in for `validate`" — docs/superpowers/specs/2026-11-21-openintend-design.md:262-263 (section "Hierarchy and promotion (last)", :260); not built (README.md:1081-1082).
- Design "Left to the builder" for intent-first includes "How much command output `verify` keeps and where" — docs/superpowers/specs/2026-11-23-intent-first-design.md:389 (resolved as a 20-line tail in `fidelity.md`).
- Limits acknowledged as permanent rather than roadmap: README.md:978-997.

### Inferences
- Because the project-wide `verify` skips old-format capabilities and capabilities without a spec (verify.ts:138-147), and all three canonical capabilities here are old-format without specs, `node bin/openintend.js verify` in this repository currently has nothing to run and prints "Nothing to verify." (inferred from code and file listing; not executed).
- "Change 2" is the first point at which OpenIntend's own gate/ledger/archive behaviour will be expressed as intent-first specs with `CHECK:` lines pointing at tests. That is the natural moment to introduce property-based or model-based checks for the invariants in question 4, since those specs do not exist yet and will be written by an agent under a `high`-risk, reviewed change.
- The "evidence reader" (reading a test reporter) deferred in the original design is the nearest prior idea to recording *what* a check actually exercised; it was never built and is not in the current "Not built yet" list.

### Gaps
- The three plan documents under docs/superpowers/plans/ (2026-11-21-deltas-and-authoring.md, 2026-11-21-openintend-seed-and-validate.md, 2026-11-26-intent-first.md) were not read. A case-insensitive grep over all of `docs/` for `property-based|fast-check|model check|formal|mutation|fuzz|no tests|invariant` returned no matches, so none of the five documents uses those terms; other roadmap remarks in the plans cannot be excluded.
- Open GitHub issues and pull requests were not consulted (repository files only).
