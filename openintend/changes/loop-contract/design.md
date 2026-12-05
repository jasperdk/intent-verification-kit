# Design: loop-contract

The full design, with the research behind it and the calls the owner approved, is
[docs/superpowers/specs/2026-12-04-loops-design.md](../../../docs/superpowers/specs/2026-12-04-loops-design.md),
section "Design". This file is the summary a task needs, the module layout, the
interfaces between tasks, and the decisions that document leaves to the builder. Where
a task description and this file differ, this file wins.

## Approach

OpenIntend does not run agents. A harness asks `openintend loop <change>` whether the
agent may stop; the answer comes from the change's files.

- Loop events (rounds, stops, blocks, lifts) live in `loop.yaml` beside `verify.yaml`,
  written only by the CLI.
- A pure function turns a change and its events into a **loop state**: the rounds since
  the owner's latest record, the standing block, whether the budget is spent.
- `nextStepVerified` in `src/status.ts` gains a block rule and a budget rule. `status`,
  `loop` and `approve` all read that one decision, so they cannot disagree.
- The budget is `loop.max_rounds` in `change.yaml`, covered by the approval hash only
  when the key is present.
- Nothing harness-specific is in `src/`. Harness wiring is README recipes.

## Files

| File | Responsibility |
|---|---|
| `src/loop/record.ts` (new) | `loop.yaml`: read, validate the shape of every event, append |
| `src/loop/state.ts` (new) | Pure: the loop state; the answer for a next step |
| `src/change/load.ts` | `maxRounds` on `Change`, from `loop.max_rounds` |
| `src/change/hashes.ts` | The approval hash takes `maxRounds` only when set |
| `src/project.ts` | `loopMaxRounds(root)`: `loop.max_rounds` in `config.yaml`, default `20` |
| `src/status.ts` | The two rules in `nextStepVerified`; `stop` on `Next` |
| `src/commands/loop.ts`, `src/commands/block.ts` (new) | The two commands |
| `src/commands/status.ts` | Exports `verifiedInputOf`; the `Loop:` line; `"loop"` in JSON |
| `src/commands/new.ts`, `src/templates.ts` | `--max-rounds`; the key in `change.yaml`; `instructions loop` |
| `src/commands/approve.ts` | Approve again on a stopped loop; the budget line in the prompt |
| `src/ledger.ts`, `src/archive/verified.ts`, `src/commands/ledger.ts` | Four keys on the `v` 3 archive line; a `rounds` column |
| `src/cli.ts` | Registers `loop`, `block`, `new --max-rounds` |
| `scripts/claude-hook.mjs`, `scripts/ci-guard.mjs` | `loop.yaml` is CLI-written |
| `tests/loop/`, `tests/commands/loop.test.ts`, `tests/commands/block.test.ts` (new) | Mirror `src/` |
| `tests/invariants/loop-sequences.test.ts` (new), `support/steps.ts`, `support/model.ts` | The two loop invariants |

## Interfaces

```ts
// src/loop/record.ts
export type StopReason = 'archived' | 'owner' | 'budget' | 'blocked';
export type LoopEvent =
  | { n: number; at: string; type: 'round'; run: number | null }
  | { n: number; at: string; type: 'stop'; reason: StopReason }
  | { n: number; at: string; type: 'block'; reason: string; item?: string }
  | { n: number; at: string; type: 'lift' };
export type NewLoopEvent = LoopEvent extends infer E ? (E extends LoopEvent ? Omit<E, 'n'> : never) : never;
/** The events of a change's loop.yaml, a list under `events:`. No file, or an empty one, is []. A broken file is a UsageError naming it. */
export function readEvents(changeDir: string): LoopEvent[];
/** Append an event, numbered one past the highest recorded. */
export function appendEvent(changeDir: string, event: NewLoopEvent): LoopEvent;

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
export interface Next { /* existing fields */ stop?: 'blocked' | 'budget' }
export interface VerifiedInput { /* existing fields */ loop: LoopState }

// src/change/load.ts, src/project.ts
Change.maxRounds: number | null      // null when the key is absent
loopMaxRounds(root: string): number  // config loop.max_rounds, default 20

// src/commands
verifiedInputOf(change: Change): VerifiedInput                     // status.ts
runLoop(opts: { cwd: string; change: string; json?: boolean; now?: Date }): CommandResult
runBlock(opts: { cwd: string; change: string; reason?: string; item?: string; lift?: boolean; now?: Date }): CommandResult

// src/ledger.ts: on ArchiveEvent3, after failed_runs and in this order
rounds?: number; approvals?: number; blocks?: number; spec_versions?: number
// LedgerRow.rounds: number | null
```

## The rules in `nextStepVerified`

The table of the design document, in the code's terms:

- The **block rule** sits directly after the `intent` gate check. With the gate open
  and a block standing: `who: 'owner'`, `stop: 'blocked'`, command
  `read the block, then openintend approve <id> or openintend block <id> --lift`, the
  block's reason as `note`. With the gate closed, the existing step is returned, with
  no `stop`.
- For the **budget rule**, compute the next step as today. When the budget is spent and
  the result is an implementer step without `then` whose command is not
  `openintend archive <id>`, return `who: 'owner'`, `stop: 'budget'`, command
  `openintend approve <id>` instead. A change whose latest run passed and is current is
  therefore never stopped: its step is the archive or the owner's review.
- `loopAnswer`: stop `owner` when `who` is the owner or `then.who` is the owner, stop
  `budget` or `blocked` when `stop` says so, continue otherwise.
- Rounds are counted since the latest approval or review decision. Times compare as ISO
  strings; a round at the same instant as an approval counts as before it. A block
  stands when no lift follows it in the file and no record of the owner, approval or
  review decision, is later than it.

## The commands

- `loop`: inside `usageGuard`. Reads the ledger first: an archived change answers
  `stop (archived)`, exit `0`, and writes nothing. Otherwise it records the event
  before returning: a `round` (with the latest run's `n` or `null`) on continue, a
  `stop` on stop unless the previous event is the same stop. Continue goes to stderr
  with exit `1`, stop to stdout with exit `0`. Lines:
  `<id>: continue (round 4 of 20). Next (implementer): <command>`,
  `<id>: stop (owner). Next (owner): <command>`,
  `<id>: stop (budget: 20 of 20 rounds used). Next (owner): openintend approve <id>`,
  `<id>: stop (blocked). Next (owner): …`, `<id>: stop (archived)`. Without a budget
  the round is printed without `of`. When the step has a `then`, a second part
  `Then (<who>): <command>` follows.
- `block`: `--reason <text>` (required unless `--lift`; empty or whitespace is exit
  `2`), `--item <name>`, `--lift`. A second block while one stands and a lift with none
  standing are refusals, exit `1`, and write nothing. Needs no interactive terminal.
- `approve`: decides from `nextStepVerified(verifiedInputOf(change)).stop`, never from
  recorded stop events. The stop lines (`The loop stopped: budget (2 of 2 rounds
  used).`, `The loop stopped: blocked.` with the reason, and the latest run line as
  `status` prints it) are part of the prompt text, so the existing "changed while you
  were asked" comparison covers them.
- `status`: the line `Loop: round 4 of 20` between the run line and `Tasks done:`, with
  `; blocked` or `; budget spent`; `"loop": { "round", "max_rounds", "blocked",
  "budget_spent" }` in JSON. It writes nothing.
- `gate`, `verify` and `archive` do not read blocks or the budget. `archiveVerified`
  reads `readEvents` only to fill the ledger keys, before the folder moves.

## Tests and checks

- Tests of tasks that add to an existing test file use the exact titles the spec's
  checks name. `tests/loop/spec-checks.test.ts` (task 12) fails when a title a check
  names is not in its file.
- `tests/loop/` runs as one check, so every file in it must pass before the change
  verifies: `record`, `state`, `not-gates`, `no-harness`, `readme`, `spec-checks`.
- The two loop invariants get their own file, `tests/invariants/loop-sequences.test.ts`,
  with `support/steps.ts` and `support/model.ts` extended and two rows added to
  `INVARIANTS.md`. The existing sequence tests keep their steps.

## Decisions a reader would otherwise guess

- `loop.yaml` is committed with the change and has one writer at a time. The sessions
  that build single tasks of this change in parallel **do not run `openintend loop`**;
  only the session that closes the change does.
- The README is touched by most tasks. Each task adds the entry for what it builds;
  task 11 writes the introduction, the workflow row, the section "Running a change as a
  loop" and the limits. Conflicts in `README.md` are merged by hand.
- A recipe is printed only after it was run on the handover example with the harness
  version named. A recipe that was not run, or did not work, is left out and listed in
  the pull request. `.claude/settings.json` of this repository is not changed.
- `instructions loop` has an empty template; its text is the four points of the design
  document's "What the agent is told".

## Differences from the plan and the design document

- The plan puts the loop steps into the existing generated sequences. This design puts
  them in a new test file (see above), so the canonical `invariant-tests` checks are
  unchanged.
- The plan writes tasks 2 to 12 into `tasks.md`. `tasks.md` holds 1 to 12, so the
  numbers match the plan and the issue titles read `n/12`; task 1 is done by the pull
  request that opens the change.
- The intent names two items differently from the first draft, because a name with a
  comma cannot be named on a `Serves:` line (issue #160).

## Known cost

The spec has eighteen checks, each a start of the test runner. CI runs the canonical
checks twice per job (the `verify` step, and the test `project: this repository
verifies`), and the job took 8 min 14 s of its 10 minutes before this change. Archiving
this change will add to that. Whether to drop one of the two runs is the owner's call
and is not part of this change.

## Out of scope

As in the intent: OpenIntend running an agent, a judging model, time and cost limits,
detection of rounds without progress, showing removed or weakened checks, and the
conversion of the old-format canonical intents.
