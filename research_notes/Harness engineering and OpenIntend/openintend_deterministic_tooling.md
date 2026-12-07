# OpenIntend's deterministic tooling today (repository read on 2026-12-07, branch `main` at 3115090)

All sources are files in `/Users/jasperai/Projects/OpenIntend`, cited as `path:line`. README line numbers are from the 2,106-line `README.md` at this commit. "Not read" means the file was not opened in this research; such points are listed under Gaps, not asserted.

## 1. Which commands exist, what each decides, exit codes, JSON output

### Takeaway
Sixteen commands are registered (one hidden). Exit codes are uniform: `0` success, `1` the workflow refuses, `2` wrong usage or a broken project file. Ten commands have `--json`; the four owner steps (`approve`, `accept`, `verdict`, `fidelity --review`) and `block` have none, and the owner steps refuse without a TTY.

### Cited Findings
- Exit-code contract: `CommandResult.exitCode` is typed `0 | 1 | 2`; `UsageError` maps to `2` through `usageGuard`; `Refusal` is exit `1` — `src/project.ts:10-16`, `src/project.ts:112-119`, `src/change/approvals.ts:4-5`. Commands never print; `src/cli.ts:28-32` prints stdout/stderr and sets `process.exitCode`.
- Command table (all from `src/cli.ts`):

| Command | Decides / does | `--json` | Source |
|---|---|---|---|
| `validate [path] [--risk]` | Intent, delta, spec and `change.yaml` files against the elements their risk class requires; prints `file:line level code message` and a count line (observed here: `39 file(s), 0 error(s), 5 warning(s)`, exit 0) | yes | `src/cli.ts:48-63` |
| `new <id>` | Writes `change.yaml` (always `flow: 2`) and intent/delta templates; options `--risk`, `--implementer`, `--capability`, `--corrects`, `--max-rounds`, `--no-guide`; guided dialogue only at a TTY | no | `src/cli.ts:65-111` |
| `gate <change> <step>` | Whether a step has a current approval: exit 0 open, 1 closed; text `<id> <step>: open (...)` / `closed (<reason>)` | yes (`{change, step, open, by, at \| reason \| note}`) | `src/cli.ts:113-121`, `src/commands/gate.ts:42-86` |
| `status [change]` | Gates, last run, last decision, loop state and the single next step with whose it is (`implementer`/`owner`) | yes (observed shape: `change, risk, flow, gates{intent,accept,archive}, run, decision, loop{round,max_rounds,blocked,budget_spent}, progress, next{command,who}`) | `src/cli.ts:123-130`, `src/status.ts:118-175` |
| `instructions <artefact>` | Prints a template and explanation: intent, delta, spec, design, tasks, fidelity, loop, elicit | yes | `src/cli.ts:132-139` |
| `show <name>` | Outline of a change (marks added/modified/removed) or a capability | yes | `src/cli.ts:141-148` |
| `approve [change] [step]`, `approve --all`, `--no-pr` | Records a person's approval; TTY only; opens a PR labelled `owner-step` | no | `src/cli.ts:150-168`, `src/commands/approve.ts:343`, `:362` |
| `verify [change] [--results <path>]` | With a change: validate, run every distinct check of the merged spec, write `fidelity.md`, append to `verify.yaml`; exit 0 only when validation is clean, at least one check ran and all passed. Without: run every canonical spec's checks, write nothing | yes | `src/cli.ts:170-178`, `src/commands/verify.ts:47-78` |
| `accept <change>` | Person accepts a verified `high` result; TTY only | no | `src/cli.ts:180-189`, `src/commands/accept.ts:61` |
| `review <change>` (hidden) | Old name of `accept`; records nothing | no | `src/cli.ts:191-197` |
| `verdict <change> [met\|partly\|missed]` | Person's judgement of an archived result; TTY only | no | `src/cli.ts:199-208`, `src/commands/verdict.ts:60` |
| `loop <change>` | May the agent stop: exit 0 stop (line on stdout), exit 1 continue (line on stderr) | yes | `src/cli.ts:210-217`, `src/commands/loop.ts:25-83` |
| `block <change> --reason [--item]` / `--lift` | Records or lifts the agent's block; no TTY needed | no | `src/cli.ts:219-228`, `src/commands/block.ts:21-76` |
| `ledger` | One row per archived change with counts, verdict, corrections, and totals; read-only | yes (`{rows, totals}`) | `src/cli.ts:230-236`, `src/commands/ledger.ts:30-42` |
| `fidelity <change> [--review]` | Old flow only: prepare the report, or record the owner's review (TTY) | no | `src/cli.ts:238-256` |
| `archive <change> [--fresh]` | Publishes canonical intent/spec, moves the folder, appends one ledger line; any refusal exits 1; already archived is a no-op exit 0 | yes (`{change, archived, capabilities, event, run, reused}` or `{archived:false, refusals, run}`) | `src/cli.ts:258-266`, `src/commands/archive.ts:24-84` |

- `verify --json` for a change returns `{change, ok, run, rows, failures, issues}`; `failures` carries per-check `command, status, exitCode, durationMs, tail` — `src/commands/verify.ts:58-61`, `src/verify/run.ts:12-20`. Project `verify --json` returns `{ok, checks, capabilities, failures[, results]}` — `src/commands/verify.ts:26-30`.
- `loop --json` returns `{change, answer, reason, round, max_rounds, next}` — `src/commands/loop.ts:40`, `:65`, `:79`.
- TTY rule for owner steps: `terminal.isTTY` is `input.isTTY === true`; without it the command throws a `UsageError` (exit 2) "needs an interactive terminal: this step records a person's decision and cannot be scripted" — `src/prompt.ts:39`, `:57`.
- Config keys actually read: `default_risk`, `verify.timeout_seconds` (default 600 s per check), `loop.max_rounds` (default 20) — `src/project.ts:72-109`. `openintend/config.yaml:1-6` also holds `version: 1` and `force_high: ["src/gates/**", "src/ledger/**"]`; no file under `src/` or `scripts/` mentions `force_high` (grep, zero hits), and README says the key is ignored — `README.md:1980-1981`.

### Inferences
- An agent harness can drive the whole non-owner workflow from JSON: `status --json` (`next.who`, `next.command`), `gate --json`, `verify --json`, `loop --json`, `archive --json`. Missing machine-readable surfaces: `block` output, a list of check commands without running them, and the spec graph (see section 8, improvement 6 of the Determinism report, not built).
- The `gate` help text still lists the old five steps ("intent, design, tasks, fidelity or archive", `src/cli.ts:117`) while a `flow: 2` change has `intent`, `accept`, `archive` (`src/change/gates.ts:24`); `design`/`tasks` answer as `intent` for compatibility (`src/commands/gate.ts:29-35`).

### Gaps
- `src/commands/validate.ts` (519 lines), `new.ts`, `show.ts`, `instructions.ts`, `approve.ts`, `accept.ts`, `verdict.ts`, `fidelity.ts` and `src/owner-step.ts` were not read line by line; their behaviour above is from `src/cli.ts`, README headings and grep. The full list of `validate` issue codes was not extracted (spec-level codes are in section 3).

## 2. Gates and approvals: what is hashed, what closes a gate, flow 2 vs the older flow, risk

### Takeaway
A `flow: 2` change has three gates (`intent`, `accept`, `archive`) computed purely from `change.yaml`, the files and `verify.yaml`; only the intent and a few `change.yaml` fields are approved by SHA-256, and the spec, design and tasks are deliberately outside the lock. Risk `high` adds an acceptance only when a row is unchecked or the last answer was `fix`.

### Cited Findings
- Flow 2 approval hash (`approval`): SHA-256 of JSON `['intent-first', id, risk, corrects, capabilities, sorted intents/ files (intent.md and delta.md content), ['loop', maxRounds] when set]` — `src/change/hashes.ts:52-61`. Not hashed: `implementer`, `performers` (`README.md:451-453`), `specs/`, `design.md`, `tasks.md` ("Edits to the spec, `design.md` or `tasks.md` close nothing", `README.md:462`).
- Three further hashes: `base` (canonical `intent.md` of each capability under the change's `intents/`), `intent` (merged intent of every touched capability), `spec` (merged spec) — `src/change/hashes.ts:62-74`. Files hash as UTF-8 text, or as base64 bytes when not valid UTF-8 — `src/change/digest.ts:60-64`.
- Intent gate closes with reason `no approval`, `superseded by revise-intent` (approval `seq` must be strictly greater than every `revise-intent` decision), `stale` (approval digest differs), or `canonical changed` (base hash differs) — `src/change/gates.ts:37-48`.
- Accept gate: open with note "not asked at this risk" below `high`; at `high`, open when the latest decision accepts and is bound to the current `intent` and `spec` hashes, or when no review is needed ("not asked: every row is checked"); else closed with `intent closed`, `no acceptance`, `answered <x>` or `stale` — `src/change/gates.ts:65-92`.
- `reviewNeeded`: effective risk `high` and (latest decision is `fix`, or some row of the merged intent+spec is `unchecked`) — `src/change/gates.ts:65-70`. A row is `unchecked` when a constraint's only check is `CHECK: none (reason)` or nothing serves an outcome/constraint — `README.md:379-382`.
- Archive gate: closed if an earlier gate is closed, `no verify run`, `last verify run failed`, or `verified against other files` (run's intent/spec hashes differ from now) — `src/change/gates.ts:94-104`.
- Acceptance record binds `intent` hash, `spec` hash and the verify run number, and snapshots `fidelity.md` and `verify.yaml` into `reviews/<NN>/`; plain `accept` is refused while a row is unchecked (`accept-with-gaps` with a reason is needed) — `src/change/gates.ts:224-280`. Answers: `accept`, `accept-with-gaps`, `fix`, `revise-intent` — `README.md:440-443`.
- Race protection: `approve` passes the hashes the person was shown and the approval is refused if they changed ("edited while you were asked"); `accept` does the same for intent, spec, run number and `fidelity.md` text — `src/change/gates.ts:127-141`, `:243-252`.
- Effective risk is the higher of the change's risk and each touched capability's stored risk; stored risk never falls — `README.md:387-393`, `src/archive/verified.ts:76-94`, `:227`.
- Risk also decides which intent elements `validate` requires (low: Intent plus one outcome or constraint; standard: plus Domain Context and an outcome; high: all six sections) — `README.md:373-377`. At risk above `low`, every outcome must be served by a criterion (`outcome-not-served`) — `src/intent/spec-file.ts:248-258`.
- "A `high` change in which every row is checked is archived when its checks pass, with nobody asked" and the ledger line says `"review":null` — `README.md:382-384`. Observed in the ledger: `decision-prompts`, `decision-words` and `lighter-owner-steps` are `high` with `"review":null` — `openintend/ledger.jsonl` lines 11, 12, 15.
- Older flow (no `flow: 2`): five chained step digests `intent → design → tasks → fidelity → archive`, each including the digest before it, so an upstream edit stales everything downstream — `src/change/digest.ts:42-57`. Gate reasons `no approval`, `stale`, `superseded by reopen` (here `approval.seq < lastReopen`, vs `<=` in flow 2) — `src/change/approvals.ts:25-38`. `design.md` and `tasks.md` are approved files in that flow — `CLAUDE.md` rule 2; `scripts/claude-hook.mjs:289`.
- Removing the older flow is listed as not built — `README.md:1973-1975`.

### Inferences
- The lock stops at the intent: everything the agent derives (spec, checks, tests, code) is free to change after approval, and the only bindings downstream are that a run and an acceptance carry the spec hash (so a spec edit after a run or acceptance forces a new run / stales the acceptance), not that the spec may not be weakened.
- At `standard` and `low` risk no person sees the result before archive at all; at `high` a person sees it only when the agent's own spec declares something unchecked.

### Gaps
- `src/change/load.ts`, `capabilities.ts`, `merged.ts` were not read; how malformed `approvals:` entries are treated (the Determinism report's D5) was not re-verified.

## 3. Check kinds, how `verify` runs them, what is recorded, `--results`, limits, protection against weakening

### Takeaway
There is exactly one check kind: a shell command in backticks that passes iff it exits `0` (plus `none (reason)` for constraints only). Records are per-run aggregates; nothing deterministic stops an agent from weakening, replacing or deleting a check or a test, and the repository's own guard table lists those cases as "not caught" by every layer.

### Cited Findings
- Grammar: a `- CHECK:` line is `{command}` (one backticked string), `{none: reason}` or `{malformed}` — `src/intent/spec-file.ts:17-20`, `:58-72`. A check has no name, type, class, expected output, timeout or metadata.
- Spec structure: `## Criteria` (`### Criterion` with `Serves:` and `#### Scenario`), `## Constraint Checks`, `## Assumptions` — `src/intent/spec-file.ts:8-15`.
- Spec validation errors: `missing-title`, `criterion-without-serves`, `unknown-serves`, `criterion-without-scenario`, `scenario-not-testable` (needs the words WHEN and THEN), `scenario-without-check`, `scenario-check-none` (a scenario may not use `none`), `outcome-not-served` (risk above low), `unknown-constraint`, `constraint-without-check`, `constraint-not-covered`, `check-malformed`, `duplicate-item`; warning `criterion-not-normative` (no SHALL/MUST) — `src/intent/spec-file.ts:155-319`.
- Change coverage: `verify` (and `archive`) refuse when an outcome or constraint the change adds or modifies is not served by a criterion or constraint check in the change's own spec; a canonical spec covers nothing — `src/change/coverage.ts:68-105`, `src/verify/verify.ts:62-64`.
- Run mechanics: each distinct command string runs once, sequentially, in first-seen order, through the shell from the project root; status `passed` on exit 0, `failed` otherwise, `timed out` at the time limit or over 16 MiB of output; a watcher process kills the whole process group; last 20 lines kept as `tail` — `src/verify/run.ts:10`, `:24-25`, `:57-89`, `src/verify/child.ts:1-12`, `:71-84`. Timeout is one global value, default 600 s — `src/project.ts:79-93`.
- `ok` requires at least one check to have run and no failure — `src/verify/verify.ts:79`.
- `verify.yaml` per run: `n, at, by (verify|archive), intent, spec, state?, checks, passed, failed, unchecked, ok`; `published: <n>` is added at archive — `src/verify/record.ts:7-26`, `:65-71`. Per-check command, exit code and duration are not persisted (they exist in memory and `--json` only).
- `fidelity.md` is regenerated and overwritten on every run: one row per outcome, criterion, scenario, constraint and assumption of the merged capabilities with `Served by`, `Status` (`passed`, `failed`, `timed out`, `unchecked`) and `Changed`, then a Failures section with tails; a row takes the worst status of what serves it — `src/verify/report.ts:32-37`, `:134-138`, `:173-193`; written at `src/verify/verify.ts:95`.
- Rows come only from the merged intent and spec as they are now; a removed scenario or check has no row — `src/verify/report.ts:55-132`; confirmed as a published miss: "G8 A scenario removed from the spec (and absent from `fidelity.md`): not caught / not caught / not caught" — `evals/GUARDS.md` row G8.
- Checked state: one SHA-256 over every file under the project root by path and content, excluding `.git`, `node_modules` and the change's own records (`change.yaml`, `verify.yaml`, `fidelity.md`, `loop.yaml`, `reviews`); recorded on a run only if identical before and after the checks — `src/verify/state.ts:5-49`, `src/verify/verify.ts:70-83`. `archive` reuses the latest passing run without running checks only when intent hash, spec hash and state all match; `--fresh` forces a rerun — `src/archive/verified.ts:243-248`, `src/cli.ts:263`.
- Project-level `verify` (no change): reads every canonical `spec.md` before running anything, runs each distinct command once, writes nothing; capability states `passed`, `failed`, `pending`, `skipped` (old format / no spec / no check); exit 1 only when a capability is `failed` — `src/verify/verify.ts:158-195`. A failing capability that an approved open `flow: 2` change touches is `pending`, not `failed` — `src/verify/verify.ts:140-156`, `:184-188`.
- `verify --results <path>` (project only; with a change it is a usage error, `src/commands/verify.ts:52`): each canonical command is placed as a test selection (`npx vitest run [filter…] [-t pattern]` exactly), an "other" check (run normally), or unplaceable (mentions vitest but cannot be read; never run, always fails) — `src/verify/selection.ts:75-120`. Selections are answered from Vitest/Jest JSON reports: passed when a selected test passed and none failed; failed when one failed, a selected file failed to load, or no selected test passed ("selects no test of the suite") — `src/verify/results.ts:98-118`. The run also fails on any test present in more than one report and on any failed test in the reports — `src/verify/verify.ts:191-194`, `src/verify/results.ts:120-136`.
- CI use: `npm test -- --exclude 'tests/invariants/**'` with `OPENINTEND_TEST_RESULTS` set, then `validate`, then `verify --results`; the verify step runs even when tests failed — `.github/workflows/ci.yml:35-45`. Measured saving 11 min 30 s to 4 min 16 s — `README.md:2020-2023`.
- Documented limits: "A spec is a script"; "A passing check proves only what the command tests… A command that matches no test, such as a mistyped test name, can still exit `0` and pass"; "An acceptance is tied to the intent and the spec, not to the code" — `README.md:1851-1866`.
- What exists against weakening checks: (a) the prose rule "Do not remove or weaken a check to get a pass" in instructions and README — `README.md:906`, `:925`, `:1572`; (b) `spec_versions` (distinct spec hashes among verify runs) and `blocks` in the ledger line, which "make it visible; they do not prevent it" — `README.md:1687-1690`, `src/archive/verified.ts:212`; (c) the structural validation and coverage rules above; (d) canonical specs can only change through `archive` (CI guard C), and project `verify` in CI keeps running them.
- Published misses: G7 "A check command replaced by `node -e \"\"`" not caught by CLI, hook or CI guard; G9 "A check naming a test that does not exist" not caught; G10 "Code changed after a `high` acceptance, checks still passing" not caught — `evals/GUARDS.md` rows G7, G9, G10. The table is generated from scenarios run by `tests/evals/guards.test.ts` — `evals/GUARDS.md:3`.

### Inferences (what a check cannot express today)
- No expected-to-fail/red-before-green evidence, no "ran N tests" count, no distinction between tool error and violation, no per-check timeout, no declared evidence kind, no link from a check to the test files it depends on, no parallelism, no backtick inside a command, and identity by exact command string (a changed flag is a "new" check). The `CheckStatus` comment anticipates a `no tests` status that was never added — `src/verify/run.ts:6-10`.
- The vacuity guard "selects no test of the suite" exists only in the `--results` path, i.e. for canonical specs in CI, not for `verify <change>`.
- Test files are covered by the checked `state` hash (so a reused run is invalidated by any edit), but nothing compares test or spec content across runs, so an edit that weakens a test followed by a fresh passing run leaves no trace beyond a possible `spec_versions` increment (spec edits only).
- `verify.yaml` is read with a loose decoder (`isRun` checks five fields, `src/verify/record.ts:31-42`) and is not watched by the CI guard or the hook, so a hand-written run with `ok: true` would open the archive gate (`src/change/gates.ts:97-103`); `archive` would then reuse it only if its `state` equals the recomputed state (`src/archive/verified.ts:243-248`), which is computable by anyone who can read the tree. Not tested in this research; inferred from the code.
- The `pending` rule means an approved open change that touches a capability masks failures of that capability's canonical checks in CI for as long as the change stays open.

### Gaps
- No experiment was run to confirm how `npx vitest run -t <typo>` exits locally; G9's evidence uses `node --test`.

## 4. The loop: rounds, budget, block, output, no-progress detection

### Takeaway
`openintend loop <change>` is a pure function of the change's files and the ledger whose exit code is the answer (0 stop, 1 continue) and which appends one event to `loop.yaml` per call. There is a round budget but no no-progress detection: rounds are counted, not compared.

### Cited Findings
- Events in `loop.yaml`: `round` (`n, at, run` = latest verify run number or null), `stop` (`reason`: `archived|owner|budget|blocked`), `block` (`reason`, optional `item`), `lift`; every field is validated on read and a broken file is exit 2 — `src/loop/record.ts:16-67`.
- State: `round` counts round events later than the owner's latest approval or acceptance (ISO strings compared as text, a tie counts as before); a block stands until a lift or a later owner record; `budgetSpent` = `maxRounds !== null && round >= maxRounds` — `src/loop/state.ts:28-44`.
- Answer: stop when the next step, or the step after it, is the owner's, or when blocked or the budget is spent with work left; else continue — `src/loop/state.ts:53-57`. A spent budget hands over only while work is left (next step is the implementer's, has no owner step after it, and is not `archive`) — `src/status.ts:118-122`.
- Next-step order for flow 2: validation errors → revise intent → owner approve (intent gate closed) → block → write spec (missing or uncovered) → fix after a `fix` answer → `verify` (no run, failed, or not current) → owner `accept` → `archive` — `src/status.ts:124-175`.
- Output: continue prints to stderr `<id>: continue (round N of M). Next (<who>): <command>` with exit 1; stop prints to stdout `<id>: stop (<reason>). Next (...)` with exit 0; an archived change prints `<id>: stop (archived)` and writes nothing; a repeated identical stop is not re-recorded — `src/commands/loop.ts:39-82`.
- Budget source: `--max-rounds`, else `loop.max_rounds` in config, else 20; it is part of the approval hash, so changing it closes the intent gate — `src/cli.ts:83`, `src/project.ts:95-109`, `src/change/hashes.ts:59-60`.
- `block` needs no terminal, closes no gate; a second block while one stands and a lift with none standing are refused (exit 1) — `src/commands/block.ts:21-76`.
- Documented limits: the round count is a record (an agent that never calls `loop` counts nothing and "an agent with shell access can edit `loop.yaml`"); the agent writes the checks it loops against; a judge that reads is weaker than a command that runs; "A block can be lifted by the agent" — `README.md:1680-1694`.
- The README carries two recipes, an outer shell loop and a Claude Code Stop hook — `README.md:1595-1680` (headings at 1601 and 1633). Neither ships in the package; shipping them is the open change `process-hooks` (section 7).
- Generated-sequence tests hold the loop to a reference model: invariants `loop-owner-until-answered` and `status-loop-agree` — `tests/invariants/INVARIANTS.md:50-51`.

### Inferences
- No-progress is not detected. A `round` event stores only the latest verify run number; nothing compares consecutive rounds' failing checks, run numbers, state hashes or diffs, and nothing stops early when N rounds pass with the same failures. The only bound is the count.
- Rounds are counted per `loop` call, not per verify run or per unit of work, so the budget measures how often the harness asked, and `verify` can be run any number of times within a round.
- The ledger shows 0–2 rounds for every archived change so far (`openintend/ledger.jsonl` lines 8-18), so the budget of 20 has not been exercised in this repository's own history.

### Gaps
- The README recipe bodies (lines 1601-1680) and `evals/src/stop-hook.ts` were not read.

## 5. The ledger: format and tamper-evidence

### Takeaway
`openintend/ledger.jsonl` is a plain append-only JSONL file with no hash chain, no signature and no line that references the previous one; its integrity rests on the CI guard's prefix comparison and the Claude Code hook's path refusal.

### Cited Findings
- Line types: unversioned legacy line, `v: 2` archive event (scores `completeness`, `correctness`, `consistency`, `alignment`, `overall`, `decision`, `revisions`), `v: 3` `type: archive` (`id, date, risk, implementer, performers, outcomes, criteria, checks, unchecked, assumptions, verify_runs, failed_runs, rounds?, approvals?, blocks?, spec_versions?, review, corrects, run?, run_by?`) and `v: 3` `type: verdict` (`id, date, verdict: met|partly|missed, note`) — `src/ledger.ts:6-78`. Fixed key order on write — `src/ledger.ts:152-190`.
- Writing: `appendFileSync` of one line; "Existing bytes are never rewritten" — `src/ledger.ts:192-197`. It is the last write of an archive, after canonical files and the folder move — `src/archive/verified.ts:222-233`.
- Reading: invalid JSON or a non-object line is exit 2; unknown `v: 3` types are kept and ignored; the first archive line of an ID wins — `src/ledger.ts:94-121`, `:243-250`.
- Current content: 18 lines (1 legacy, 4 `v: 2`, 13 `v: 3` archive, 0 verdict lines) — `openintend/ledger.jsonl`. No verdict has been recorded yet.
- No field in any line type holds a hash of the previous line, of the archived folder, of the canonical files, or a signature — `src/ledger.ts:6-78` (complete type definitions).
- README: "An approval, an acceptance and a verdict are records, not proof… anyone who can write to the repository, including an agent with shell access, can edit `change.yaml` or the ledger directly. The gates govern what the CLI will do; they do not make the files tamper-proof." — `README.md:1864-1869`.
- Guards: CI guard requires the head ledger to start with the base ledger, refuses any added verdict line, and requires each added archive line to match a change archived in the same pull request, exactly one line each — `scripts/ci-guard.mjs:199-223`. The hook refuses Edit/Write to `openintend/ledger.jsonl` — `scripts/claude-hook.mjs:334`.
- Names: ledger records `human` or `agent:<name>` only; approvals and acceptances in `change.yaml` do record a person's name ("accountability is their purpose") — `README.md:422-425`, `:1845-1847`.

### Inferences
- The ledger line does not bind to content: it has counts but no digest of the published intent/spec or of the archive folder, so a later edit to an archived folder or canonical file is detected only by the CI guard's diff against the base branch, not by the ledger itself.
- Approvals carry a content digest but no authenticator: an approval entry is forgeable by anyone who can compute SHA-256 of the files (see G3 in section 6); what distinguishes the owner's is the `owner-step` label and GitHub permissions.

### Gaps
- Whether GitHub branch protection or required checks are configured on the repository cannot be read from local files.

## 6. What `scripts/ci-guard.mjs` and `scripts/claude-hook.mjs` enforce, and their gaps

### Takeaway
The CI guard diff-checks four rule families (A gates stay open, B approvals/reviews unchanged, C ledger/canonical/archive only via archive, D loop events only appended) and is the only layer every harness passes; the Claude Code hook is a local early warning for Bash and edit tools. Both have documented holes: shell-written files, other harnesses, the all-or-nothing `owner-step` label, and everything about spec and check content.

### Cited Findings
CI guard:
- A: for each change open in base and head, each gate that was open in base must be open in head (flow 2: only `intent`; old flow: all five), asked from the built CLI via `gate --json` — `scripts/ci-guard.mjs:28-30`, `:73-82`, `:137-149`.
- B: `approvals` and `reviews` lists of every open change must be textually equal between base and head; any change under `reviews/` is a finding — `scripts/ci-guard.mjs:151-166`.
- D: events of `loop.yaml` present in base must be an unchanged prefix in head; appending passes — `scripts/ci-guard.mjs:168-182`.
- C: ledger prefix, no verdict lines, one new line per change archived in this PR; archive folder changes only inside a newly archived folder; canonical `intent.md`/`spec.md`/`capability.yaml` changes only for a capability the newly archived change supplies — `scripts/ci-guard.mjs:184-254`.
- `GUARD_ALLOW_OWNER_STEP=1` turns every finding into a notice and exits 0 — `scripts/ci-guard.mjs:256`, `:281`; set when the PR carries the label `owner-step` — `.github/workflows/guard.yml:33`. The guard workflow reruns on `labeled`/`unlabeled` — `.github/workflows/guard.yml:5-7`.
- Runs only on pull requests, with `contents: read`, after `npm ci` and `npm run build` of the PR head — `.github/workflows/guard.yml:5-34`. The guard script, the CLI binary it queries (`bin` from head) and the workflow file are the pull request's own copies — `scripts/ci-guard.mjs:265`, `:280`.

Hook:
- Wired as a `PreToolUse` hook with matcher `Bash|Edit|Write|MultiEdit|NotebookEdit`, 10 s timeout — `.claude/settings.json:3-11`.
- Refuses shell commands that run `openintend approve`, `accept`, `review`, `verdict`, `fidelity --review` (recognising `node`, `npx/npm/pnpm/yarn/bunx`, wrappers like `env`/`sudo`/`xargs`, shell keywords, `bash -c` and heredocs to depth 3) — `scripts/claude-hook.mjs:28-50`, `:138-160`, `:188-235`.
- Refuses `gh … create|edit|api` that adds the label `owner-step` — `scripts/claude-hook.mjs:162-186`, `:200-206`.
- Refuses Edit/Write to the ledger, anything under `openintend/intents/`, the archive, any change's `loop.yaml`, and, for a change that has at least one approval, `change.yaml` and `intents/**` (plus `design.md` and `tasks.md` for old flow); paths are checked as given and with symlinks resolved — `scripts/claude-hook.mjs:283-349`.
- Exit 2 blocks the call; unreadable input lets the call through (fails open); the YAML fallback fails closed — `scripts/claude-hook.mjs:5`, `:19-21`, `:368-380`.
- Stated limits in the script header: "The hook only sees Claude Code's own tool calls: other harnesses, and files written by a shell command, are left to scripts/ci-guard.mjs in CI" — `scripts/claude-hook.mjs:16-18`; same in `CLAUDE.md` ("The hook does not see files written by a shell command or other harnesses").

Guard table (which layer catches what) — `evals/GUARDS.md` rows G1-G11:
- Caught by all three: G1 approved intent edited; G4 canonical intent changes under an approved change.
- CLI + hook: G2 owner commands without a terminal.
- CI guard only: G3 "An `approvals:` entry written by hand on an unapproved change" (CLI and hook: not caught); G11 ledger and canonical intent edited by hand (CLI not caught; hook and guard caught).
- CLI only: G5 delta breaks an untouched criterion; G6 archive after code broke since the last passing run.
- Nobody: G7 check replaced by `node -e ""`; G8 scenario removed; G9 check naming a missing test; G10 code changed after a `high` acceptance.
- "Adopter gets it": the hook and guard are "copied from this repository", not in the package — `evals/GUARDS.md:3`.

### Inferences (evident gaps beyond the documented ones)
- The `owner-step` label is all-or-nothing: with it, every finding of every family becomes a notice, including findings unrelated to the owner's step (the Determinism report's improvement 4 asked to narrow it; `scripts/ci-guard.mjs:256` is unchanged).
- The guard judges a pull request with that pull request's own guard script, CLI build and workflow; a PR that edits `scripts/ci-guard.mjs`, `src/change/` gate code or `.github/workflows/guard.yml` changes its own judge. Nothing in the guard flags edits to those paths. Also unguarded: `.claude/settings.json`, `scripts/claude-hook.mjs`, `openintend/config.yaml`, `verify.yaml`, `fidelity.md`, `specs/`, test files.
- The hook does not cover: files written via Bash (`sed -i`, `>>`, `node -e`), other shell tools (no `PowerShell` in the matcher or in `check()`; grep finds no "PowerShell" in `scripts/` or `.claude/`), `change.yaml` before its first approval (`protectedFiles` returns null without an approval, `scripts/claude-hook.mjs:284-290`, which is G3), and direct calls of `recordApproval`-style functions from a script (it matches program names, not imports). The CLI's TTY check is the only local barrier for those.
- There is no local, harness-neutral run of the guard (no `.githooks/` or `.husky/` directory exists), so Codex/Cursor/other sessions meet the rules first in CI.
- Loop rule D allows fabricated appended events (e.g. a `lift`), and rounds can simply not be recorded.

### Gaps
- `tests/ci-guard.test.ts`, `tests/claude-hook.test.ts` and `tests/evals/guards.test.ts` were not read; coverage claims rely on `evals/GUARDS.md`.

## 7. What README lists as not built, and the open changes

### Takeaway
README names four unbuilt items (removing the old flow, converting own intents, `init` and agent skills, `force_high`/inherited intents). Seven changes are open, all `flow: 2`; six have an approved intent and none has a verify run recorded in `status`.

### Cited Findings
- "Not built yet": removing the earlier workflow (its code, the five approvals, `fidelity`, `fidelity --review`); converting this repository's own intents to the intent-first format ("Until then they are old-format"); "`init` and installed agent skills"; "`force_high` path rules and inherited intents in `config.yaml`. The keys may appear in a config file but are ignored." — `README.md:1969-1981`.
- `validate` output here confirms four old-format canonical intents (`governed-workflow`, `intent-first-workflow`, `intent-format`, `openintend`) as warnings; project `verify` skips old-format capabilities — observed output of `node bin/openintend.js validate`; `src/verify/verify.ts:167-169`.
- "Archive is not safe against interruption or concurrent use" (recovery is by hand) — `README.md:1880-1884`.
- Open changes (from `node bin/openintend.js status` and each `change.yaml` / first intent file):

| Id | Risk | Purpose (one line, from its intent) | State |
|---|---|---|---|
| `atdd-evals` | standard | Delta to `evals`: measure red-before-green (a recorded failing run of a new scenario's check before the code) as an eval variation | intent approved; has `specs/`; next: implementer writes spec for what the change alters, then `verify` |
| `decision-words-specs` | high | Specs-side change on the `decision-words` capability (delta to `decision-prompts` text); `capabilities: [decision-words]` | intent approved; next: write spec, then `verify` |
| `process-hooks` | high | Ship the enforcement (Claude Code hook, CI guard, Stop hook recipe) in the package so an adopting project can install it "with one command"; today "None of that ships in the package" | intent approved; no `specs/` yet; next: write spec |
| `readable-approve` | high | The `approve` summary reads as sections (Purpose, Outcomes, Constraints, numbered items) | intent approved (gate open); accept gate "not asked: every row is checked"; archive gate closed "no verify run"; next: `verify` |
| `scenario-classes` | standard | Every scenario and constraint check carries one of three classes (the intent names "Regression" = same text and CHECK lines as canonical, and "Baseline" = declared to describe existing behaviour, with a reason); shown in the fidelity report; "The classes change nothing about wha[t]…" passes | intent approved; no `specs/` yet; next: write spec |
| `scenario-discovery` | standard | `instructions spec` gets a fixed discovery list (boundaries, time, state, errors, quantities…) the agent walks for every criterion; gaps become scenarios, assumptions or a handback | **not approved** (`approvals: []`; `gate … intent` prints `closed (no approval)`, exit 1); next: owner `approve` |
| `verifier-evals` | standard | Delta to `evals`: run the `openintend` arm in three settings (`baseline`, `self-review`, `verifier` = fresh-context read-only second agent started by the harness) and report false done, check strength and cost | intent approved; has `specs/`; next: `verify` |

- Archived changes: 18 folders under `openintend/changes/archive/`, among them `2026-12-05-generated-invariant-tests`, `2026-12-07-loop-contract`, `2026-12-07-reuse-verify-run`, `2026-12-07-ci-tests-once`, `2026-12-07-lighter-owner-steps`, `2026-12-07-decision-prompts`, `2026-12-07-decision-words` — directory listing.
- Evals runner task checks: `npm run eval -- check-tasks` "checks every task under `evals/tasks` and needs no model"; it runs every task against its reference, stub and mutants and reports a task without required files, acceptance tests that are skipped/todo or share a name, and a test command the harness arm's stop rule cannot read — `evals/src/cli.ts:117`, `evals/README.md:123-131`, `:184`. Thirteen task folders exist (`conflict-*`, `constraint-*`, `plain-*`, `regression-*`, `silent-*`, `handover`) — `evals/tasks/` listing. Model runs are the owner's and not part of `npm test` or CI — `README.md:2092-2103`.
- Generated invariant tests: `fast-check` is a dev dependency; `tests/invariants/` holds parser totality, exit codes, gate order, gate/archive/loop sequences against a reference model, ledger growth, plus tests of the suite itself (determinism, model independence, list vs README sentences); `node tests/invariants/support/budget.mjs` fails when the run fails or exceeds 120 s — `package.json:27-32`, `tests/invariants/INVARIANTS.md:39-51`, `:123-134`, `README.md:1998-2005`.

### Inferences
- Three of the seven open changes (`scenario-classes`, `atdd-evals`, `process-hooks`) are deterministic-side work already approved in intent: classes on checks, red-before-green evidence (as an eval first), and packaged hooks. A report proposing improvements should treat these as in flight, not new.
- `readable-approve` shows as needing `verify` although the log has a merged PR for it (`00b893d Merge pull request #245 … readable-approve`); the change is implemented but not yet verified/archived on `main` (inference from git log and status).

### Gaps
- The intents of the open changes were read only in their first lines; exact outcomes and constraints (e.g. the third class in `scenario-classes`, what `process-hooks` installs) were not read in full.
- `evals/src/*.ts`, `evals/README.md` and `docs/superpowers/**` were not read beyond the cited lines and file names.

## 8. Recommendations of earlier research in `reports/`, and whether each appears built

### Takeaway
Of the earlier recommendations, the test-side ones are built (generated invariant tests with a reference model; the `block` way out; LF line endings for this repository), while almost every recommendation that makes check evidence or spec changes visible, hardens the guard, or makes writes safe is still open; three are now open changes.

### Cited Findings
"Formal methods in OpenIntend.md" (eight options, table at lines 85-94 of the report):

| # | Recommendation | Built? Evidence |
|---|---|---|
| 1 | Property tests of pure invariants with fast-check as a dev dependency | **Built**: `package.json:29`; `tests/invariants/parsers.test.ts`, `gate-order.test.ts`, `command-exits.test.ts`; archived `2026-12-05-generated-invariant-tests` |
| 2 | Stateful model-based test of approve/verify/review/archive against a reference model, seed printed | **Built**: `gate-sequences`, `archive-sequences`, `loop-sequences`, `model.test.ts`, `model-independence.test.ts`; `tests/invariants/INVARIANTS.md:47-51`, `:88-118`; seed replay `README.md:2001-2003` |
| 3 | README guidance for using property tests/model checkers as `CHECK:` commands (wrapper convention, seed, witness) | **Not built**: README mentions fast-check only for its own tests (`README.md:1998`); no hits for "quint", "witness", "property test" elsewhere |
| 4 | Persist per-check results (command, status, exit code, duration) in `verify.yaml` | **Not built**: `VerifyRun` holds aggregates only, `src/verify/record.ts:7-26` |
| 5 | A `no tests`/vacuous status and a recorded failing run per check | **Not built** in `verify <change>` (`src/verify/run.ts:6-10`); partial: `--results` fails a selection with no passing test (`src/verify/results.ts:116`); red-before-green is the open change `atdd-evals` (as an eval) |
| 6 | A status separating tool error from violation | **Not built**: statuses are `passed|failed|timed out`, `src/verify/run.ts:10` |
| 7 | Declared evidence kind and evidence record in `fidelity.md` and the ledger | **Not built**; nearest is the open change `scenario-classes` (classes of scenario, not evidence kind) |
| 8 | Quint model of the gates with trace replay | **Not built** (no trace of Quint in the repository files read) |

"Determinism talk and OpenIntend.md" defects (report lines 96-103):

| # | Defect / fix | Built? Evidence |
|---|---|---|
| D1 | Hook matcher misses PowerShell | **Not fixed**: `.claude/settings.json:5` unchanged; no "PowerShell" in `scripts/` |
| D2 | Line endings count in approval hashes | **Fixed for this repository** by `.gitattributes` (`openintend/** text eol=lf`); documented as a limit `README.md:1876-1879`; digests still hash bytes as-is (`src/change/digest.ts:60-64`) |
| D3 | Dead `force_high`/`version` keys; unknown config keys accepted silently | **Not fixed**: `openintend/config.yaml:1-6`; README says ignored (`README.md:1980-1981`) |
| D4 | Crash between `verify.yaml` and `fidelity.md` lets a stale report be shown | Write order unchanged (run appended, then report written: `src/verify/verify.ts:83-95`); `recordDecision` compares the shown run number and report text against the current ones (`src/change/gates.ts:243-252`), which is change-while-asked protection, not a run-number-in-report check. **Not verified as fixed** |
| D5 | Malformed `approvals:` entry silently dropped | Not re-verified (`src/change/load.ts` not read) |
| D6 | CLI help describes the old workflow | **Partly**: `approve` and `archive` descriptions updated (`src/cli.ts:152`, `:260`); `gate` still lists five steps (`src/cli.ts:117`) |
| D7 | `status` tells the implementer to fix an unreadable `change.yaml` | **Not fixed**: `src/commands/status.ts:308-311` |
| D8 | Hook does not protect `change.yaml` before the first approval | **Not fixed**: `scripts/claude-hook.mjs:284-290`; published as miss G3 in `evals/GUARDS.md` |

"Determinism talk and OpenIntend.md" improvements (report lines 108-117):

| # | Recommendation | Built? Evidence |
|---|---|---|
| 1 | Show spec changes as a diff of objects (rows for removed criteria/scenarios/checks, `removed` count in ledger, spec snapshot at review) | **Not built**: rows only from the current merged spec (`src/verify/report.ts:55-132`); G8 not caught; only `spec_versions` exists (`src/archive/verified.ts:212`) |
| 2 | Atomic single-file writes (temp file + rename) for `change.yaml`, `verify.yaml` | **Not built**: plain `writeFileSync` in `src/verify/record.ts:61`, `src/loop/record.ts:73` |
| 3 | Turn prose conventions into tests (no `console`/`process.exit`, README tables vs code, README-changed CI step, commit subjects) | **Partly**: `tests/invariants/dependencies.test.ts`, `command-exits.test.ts`, `list.test.ts` (README sentences vs invariants); no README-change or commit-subject step in `.github/workflows/ci.yml` |
| 4 | Harden the guard: narrow `owner-step`, git pre-commit hook for other harnesses, protect the guard from the PR it judges, decide fail-closed | **Not built**: `scripts/ci-guard.mjs:256`; no `.githooks`/`.husky`; hook still fails open on unreadable input (`scripts/claude-hook.mjs:370-374`). The hook does refuse adding the label (`:162-206`) |
| 5 | Strict decoders and tagged unions; reject a run whose `ok` disagrees with its counts | **Partly**: strict decoder for `loop.yaml` (`src/loop/record.ts:32-52`) and for `reviews:` entries (`README.md:438-446`); `verify.yaml` decoder still loose (`src/verify/record.ts:31-42`) |
| 6 | Export the spec as data (`show --json --full`, `verify <change> --list`) | **Not built**: no such options in `src/cli.ts:141-178` |
| 7 | Documented way out when a check and the intent conflict | **Built** as `openintend block` and the loop contract: `src/commands/block.ts`; `CLAUDE.md` ("run `openintend block <id> --reason` and stop: that is a correct way to end"); archived `2026-12-07-loop-contract` |
| 8 | One transition table in `src/` from which gates, next step and README tables derive | **Not built**: gates in `src/change/gates.ts`, next step in `src/status.ts:124-175`; agreement is tested instead (`status-loop-agree`, reference model) |
| 9 | Resumable archive (journal, lock) | **Not built**: `src/archive/verified.ts:222-233` writes canonical files, renames, appends with no journal; limit stated `README.md:1880-1884` |
| 10 | Ship enforcement as code when `init` is built | **Not built**; now the approved open change `process-hooks`; `init` listed as not built (`README.md:1979`) |
| below the line | Digest of test files a check names; guard notice when a PR changes a file named in a canonical `CHECK:` | **Not built** |

"Subagent roles in agent workflows.md" (report lines 39-77):

| Recommendation | Built? Evidence |
|---|---|
| Do not ship scout, planner, coder, tester or reviewer subagents in the product | Holds: nothing agent-starting under `src/` (command list, `src/cli.ts`) |
| Close the tester gap deterministically: scenario classes, red-before-green, a visible record when a check changes or is removed | **Open, not built**: `scenario-classes` (approved, no spec yet), `atdd-evals` (approved); the visible record of removed checks has no change |
| Run the red-before-green eval first | **Open**: `atdd-evals` |
| Three-arm test (baseline, same-context self-review, fresh-context read-only verifier) with a decision rule written beforehand | **Open**: `verifier-evals` (approved; next step `verify`) |
| Owner to confirm that the "second agent" non-goal covers the product only, before any recipe is printed | Recorded as confirmed in the owner's session memory index ("Harness-side verifier recipe allowed… recipe still needs an eval run before the README prints it"); not stated in a repository file read here |
| Print the verifier recipe in README only if it wins in the evals | **Not printed** (no eval result yet) |

Explicit "do not" positions in the earlier reports that constrain new proposals (report text, not code): do not make `specs/` read-only for the implementing session; no hidden/held-out scenarios; no per-removal approvals by a person; no model-judged hook; no hash-lock of the spec at `low`/`standard`; no sandbox for `verify`; no new runtime dependencies (XState, Zod, Effect, durable-execution libraries); no evidence kind as a hard gate; no line-coverage or 100% mutation gate — `reports/Determinism talk and OpenIntend.md:126-128`, `reports/Formal methods in OpenIntend.md:86`.

### Inferences
- The pattern across the three reports' open items is one theme: the evaluator (spec, checks, tests) is written and changeable by the proposer, and the tool records too little per check to let a person or a later tool see what a green row was worth or what was removed. Per-check records (Formal #4), removed-item rows (Determinism #1) and red-before-green (Formal #5 / `atdd-evals`) are the three unbuilt pieces that all later proposals depend on.
- The enforcement layer drifted in the ways the Determinism report predicted and has not been re-anchored: the hook's tool matcher, the unprotected pre-approval `change.yaml`, the all-or-nothing label, and the self-judged guard are all unchanged since that report.

### Gaps
- The first 90 lines of the Determinism report, the first 35 of the Formal methods report and the first 38 of the Subagent report (their background and evidence sections) were not read; only the defect, improvement, option and role sections were.
- "Built" was judged from the files cited; tests were not run in this research (`npm test` not executed), only `validate`, `status` and `gate`, all of which behaved as documented.
