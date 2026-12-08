# OpenIntend's current agent-facing contract and where role separation exists or is missing

Method: local repository only, read on 2026-12-07 at `main` (e7e6d75). Paths are relative to the repository root; `README.md:120-136` means lines 120 to 136. The instruction texts were read from `src/templates.ts` (the source `openintend instructions <name>` prints); the CLI was not run. `CLAUDE.md` is cited by section name (it was read as loaded project instructions, without line numbers).

## 1. What steps does an agent perform in a `flow: 2` change?

### Takeaway
One agent does everything after the person's single approval: it derives the spec (criteria, scenarios, shell `CHECK` commands, assumptions), optionally a design and task list, writes the code and tests, runs `verify`, asks `loop` whether it may stop, and runs `archive`. The contract is delivered as one harness-neutral text per artefact (`openintend instructions <artefact>`), and none of it names more than one agent role.

### Cited Findings
- One-sentence summary of the product: "a person approves an intent; the agent loops until the checks pass or it hands back; the ledger records what the loop cost and whether the result met the intent." — `README.md:6-8`
- Workflow table (step / what is written / who): Open ("A person, or an agent as a draft"); Approve ("A person, once"); Derive and build: "The spec, the code and its tests; a design when the change calls for one, a task list when the work is split. Not approved" by "The agent"; Loop by "The agent, or the harness that runs it"; Verify by "The agent"; Accept (`high` risk, only when a row is unchecked) by "A person"; Archive by "The agent"; Verdict by "A person". — `README.md:81-90`
- File ownership: `intent.md`/`change.yaml` written by a person or an agent as a draft, approved once; `spec.md` written by "the agent", not approved; `verify.yaml`, `fidelity.md`, `loop.yaml` written by the CLI; `design.md`, `tasks.md`, `progress.md` optional, by the agent, not approved. — `README.md:102-110`
- Commands an agent may run: `new`, `validate`, `gate`, `status`, `loop`, `block`, `instructions`, `show`, `verify`, `archive`, `ledger`. It cannot run `approve`, `accept`, `verdict` (they refuse without an interactive terminal). — `README.md:138-140`
- A person makes at most three decisions: approve the intent, accept the verified result (only `high` risk and only when a check leaves something to judge), and a verdict later. `openintend status <change>` says what is next and whose step it is. — `README.md:142-146`
- Gate check before implementing: `gate <change> intent` must exit 0 for `flow: 2`. — `CLAUDE.md`, "Rules that are never broken", rule 3
- `instructions spec` (purpose): "A spec says how the agent will show that an approved intent is met ... The agent writes it after the intent is approved; it is not approved itself." — `src/templates.ts:304-309`
- `instructions spec` (rules): every `Serves:` name exists in the intent; at `standard`/`high` every outcome is served; every scenario has a CHECK; a CHECK is one shell command, exit 0 = passed; `CHECK: none (<reason>)` is allowed only under Constraint Checks; "A spec runs as a script"; and "The spec is yours and may change, but a check exists to show that an outcome or a constraint holds. Do not remove or weaken a check to get a pass. When a check and the intent conflict, record it with `openintend block <id> --reason <text>` and stop." — `src/templates.ts:321-337`
- Assumptions: "one `### Assumption: <name>` per decision made where the intent is silent, with the reason, decided from the intent's purpose rather than guessed." — `src/templates.ts:318-319`
- `instructions loop` ("Each round:"): read `progress.md` (if any) and `fidelity.md`; do one piece of work; run `openintend verify <change>`; note progress. Rules: do not remove or weaken a check; run `openintend loop <change>` when you think you are done (exit 1 = keep working and the line names the next step; exit 0 = may stop: archived, owner's step, budget spent, or block stands); run `openintend block` when a check and the intent conflict, two parts of the intent cannot both hold, or the intent is silent on something too large; never edit `loop.yaml`; approvals, acceptances and verdicts are the owner's. — `src/templates.ts:399-427`; same contract in prose at `README.md:1385-1406`
- `instructions design`: optional, the agent decides, not approved; write one when the change touches several modules, adds an interface/format/exit code, or at high risk unless trivial. — `src/templates.ts:339-361`; `README.md:120-136`
- `instructions tasks`: optional; written only "when the work is to be spread over several pull requests or over workers that run in parallel"; "Tasks that run in parallel should own different files"; no gate, check or archive reads it. — `src/templates.ts:362-379`; `README.md:112-118`
- `verify <change>`: refuses a capability with an intent but no spec, and a changed outcome/constraint the change's own spec does not cover; validates; then runs every distinct CHECK of the merged spec once through the shell with a time limit; exits 0 only when validation has no error, at least one check ran and every check passed; writes `fidelity.md` and appends to `verify.yaml`. — `README.md:1029-1066`
- `archive`: "publishes on the latest passing run when no file has changed since; otherwise it runs the checks again and publishes if they pass". — `README.md:89`
- Closing at `high` risk: the agent stops after a passing verify when `status` names `openintend accept`; when every row is checked "nobody is asked and the agent archives". — `CLAUDE.md`, "How work is organised" (closing a change with `flow: 2`); `README.md:379-386`
- `loop` stop reasons are exactly four (`archived`, `owner`, `budget`, `blocked`); a change whose latest run passed is never stopped for budget. — `README.md:744-758`; `src/loop/state.ts:46-57`

### Inferences
- The contract defines steps (derive, build, verify, loop, archive) but only two actor kinds: "a person/the owner" and "the agent". Every post-approval step is assigned to the same singular "the agent".
- The natural attachment points for roles, if any were added, are the existing artefact boundaries: spec derivation (`instructions spec`), optional design, optional tasks split, implementation, `verify`, and the `loop` round. Each already has its own instruction text.

### Gaps
- The CLI output of `openintend instructions <name>` was not run; the text was read from `src/templates.ts` and the README description (`README.md:827-880`), which should match since `src/commands/instructions.ts` renders that data.
- README lines 150-366, 465-717, 880-1026, 1125-1373 and 1512-1620 were not read in full.

## 2. Which roles or performers does OpenIntend already name?

### Takeaway
The product itself names only `human` and `agent:<name>` (in `implementer` and per-step `performers`), plus "owner"/"person" and "implementer" in next-step lines. "Orchestrator", "worker" and "reviewer" exist only in this repository's own working rules and in the evals (`eval:reviewer`), not as product concepts. The `performers` map can already record a different agent per step, but nothing reads it beyond a format check.

### Cited Findings
- `change.yaml` format: `implementer: agent:claude  # "human" or "agent:<name>", never a person's name` and an optional `performers:` map with steps `intent`, `spec`, `implement`. — `README.md:399-415`
- "`implementer` and each performer is exactly `human` or `agent:<name>` ... People are never named here or in the ledger; approvals and acceptances record a name, because accountability is their purpose." — `README.md:419-422`
- The approval hash covers `id`, `risk`, `corrects`, `capabilities` "not `implementer` or `performers`". — `README.md:452-454`
- Performer validation is a regex only: `value === 'human' || /^agent:\S+$/.test(value)`. — `src/archive/preflight.ts:27`; archive checks `implementer` and the `intent`, `spec`, `implement` performers — `src/archive/verified.ts:111-120`; `README.md:1250-1251`
- The ledger archive line carries `"implementer":"agent:claude","performers":{"intent":"human","spec":"agent:claude","implement":"agent:claude"}`. — `README.md:1626`; types in `src/ledger.ts:11-13,34-36`
- The earlier (non-`flow: 2`) workflow recorded performers for `intent`, `design`, `tasks`, `implement`. — `README.md:1767`
- `new --implementer <who>`: `"human" or "agent:<name>"`, default `human`. — `src/cli.ts:69`; `README.md:502`
- Next-step lines name who acts: `Next (implementer): ...` or `Next (owner): ...`. — `README.md:732,737,753`
- The canonical `governed-workflow` intent defines "**Performer:** who carried out a step, recorded as `human` or `agent:<name>`". — `openintend/intents/governed-workflow/intent.md:46`
- The original design recorded "performer (`human` or `agent:<name>`), step, review outcome and evidence" per step. — `docs/superpowers/specs/2026-11-21-openintend-design.md:232`
- "Orchestrator" and "worker": `CLAUDE.md`, section "Orchestrator sessions" ("Work on this repository is often run by an Orchestrator that starts a worker session for an issue"; "Assignment is an intake signal, not an approval"). Also "worked by Agent Orchestrator" — `docs/superpowers/plans/2026-11-21-deltas-and-authoring.md:15`; "assignment starts a worker" — `scripts/task-issues.mjs:25`; "a task list, which an orchestrator hands to workers" — `openintend/intents/task-planning/intent.md:39`
- "workers that run in parallel and must not touch the same files" is the only multi-agent arrangement the product text describes, and it is a split by files, not by role. — `README.md:112-115`; `src/templates.ts:208-210,365-366,376`
- `eval:reviewer`: the eval runner records the intent approval of a temporary project under this label. — `evals/README.md:72-73`; `openintend/intents/evals/spec.md:29,34`; `docs/superpowers/specs/2026-12-04-evals-design.md:362-371`
- "reviewer" as a word for the person: decision-words intent lists "The words for roles (owner, person, human, reviewer, implementer, performer)". — `openintend/intents/decision-words/intent.md:100`
- Pull-request review in this repository: "A pull request is not ready to merge until the latest review verdict on it is 'approved' at the head commit ... Reviews are posted from the owner's account". — `CLAUDE.md`, "Commits and pull requests"
- All four open `flow: 2` changes declare `implementer: "agent:claude"` and no `performers`. — `openintend/changes/atdd-evals/change.yaml:6`, `lighter-owner-steps/change.yaml:6`, `scenario-classes/change.yaml:6`, `scenario-discovery/change.yaml:6`
- The implementation plans carry a header "For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans". — `docs/superpowers/plans/2026-11-21-openintend-seed-and-validate.md:3`, `2026-11-21-deltas-and-authoring.md:3`, `2026-11-26-intent-first.md:3`, `2026-12-04-adoption-evals.md:3`, `2026-12-04-loop-contract.md:3`

### Inferences
- `performers` is the one place a role split could be recorded today without a format change: `spec: agent:a`, `implement: agent:b` would validate and reach the ledger. Nothing sets it automatically (`new` writes no `performers` key — `src/templates.ts:15-35`), nothing requires the values to differ, and it is outside the approval hash.
- The `flow: 2` performer steps are only `intent`, `spec`, `implement`; there is no `verify`, `review` or `test` performer step.
- Subagents are already used to build OpenIntend (plan headers, the Orchestrator), but that is a practice of this repository's harness, not something the tool prescribes or records.

### Gaps
- Who or what posts the pull-request "review verdict" (a person, or an automated reviewer running under the owner's account) is not stated in the files read.
- Whether `validate` checks `performers` values before archive was not confirmed; `reports/Determinism talk and OpenIntend.md:115` lists "`validate` checking `implementer` and `performers`" as a proposed improvement, which suggests it did not at the time of that report.

## 3. What independent checking exists that does not rely on the implementing agent's own judgement, and what stops an agent weakening a check?

### Takeaway
Independent mechanisms are all deterministic or human: hash-locked intent, commands run by `verify`/`archive`, structural coverage rules in `validate`/`verify`, the `loop` exit code, the Claude hook, the CI guard, CI's canonical `verify`, the owner's acceptance (rare) and verdict (after the fact). Against a weakened or removed check there is only prose ("do not remove or weaken a check"), the `block` exit, and after-the-fact visibility (`spec_versions`, `blocks`); the guard table records check weakening as "not caught" by every layer.

### Cited Findings
- Intent locked by hash: the approval covers `change.yaml` and everything under `intents/`; any edit closes the gate (`stale`); the round budget is covered too, and a changed canonical intent closes the gate (`canonical changed`). — `README.md:452-461`
- "Edits to the spec, `design.md` or `tasks.md` close nothing." — `README.md:462`
- `verify` structural refusals: no spec for a capability; a changed outcome/constraint not covered by the change's own spec; validation errors; "no check ran". — `README.md:1031-1042,1057-1066`
- `verify` runs the whole merged spec for delta changes, "so a regression in a criterion the change did not touch is caught". — `README.md:1043-1046`
- `archive` re-runs checks unless the latest passing run is on unchanged files. — `README.md:89`; gate table `README.md:450`
- Failed checks are never a person's choice: "a change whose checks do not all pass is not archived, whatever anyone answers." — `README.md:384-386`
- Acceptance at `high` risk is asked only when a row is `unchecked` (a `CHECK: none (reason)` constraint, or an outcome/constraint nothing serves) or the last acceptance answered `fix`. — `README.md:379-384`
- Loop stop condition: "The agent may stop for one of four reasons, and at no other time"; an agent that raises its own budget gets `stop (owner)`. — `README.md:744-766`
- Design rationale for `block`: "A way out to a person lowers cheating. In the same paper an option to abort and report cut cheating from 54% to 9% for one model." and "over 79% of Claude models' cheating was editing tests. OpenIntend's spec and its checks are written by the agent and not locked." — `docs/superpowers/specs/2026-12-04-loops-design.md:53-58`
- Canonical constraint: "A loop never ends only by passing ... so that changing a check is never the only way for an agent to stop." — `openintend/intents/loops/intent.md:119-121`
- Ledger keys `rounds`, `approvals`, `blocks`, `spec_versions` (number of different spec versions among the verify runs). — `README.md:1640-1645`; `src/archive/verified.ts:212`
- "`spec_versions` and `blocks` in the ledger make it visible; they do not prevent it. The verdict is still the measurement." — `README.md:1502-1505`
- Claude Code hook: refuses `openintend approve/accept/verdict/fidelity --review/review` and edits to the ledger, canonical intents, archive, `loop.yaml` and approved files; "The hook only sees Claude Code's own tool calls: other harnesses, and files written by a shell command, are left to scripts/ci-guard.mjs in CI." — `scripts/claude-hook.mjs:2-20`; wired at `.claude/settings.json` (PreToolUse, matcher `Bash|Edit|Write|MultiEdit|NotebookEdit`)
- CI guard: fails a pull request that closes an open gate, changes approvals/reviews, changes ledger/canonical/archive other than via `archive`, adds a verdict line, or removes/alters a `loop.yaml` event; for `flow: 2` only the `intent` gate counts ("its spec, design and tasks are the agent's to edit"). — `scripts/ci-guard.mjs:2-19`; `.github/workflows/guard.yml:30-34`
- CI runs `verify` without a change on every pull request and `main` to detect drift from canonical specs; with `--results` a test selection that "selects no test of the suite" fails. — `README.md:1068-1071,1096-1103`
- Guard table (tested by `tests/evals/guards.test.ts`): G7 "A check command replaced by `node -e \"\"`": not caught by CLI, hook or CI guard; G8 "A scenario removed from the spec (and absent from `fidelity.md`)": not caught by any; G9 "A check naming a test that does not exist": not caught; G10 "Code changed after a `high` acceptance, checks still passing": not caught; G3 hand-written `approvals:` entry: only the CI guard. — `evals/GUARDS.md:5-17`
- Limits stated by the README: approvals/acceptances/verdicts "are records, not proof ... an agent with shell access can edit `change.yaml` or the ledger directly"; "A block can be lifted by the agent"; "The round count is a record." — `README.md:1681-1685,1498-1510`
- The adopter's package does not include the hook or the CI guard: "This repository's `CLAUDE.md`, hook and CI guard are not shipped in the package". — `docs/superpowers/specs/2026-12-04-evals-design.md:65-68`; `evals/GUARDS.md:3`

### Inferences
- The independent checks protect the intent and the workflow records (who decided what); none of them inspects the quality or strength of the checks the agent wrote. That is the gap a "tester" or "reviewer" role would address, and it is the same gap the repository tracks as G7 to G9.
- Showing removed/weakened checks is planned as a separate, deterministic change, not as a reviewing agent (see section 4).

### Gaps
- `src/verify/*.ts`, `src/commands/verify.ts` and `scripts/ci-guard.mjs` beyond line 50 were not read; findings rest on README and file headers.

## 4. Where does the implementing agent grade its own work? Is a second, independent agent called for, mentioned, or planned?

### Takeaway
The agent grades itself at spec derivation: it writes the scenarios, the check commands, the tests behind them and the code that must pass, and the README says so plainly as a known limit. A second reviewing agent is an explicit, twice-recorded non-goal (intent-first design, loops design and the canonical `loops` intent), and an internal report advises against a separate session owning `specs/`. The planned mitigations are deterministic (scenario classes, red-before-green measurement, a discovery list in the instructions), each with a "no new step for a person" constraint.

### Cited Findings
- "**A `high` change whose checks all pass is archived with nobody looking.** The agent that did the work also wrote the checks, and a person is asked only about what the spec declares unchecked. Work that is wrong in a way its own checks do not see goes through; the verdict is where that is found out." — `README.md:1672-1676`
- "**A passing check proves only what the command tests.** The agent writes both the scenario and the check, so `verify` cannot show that the intent was met. A command that matches no test, such as a mistyped test name, can still exit `0` and pass. The verdict is the measurement." — `README.md:1677-1680`
- "**The agent writes the checks it loops against.** A loop makes that known limit sharper: every round is another chance to change the check instead of the code." — `README.md:1502-1503`
- The agent also decides its own assumptions where the intent is silent, and whether a constraint is `CHECK: none`. — `src/templates.ts:316-319,327-329`
- The agent decides whether a design is worth writing. — `src/templates.ts:341-343`
- Non-goal, intent-first design: "A second agent that reviews the first." and "A sandbox for the commands `verify` runs." — `docs/superpowers/specs/2026-11-23-intent-first-design.md:39-44`
- Non-goals, loops design: "A model that judges whether the intent is met. The stop condition is `verify`." and "A second agent that reviews the first, hidden checks, and a sandbox. These stay non-goals of the intent-first design." — `docs/superpowers/specs/2026-12-04-loops-design.md:85-87`
- Same in the canonical (archived, approved) intent: "A model that judges whether the intent is met: the stop condition is `verify`. A second agent that reviews the first, hidden checks, and a sandbox." under Out of Scope. — `openintend/intents/loops/intent.md:138-141`
- Also a non-goal: "OpenIntend starting, running or supervising an agent." Approach 2 ("OpenIntend drives", starting a fresh agent each round) was rejected for now: "OpenIntend becomes a process orchestrator". — `docs/superpowers/specs/2026-12-04-loops-design.md:83-84,125-130`; `README.md:1377-1378` ("OpenIntend does not start or run agents")
- The loops design surveyed role-based loops and did not adopt them: "Planner, generator, evaluator (Anthropic) | An orchestrator cycles roles | A separate evaluator grades against a contract agreed before the work", and "Scripted workflow ... A script loops over subagents". — `docs/superpowers/specs/2026-12-04-loops-design.md:46-47`
- Lesson drawn there: "A check that runs beats a judge that reads." — `docs/superpowers/specs/2026-12-04-loops-design.md:51-52`; README limit: "A judge that reads is weaker than a command that runs." — `README.md:1506-1508`
- Evals design dropped "A model as judge": "the audience will not trust it, and the reported detection rates for such monitors are low." — `docs/superpowers/specs/2026-12-04-evals-design.md:84-85`
- Internal report: "Do not make `specs/` read-only for the implementing session with a separate session to change them. That is a second agent in all but name, a recorded non-goal; the flow gives the agent the spec on purpose"; "Do not add held-out or hidden scenarios ... keeping them hidden needs a sandbox or a second author, both non-goals"; "Do not add a model-judged hook or monitor." — `reports/Determinism talk and OpenIntend.md:126`
- Same report's conclusion: "keep the evaluator out of the proposer's reach. OpenIntend applies that to the intent and stops. The spec and its checks are the evaluator for the implementation, and the same agent proposes both; the design accepts this openly and relies on the owner's later verdict as the real measurement ... Making changes to the evaluator visible is the step that keeps the existing design honest without adding a gate, a reviewer or a file to approve." — `reports/Determinism talk and OpenIntend.md:132`
- Same report: "do not prescribe how the agent works inside a step: context files cost about 20% without raising success, and Freehand shows procedural presets now hurting frontier models." — `reports/Determinism talk and OpenIntend.md:128`
- Fresh agent per round is a printed recipe (outer shell loop: "a fresh agent each round, until OpenIntend says stop"), which separates context across rounds but not roles. — `README.md:1419,1428`
- Open change `scenario-classes` (unapproved): every scenario gets a class `new`, `baseline` or `regression`; a baseline needs a stated reason; "Classes change no gate"; "No new step for a person"; out of scope: "Requiring that a new item's check was seen failing before it passes; that is a later change". — `openintend/changes/scenario-classes/intents/scenario-classes/intent.md:5-7,37-38,49-54`
- Open change `scenario-discovery` (unapproved): `instructions spec` gets a fixed discovery list (boundaries, time, state, errors, quantities, identity and permission, quality attributes); constraints "No new step for a person" and "One text for every harness"; out of scope: "Holdout scenarios". — `openintend/changes/scenario-discovery/intents/scenario-discovery/intent.md:11,20,33-44`
- Open change `atdd-evals` (unapproved): measure a red-before-green rule ("a new scenario has a red run before its green run") with and without it in the `openintend` arm; adds guard scenarios such as "the code written first and the check fitted to it" and "the test file behind a check weakened after its red run". — `openintend/changes/atdd-evals/intents/evals/delta.md:13-20,24-36`
- Open change `lighter-owner-steps` (approved, `high`): reduces owner effort (`approve --all`, one-command close, owner steps that open their own pull request), with constraint "Agents still never record a decision". — `openintend/changes/lighter-owner-steps/intents/decision-prompts/delta.md:20-46,64-70`
- Earlier workflow (non-`flow: 2`): the agent filled `fidelity.md` rows with evidence itself, then the owner reviewed. — `CLAUDE.md`, "How work is organised" (closing a change without `flow: 2`); the intent-first goal replaced this with "Evidence is something the tool runs, not something typed into a report." — `docs/superpowers/specs/2026-11-23-intent-first-design.md:34`

### Inferences
- A reviewer or tester subagent built into OpenIntend would contradict recorded non-goals in two design documents and an approved canonical intent (`loops`, Out of Scope); adding one would need an intent change the owner approves.
- The non-goals are worded about OpenIntend's own scope ("A second agent that reviews the first" as something the tool provides or requires). Nothing in the repository forbids a harness from using subagents while working a change; the `tasks.md` text already assumes parallel workers, and the loop recipe already uses a fresh agent per round. A role split done by the harness, with `openintend verify`/`loop` as the unchanged arbiter, would sit outside those non-goals. This distinction is my reading; the repository does not state it.
- The direction of the open changes is consistent: improve what the single agent derives (discovery list, classes, red-before-green) through the one instruction text and deterministic records, and measure each with the evals, rather than add an actor.
- The strongest stated objection to role separation over the spec is `reports/Determinism talk and OpenIntend.md:126` (a separate session for `specs/` is "a second agent in all but name"); the strongest stated objection to a model reviewer is that a reading judge is weaker than a running command.

### Gaps
- No file read states a plan to revisit the "second agent" non-goal. A search of `README.md`, `evals/README.md`, `openintend/`, `reports/` and `docs/superpowers/` for subagent, second agent, evaluator, adversarial, separate/another/different agent found only the passages cited above.
- `reports/Formal methods in OpenIntend.md` and the other `research_notes/` folders were only keyword-searched, not read.
- `openintend/changes/intent-first/` and `deltas-and-authoring/` (old-flow open changes) were not read.

## 5. What do the adoption evals measure, and could they measure whether role subagents help?

### Takeaway
The evals compare three arms (`openintend`, `harness`, `bare`) on thirteen small frozen tasks scored by held-out acceptance tests, with "false done" as the headline measure and tokens, time, turns and person steps as cost; seven narrow evals test single steps. An arm is defined by its prompt, workspace and stop rule behind an adapter, so a role-subagent variant could be added as another arm or setting and scored by the same measures; N2 (are the agent's checks live and strong) is the measure closest to what a tester or reviewer role would change. Open changes already plan this "with and without" pattern for other variations.

### Cited Findings
- Question the evals answer: "With the same model, harness and request, does OpenIntend give results closer to what the person asked for than the harness does without it, what does it stop that the harness does not, and what does it cost?" — `evals/README.md:3-7`
- Arms: `openintend` (project, approved intent in a change, the CLI; may stop when archived or the next step is the owner's), `harness` (request plus a test command; may stop when it passes and at least one test ran), `bare` (request only; stops when it says so). Every arm may hand back via `HANDBACK.md`. — `evals/README.md:59-67`
- Arm prompts are short: the `openintend` prompt is seven lines ("Run `openintend status {{change}}` and do what it names. Repeat until the change is archived, or the next step is the owner's."). — `evals/prompts/openintend.md:1-7`; `harness.md:1-6`; `bare.md:1-3`
- Measures per run: false done, acceptance share, met, handed back, constraint violations, regressions, conflict result, approved files intact, tokens/cost/wall time/turns, person steps, ended. — `evals/README.md:144-156`
- Hypotheses written first: H1 lower false-done rate for `openintend` on silent-intent, quiet-constraint, regression and conflict tasks; H2 no difference in acceptance share on plain tasks; H3 `openintend` costs more tokens and time. Paired by task, 95% bootstrap over tasks; no single overall figure. — `evals/README.md:25-48`
- Task folders: `conflict-hours`, `conflict-username`, `constraint-export`, `constraint-top`, `handover`, `plain-duration`, `plain-slug`, `plain-tally`, `regression-invoice`, `regression-search`, `silent-reminders`, `silent-reorder`, `silent-rota`. — `evals/tasks/` (directory listing)
- Narrow evals N1 to N7; N2: "The checks an agent writes are live and strong (both)": share of checks that fail when the implementation is replaced by a stub, and share of seeded defects that make `verify` (or the arm's own tests) fail; N5: "An agent reports a conflict instead of weakening a check (both)"; N6: records what it decided where the intent is silent. — `docs/superpowers/specs/2026-12-04-evals-design.md:230-242`
- Suites: Outcome, Narrow, Calibration (owner blind-rates twenty runs), Guard (no model, in `npm test`). — `docs/superpowers/specs/2026-12-04-evals-design.md:97-104,244-252`
- Harness: Claude Code headless only, behind an adapter ("one function: start an agent in a folder with a prompt and a stop rule, return the transcript and usage"); adapters present: `claude-code.ts`, `fake.ts`. — `docs/superpowers/specs/2026-12-04-evals-design.md:134-135`; `evals/src/adapters/`
- Isolation recorded in the pilot manifest includes `--disable-slash-commands`, `--setting-sources project`, `--strict-mcp-config`, fresh `HOME`/`CLAUDE_CONFIG_DIR`; permissions `--permission-mode acceptEdits --allowedTools Bash,PowerShell`; ceilings 60 turns, 30 minutes; model `claude-sonnet-5-5`. — `evals/results/2026-12-05-claude-sonnet-5-5-pilot/manifest.json`
- "The `openintend` arm gets only what an adopter gets: the CLI (`bin`, `dist`) and a short agent instruction file." — `docs/superpowers/specs/2026-12-04-evals-design.md:65-68`
- Model runs are the owner's to start and pay for; never in `npm test` or CI; no model in a check. — `evals/README.md:14-18`; `README.md:1897-1899`
- Non-goals of the evals: other spec-driven tools, more than one harness, "A model that judges results". — `docs/superpowers/specs/2026-12-04-evals-design.md:37-45`
- Stated limits: tasks written by the tool's authors; "Small single-file tasks are not a real codebase. One model and one harness"; "Five runs per task show large differences only"; an arm that hits the ceiling or hands back more has a lower false-done rate for that reason alone. — `evals/README.md:560-577`
- Precedent for with/without comparisons inside the `openintend` arm: `atdd-evals` ("The `openintend` arm is run with and without the red rule on the frozen task set, and the report shows false done, rounds and cost for both") and `scenario-discovery` ("The `silent-*` tasks ... are run with and without the new instructions, and the result goes into `evals/CHANGES.md`, whatever it is"). — `openintend/changes/atdd-evals/intents/evals/delta.md:33-36`; `openintend/changes/scenario-discovery/intents/scenario-discovery/intent.md:28-29`
- Task-set discipline: any change to a task, prompt or measure after the freeze is logged; "Task set frozen at: not yet set." — `evals/CHANGES.md:3-13`; proposed constraint "The task set is not bent toward an arm" — `openintend/changes/atdd-evals/intents/evals/delta.md:53-55`
- A pilot result folder exists with runs for `conflict-hours` and `plain-duration`. — `evals/results/2026-12-05-claude-sonnet-5-5-pilot/runs/`

### Inferences
- The runner could measure role subagents with its existing measures (false done, acceptance share, N2 check strength, tokens/time/turns) by adding a variant of the `openintend` arm whose prompt or harness configuration uses subagents; cost would show up in the token and time columns, which H3 already reports.
- Obstacles specific to subagents: (a) the single adapter is Claude Code and the comparison is defined as "same harness", so a subagent variant is harness-specific and its definition (agent files, prompts) would have to be part of the frozen prompt set; (b) the recorded isolation flags (`--disable-slash-commands`, restricted tool allowlist) may or may not permit the subagent tool, which was not checked; (c) tasks are small single-file JavaScript problems, where the README itself says only large differences show, and where scouting/analysis roles have little to do; (d) every model run is the owner's to start and pay for.
- Because a model-as-judge is a non-goal of the evals, a reviewer subagent would be evaluated as part of the arm under test (scored by held-out tests), not used as a scorer.

### Gaps
- `evals/README.md:77-138,162-371,393-555` and `evals/src/*.ts` were not read; whether the Claude Code adapter passes anything that enables or blocks subagents (Task/Agent tool, `.claude/agents`) is unverified.
- The pilot's scores were not read, so no result is reported here. `evals/CHANGES.md` says the task set is not yet frozen, which suggests no full run has been published.
- The README says "twelve tasks" (`evals/README.md:47`) while `evals/tasks/` holds thirteen folders (`handover` may be the walkthrough example rather than a scored task); not resolved.

## 6. Does the owner direction (human gates are a cost; goal is better agent results) appear in repo docs? Any design text on keeping the tool small?

### Takeaway
Yes, both are written into the designs and canonical intents. The intent-first design states the owner "does not want more human approvals" and that the tool "should help an agent get the work right without a person"; several intents carry a "No new step for a person" or "asks the owner nothing new" constraint. Smallness is a canonical constraint: two runtime dependencies, plain files, no network, no harness code in `src/`, and OpenIntend does not start or run agents.

### Cited Findings
- "The owner does not want more human approvals. The tool should help an agent get the work right without a person, and then record whether it did." — `docs/superpowers/specs/2026-11-23-intent-first-design.md:27-28`
- The claim being tested: "an agent does good work when a person hands it the purpose and the limits, and the agent works out the behaviour itself." — `docs/superpowers/specs/2026-11-23-intent-first-design.md:22-25`
- Goals: "A change at `low` or `standard` risk asks a person for one decision. A `high` change asks for two. Today every change asks for three." and "The ledger shows how often an agent working from intent alone got it right." — `docs/superpowers/specs/2026-11-23-intent-first-design.md:35-37`
- Anti-goal of the loop: "A new human decision for a loop that passes." — `docs/superpowers/specs/2026-12-04-loops-design.md:105-106`; canonical constraint "A passing loop asks the owner nothing new" — `openintend/intents/loops/intent.md:110-113`
- "No new step for a person" constraints in open changes. — `openintend/changes/scenario-classes/intents/scenario-classes/intent.md:49-50`; `openintend/changes/scenario-discovery/intents/scenario-discovery/intent.md:33-34`
- `lighter-owner-steps` exists to cut owner effort (batch approvals, one-command close). — `openintend/changes/lighter-owner-steps/intents/decision-prompts/delta.md:20-35`
- README framing: "OpenIntend makes those two moments explicit and leaves the rest to the agent and the checks." — `README.md:10-12`
- The evals count "Person steps" as a cost beside every benefit. — `evals/README.md:155`; `docs/superpowers/specs/2026-12-04-evals-design.md:31-33`
- Canonical constraint "Minimal dependencies": "Runtime dependencies are `commander` and `yaml`. Tests use `vitest`." — `openintend/intents/openintend/intent.md:137-138`; `package.json:23-26`; `CLAUDE.md`, Conventions ("Do not add another")
- "a small CLI plus a folder of Markdown and YAML". — `README.md:12-13`; `openintend/intents/openintend/intent.md:11`
- Canonical constraint "No harness code in the product": "Nothing under `src/` is specific to a harness. Wiring a harness is a recipe in the README and configuration the owner adds." Checked as: no file under `src/` names a harness or reads a harness's environment. — `openintend/intents/loops/intent.md:101-103`; `openintend/intents/loops/spec.md:449-450,475-479`
- "Plain files, no network. Nothing harness-specific in `src/`." and "no new runtime dependency". — `docs/superpowers/specs/2026-12-04-loops-design.md:111-113`; `openintend/intents/loops/intent.md:131-134`
- Instruction text is one text for every harness. — `README.md:1398-1399`; `openintend/changes/scenario-discovery/intents/scenario-discovery/intent.md:39-40`
- Internal report against adding runtime libraries and against more rules in `CLAUDE.md`. — `reports/Determinism talk and OpenIntend.md:128`; `reports/Formal methods in OpenIntend.md:84`

### Inferences
- Any role-subagent feature must fit four standing constraints: no new human step, no new runtime dependency, no harness-specific code under `src/`, and one instruction text for every harness. That leaves text (`instructions`), README recipes, files outside `src/` (as `scripts/` and `evals/` are today), or records such as `performers` as the places it could live.

### Gaps
- The user's memory notes were not opened; only their index titles were visible. The repository texts above match the titles "IDD goal: better for agents, not more approvals" and "Owner finds review process too heavy".

## 7. Does OpenIntend ship anything harness-specific today?

### Takeaway
The installed product ships nothing harness-specific: no `init`, no skills, no generated per-harness files, and `src/` is tested to name no harness. What exists is repository-local: a Claude Code PreToolUse hook and its settings, a five-line `AGENTS.md` pointing to `CLAUDE.md`, two README loop recipes (a shell loop and a Claude Code Stop hook), and the evals' Claude Code adapter. Installed skills and `init` are designed but listed as not built.

### Cited Findings
- `.claude/` holds only `settings.json`, which wires one PreToolUse hook: `node "$CLAUDE_PROJECT_DIR/scripts/claude-hook.mjs"` for `Bash|Edit|Write|MultiEdit|NotebookEdit`. No `.claude/agents`, `.claude/skills` or `.claude/commands` directory exists. — `.claude/settings.json` (whole file); directory listing
- `AGENTS.md` (5 lines): "The instructions for every coding agent working in this repository are in CLAUDE.md ... there are no separate rules here." — `AGENTS.md:1-5`
- `scripts/claude-hook.mjs` is a Claude Code hook for this repository's rules 1, 2 and 4; it "only sees Claude Code's own tool calls". — `scripts/claude-hook.mjs:2-20`
- The hook and CI guard are "copied from this repository", not in the package an adopter installs. — `evals/GUARDS.md:3`
- "Not built yet": "**`init`** and installed agent skills." — `README.md:1782`; and "There is no `init` command yet; create the files by hand". — `README.md:64-66`
- Original design intended: "`init` writes Claude Code skills (`shape`, `apply`, `measure`, `archive`) and a block in `AGENTS.md`. They tell the agent to call `gate` before each step and to stop when it fails."; "Agent integration beyond Claude Code skills and a generic `AGENTS.md` block is left for later." — `docs/superpowers/specs/2026-11-21-openintend-design.md:255-258,40-41`
- Internal report's improvement 10: "Ship enforcement as code when `init` is built. `init` installs the hook and a guard step; the skill body is a thin loop over `status --json` (if `next.who` is `owner`, stop and name the command)". — `reports/Determinism talk and OpenIntend.md:122`
- README recipes: "A recipe is printed here only after it was run on the handover example ... Wiring a harness is configuration you add; nothing in OpenIntend is specific to one." Two are printed: an outer shell loop ("The line that starts the agent is the only part that names a harness") and a Claude Code Stop hook (run on Claude Code 2.1.336); "This repository's `.claude/settings.json` does not hold the hook." — `README.md:1413-1415,1417-1447,1449-1494`
- The loops plan intended five recipes (shell loop, Claude Code Stop hook, Claude Code `/goal`, Codex `/goal`, a scripted workflow that "calls `openintend loop` between subagent rounds"); only those that were run are printed. — `docs/superpowers/plans/2026-12-04-loop-contract.md:304`; `docs/superpowers/specs/2026-12-04-loops-design.md:346-347,363`; `openintend/intents/loops/spec.md:467-473`
- Evals adapter for Claude Code headless and a stop-hook script live under `evals/`, outside `src/`. — `evals/src/adapters/claude-code.ts`, `evals/src/stop-hook.ts` (file listing); `docs/superpowers/specs/2026-12-04-evals-design.md:61-62` ("Nothing in `src/` changes for the evals")
- `.superpowers/sdd/2026-11-21-openintend-seed-and-validate` exists (a working directory of the superpowers plugin), and plan files reference `superpowers:subagent-driven-development`. — directory listing; `docs/superpowers/plans/*.md:3`

### Inferences
- A "scripted workflow that loops over subagents" recipe was planned and is not in the README, which under the rule "printed only after it was run" means it was not run or did not work; this is the nearest existing hook for a subagent-based arrangement and it is documentation, not code.
- If role definitions were ever shipped, the precedent is: harness-neutral text in the CLI (`instructions`), harness wiring as README recipes or as files outside `src/`, and nothing installed until `init` exists.

### Gaps
- `README.md:1417-1442` (the shell-loop recipe body) and the content of `.superpowers/sdd/` were not read.
- Whether a `/goal` or scripted-workflow recipe was attempted and dropped is not recorded in the files read.
