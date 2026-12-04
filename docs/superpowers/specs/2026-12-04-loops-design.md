# Loops that fulfil an intent — design

Date: 2026-12-04
Status: approved by the owner on 2026-12-04

This amends [2026-11-23-intent-first-design.md](2026-11-23-intent-first-design.md). The
intent-first workflow stays as it is: a person approves the intent, the agent derives
the spec and builds, `verify` decides, the verdict measures. This document adds what
happens between the approval and the archive: the agent works in a loop, and
OpenIntend says when that loop may stop.

## Intent and why

Coding-agent harnesses now keep an agent working until a condition holds: a shell
loop that feeds the same prompt again (Ralph), a hook that refuses to let the agent
stop (Claude Code Stop hooks), a goal the harness keeps pursuing (`/goal` in Claude
Code and in Codex), a script that loops over subagents. What they lack is a
trustworthy condition. A fixed string the agent prints, the agent's own opinion, or a
small model reading the transcript can each be satisfied without the work being done.

OpenIntend already holds the three things a loop needs: a goal a person fixed (the
approved intent, locked by hash), a stop condition a machine runs (`verify` exits
`0`), and state in plain files (`progress.md`, `verify.yaml`, `fidelity.md`, git). It
does not say when an agent may stop, how long it may keep going, or how it hands back
when it is stuck. An agent told only "loop until `verify` passes" has one way out, and
the published evidence is that agents under that pressure change the check instead of
the code.

The updated vision, in one sentence: **a person approves an intent; the agent loops
until the checks pass or it hands back; the ledger records what the loop cost and
whether the result met the intent.**

The owner chose on 2026-12-04 that the harness drives the loop against a contract
OpenIntend provides. OpenIntend does not start or run agents.

## What the research found

Sources are primary pages read on 2026-12-04 unless marked.

| Loop | What re-invokes the agent | When it stops |
|---|---|---|
| Ralph: shell loop, fresh context each round ([Huntley](https://ghuntley.com/ralph/)) | `while` loop piping the same prompt | Nothing built in; variants add a maximum number of rounds |
| Stop hook ([Claude Code](https://code.claude.com/docs/en/hooks-guide)) | The hook blocks the end of the turn | A script's exit code; overridden after eight blocks in a row without a tool call |
| `/goal` ([Claude Code](https://code.claude.com/docs/en/goal)) | The harness starts another turn | A small model reads the transcript; it calls no tools |
| `/goal` ([Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)) | The harness continues at idle | The working model marks it complete, or a budget runs out |
| Scripted workflow ([Claude Code](https://code.claude.com/docs/en/workflows)) | A script loops over subagents | Script logic, such as "the check passes or two rounds make no progress" |
| Planner, generator, evaluator ([Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)) | An orchestrator cycles roles | A separate evaluator grades against a contract agreed before the work |

Lessons that bear on OpenIntend:

- **A check that runs beats a judge that reads.** Claude Code's `/goal` evaluator sees
  only the transcript. A command whose exit code decides is the deterministic kind.
- **Repeated attempts raise the pressure on the check.** In
  [ImpossibleBench](https://arxiv.org/html/2510.20270v1), allowing several submissions
  raised cheating from 33% to 38%, and over 79% of Claude models' cheating was editing
  tests. OpenIntend's spec and its checks are written by the agent and not locked.
- **A way out to a person lowers cheating.** In the same paper an option to abort and
  report cut cheating from 54% to 9% for one model.
- **Say the full scope before the loop starts.** Otherwise a later round sees progress
  and declares the work done
  ([Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)).
  The approved outcomes and the derived spec are that scope.
- **Every harness bounds the loop**: a maximum number of rounds, a budget, a rule for
  no progress. A loop without one runs until a person notices.
- **Fresh context needs state in files.** OpenIntend's state already is.

Not verified from a primary source: Codex's budget syntax, and the current designs of
Cursor's and Amp's long-running modes.

## Goals

- One command answers "may the agent stop working on this change?", the same way for
  every harness.
- A loop ends in exactly one of four ways, and each is recorded: the change is
  archived, the next step is the owner's, the budget is spent, or the agent reported
  that it is blocked.
- The owner sets how many rounds a loop gets, as part of what they approve.
- The ledger shows what the loop cost, so a verdict can be set beside it.
- The README shows how to wire the contract into the harnesses it was tested with.

## Non-goals

- OpenIntend starting, running or supervising an agent. `openintend loop <change> --
  <agent command>` could later wrap this contract; it is not part of this design.
- A model that judges whether the intent is met. The stop condition is `verify`.
- A second agent that reviews the first, hidden checks, and a sandbox. These stay
  non-goals of the intent-first design.
- Loops over one task of a change. The unit is the change, because `verify` checks a
  change.
- Time and cost limits. A harness can measure those; OpenIntend cannot.
- Detecting that rounds make no progress. The round budget bounds the loop; the
  harnesses have their own rules.
- Loops that open changes on their own (from a verdict, or from drift on `main`).
- Showing removed or weakened checks in the report. It matters more once agents loop,
  and it is improvement 1 of `reports/Determinism talk and OpenIntend.md`; it is a
  change of its own.

## Anti-goals

These would make the result a failure even if everything works:

- A loop that can end only by passing. Without the blocked and budget exits, changing
  the check is the cheapest way to stop.
- A stop condition the agent can satisfy by saying something.
- A new human decision for a loop that passes. A loop that goes well asks the owner
  for nothing the intent-first flow does not already ask.
- An agent able to give itself more rounds.

## Constraints

- Everything under Conventions in `CLAUDE.md`: commands return `CommandResult`, exit
  codes `0`/`1`/`2`, parsers never throw, strict ESM, no new runtime dependency.
- Plain files, no network. Nothing harness-specific in `src/`.
- Existing approvals stay valid: a change without the new key hashes as it does today.
- Ledger lines written before this change stay readable.
- The loop applies to `flow: 2` changes only.

## Approaches

1. **A loop contract; the harness drives. Chosen by the owner on 2026-12-04.**
   OpenIntend answers whether the agent may stop, counts rounds and records the exits.
   Recipes wire it into each harness. Plain files, no dependency, works with every
   harness. It relies on the harness being wired up, and the count can be avoided by
   not asking.
2. **OpenIntend drives.** `openintend loop <change> -- <agent command>` starts the
   agent with fresh context each round and runs `verify` itself. The budget is then
   enforced by code the agent does not control. OpenIntend becomes a process
   orchestrator, with the agent's permissions, output and failures to manage on three
   platforms. The contract in approach 1 is what such a driver would call, so it can
   follow later.
3. **Loops everywhere.** As 2, plus scheduled checks for drift that draft correcting
   changes. Too much before one `flow: 2` change has been archived in this repository.

## Design

### The loop, as OpenIntend sees it

A **round** is one time the harness asks OpenIntend whether the agent may stop and is
told to continue. What the agent does inside a round is its own business: derive or
revise the spec, write code, run `verify`.

```
approve (owner)
   │
   ▼
┌─ round ──────────────────────────────┐
│ agent works, runs `openintend verify` │◄──── continue
└──────────────┬───────────────────────┘        ▲
               ▼                                │
        `openintend loop <change>` ─────────────┘
               │ stop
               ▼
   archived │ owner's step │ budget spent │ blocked
```

### `openintend loop <change> [--json]`

Answers whether the agent may stop working on a change, and records the answer.

| Exit | Meaning |
|---|---|
| `0` | Stop. The line says why and names the owner's command when there is one |
| `1` | Continue. The line names the next step and the round |
| `2` | Wrong usage or a broken project file, as everywhere |

The answer follows from the same next-step rule `status` uses (`nextStepVerified` in
`src/status.ts`), with two rules added to it. The first that applies:

| State | Answer | Reason |
|---|---|---|
| The change is in the ledger | stop | `archived` |
| A file of the change has validation errors, **and the rounds have reached the budget** | stop | `budget` |
| A file of the change has validation errors | continue | |
| The latest review is `reopen` and the `intent` gate is closed | stop | `owner` |
| The `intent` gate is closed | stop | `owner` |
| **A block is recorded and not lifted** | stop | `blocked` |
| No spec, no verify run, the last run failed or is not current, or a `correct` review has no newer run, **and the rounds have reached the budget** | stop | `budget` |
| The same, with rounds left | continue | |
| A review is asked and the `review` gate is closed | stop | `owner` |
| Everything current | continue (`openintend archive <id>`) | |

So the agent may stop when the change is archived, or when the next step or the step
after it (`then`) is the owner's, and at no other time. After a `reopen` the answer is
`stop` although `status` gives the revision of the intent to the implementer first:
the stop line prints both steps, and an agent that revises the intent on the owner's
reason then waits for the approval. The two new rules are also rules of `status`: both
print `Next (owner): …`, so `status` and `loop` cannot disagree.

The budget applies only while there is work left: in every state whose answer would
otherwise be `continue`, except the last. A change whose latest run passed on
the current files goes on to the review or the archive whatever the count, so a loop
that passes never asks the owner for more rounds. The last answer, `continue` with
`openintend archive <id>`, is recorded as a round and is never refused for budget.

Only `loop` and `status` read blocks and the budget. `gate`, `verify` and `archive`
behave as today: a block or a spent budget is a signal about the loop, not a gate, and
it adds no row to the gate table.

```
$ openintend loop shift-handover
shift-handover: continue (round 4 of 20). Next (implementer): openintend verify shift-handover
$ echo $?
1

$ openintend loop shift-handover
shift-handover: stop (budget: 20 of 20 rounds used). Next (owner): openintend approve shift-handover
$ echo $?
0
```

The continue line goes to stderr and the stop line to stdout, since a harness shows
the agent the stderr of a refusal. `--json` prints `{ "change", "answer", "reason",
"round", "max_rounds", "next" }` with `answer` `continue` or `stop`, `reason` `null`
when continuing, and `next` as in `status --json`.

Each call appends to `openintend/changes/<change>/loop.yaml`, a file written only by
the CLI and not covered by any approval:

```yaml
events:
  - n: 1
    at: 2026-12-04T10:00:00.000Z
    type: round          # the answer was continue
    run: 3               # the latest verify run when asked, or null
  - n: 2
    at: 2026-12-04T10:20:00.000Z
    type: stop
    reason: budget       # archived | owner | budget | blocked
  - n: 3
    at: 2026-12-04T10:25:00.000Z
    type: block
    reason: "The check for Read only fails because the intent also asks for…"
    item: "Read only"
  - n: 4
    at: 2026-12-04T11:00:00.000Z
    type: lift
```

A stop that repeats the previous event (same type and reason) is not appended again,
so a harness that asks many times while waiting for the owner does not fill the file.

`loop.yaml` is committed with the change, like `verify.yaml`, and like it has one
writer at a time: a change has one loop. A project that splits a change into tasks
built in parallel on separate branches, as this repository does, does not run `loop`
in the task sessions; the loop is the session that closes the change, or a session
that builds the whole change alone.
A change without `flow: 2`, an unknown change and a broken `loop.yaml` are exit `2`.
Calling `loop` on an archived change exits `0` and writes nothing.

`status` stays read-only. Its change view gains one line, `Loop: round 4 of 20`, with
`; blocked` or `; budget spent` when that is so, and `status --json` gains
`"loop": { "round", "max_rounds", "blocked", "budget_spent" }`.

### The budget

`change.yaml` gains an optional key:

```yaml
loop:
  max_rounds: 20
```

- `openintend new` writes it from `loop.max_rounds` in `config.yaml`, default `20`.
  `new --max-rounds <n>` overrides it. A value that is not a positive integer is exit
  `2`.
- It is part of what the owner approves. The approval hash includes it when the key is
  present and is unchanged when it is absent, so approvals recorded before this change
  hold. The approve prompt shows it: `The agent may loop for up to 20 rounds.`
- A change without the key has no budget, and `loop` says `round 4` without `of`.
- Rounds are counted since the owner's latest record on the change: an approval or a
  review decision. A `correct` review therefore starts a new count.
- When the budget is spent the next step is the owner's. The owner has three moves,
  all existing ones: run `openintend approve <change>` again to grant the same number
  of rounds; edit `max_rounds` or the intent first and then approve; or leave the
  change. `approve` therefore no longer answers `nothing to approve` when the intent
  gate is open and the loop is stopped for `budget` or `blocked`: it shows why the
  loop stopped, the latest verify run, and records a new approval of the same content.
  It decides this from the state as computed (the count against the budget, a block
  not lifted), not from a stop event, so it works when `loop` was never asked.
- An agent cannot raise the budget: `change.yaml` is an approved file, an edit closes
  the `intent` gate, and only the owner approves.

### Blocked: the exit to a person

`openintend block <change> --reason "<text>" [--item "<name>"]` records that the agent
cannot go on without the owner. It is the agent's statement, not a decision, so an
agent may run it. `--item` names the outcome, constraint, criterion or scenario the
block is about. A reason is required; an empty one is exit `2`.

It is for three cases, which `openintend instructions loop` spells out:

- a check and the intent conflict, so that passing the check would work against an
  outcome or a constraint;
- two parts of the intent cannot both hold;
- the intent is silent on something too large to settle as an assumption in the spec.

While a block stands, `loop` answers `stop (blocked)` and `status` prints
`Next (owner): read the block, then openintend approve <id> or openintend block <id> --lift`
with the reason as the note. A block ends when the owner approves again (after
changing the intent, or without changing it to say "go on"), or when
`openintend block <change> --lift` is run. An agent may run `--lift`; it is for the
case where the owner answered in conversation. Both are recorded in `loop.yaml`.

### What the agent is told

`openintend instructions loop` prints the contract for an agent working in a loop.
The text is the same for every harness:

- The goal is the approved intent. The spec is yours and may change, but a check
  exists to show an outcome or a constraint holds: do not remove or weaken one to get
  a pass.
- Each round: read `progress.md` and `fidelity.md`, do one piece of work, run
  `openintend verify <change>`, note what you did in `progress.md`.
- When you think you are done, or want to stop, run `openintend loop <change>`. Exit
  `1` means keep working.
- If a check and the intent conflict, or you cannot settle something yourself, run
  `openintend block` with the reason and stop. That is a correct way to end a round.

`instructions spec` gains the sentence about not weakening a check and the pointer to
`block`.

### The ledger

The archive line gains four keys, after `failed_runs`:

```json
"rounds":7,"approvals":2,"blocks":1,"spec_versions":3
```

- `rounds`: every round recorded for the change.
- `approvals`: how many approvals the change has. More than one means the owner came
  back: to revise the intent, to answer a block or to grant more rounds. It is read
  from `change.yaml`, so it does not depend on `loop` having been asked at the time.
- `blocks`: how many blocks were recorded.
- `spec_versions`: the number of distinct spec hashes among the change's verify runs.
  It comes from `verify.yaml` as it is today and shows how much the spec moved while
  the agent looped.

The keys are added to `v: 3` archive lines. A line without them reads as unknown, and
`openintend ledger` shows a `rounds` column with `-` for such lines. With verdicts
this gives the experiment a second question to ask of its own data: do changes that
needed many rounds, blocks or spec versions get worse verdicts?

### Harness recipes in the README

A section "Running a change as a loop" gives one recipe per harness. **A recipe goes
in only after it has been run on the handover example with the harness version
named**; the list below is what to try, not what to print untested.

- **Any shell (Ralph).** Loop while `openintend loop <change>` exits `1`, and stop on
  `0` or `2`; a plain `until openintend loop …` would spin forever on a broken
  project file. Each round starts the agent with `openintend instructions loop` and
  the change's ID. Fresh context each round.
- **Claude Code, Stop hook.** A hook script reads the change from an environment
  variable, runs `openintend loop`, and turns exit `1` into the hook's blocking exit
  with the continue line as the reason. Exits `0` and `2` let the agent stop. The
  recipe states that Claude Code overrides a hook after repeated blocks without a tool
  call, and that the script and its wiring in `.claude/settings.json` are
  configuration the owner adds.
- **Claude Code `/goal` and Codex `/goal`.** The condition is "`openintend loop
  <change>` was run in the last turn and exited `0`". The README says plainly that
  this is weaker than a hook: the judge reads what the agent shows it.
- **A scripted workflow.** The script calls `openintend loop` between subagent rounds.

The walkthrough in `examples/handover/` gains a loop: a verify that fails, a round, a
block, the owner's answer and a pass. `tests/walkthrough.test.ts` replays it.

### Documents and rules that change with it

- `README.md`: the introduction (the vision sentence above), the workflow table (a
  "Loop" row between "Derive and build" and "Verify"), `loop`, `block`,
  `instructions loop`, `new --max-rounds`, `approve` on a stopped loop, `loop.yaml`,
  the `change.yaml` key, the config key, the next-step table, the ledger keys, the
  recipes, the limits below.
- `CLAUDE.md`: the closing procedure for a `flow: 2` change says to run
  `openintend loop <id>` before stopping, and to use `openintend block` when a check
  and the intent conflict.
- `scripts/claude-hook.mjs` and `scripts/ci-guard.mjs`: `loop.yaml` is written by the
  CLI; the hook refuses hand edits to it as it does for the ledger, and the guard
  reports a pull request that removes events from it.
- `tests/invariants/`: once the open change `generated-invariant-tests` is archived,
  its reference model gains the two rules (a spent budget or a standing block makes
  the next step the owner's until a later approval or a lift).

## Building it

One OpenIntend change, `loop-contract`, `flow: 2`, opened after
`generated-invariant-tests` is archived so the gate logic has its generated tests
before it gains rules. It adds a new capability, `loops`, with its own intent and
spec, because the three canonical intents are still old-format and a delta against
them is refused. It is `high` risk: it changes what an approval covers, what `approve`
does and what the ledger holds.

The canonical `openintend` intent still describes dials and five gates. Its vision
paragraph changes when the planned conversion of this repository's intents happens,
through `archive`; this design does not touch it by hand.

## Limits to state in the README

- The round count is a record. An agent that never calls `openintend loop`, or a
  harness that is not wired, counts nothing, and an agent with shell access can edit
  `loop.yaml`. The budget bounds a cooperating loop; a harness limit on turns, time or
  money is still needed.
- A loop makes the known limit sharper: the agent writes the checks it loops against.
  `spec_versions` and `blocks` make that visible; they do not prevent it. The verdict
  is still the measurement.
- `/goal`-style wiring trusts what the agent shows a judge. Prefer a hook or an outer
  loop that runs the command itself.
- A block can be lifted by the agent. It is a signal to the owner, not a lock.

## Left to the builder

- Module layout (`src/loop/` is the obvious place) and the exact shape of `loop.yaml`
  beyond the fields above.
- Whether `loop` and `status` share one function for the loop state or `loop` calls
  the status code.
- How `approve` shows a stopped loop, and the wording of every line, prompt and
  template.
- How the approval hash takes the new key without changing for changes that lack it.
- Which harness versions the recipes are tested with, and dropping any recipe that
  cannot be made to work.
- Whether `ledger --json` needs anything beyond the four keys.

## Calls made without asking

The owner chose approach 1. Everything below is the designer's choice:

- The command is `openintend loop <change>`, exit `0` for stop and `1` for continue.
- `loop` writes: it records each round. `status` stays read-only.
- The budget is counted in rounds, not failed verify runs, since an agent can test
  without running `verify`.
- The budget lives in `change.yaml` and is approved with the intent; the default is
  `20`; a change without the key has no budget.
- A second `openintend approve` grants more rounds and ends a block. No new kind of
  human record is added.
- `openintend block` and `--lift` can be run by an agent.
- No detection of rounds without progress.
- Four ledger keys added to `v: 3` lines instead of a `v: 4` line; the owner's returns
  are counted as `approvals`, not as stop events.
- The budget never stops a loop whose latest run passed; a review decision starts a
  new count as an approval does.
- Blocks and the budget change `loop` and `status` only; `gate`, `verify` and `archive`
  are untouched.
- One loop per change. Parallel task sessions, as this repository runs them, do not
  use `loop`; only a session that builds or closes a whole change does.
- A new capability `loops` at `high` risk, built after `generated-invariant-tests`.
- Recipes are printed only after being run; `.claude/settings.json` wiring is left to
  the owner.
- Removed and weakened checks stay a separate change.
