# Loop Contract Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the loop contract: `openintend loop <change>` says whether an agent may stop, counts rounds against a budget the owner approved, `openintend block` hands back to the owner, and the ledger records what the loop cost.

**Architecture:** Loop events live in `loop.yaml` beside `verify.yaml`, written only by the CLI (`src/loop/record.ts`). A pure function turns a change and its events into a loop state (`src/loop/state.ts`); `nextStepVerified` in `src/status.ts` gains a block rule and a budget rule, so `status`, `loop` and `approve` read one decision. Nothing harness-specific is in `src/`; harness wiring is README recipes.

**Tech Stack:** TypeScript (NodeNext, strict), Node 26, vitest, commander, yaml. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-04-loops-design.md`. Once the change `loop-contract` exists, its approved `intents/` and its `design.md` are the authority: where this plan and they differ, they win. Task numbers here become the numbers in the change's `tasks.md`.

## Global Constraints

- **Precondition:** `generated-invariant-tests` is archived before Task 1 starts.
- `node bin/openintend.js gate loop-contract intent` must exit `0` before Task 2 or any later task starts.
- **Do not edit** `change.yaml` or anything under `intents/` in `openintend/changes/loop-contract/` after the owner's approval. If one looks wrong, stop and say so.
- `approve`, `review` and `verdict` are the owner's. No task runs them or calls `recordIntentApproval` or `recordDecision` outside `tests/`.
- After every task: `npm run build`, `npm test`, `node bin/openintend.js validate` and `node bin/openintend.js verify` exit `0`, and `- <n>. <task title>` is appended to `openintend/changes/loop-contract/progress.md` in the same pull request.
- Test-first: write the tests, see them fail, then implement.
- Commands return a `CommandResult` and never print or call `process.exit`. `UsageError` → exit `2`, `Refusal` → exit `1`.
- **A change without `loop.max_rounds` hashes exactly as today**, and a change without `flow: 2` is untouched. `loop` and `block` on a change without `flow: 2` are exit `2`.
- `gate`, `verify` and `archive` do not read blocks or the budget.
- `status` writes nothing.
- Runtime dependencies stay `commander` and `yaml`. Relative imports end in `.js`.
- Every task that adds or changes a command, option, exit code or file format adds its README entry in the same pull request; Task 11 does the introduction, recipes and walkthrough.
- Commit subjects: `feat(<area>): …`, `fix(<area>): …`, `docs: …`, `test: …`; `change:` and `archive:` for workflow steps.

## Review Focus

Conditions the design implies but does not list a test for. Each has its test in the task named.

1. **A harness asks again and again while waiting for the owner.** Expected: `loop.yaml` gains one stop event, not one per call. → Task 5.
2. **A `loop.yaml` that was edited by hand or cut short** (not a list, an unknown `type`, a round without `at`). Expected: exit `2` naming the file; never an answer of `stop` or `continue`. → Tasks 2 and 5.
3. **Approvals recorded before this change.** Expected: this repository's own open changes, and a fixture change without `loop:`, are still `open` after the hash learns the key. → Task 3.
4. **The checks pass on the last round of the budget.** Expected: the answer is `continue` with `openintend archive <id>` (or `stop (owner)` for the review), never `stop (budget)`. → Task 4.
5. **A block that is answered, then a second block.** Expected: an approval or a lift ends the first; the second stands; `--lift` with no standing block is exit `1` and writes nothing. → Tasks 4 and 6.

## File Structure

| File | Responsibility |
|---|---|
| `src/loop/record.ts` (create) | `loop.yaml`: read, validate shape, append |
| `src/loop/state.ts` (create) | Pure: rounds since the owner's latest record, standing block, budget spent; the answer for a next step |
| `src/change/load.ts` (modify) | `maxRounds` on `Change`, from `loop.max_rounds` |
| `src/change/hashes.ts` (modify) | The approval hash takes `maxRounds` only when set |
| `src/project.ts` (modify) | `loopMaxRounds(root)`: `loop.max_rounds` in `config.yaml`, default `20` |
| `src/status.ts` (modify) | Two rules in `nextStepVerified`; `stop` on `Next` |
| `src/commands/loop.ts`, `src/commands/block.ts` (create) | The two new commands |
| `src/commands/status.ts` (modify) | Export `verifiedInputOf`; the `Loop:` line and `"loop"` in JSON |
| `src/commands/new.ts`, `src/templates.ts` (modify) | `--max-rounds`; the key in `change.yaml`; `instructions loop` |
| `src/commands/approve.ts` (modify) | Approve again on a stopped loop; the budget line in the prompt |
| `src/ledger.ts`, `src/archive/verified.ts`, `src/commands/ledger.ts` (modify) | Four keys on the `v: 3` archive line; a `rounds` column |
| `scripts/claude-hook.mjs`, `scripts/ci-guard.mjs` (modify) | `loop.yaml` is CLI-written |
| `tests/loop/`, `tests/commands/loop.test.ts`, `tests/commands/block.test.ts` (create) | Mirror `src/` |

---

### Task 1: Open the change and draft its intent

**Files:**
- Create: `openintend/changes/loop-contract/` via `node bin/openintend.js new loop-contract --risk high --implementer agent:claude --capability loops`
- Create: `openintend/changes/loop-contract/intents/loops/intent.md`

- [ ] **Step 1:** Confirm `generated-invariant-tests` is in `openintend/ledger.jsonl`. If not, stop and say so.
- [ ] **Step 2:** Run the `new` command above on a branch cut from `main`.
- [ ] **Step 3:** Write `intent.md` in the intent-first format, all six elements (`high` risk), from the design: the Intent from "Intent and why"; outcomes for the four exits, the owner-set budget, the blocked exit, `status` and `loop` agreeing, the ledger showing the loop's cost, and tested recipes; constraints from "Constraints" and "Anti-goals" (one each for: no harness code in `src/`, existing approvals hold, a passing loop asks the owner nothing new, an agent cannot give itself rounds, `gate`/`verify`/`archive` unchanged); Out of Scope from "Non-goals"; Ethical Considerations from "Limits" (the count is a record, the agent writes the checks it loops against). No scenarios and no GIVEN/WHEN/THEN: `validate` refuses them in an intent.
- [ ] **Step 4:** `node bin/openintend.js validate` exits `0`. Commit as `change: open loop-contract`, open the pull request.
- [ ] **Step 5:** **Stop.** Tell the owner to run `openintend approve loop-contract`. Nothing below starts until `node bin/openintend.js gate loop-contract intent` exits `0`.
- [ ] **Step 6:** After the approval, write `specs/loops/spec.md` (criteria with `Serves:`, scenarios whose `CHECK:` lines name the vitest tests of Tasks 2 to 11), `design.md` (the design document's "Design" section, by reference and summary) and `tasks.md` (Tasks 2 to 12 of this plan as `## <n>. <title>` sections). Run `node scripts/task-issues.mjs loop-contract --dry-run`, then without `--dry-run`.

### Task 2: The loop record

**Files:**
- Create: `src/loop/record.ts`
- Test: `tests/loop/record.test.ts`

**Interfaces:**
- Produces:

```ts
export type StopReason = 'archived' | 'owner' | 'budget' | 'blocked';
export type LoopEvent =
  | { n: number; at: string; type: 'round'; run: number | null }
  | { n: number; at: string; type: 'stop'; reason: StopReason }
  | { n: number; at: string; type: 'block'; reason: string; item?: string }
  | { n: number; at: string; type: 'lift' };
export type NewLoopEvent = LoopEvent extends infer E ? (E extends LoopEvent ? Omit<E, 'n'> : never) : never;
/** The events of a change's loop.yaml, a list under `events:`. No file is []. A broken file is a UsageError. */
export function readEvents(changeDir: string): LoopEvent[];
/** Append an event, numbered one past the highest recorded. */
export function appendEvent(changeDir: string, event: NewLoopEvent): LoopEvent;
```

- [ ] **Step 1: Write the failing tests** in `tests/loop/record.test.ts`, in a temporary folder:
  - `no file reads as no events`: `readEvents(dir)` equals `[]`.
  - `events are numbered from 1 and kept in order`: append a round, a block with `item`, a lift; `readEvents` returns them with `n` 1, 2, 3 and the fields given.
  - `a broken file is a usage error naming it`: for each of `events: 3`, `events: [{ n: 1, type: "round" }]` (no `at`), `events: [{ n: 1, at: "x", type: "pause" }]`, a stop with `reason: "tired"` and a block with an empty `reason`, `readEvents` throws `UsageError` whose message contains `openintend/changes/<folder>/loop.yaml`.
  - `an empty file reads as no events`.
- [ ] **Step 2:** `npx vitest run tests/loop/record.test.ts` fails: module not found.
- [ ] **Step 3: Implement** `src/loop/record.ts` on the pattern of `src/verify/record.ts` (`readYaml`, `stringify`, `writeFileSync`). Unlike `isRun`, validate every field of every event type.
- [ ] **Step 4:** The test file passes.
- [ ] **Step 5:** Add `loop.yaml` to the README's project layout and a "`loop.yaml`" subsection with the design's example. Commit `feat(loop): the loop record`.

### Task 3: The budget key

**Files:**
- Modify: `src/change/load.ts`, `src/change/hashes.ts`, `src/project.ts`, `src/commands/new.ts`, `src/templates.ts`, `src/cli.ts`
- Test: `tests/change/load.test.ts`, `tests/change/hashes.test.ts`, `tests/commands/new.test.ts`, `tests/self.test.ts` (existing files; use the names that exist under `tests/change/`)

**Interfaces:**
- Produces: `Change.maxRounds: number | null` (from `loop.max_rounds`; `null` when the key is absent); `loopMaxRounds(root: string): number` in `src/project.ts` (config `loop.max_rounds`, default `20`); `NewOptions.maxRounds?: string`.

- [ ] **Step 1: Write the failing tests:**
  - load: `loop: { max_rounds: 7 }` gives `maxRounds === 7`; no key gives `null`; each of `0`, `-1`, `2.5`, `"many"`, and `loop: 5` is a `UsageError` naming `loop.max_rounds` and the file.
  - hashes: `a change without the key hashes as before`: build a `flow: 2` fixture, record `changeHashes(change).approval`, and assert it equals the value computed by the code on `main` for the same fixture (hard-code that digest in the test after computing it once before the change). `the key is part of the approval`: two fixtures differing only in `max_rounds` 7 and 8 have different `approval` hashes; `intent`, `spec` and `base` are equal.
  - self: this repository's open `flow: 2` changes still report the `intent` gate as they did (the existing self test covers it; run it).
  - new: `new x --capability c` writes `loop:\n  max_rounds: 20`; with `loop: { max_rounds: 5 }` in `config.yaml` it writes `5`; `--max-rounds 3` writes `3`; `--max-rounds 0` and `--max-rounds x` exit `2` and create nothing; a config value that is not a positive integer exits `2`.
- [ ] **Step 2:** Run those files; the new tests fail.
- [ ] **Step 3: Implement.** In `changeHashes`, append `['loop', change.maxRounds]` to the hashed array only when `change.maxRounds !== null`. `loopMaxRounds` follows `verifyTimeoutMs`. `changeYaml` in `src/templates.ts` takes `maxRounds` and writes the key after `flow: 2`. Register `--max-rounds <n>` on `new`.
- [ ] **Step 4:** The files pass; `npm test` passes.
- [ ] **Step 5:** README: the `change.yaml` key, the config key, `new --max-rounds`, and "what an approval covers" gains the budget. Commit `feat(change): a round budget the owner approves`.

### Task 4: Loop state and the two next-step rules

**Files:**
- Create: `src/loop/state.ts`
- Modify: `src/status.ts`
- Test: `tests/loop/state.test.ts`, `tests/status.test.ts`

**Interfaces:**
- Consumes: `LoopEvent`, `StopReason` (Task 2); `Change.maxRounds` (Task 3).
- Produces:

```ts
// src/loop/state.ts
export interface LoopState {
  /** Rounds since the owner's latest approval or review decision. */
  round: number;
  maxRounds: number | null;
  /** The standing block, or null. */
  blocked: { reason: string; item?: string } | null;
  /** maxRounds is set and round has reached it. */
  budgetSpent: boolean;
}
export function loopState(change: Change, events: LoopEvent[]): LoopState;
export type LoopAnswer = { answer: 'continue' } | { answer: 'stop'; reason: Exclude<StopReason, 'archived'> };
export function loopAnswer(next: Next): LoopAnswer;

// src/status.ts
export interface Next { command: string; who: Who; then?: {...}; note?: string; stop?: 'blocked' | 'budget' }
export interface VerifiedInput { /* existing fields */ loop: LoopState }
```

- [ ] **Step 1: Write the failing tests.**
  `tests/loop/state.test.ts` (build `Change` objects and event lists directly; times are ISO strings):
  - `rounds count since the latest approval`: approvals at `T1` and `T3`, rounds at `T2`, `T4`, `T5` → `round === 2`.
  - `a review decision starts a new count`: approval `T1`, rounds `T2`, `T3`, a `correct` decision at `T4`, round `T5` → `round === 1`.
  - `no budget without the key`: `maxRounds: null`, 50 rounds → `budgetSpent === false`.
  - `the budget is spent at the limit`: `maxRounds: 2` → `false` at 1 round, `true` at 2 and 3.
  - `a block stands until a lift`: block then lift → `blocked === null`; block, lift, block → the second block's reason.
  - `an approval after a block ends it`: block at `T2`, approval at `T3` → `null`; approval at `T1`, block at `T2` → stands.
  - `loopAnswer`: `who: 'owner'` → stop `owner`; `who: 'implementer'` with `then.who: 'owner'` → stop `owner`; `stop: 'budget'` → stop `budget`; `stop: 'blocked'` → stop `blocked`; a plain implementer step → continue.

  `tests/status.test.ts`, for `nextStepVerified` (extend the existing input builder with `loop`):
  - `a standing block is the owner's`: intent open, block standing → `who: 'owner'`, `stop: 'blocked'`, command `read the block, then openintend approve x or openintend block x --lift`, `note` is the block's reason.
  - `a block does not outrank a closed intent gate`: gate closed and block → the existing `openintend approve x`, no `stop`.
  - `a spent budget stops work`: for each of validation errors, no spec, a failed last run, a run that is not current, a `correct` decision with no newer run → `who: 'owner'`, `stop: 'budget'`, command `openintend approve x`.
  - `a spent budget never stops a passing change`: last run ok and current, budget spent → `openintend archive x` at standard risk; `openintend review x` (owner, no `stop`) when a review is asked.
  - every existing `nextStepVerified` test still passes with `loop` at its zero state.
- [ ] **Step 2:** Both files fail.
- [ ] **Step 3: Implement.** In `nextStepVerified`: the block rule goes directly after the `intent` gate check. For the budget, compute the next step as today and, when `input.loop.budgetSpent` and the result is an implementer step without `then` whose command is not `openintend archive <id>`, return the budget stop instead. Times compare as ISO strings; a round at the same instant as an approval counts as before it.
- [ ] **Step 4:** Both files pass; `npm test` passes after `src/commands/status.ts` passes a zero `loop` state (Task 7 fills it).
- [ ] **Step 5:** README: the two rows in the next-step table. Commit `feat(loop): block and budget rules in the next step`.

### Task 5: `openintend loop <change> [--json]`

**Files:**
- Create: `src/commands/loop.ts`
- Modify: `src/commands/status.ts` (export `verifiedInputOf(change: Change): VerifiedInput`, the body of today's `verifiedStatusOf` input, with `loop: loopState(change, readEvents(change.dir))`), `src/cli.ts`
- Test: `tests/commands/loop.test.ts`

**Interfaces:**
- Consumes: `verifiedInputOf`, `nextStepVerified`, `loopAnswer`, `loopState`, `readEvents`, `appendEvent`.
- Produces: `runLoop(opts: { cwd: string; change: string; json?: boolean; now?: Date }): CommandResult`.

- [ ] **Step 1: Write the failing tests** with temporary projects (`project`, `flow2Files`, `approveIntentAs`, `makeVerified`, `passingRunner` from `tests/helpers/`):
  - `continue while the checks fail`: approved change, no run → exit `1`, stdout empty, stderr `x: continue (round 1 of 20). Next (implementer): openintend verify x`; `loop.yaml` has one `round` with `run: null`.
  - `the round names the latest run`: after one failed verify run → the event has `run: 1`.
  - `stop before the approval`: unapproved → exit `0`, stdout `x: stop (owner). Next (owner): openintend approve x`; one `stop` event with `reason: owner`.
  - `asking again adds nothing`: three calls in the same stopped state → still one event. A stop, a different stop, then the first again → three events.
  - `stop when the budget is spent`: `max_rounds: 2`, three calls → exits `1`, `1`, `0`; the third prints `x: stop (budget: 2 of 2 rounds used). Next (owner): openintend approve x`.
  - `the last round can pass`: `max_rounds: 1`, one round, then a passing current run → exit `1` with `Next (implementer): openintend archive x`.
  - `no budget, no "of"`: change without the key → `continue (round 3)`.
  - `an archived change stops and writes nothing`: after `archive` → exit `0`, `x: stop (archived)`, no file created.
  - `after a reopen both steps are printed`: stdout contains `Next (implementer): revise the intent` and `Then (owner): openintend approve x`.
  - `--json`: `{ change, answer, reason, round, max_rounds, next }`, `reason: null` when continuing, `max_rounds: null` without the key; printed on stdout for both answers.
  - exit `2`: unknown change, a change without `flow: 2` (message names `loop` as for intent-first changes only), a broken `loop.yaml`; nothing is appended.
  - through the built binary (`cli` helper): `openintend loop x` exits `1` then, after `archive`, `0`.
- [ ] **Step 2:** The file fails.
- [ ] **Step 3: Implement** `runLoop` inside `usageGuard`. Read the ledger first for the archived case, as `status` does. Record the event before returning. Register the command.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5:** README: the command's section with the exit table and examples from the design. Commit `feat(loop): the loop command`.

### Task 6: `openintend block <change>`

**Files:**
- Create: `src/commands/block.ts`
- Modify: `src/cli.ts`
- Test: `tests/commands/block.test.ts`

**Interfaces:**
- Produces: `runBlock(opts: { cwd: string; change: string; reason?: string; item?: string; lift?: boolean; now?: Date }): CommandResult`.

- [ ] **Step 1: Write the failing tests:**
  - `a block is recorded and stops the loop`: `block x --reason "A and B conflict" --item "Read only"` → exit `0`, stdout `x: blocked. Next (owner): read the block, then openintend approve x or openintend block x --lift`; the event has the reason and item; `runLoop` then exits `0` with `stop (blocked)`.
  - `a lift ends it`: `block x --lift` → exit `0`, a `lift` event; `runLoop` exits `1`.
  - `lifting nothing is refused`: `--lift` with no standing block → exit `1`, nothing appended.
  - `a second block while one stands is refused`: exit `1`, message says a block already stands.
  - exit `2`: no `--reason` and no `--lift`; an empty or whitespace reason; both `--reason` and `--lift`; unknown change; a change without `flow: 2`; an archived change.
  - `an approval ends a block`: block, then `approveIntentAs` → `runLoop` no longer answers `blocked`.
- [ ] **Step 2:** The file fails.
- [ ] **Step 3: Implement** and register `block <change>` with `--reason <text>`, `--item <name>`, `--lift`.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5:** README: the command, and the three cases it is for. Commit `feat(loop): block, the exit to the owner`.

### Task 7: `status` shows the loop

**Files:**
- Modify: `src/commands/status.ts`
- Test: `tests/commands/status.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - human output of a `flow: 2` change has `Loop: round 4 of 20` between the run line and `Tasks done:`; `Loop: round 4` without the key; `Loop: round 0 of 20` before any round; suffix `; blocked` with a standing block and `; budget spent` when spent.
  - `--json` has `"loop": { "round": 4, "max_rounds": 20, "blocked": false, "budget_spent": false }`.
  - `status writes nothing`: snapshot the project (`snapshot` helper) before and after `runStatus` in a blocked state; equal.
  - the list form (`status` without a change) shows `owner: read the block, …` for a blocked change.
  - a change without `flow: 2` has no `Loop:` line.
- [ ] **Step 2:** The new tests fail.
- [ ] **Step 3: Implement**, using `verifiedInputOf` from Task 5.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5:** README: the `status` section. Commit `feat(status): the loop line`.

### Task 8: `approve` on a stopped loop

**Files:**
- Modify: `src/commands/approve.ts`
- Test: `tests/commands/approve.test.ts`

- [ ] **Step 1: Write the failing tests** (with `fakeTerminal`):
  - `the prompt states the budget`: output contains `The agent may loop for up to 20 rounds.`; a change without the key has no such line.
  - `nothing to approve while the loop runs`: gate open, rounds left, no block → `x: nothing to approve`, exit `0`, no approval added (as today).
  - `approving again grants rounds`: budget spent with a failing run → the prompt contains `The loop stopped: budget (2 of 2 rounds used).` and the latest run line as `status` prints it; after `y` a second approval with the same `digest` and a higher `seq` exists, and `runLoop` exits `1` with `round 1 of 2`.
  - `approving again answers a block`: the prompt contains `The loop stopped: blocked.` and the block's reason; after `y`, no block stands.
  - `a spent budget on a passing change is not a reason to approve`: budget spent, last run ok and current → `nothing to approve`.
  - `not confirmed records nothing`: answer `n` → exit `1`, approvals unchanged.
  - still refuses without an interactive terminal in every case above.
- [ ] **Step 2:** The new tests fail.
- [ ] **Step 3: Implement** in `approveIntent`: decide from `nextStepVerified(verifiedInputOf(change)).stop`, not from recorded stop events. The stop lines are part of the prompt text, so the existing "changed while you were asked" comparison covers them.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5:** README: the `approve` section. Commit `feat(approve): grant rounds and answer a block`.

### Task 9: The ledger keys

**Files:**
- Modify: `src/ledger.ts`, `src/archive/verified.ts`, `src/commands/ledger.ts`
- Test: `tests/ledger.test.ts`, `tests/archive/` (the `flow: 2` archive test), `tests/commands/ledger.test.ts`

**Interfaces:**
- Produces: on `ArchiveEvent3`, after `failed_runs` and in this order: `rounds?: number; approvals?: number; blocks?: number; spec_versions?: number`. On `LedgerRow`: `rounds: number | null`.

- [ ] **Step 1: Write the failing tests:**
  - archive: a change with 3 rounds, 2 approvals, 1 block and verify runs on 2 distinct spec hashes is archived with `"rounds":3,"approvals":2,"blocks":1,"spec_versions":2` directly after `"failed_runs"` in the line's text. A change that never called `loop` has `"rounds":0,"blocks":0`.
  - ledger: a `v: 3` archive line without the keys still reads; `summarise` gives it `rounds: null`; `openintend ledger` prints `-` in the `rounds` column for it and for `v` 1 and 2 lines; `ledger --json` rows carry `rounds`.
  - `formatLine(readLedger(line))` round-trips a line with the keys and a line without them byte for byte.
- [ ] **Step 2:** The new tests fail.
- [ ] **Step 3: Implement.** `archiveVerified` reads `readEvents(change.dir)` before the folder moves; `rounds` counts every `round` event, `blocks` every `block` event, `approvals` is `change.approvals.length`, `spec_versions` the number of distinct `spec` values in `verify.yaml` including the archive's own run.
- [ ] **Step 4:** The files pass.
- [ ] **Step 5:** README: the ledger section. Commit `feat(ledger): what the loop cost`.

### Task 10: Instructions, hook, guard and `CLAUDE.md`

**Files:**
- Modify: `src/templates.ts`, `src/commands/instructions.ts`, `scripts/claude-hook.mjs`, `scripts/ci-guard.mjs`, `CLAUDE.md`
- Test: `tests/commands/instructions.test.ts`, `tests/claude-hook.test.ts`, `tests/ci-guard.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - `instructions loop` exits `0` and its text contains `openintend loop`, `openintend block`, `openintend verify`, `progress.md` and the sentence `Do not remove or weaken a check to get a pass.`; `--json` works as for other artefacts; `instructions spec` contains the same sentence.
  - hook: an Edit or Write to `openintend/changes/x/loop.yaml` is refused naming rule 4, with or without an approval on the change; `openintend loop x` and `openintend block x --reason r` as shell commands are allowed.
  - guard: a pull request that deletes or alters an existing event in an open change's `loop.yaml` is a finding; one that only appends events is not; a `loop.yaml` moved into the archive by `archive` is not.
- [ ] **Step 2:** The new tests fail.
- [ ] **Step 3: Implement.** `loop` joins `ARTEFACTS` with the four points under "What the agent is told" in the design; its `template` is empty. In `CLAUDE.md`: rule 4 lists `loop.yaml`; "Closing a change with `flow: 2`" says to run `openintend loop <id>` before stopping and `openintend block` when a check and the intent conflict; the hook paragraph and the Code layout table gain `src/loop/`.
- [ ] **Step 4:** The files pass.
- [ ] **Step 5:** README: `instructions` and the Development section's hook and guard paragraphs. Commit `feat(loop): instructions, hook and guard`.

### Task 11: README vision, recipes and the walkthrough

**Files:**
- Modify: `README.md`, `examples/handover/` (README and files), `tests/walkthrough.test.ts`

- [ ] **Step 1: Write the failing test:** the walkthrough replay gains, between the approval and the passing verify: a failing `verify`, `loop` exiting `1`, a `block`, `loop` exiting `0` with `stop (blocked)`, the test reviewer's second approval, `loop` exiting `1`, a passing `verify`, and after `archive` `loop` exiting `0`; the archive line has `"rounds":2,"approvals":2,"blocks":1`.
- [ ] **Step 2:** The walkthrough test fails.
- [ ] **Step 3:** Update `examples/handover/` to match, then the README: the introduction (the design's vision sentence), a "Loop" row in the workflow table, a section "Running a change as a loop", and the four limits from the design.
- [ ] **Step 4: Recipes.** For each of the shell loop, the Claude Code Stop hook, Claude Code `/goal`, Codex `/goal` and a scripted workflow: run it on the handover example with the harness installed here, and print the recipe with the version it was run on. **A recipe that was not run, or did not work, is left out and listed in the pull request.** The shell recipe loops while the exit code is `1` and stops on `0` and `2`. The Stop-hook script lives in the README as text; `.claude/settings.json` of this repository is not changed.
- [ ] **Step 5:** `npm test` passes. Commit `docs: running a change as a loop`.

### Task 12: Extend the invariants and close the change

**Files:**
- Modify: `tests/invariants/` (the stateful test's steps and reference model), `tests/invariants/INVARIANTS.md`

- [ ] **Step 1:** Add two workflow steps to the generated sequences (`ask the loop`, `block`/`lift`) and two invariants, stated from the README and not from `src/status.ts`: *while a block stands or the budget is spent with work left, the next step is the owner's until a later approval, review decision or lift*; *`status` and `loop` never disagree about whether the next step is the owner's*. See them fail against a deliberately broken rule order, then pass.
- [ ] **Step 2:** `npm run build`, `npm test`, `node bin/openintend.js validate`, `node bin/openintend.js verify` and `node bin/openintend.js verify loop-contract` exit `0`.
- [ ] **Step 3:** **Stop.** The change is `high` risk: tell the owner to run `openintend review loop-contract`. Only after an accepting review run `node bin/openintend.js archive loop-contract` and commit as `archive: loop-contract`.
