# Tasks: loop-contract

Read `design.md` first: it holds the interfaces between tasks. The step-by-step plan
is `docs/superpowers/plans/2026-12-04-loop-contract.md`; where it and `design.md`
differ, `design.md` wins.

Tasks 2 and 3 can run in parallel. Task 4 needs both, task 5 needs 4; tasks 6 to 9 can
run in parallel once 5 is merged (9 needs only 2); task 10 needs 6, task 11 needs 8, 9
and 10, task 12 comes last.

For every task:

- Test-first. A test added to an existing test file carries **exactly the title given
  here in quotes**: the spec's checks name those titles.
- A task that adds or changes a command, an option, an exit code or a file format adds
  its README entry in the same pull request. `README.md` merges by hand.
- Task sessions do not run `openintend loop` on this change: it has one loop, the
  session that closes it.
- A change without `loop.max_rounds` must hash exactly as today, and a change without
  `flow: 2` is untouched.

## 1. Open the change and draft its intent

- `openintend/changes/loop-contract/` (`change.yaml`, `intents/loops/intent.md`,
  `specs/loops/spec.md`, `design.md`, `tasks.md`, `issues.yaml`)
- Done by the pull request that opens the change; the owner approved the intent.

## 2. The loop record

- `src/loop/record.ts`, `tests/loop/record.test.ts`
- `README.md` (`loop.yaml` in the project layout, and a subsection with the example)
- `readEvents` and `appendEvent` as in `design.md`, on the pattern of
  `src/verify/record.ts`. Unlike `isRun`, validate every field of every event type.
- Tests: no file and an empty file read as no events; events are numbered from 1 and
  kept in order with the fields given; each of `events: 3`, a round without `at`, an
  event of type `pause`, a stop with `reason: "tired"` and a block with an empty
  reason is a `UsageError` whose message holds
  `openintend/changes/<folder>/loop.yaml`.

## 3. The budget key

- `src/change/load.ts`, `src/change/hashes.ts`, `src/project.ts`,
  `src/commands/new.ts`, `src/templates.ts`, `src/cli.ts`
- `tests/change/load.test.ts`, `tests/change/hashes.test.ts`,
  `tests/commands/new.test.ts`
- `README.md` (the `change.yaml` key, the config key, `new --max-rounds`, what an
  approval covers)
- `Change.maxRounds`, `loopMaxRounds(root)` (follows `verifyTimeoutMs`), `--max-rounds
  <n>` on `new`. `changeHashes` appends `['loop', change.maxRounds]` to the hashed
  array only when it is not `null`.
- Tests in `load.test.ts`: "loop max_rounds is read from change.yaml" (7 gives 7, no
  key gives `null`); "a loop max_rounds that is not a positive integer is a usage
  error" (`0`, `-1`, `2.5`, `"many"`, `loop: 5`; the message names `loop.max_rounds`
  and the file).
- Tests in `hashes.test.ts`: "a change without a budget hashes as before" (compute the
  approval hash of a `flow: 2` fixture on `main` once, hard-code it); "the budget is
  part of the approval" (7 and 8 differ in `approval`; `intent`, `spec` and `base` are
  equal).
- Tests in `new.test.ts`: "new writes the budget from the config or the default" (`20`,
  or the value of `loop.max_rounds` in `config.yaml`); "new --max-rounds sets the
  budget"; "a budget that is not a positive integer creates nothing" (`--max-rounds 0`,
  `--max-rounds x` and a bad config value exit `2`).
- `tests/self.test.ts` must still pass unchanged.

## 4. Loop state and the two next-step rules

- `src/loop/state.ts`, `src/status.ts`, `tests/loop/state.test.ts`,
  `tests/status.test.ts`
- `src/commands/status.ts` only as far as passing a zero loop state (task 7 fills it)
- `README.md` (the two rows in the next-step table)
- `loopState`, `loopAnswer`, `Next.stop` and the two rules as in `design.md`.
- Tests in `state.test.ts`, on `Change` objects and event lists built directly: rounds
  count since the latest approval; a review decision starts a new count; no budget
  without the key; the budget is spent at the limit and beyond; a block stands until a
  lift; an approval after a block ends it and one before does not; a second block
  after a lift stands with its own reason; a round at the same instant as an approval
  counts as before it; `loopAnswer` for an owner step, an implementer step followed by
  an owner step, a budget stop, a blocked stop and a plain implementer step.
- Tests in `tests/status.test.ts`, for `nextStepVerified`: "a standing block is the
  owner step" (command `read the block, then openintend approve x or openintend block
  x --lift`, the reason as the note); "a block does not outrank a closed intent gate";
  "a spent budget stops work" (validation errors, no spec, a failed last run, a run
  that is not current, a `correct` decision with no newer run); "a spent budget never
  stops a passing change" (archive at standard risk; the owner's review with no `stop`
  when a review is asked). Every existing test passes with the loop at its zero state.

## 5. The loop command

- `src/commands/loop.ts`, `src/commands/status.ts` (export `verifiedInputOf`),
  `src/cli.ts`, `tests/commands/loop.test.ts`
- `README.md` (the command, its exit table, examples)
- `runLoop` as in `design.md`.
- Tests, in temporary projects: continue while the checks fail (exit `1`, stdout empty,
  stderr `x: continue (round 1 of 20). Next (implementer): openintend verify x`, one
  round with `run: null`); the round names the latest run; stop before the approval;
  asking again adds nothing, and a stop, a different stop and the first again are
  three events; stop when the budget is spent (`max_rounds: 2`: exits `1`, `1`, `0`,
  `stop (budget: 2 of 2 rounds used)`); the last round can pass (`max_rounds: 1`);
  no budget, no "of"; an archived change stops and writes nothing; after a reopen both
  steps are printed; an agent that raises the budget gets `stop (owner)`; `--json` for
  both answers; exit `2` for an unknown change, a change without `flow: 2` and a
  broken `loop.yaml`, with nothing appended; through the built binary, exit `1` and,
  after the archive, `0`.

## 6. The block command

- `src/commands/block.ts`, `src/cli.ts`, `tests/commands/block.test.ts`,
  `tests/loop/not-gates.test.ts`
- `README.md` (the command and the three cases it is for)
- `runBlock` as in `design.md`.
- Tests in `block.test.ts`: a block is recorded and stops the loop; a lift ends it;
  lifting nothing is refused (exit `1`, nothing appended); a second block while one
  stands is refused; exit `2` without `--reason` and `--lift`, with an empty or
  whitespace reason, with both, for an unknown change, a change without `flow: 2` and
  an archived change; an approval ends a block, and a block after it stands.
- Tests in `not-gates.test.ts`: two copies of a change, one with a standing block and a
  spent budget; `runGate` for every step, `runVerify` and `runArchive` give the same
  exit codes and gates on both.

## 7. status shows the loop

- `src/commands/status.ts`, `tests/commands/status.test.ts`
- `README.md` (the `status` section)
- Tests: "status shows the loop line" (`Loop: round 4 of 20` between the run line and
  `Tasks done:`, without `of` without a budget, `round 0 of 20` before any round,
  `; blocked`, `; budget spent`); "status --json has the loop state"; "a change without
  flow 2 has no loop line"; "the list shows a blocked change as the owner step";
  "status writes nothing while a block stands" (snapshot before and after).

## 8. approve on a stopped loop

- `src/commands/approve.ts`, `tests/commands/approve.test.ts`
- `README.md` (the `approve` section)
- Tests, with `fakeTerminal`: "the prompt states the budget" (`The agent may loop for
  up to 20 rounds.`; no such line without the key); "nothing to approve while the loop
  runs"; "approving again grants rounds" (the prompt holds `The loop stopped: budget (2
  of 2 rounds used).` and the latest run line; a second approval with the same digest
  and a higher `seq`; `runLoop` then exits `1` at round 1 of 2); "approving again
  answers a block" (`The loop stopped: blocked.` and the reason; no block stands
  afterwards); "a spent budget on a passing change is not a reason to approve"; "a
  stopped loop is not approved without a confirmation" (answer `n`: exit `1`,
  approvals unchanged); "a stopped loop still needs an interactive terminal".

## 9. The ledger keys

- `src/ledger.ts`, `src/archive/verified.ts`, `src/commands/ledger.ts`
- `tests/ledger.test.ts`, `tests/archive/verified.test.ts`,
  `tests/commands/ledger.test.ts`
- `README.md` (the ledger section)
- `rounds` counts every `round` event, `blocks` every `block` event, `approvals` is
  `change.approvals.length`, `spec_versions` the distinct `spec` values in
  `verify.yaml` including the archive's own run. Read the events before the folder
  moves.
- Tests in `verified.test.ts`: "the archive line records what the loop cost" (3 rounds,
  2 approvals, 1 block, 2 spec versions; the four keys directly after `failed_runs` in
  the line's text); "a change that never asked the loop has zero rounds and blocks".
- Tests in `ledger.test.ts`: "an archive line without the loop keys still reads"
  (`summarise` gives `rounds: null`); "a line with the loop keys and a line without
  round-trip" (byte for byte through `formatLine(readLedger(line))`).
- Tests in `commands/ledger.test.ts`: "ledger shows a rounds column" (`-` for lines
  without the keys and for `v` 1 and 2 lines); "ledger --json rows carry rounds".

## 10. Instructions, hook, guard and CLAUDE.md

- `src/templates.ts`, `src/commands/instructions.ts`, `scripts/claude-hook.mjs`,
  `scripts/ci-guard.mjs`, `CLAUDE.md`
- `tests/commands/instructions.test.ts`, `tests/claude-hook.test.ts`,
  `tests/ci-guard.test.ts`, `tests/loop/no-harness.test.ts`
- `README.md` (`instructions`, and the Development paragraphs on the hook and guard)
- `loop` joins the artefacts of `instructions` with the four points of the design
  document's "What the agent is told"; its template is empty. `CLAUDE.md`: rule 4 lists
  `loop.yaml`; closing a `flow: 2` change says to run `openintend loop <id>` before
  stopping and `openintend block` when a check and the intent conflict; the hook
  paragraph and the code layout table gain `src/loop/`.
- Tests in `instructions.test.ts`: "instructions loop prints the contract" (exit `0`;
  holds `openintend loop`, `openintend block`, `openintend verify`, `progress.md` and
  `Do not remove or weaken a check to get a pass.`; `--json` works); "instructions spec
  says not to weaken a check".
- Tests in `claude-hook.test.ts`: "loop.yaml is not edited by hand" (Edit and Write
  refused naming rule 4, with or without an approval); "the loop and block commands are
  allowed".
- Tests in `ci-guard.test.ts`: "removing or altering a loop event is a finding";
  "appending loop events is not a finding"; "an archived loop.yaml is not a finding".
- `no-harness.test.ts`: no file under `src/` names a harness (Claude Code, Codex,
  Ralph, `/goal`, Stop hook) or reads a `CLAUDE_` or `CODEX_` environment variable.

## 11. README vision, recipes and the walkthrough

- `README.md`, `examples/handover/`, `tests/walkthrough.test.ts`,
  `tests/loop/readme.test.ts`
- The walkthrough replay gains, between the approval and the passing verify: a failing
  `verify`, `loop` exiting `1`, a `block`, `loop` exiting `0` with `stop (blocked)`,
  the test reviewer's second approval, `loop` exiting `1`, a passing `verify`, and
  after `archive` `loop` exiting `0`; the archive line holds
  `"rounds":2,"approvals":2,"blocks":1`.
- README: the introduction (the design's vision sentence), a "Loop" row in the workflow
  table, the section "Running a change as a loop", and the four limits.
- Recipes: for each of the shell loop, the Claude Code Stop hook, Claude Code `/goal`,
  Codex `/goal` and a scripted workflow, run it on the handover example with the
  harness installed here and print it with the version it was run on. **A recipe that
  was not run, or did not work, is left out and listed in the pull request.** The shell
  recipe loops while the exit code is `1` and stops on `0` and `2`. The Stop-hook
  script is text in the README; `.claude/settings.json` is not changed.
- `readme.test.ts`: the section exists and holds the shell recipe; every recipe names
  the version it was run on; the four limits are stated.

## 12. The loop invariants and closing the change

- `tests/invariants/loop-sequences.test.ts`, `tests/invariants/support/steps.ts`,
  `tests/invariants/support/model.ts`, `tests/invariants/INVARIANTS.md`,
  `tests/loop/spec-checks.test.ts`
- Two steps (`ask the loop`, `block` and `lift`) and two invariants, stated from the
  README and not from `src/status.ts`: while a block stands or the budget is spent with
  work left, the next step is the owner's until a later approval, review decision or
  lift; `status` and `loop` never disagree about whether the next step is the owner's.
  The run must reach a blocked stop, a budget stop and a lift. See both fail against a
  deliberately broken rule order, then pass. The existing sequence tests keep their
  steps.
- `spec-checks.test.ts`: every alternative of every `-t` pattern in the spec (in the
  change, or canonical once archived) is the title of a test in the file the check
  runs.
- Then `npm run build`, `npm test`, `node bin/openintend.js validate`,
  `node bin/openintend.js verify` and `node bin/openintend.js verify loop-contract`
  exit `0`. The change is `high` risk: stop and tell the owner to run
  `openintend review loop-contract`. Only after an accepting review run
  `node bin/openintend.js archive loop-contract` and commit as `archive: loop-contract`.
