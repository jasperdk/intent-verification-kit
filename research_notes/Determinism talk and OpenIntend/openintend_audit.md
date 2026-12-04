# OpenIntend audited against "Goodbye Slop; Welcome Determinism"

Checkout: branch `open-generated-invariant-tests` at 9b2b604 (main 7b932ba plus one documents-only commit), Windows 11, `core.autocrlf=true`. All citations are `path:line` in the repository. "Inferred" marks anything reasoned from code and not observed. `dist/` existed (built 2026-12-04 11:48), so these read-only commands were run and their output is quoted where used: `status`, `status <change> --json`, `show <change> --json`, `validate <path> --json`, `gate <change> intent`, project-wide `verify` (in a scratch copy). No test was run, nothing in the repository was written. This builds on `research_notes/Formal methods in OpenIntend/openintend_internals.md`; facts already there are referenced, not repeated.

What the earlier report already proposes (do not re-propose): options 1-8 in `reports/Formal methods in OpenIntend.md:73-82` (property tests, stateful model-based test, README guidance for checks, per-check results in `verify.yaml`, `no tests` status, tool-error status, evidence kind, Quint model). The open change `generated-invariant-tests` covers options 1-2 and also: a runtime-dependency test (`openintend/changes/generated-invariant-tests/specs/invariant-tests/spec.md:229-230`), parser totality (`spec.md:121-136`), command exit codes 0/1/2 (`spec.md:138-149`), a reference model that lives in **tests** (`intents/invariant-tests/intent.md:32-34`). It explicitly leaves out interruption during archive (`intent.md:107-108`), the old flow (`intent.md:106`) and any change under `src/`, `bin/`, `scripts/` (`intent.md:74-76`).

## 1. Prose versus enforcement: which rules and conventions are enforced mechanically?

### Takeaway
Rules 1, 2 and 4 have two mechanical layers (a Claude Code hook and a CI guard), both with named holes; rules 3 and 5, every item under "Commits and pull requests", "Documentation" and "Orchestrator sessions", and most "Conventions" are prose only. Several conventions are followed 100% in the code today but nothing would catch a violation (no linter, no formatter, no pre-commit hook, no CODEOWNERS in the repository). Three concrete "prose says X, machine says otherwise" cases exist: the hook does not match the PowerShell tool, recorded approvals read `stale` on a Windows CRLF checkout, and this repository's `force_high` config names paths that do not exist and that nothing reads.

### Cited Findings

**The enforcement machinery that exists**
- Hook wiring: `PreToolUse` with matcher `Bash|Edit|Write|MultiEdit|NotebookEdit` — `.claude/settings.json:5`. `check()` handles `tool === 'Bash'` and the four edit tools only — `scripts/claude-hook.mjs:317-321`.
- Hook refuses shell commands that run `openintend approve | review | verdict | fidelity --review` (`scripts/claude-hook.mjs:169-192`), looking through wrappers, `bash -c` and here-documents (`:39-43`, `:155-166`), and edits to the ledger, `openintend/intents/**`, the archive (`:294-296`) and approved files of a change that has an approval (`:243-250`, `:298-304`). Refusals name the rule and say "Stop and report" (`:44`).
- Hook's own stated limits: "The hook only sees Claude Code's own tool calls: other harnesses, and files written by a shell command, are left to scripts/ci-guard.mjs" (`scripts/claude-hook.mjs:12-14`); "It lets a call through when it cannot read its input" (`:16-17`, `:326-331`). CLAUDE.md repeats the first (`CLAUDE.md:66`).
- CI: build, test, `validate`, `verify` on every pull request and push to `main` (`.github/workflows/ci.yml:29-32`); guard only on pull requests (`ci.yml:33-38`).
- CI guard rules A (open gate stays open; `flow: 2` only `intent`), B (`approvals:`/`reviews:`/`reviews/` unchanged), C (ledger prefix-append, no verdict line, archive/canonical files only via an archive in the same PR) — `scripts/ci-guard.mjs:122-223`.
- The CLI itself: `approve`, `review`, `verdict` refuse without a TTY before reading anything (`src/commands/approve.ts:135`, `src/commands/review.ts:70`, `src/commands/verdict.ts:53`).
- Compiler: `"strict": true`, `module`/`moduleResolution` `NodeNext` (`tsconfig.json:4-8`); `include: ["src"]` only (`tsconfig.json:13`), so `tests/` and `scripts/*.mjs` are not type-checked by `tsc`.
- No lint, format or hook tooling: `package.json:16-19` has only `build` and `test` scripts; the root listing has no eslint/prettier/biome/oxlint/husky/lefthook/CODEOWNERS file; `.github/` holds only `workflows/`; `.git/hooks` holds only samples (listed during this audit).
- The hook and guard are not shipped to users: `package.json:9-12` publishes `bin` and `dist` only; both scripts live in `scripts/`. README confirms `init` and "installed agent skills" are not built (`README.md:1080`).

**Rule by rule**

| Rule (source) | Mechanical enforcement | Holes / prose only |
|---|---|---|
| 1. Never record an approval, review, verdict (`CLAUDE.md:37-43`) | TTY check in CLI (`approve.ts:135`, `review.ts:70`, `verdict.ts:53`); hook on Bash (`claude-hook.mjs:169-192`); CI guard B and verdict-line rule (`ci-guard.mjs:137-150`, `:177-180`) | Hook matcher omits `PowerShell` (`.claude/settings.json:5`; `claude-hook.mjs:317`) — this checkout's primary shell tool. Hook does not see `node -e` calling `recordApproval`/`recordDecision` (the rule's "do not call … outside `tests/`" is prose; nothing greps for it). Hand-writing the **first** `approvals:` entry is not blocked: `protectedFiles` returns null when the change has no approval (`claude-hook.mjs:248`). The loader accepts any entry with `digest`, numeric `seq` and a valid `step` (`src/change/load.ts:111`), so a computed digest opens the gate; README admits it (`README.md:989-993`). CI guard catches it only in a pull request, and `owner-step` turns every finding into a notice (`ci-guard.mjs:225`). |
| 2. Never edit approved files (`CLAUDE.md:44-50`) | Hook on Edit/Write/MultiEdit/NotebookEdit (`claude-hook.mjs:243-250`, `:298-304`); the hash itself closes the gate (`src/change/hashes.ts:49-56`; `gates.ts:44`); CI guard A (`ci-guard.mjs:122-134`) | Shell writes (`sed -i`, redirection) are invisible to the hook (`claude-hook.mjs:12-14`). Guard A only fires when the gate was open at base. |
| 3. Check the gate before implementing (`CLAUDE.md:51-53`) | None for implementing. `archive` refuses a closed intent gate (`src/archive/verified.ts:95`). | Prose only. `verify <change>` does not look at the intent gate (`src/verify/verify.ts:49-89`); no CI step relates a pull request's code to an open gate; the guard has no such rule (`ci-guard.mjs:5-13`). |
| 4. Never edit ledger, canonical, archive by hand (`CLAUDE.md:54-56`) | Hook (`claude-hook.mjs:294-296`); CI guard C (`ci-guard.mjs:168-223`) | Shell writes invisible to the hook; guard runs on pull requests only (`ci.yml:34`). |
| 5. Design wins over task description (`CLAUDE.md:57-58`) | None | Prose only. |
| "Before saying a task is done": four commands (`CLAUDE.md:23-24`) | CI runs the same four (`ci.yml:29-32`) | `verify` currently runs nothing here: output observed "governed-workflow: skipped (old format) … Nothing to verify.", exit 0 (code path `src/commands/verify.ts:33`; `README.md:734-736`). The CI step is vacuous until canonical specs exist. |
| `owner-step` label: "only the repository owner adds it" (`CLAUDE.md:32-33`) | Label presence checked (`ci.yml:37`) | Who added it is not checked; the label disables all findings, not only owner steps (`ci-guard.mjs:225`). |
| Test-first (`CLAUDE.md:136`) | None | Prose. |
| Commands return `CommandResult`, never print or `process.exit` (`CLAUDE.md:137-138`) | Type `exitCode: 0 \| 1 \| 2` (`src/project.ts:12-16`) | Followed: a grep of `src/` for `console.`, `process.exit`, `process.stdout`, `process.stderr` outside `src/cli.ts` returned nothing; `cli.ts` uses `process.exitCode` (`src/cli.ts:24-28`). No lint rule would catch a violation. |
| Exit codes 0/1/2 (`CLAUDE.md:139-140`) | Literal type (`project.ts:13`); `usageGuard` maps `UsageError` to 2 (`project.ts:80-87`) | Any other thrown error is rethrown (`project.ts:85`); Node then exits 1 with a stack trace, the same code as a refusal (inferred). The open change tests this (`spec.md:138-149`). |
| Parsers never throw (`CLAUDE.md:141-142`) | None today | Followed: grep for `throw ` in `src/intent/` returned nothing. Property test planned in the open change (`spec.md:121-136`). |
| Names match case-insensitively (`CLAUDE.md:143`) | Implemented per call site (e.g. `src/verify/report.ts:38`) | Convention, re-implemented where needed; example tests only. |
| Strict ESM, relative imports end in `.js` (`CLAUDE.md:144`) | `tsc` under `NodeNext` rejects extensionless relative imports (`tsconfig.json:4-5`); grep found none | Enforced by the compiler for `src/`; tests are compiled only by vitest. |
| Runtime deps only `commander` and `yaml` (`CLAUDE.md:145`) | None today (`package.json:21-24` is the fact, not a check) | Imports in `src/` are only `commander`, `yaml` and `node:*` (grep count). A test is planned in the open change (`spec.md:229-230`). |
| Tests use temp projects, labelled reviewer, never the repo's ledger (`CLAUDE.md:146-148`) | Helpers exist (`tests/helpers/workflow.ts:25`, `:56`; `tests/helpers/project.ts:33`) | Prose; a planned check `labelled.test.ts` (`spec.md:235-236`). |
| `dist/` not committed (`CLAUDE.md:149`) | `.gitignore:2` | Enforced. |
| People never named in ledger or `performers` (`CLAUDE.md:150-151`) | `isPerformer = human \| /^agent:\S+$/` (`src/archive/preflight.ts:27`), checked by `new` (`src/commands/new.ts:92-96`) and `archive` (`src/archive/verified.ts:105-114`) | Format only: `agent:<a person's name>` passes. `validate` does not look at `implementer`/`performers` (no match in `src/commands/validate.ts`). A historic hand-written ledger line holds `"agent:codex, revised by agent:claude"` (`openintend/ledger.jsonl:2`), which the regex would refuse today. |
| README updated in the same pull request (`CLAUDE.md:155-160`) | None | Prose. No test compares README's command list, issue-code table (`README.md:460-492`) or JSON shapes with the code; only `tests/walkthrough.test.ts` replays `examples/handover/README.md` (`README.md:66-69`). Drift exists in code-side prose: `gate` help says "intent, design, tasks, fidelity or archive" (`src/cli.ts:96`), `approve` help says "the plan, then the archive" (`src/cli.ts:131`), `archive` help says "Publish a reviewed change" (`src/cli.ts:196`), and `package.json:4` still says "risk dials" though dials were dropped (internals notes, q3). |
| Commit subject prefixes (`CLAUDE.md:164-166`) | None | Followed in the last 40 subjects (`git log`), apart from merge commits; no commit-msg hook or CI check. |
| Do not push to `main`; do not merge own PR; approved at head commit (`CLAUDE.md:167-173`) | Not visible in the repository | Prose. Branch protection is a GitHub setting and was not read (gap). The "verdict at head commit, read the comment not GitHub's state" rule (`CLAUDE.md:169-173`) is a manual protocol. |
| `progress.md` line per task; check no line is doubled (`CLAUDE.md:83-86`) | Union merge (`.gitattributes:3`) | `status` only counts lines starting `- ` (`src/commands/status.ts:90-96`); no dedupe, no match against `tasks.md`. |
| PR description lists deviations; "My call" lines (`CLAUDE.md:87-91`) | None | Prose. |
| Orchestrator: check the issue is not already done; assignment is not approval (`CLAUDE.md:107-114`) | None | Prose. |
| `force_high` and inherited intents "are ignored" (`README.md:1081-1082`) | True by absence: no `force_high` or `inherits` in `src/` or `scripts/` (grep) | This repository's config lists `force_high: ["src/gates/**", "src/ledger/**"]` (`openintend/config.yaml:4-6`); neither folder exists (the code is `src/change/gates.ts` and `src/ledger.ts`). `version: 1` (`config.yaml:1`) is never read either (`src/project.ts:56-77` reads only `default_risk` and `verify`). Unknown config keys are accepted silently. |
| An approval stays valid until an approved file is edited (`README.md:357-359`) | Hash of file text (`src/change/hashes.ts:39-56`; `src/change/digest.ts:60-64`) | **Line endings count.** Observed: in this checkout (`i/lf w/crlf`, no eol rule in `.gitattributes:1-3`) `gate generated-invariant-tests intent` prints `closed (stale)` and `status` shows the two old-flow changes as needing `approve`; in a scratch copy with the same files converted to LF it prints `open (approved by … at 2026-12-04T10:32:44.093Z)` and the old-flow plan gates are open. `fidelity.md`'s `Changed` column ignores whitespace (`src/verify/report.ts:40`) but the hashes do not. Inferred: `tests/self.test.ts:26-38` fails on such a checkout; CI is Linux only (`ci.yml:18`). |

### Inferences
- The talk's slide 29 ("stop writing determinism in prose") and slide 31 ("if you keep adding emphasis … the line belongs in a hook") describe what OpenIntend already did for rules 1, 2 and 4. The remaining prose rules that are cheaply mechanisable, none of which is in the earlier report: PowerShell in the hook matcher; a lint/grep test for "no `console`/`process.exit` outside `cli.ts`" and "no `throw` in `src/intent/`"; a commit-subject check; a CI check that a pull request touching `src/commands/` or `src/cli.ts` also touches `README.md`; a test that the README issue-code table and CLI help match the code; a guard rule that a pull request changing `src/` names an open change whose intent gate is open (rule 3); an eol rule in `.gitattributes` or normalisation in `readDigestContent`; refusing or warning on unknown `config.yaml` keys.
- "32 of 35 repos' agent files say must, always or never" applies here: `CLAUDE.md:35` is titled "Rules that are never broken" and three of the five have no enforcement at the point of action for a shell-writing agent.
- A project that installs OpenIntend gets the CLI's TTY checks and hashes but neither the hook nor the guard; the talk's "ship code, not prose, in skills" point applies to distribution, not only to this repository.

### Gaps
- GitHub branch protection, required checks and who may add labels were not read (repository files only).
- Whether `tests/self.test.ts` really fails on this Windows checkout was not run (running vitest rebuilds `dist/`).
- Test bodies were sampled by title only (`tests/claude-hook.test.ts:95-288`).

## 2. Spec and checks after approval: what stops an agent weakening a check?

### Takeaway
Nothing mechanical stops an agent from weakening a `CHECK:` line, deleting a scenario or editing a test file between intent approval and archive at `low` and `standard` risk; the only floors are syntactic (`validate` rules, at least one command ran, all exit 0). At `high` risk a spec edit after an accepting review makes the review `stale`, but test and implementation files are never hashed, the spec text is not snapshotted per review, and no tool shows a diff of the spec or of check commands between runs or reviews. Removed criteria and scenarios do not appear in `fidelity.md` or in the ledger counts at all.

### Cited Findings
- By design the spec is unapproved: "Edits to the spec, `design.md` or `tasks.md` close nothing" (`README.md:364`); the approval hash covers `id`, `risk`, `corrects`, `capabilities` and files under `intents/` only (`src/change/hashes.ts:49-56`). The hook leaves `specs/` writable for `flow: 2` (`scripts/claude-hook.mjs:249`) and the guard counts only the intent gate (`scripts/ci-guard.mjs:27-28`, `:124`).
- Floors that do apply at every risk: every scenario has a `CHECK:` and may not be `none`, every constraint is served or listed, outcomes served at `standard`/`high` (internals notes q1; `README.md:234-240`); a change run must execute at least one command and all must pass (`src/verify/verify.ts:75`); `archive` re-runs the checks itself and refuses if `change.yaml`, hashes, risk or merged texts changed while they ran (`src/archive/verified.ts:164-177`).
- What is hashed for verify and review: merged intent text and merged spec text only (`src/change/hashes.ts:63-69`). Test files, implementation files and the commands' targets are in no hash. README states it: "A review is tied to the intent and the spec, not to the code. Code changed after a review is caught only if a check fails when `archive` runs" (`README.md:983-984`).
- `low`/`standard`: `reviewGate` returns open "not asked at this risk" (`src/change/gates.ts:50`); the approval prompt tells the person "You will not be asked again: the change is archived when its checks pass" (`src/commands/approve.ts:75-79`). After the approval no person sees the spec.
- `high`, before the first review: the spec can change freely; each run records a new `spec` hash (`src/verify/verify.ts:76-80`).
- `high`, at review: the reviewer's terminal shows the run line, counts of what the change added or modified, rows that did not pass, and the `## Failures` section (`src/commands/review.ts:86-104`), and is told to "Read …/fidelity.md for every row" (`:91`). It shows no spec text, no command list and no comparison with an earlier run or review.
- `high`, after `accept`: `reviewGate` closes as `stale` when the merged intent or spec hash differs from the decision's (`src/change/gates.ts:57`; `README.md:515-516`). So a spec edit forces a new review; a test-file edit does not.
- `high`, after `correct`: only "a verify run newer than the decision" is required (`src/change/gates.ts:161-165`). The agent may satisfy it by changing the spec or a test instead of the code; the next review shows all rows passed.
- Review snapshots: `reviews/<NN>/` receives copies of `fidelity.md` and `verify.yaml` only (`src/change/gates.ts:240-245`), not the spec or intent. `fidelity.md`'s "Served by" column does hold scenario names and backticked commands (`src/verify/report.ts:82`, `:117`), so two snapshots can be diffed by hand; no command does it. Nothing in `src/` reads `reviews/<NN>/` back (grep: only the two writers, `gates.ts:240` and `src/fidelity/review.ts:114`).
- `verify.yaml` across runs: a changed `spec` hash shows *that* the spec changed, not what (`src/verify/record.ts:7-20`). No per-check entries (earlier report option 4 covers adding them).
- `Changed` in `fidelity.md` compares with the **canonical** file, not with the previous run or the last review (`src/verify/report.ts:58-64`, `:81`, `:116-119`; `README.md:922-923`). For a new capability every row is `yes` on every run.
- Removed items vanish: `analyse` iterates the merged spec and intent only (`src/verify/report.ts:75-127`), so a criterion, scenario or constraint check removed by a spec delta has no row; `countChanged` counts only rows with `changed` (`:141-159`), so the ledger's `criteria`/`checks` never count removals (`README.md:958-959`). The only place a removal is visible is `show <change>`, marker `-` (`README.md:633-638`), and the delta file kept in the archive (`README.md:836-838`).
- Swapping one command for a weaker one inside a scenario: the scenario row is `changed` only if the scenario body text differs from canonical (`report.ts:81`), which it does; but `changed` does not distinguish "check weakened" from "wording edited".
- After archive — canonical `spec.md`: protected from hand edits by the hook (`claude-hook.mjs:295`) and guard C (`ci-guard.mjs:201-223`); project-wide `verify` runs its commands in CI (`ci.yml:32`; `src/verify/verify.ts:135-158`). Not protected: the test files those commands run. Editing a test so a canonical check passes touches no gate, hook or guard rule.
- After archive — weakening through a new change: a spec-only change needs one approval that "covers `change.yaml`" (`README.md:343-346`); the person sees `capabilities <list>` in the prompt (`src/commands/approve.ts:64`) and never the spec delta. At `standard` stored risk the delta can then `REMOVE` or `MODIFY` criteria (`README.md:274`) and archive on passing checks with no further human step.
- `pending` masks canonical failures: a failing canonical capability is reported `pending`, and does not fail CI, whenever any open `flow: 2` change with an open intent gate touches it (`src/verify/verify.ts:113-128`, `:151-156`; `README.md:727-730`). There is no time limit and no link between the failing command and what the change alters.
- `CHECK: none (reason)` on a constraint yields `unchecked` (`report.ts:118`); it blocks plain `accept` at `high` (`gates.ts:222-224`) and is otherwise only counted in the ledger (`src/ledger.ts:37`).
- The README's own statement of the limit: "The agent writes both the scenario and the check, so `verify` cannot show that the intent was met" (`README.md:985-988`).
- Talk parallel, slide 28: "AI-written tests turn today's bug into tomorrow's expectation … `fix: update test to match current behavior`". The equivalent commit in an OpenIntend project passes every mechanism above.

### Inferences
- The missing artefact is a **diff of the spec as an object**: per run or per review, which criteria/scenarios/constraint checks were added, removed or had their command set changed since (a) the canonical spec, (b) the previous run, (c) the last review. The data is already parsed (`SpecFile`, `src/intent/spec-file.ts:41-51`) and `show` already computes `+ ~ -` against canonical (`src/outline.ts:184`). This is distinct from the earlier report's per-check results (option 4).
- Cheap deterministic additions that follow from the findings and are not in the earlier report: snapshot `spec.md`/merged spec into `reviews/<NN>/`; show removed rows in `fidelity.md` and count `removed` in the ledger line; show at review "since review N-1: commands changed in scenarios X, Y; scenarios removed: Z"; record a hash of the files a check command names (or of a declared `tests/` glob) in `verify.yaml` so a review can go `stale` on test edits; a guard rule or notice when a pull request changes a file named in a canonical `CHECK:` command without an open change touching that capability; a bound or visibility for `pending`.
- At `low`/`standard` the design choice is deliberate (risk class decides what a person is asked, internals notes q3), so the fitting improvement is visibility (ledger counts of removed/weakened checks feeding the later verdict), not a new gate.

### Gaps
- No `flow: 2` change has been verified, reviewed or archived in this repository, so there is no real `verify.yaml`, `reviews/` folder or `v` 3 ledger line to inspect (`openintend/ledger.jsonl:1-3`; `status … --json` printed `"run": null`).
- Behaviour was read from source, not exercised by weakening a check in a scratch project.

## 3. The workflow as an implicit state machine: where is the lifecycle decided?

### Takeaway
There is no single definition of a change's states and transitions. The `flow: 2` lifecycle is spread over at least nine places in code plus three prose tables, each an ordered rule list that must agree with the others; only two comments say so. The old flow and the ledger versions are each a second and third set of parallel lists. The only "model" on its way is the reference model in the open change, which will live in `tests/`, not in `src/`.

### Cited Findings

**`flow: 2` — places that each encode part of the machine**
1. Step list `FLOW2_STEPS = ['intent','review','archive']` — `src/change/gates.ts:23`.
2. Gate predicates with ordered closing reasons — `intentGate` `gates.ts:36-47`, `reviewGate` `:49-59`, `archiveGate` `:61-71`. State is derived on every call from `approvals`, `decisions`, `verify.yaml` and four hashes; no state field is stored.
3. `reviewBlocker` — `gates.ts:147-167`. Repeats the archive gate's run conditions (`:155-160` versus `:64-69`) and adds the "after `correct` a newer run is needed" rule (`:161-165`). Comment: "The same checks, in the same order, guard the `review` command before it asks anything and `recordDecision` itself" (`:144-145`).
4. `recordDecision` guards — `gates.ts:197-224` (valid decision, reason required, shown-versus-current, blocker, `accept` needs no unchecked row).
5. `nextStepVerified` — `src/status.ts:104-139`: eight ordered rules, comment "the first rule of the plan's table that applies" (`:104`). It has its own `newerThan` (`:98-102`), a copy of the comparison at `gates.ts:163`.
6. `verifiedStatusOf` computes `runCurrent` itself (`src/commands/status.ts:113`), the same comparison as `gates.ts:67`, and `reviewAsked: risk === 'high'` (`:108`).
7. Archive `check()` — `src/archive/verified.ts:92-102`: uses `flowGates` for `intent` and `review` but deliberately not the `archive` gate, then re-runs the checks (`:144`) and re-checks (`:164-177`).
8. `askedNext` — `src/commands/approve.ts:75-79`: risk decides what the person is told they will be asked.
9. `nextLine` in review — `src/commands/review.ts:48-58`: decision to next-step text, a fourth transition table.
10. "High means a review" is decided separately in `gates.ts:50`, `gates.ts:151`, `commands/status.ts:108`, `approve.ts:76` and `verified.ts:197`.
11. `verifyProject`'s `pending` state reads the intent gate — `src/verify/verify.ts:122`.
12. `requireStep2` maps `design`/`tasks` to `intent` — `src/commands/gate.ts:29-34`.
13. Scripts keep their own copies: `STEPS` and `FLOW2_STEPS = ['intent']` (`scripts/ci-guard.mjs:26-28`); the hook's command list (`scripts/claude-hook.mjs:24-38`) and its own readers of `flow` and `approvals`, each commented "as src/change/load.ts does/reads it" (`claude-hook.mjs:205`, `:227`; `ci-guard.mjs:93`).
14. Prose copies: gate table `README.md:348-355`, gate reasons `README.md:509-513`, next-step table `README.md:548-557`, workflow table `README.md:73-81`, review decisions `README.md:765-770`, the plan's table `docs/superpowers/plans/2026-11-26-intent-first.md:568-579`, and the agent procedure in `CLAUDE.md:94-98`.

**Comments that say lists must stay in step** — only `gates.ts:144-145` and `src/templates.ts:218-221` ("so the guidance and the files `new` writes cannot drift apart"); plus the three "as load.ts does" comments in scripts. No test title found that asserts README tables equal the code; `tests/status.test.ts` has suites "nextStep, first rule that applies" and "nextStepVerified, first rule that applies" (internals notes q4).

**`Next` is not a typed transition**: `command` is a free string that is sometimes a CLI command and sometimes an instruction such as `'revise the intent'` or `'correct the implementation, then openintend verify <id>'` (`src/status.ts:8-13`, `:113`, `:129`).

**Old flow** — `STEPS` (`src/change/load.ts:7`); chained digests (`src/change/digest.ts:42-57`); `gateStatus` (`src/change/approvals.ts:25-38`); `approvalBlocker` (`:41-54`); `approvalTargets` with `PLAN` (`:56-69`); a second `PLAN` constant (`src/status.ts:33`); `nextStep` (`src/status.ts:39-80`); `preflight` (`src/archive/preflight.ts:229`). The reopen comparison differs between flows: `approval.seq < lastReopen` (`approvals.ts:35`) versus `approval.seq <= Math.max(...reopens)` with the comment "a tied seq does not" (`gates.ts:40-41`).

**Ledger line versions** — `kindOf` (`src/ledger.ts:91-98`), `formatLine` (`:129-161`), `summarise` with `v3` conditionals (`:220-231`, `:246`), the verdict prompt's `row.v === 3` (`src/commands/verdict.ts:27`), `formatRow` (`src/commands/ledger.ts:14`), and the guard's own JSON reader (`scripts/ci-guard.mjs:103-110`).

**What exists as a model**: the open change plans "a few lines of test code that say what the outcome of a sequence of steps must be, written from the rules and not copied from the code under test" (`openintend/changes/generated-invariant-tests/intents/invariant-tests/intent.md:32-34`) and an `INVARIANTS.md` list beside the tests (`spec.md:5-15`). Its constraint "Tests only" forbids touching `src/` (`intent.md:74-76`).

### Inferences
- Talk slide 23, "find the implicit machines, then model and verify them", lands squarely here. The states of a `flow: 2` change can be read off the rule lists: *draft* (invalid or unapproved), *approved-no-spec*, *needs-verify*, *verified*, *awaiting-review*, *correction-asked*, *reopened*, *ready-to-archive*, *archived*, and off-path *stale*/*canonical-changed*. They are never named in code; `status` reports only gates and a next command.
- An improvement not in the earlier report: one explicit transition table in `src/` (plain data, no dependency) — states, events (`edit-intent`, `edit-spec`, `approve`, `verify-pass`, `verify-fail`, `review:<decision>`, `archive`), guards — from which `flowGates`, `nextStepVerified`, `reviewBlocker`, `nextLine`, `askedNext`, the README tables and a diagram are generated or checked. The earlier options 2 and 8 put a model in tests or in Quint; neither makes the product code's machine explicit or removes the duplicated lists. `status --json` could then report a named `state`.
- The duplicated `newerThan`/`runCurrent`/"high means review" logic is the kind of agreement the planned property "the next-step list agrees with the gates" would test from outside; a single source would make it true by construction.
- The scripts' private copies of `flow`/`approvals` parsing could import from `dist/` (the guard already requires a build, `ci-guard.mjs:15`), which the hook cannot assume (`claude-hook.mjs:15-17`).

### Gaps
- `design.md` of the open change was read by headings only (`design.md:100` "The reference model"), so the exact shape of its model is not described here.
- `src/archive/preflight.ts` and `src/fidelity/review.ts` (old flow) were read by excerpt.

## 4. Impossible states in types and validation at the boundary

### Takeaway
Discriminated unions are used for the small result types (`Gate2`, `GateStatus`, `LedgerLine`, `CommandResult.exitCode`, `CheckStatus`), but the central records are bags of fields in which invalid combinations are representable: one `Change` type for both flows, `Approval` shared across flows with an optional `base`, `VerifyRun.ok` beside the counts it should follow from, `Verification` and `VerifiedArchive` encoding three or four outcomes with optional and nullable fields, and `Decision2.run` optional with a timestamp fallback. Boundary validation is hand-written and uneven: strict for `flow`, `risk`, `corrects`, `capabilities` and `flow: 2` reviews; partial for `verify.yaml`; silent for approvals, old-flow reviews, `implementer`, the ledger's fields and unknown config keys.

### Cited Findings

**Unions already in use**
- `Gate2 = { open: true; by?; at?; note? } | { open: false; reason: string }` — `src/change/gates.ts:25`. `reason` is a free string here, while the old flow has `GateReason` as a literal union (`src/change/approvals.ts:7-8`). The same concept has two shapes: `ok` (`approvals.ts:8`) versus `open` (`gates.ts:25`).
- `CheckStatus = 'passed' | 'failed' | 'timed out'` — `src/verify/run.ts:7`; `RowStatus = CheckStatus | 'unchecked' | ''` — `src/verify/report.ts:10`.
- `LedgerLine = LedgerEvent | ArchiveEvent3 | VerdictEvent`, narrowed on `v` then `type` — `src/ledger.ts:57`, `:130-131`.
- `CommandResult.exitCode: 0 | 1 | 2` — `src/project.ts:12-16`.
- `Check = { line } & ({ command } | { none } | { malformed })` — `src/intent/spec-file.ts:17-19`: a union by key presence, tested with `'command' in c` (`report.ts:41-42`), not a tagged union.
- `as const` lists with derived types: `STEPS`, `DECISIONS`, `FLOW2_STEPS`, `ARTEFACTS` (`load.ts:7-11`; `gates.ts:23-24`; `src/templates.ts:223-224`).

**Representable invalid states**
- `Change` — one interface for both flows: `flow: 1 | 2` (required, `src/change/load.ts:65`) beside `reviews: ReviewRecord[]` (flow 1) and `decisions: Decision2[]` (flow 2), `corrects`, `capabilities`, `bootstrapApprovals` (`load.ts:53-73`). The comment carries the invariant: "Always empty for flow 1" (`:70`). Callers branch on `change.flow === 2` at run time in many places (`gates.ts:103`, `:149`, `:208`; `verify.ts:50`; `review.ts:75`; `load.ts:202`; `commands/status.ts:121`).
- `Approval.step: Step` allows `design | tasks | fidelity | archive` on a `flow: 2` change where only `intent` means anything; `base?: string` is optional with the comment "Archive approvals also record the canonical base" (`load.ts:13-21`), yet `flow: 2` intent approvals always write it (`gates.ts:115`) and `intentGate` compares it (`gates.ts:45`). An approval without `base` reads as `canonical changed` (inferred from `:45`).
- `Decision2.run?: number` (`load.ts:49-50`) with two copies of the fallback "compare timestamps when `run` is missing" (`gates.ts:163`; `src/status.ts:99-102`). `reason?` is optional though every decision but `accept` requires one (`gates.ts:203-205`).
- `VerifyRun` — `ok: boolean` beside `checks`, `passed`, `failed` (`src/verify/record.ts:7-20`), while `ok` is defined as `results.size > 0 && failures.length === 0` (`src/verify/verify.ts:75`). `ok: true` with `failed: 3` is representable and would be believed: the archive gate reads only `ok` and the hashes (`gates.ts:66-67`).
- `CheckResult` — `status` beside `exitCode: number | null` (`src/verify/run.ts:9-17`): `passed` with a non-zero or null exit code is representable; the test helper builds results by hand (`tests/helpers/workflow.ts:53`), as does `reviewRows` (`gates.ts:133`).
- `Verification` — `{ ok; issues; rows; run: VerifyRun | null; failures; refusal?: string }` (`verify.ts:16-23`) encodes refused / validation failed / ran-and-failed / ran-and-passed; callers decode with `v.refusal !== undefined`, `v.run === null`, `!v.ok` in sequence (`src/commands/verify.ts:44`, `:55`; `src/archive/verified.ts:145-153`).
- `VerifiedArchive` — `{ refusals; event?; capabilities; run? }` (`verified.ts:19-25`): "archived" is `event` being present (`src/commands/archive.ts:44`).
- `Checked.risk: Risk | null` with meaning in a comment (`verified.ts:36-37`).
- `MergedFile` — `source: 'file' | 'delta' | 'canonical' | 'none'` beside `file: string | null`, `text: string | null` (`src/change/capabilities.ts:17-26`); callers use `m.spec.text ?? ''` and `text!` (`verify.ts:70`; `src/commands/show.ts:117-118`).
- `Issue.code: string` (`src/intent/types.ts:61-66`): the codes are listed only in README prose (`README.md:460-492`).
- `LedgerEntry.data: Record<string, unknown>` (`ledger.ts:59-69`): the typed `LedgerLine` exists only on the write path; reads go through `num()`/`str()` fallbacks (`ledger.ts:204-205`, `:221-231`).
- A cast hides a state: `decision.decision as 'accept' | 'accept-deviation'` (`verified.ts:198`).
- `Next.command: string` mixes commands and instructions (`src/status.ts:8-13`).
- `tsconfig.json:8` has `strict` only: no `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` or `noFallthroughCasesInSwitch`. A grep for `any`, `@ts-ignore`, `@ts-expect-error`, `as unknown as` in `src/` found none.

**Boundary validation (all hand-written; the only parsing library is `yaml`)**

| File | Strict (UsageError, exit 2) | Lenient or unchecked |
|---|---|---|
| `change.yaml` | YAML syntax (`load.ts:97-100`); `id` equals folder (`:103-105`); `flow` (`:144-147`); `risk` (`src/project.ts:35-40`); `corrects`, `capabilities` (`load.ts:154-163`); `flow: 2` `reviews:` entries, field by field (`:168-195`) | Approvals: an entry lacking `digest`/numeric `seq`/valid `step` is silently moved to `bootstrapApprovals`, "kept, never counted" (`:107-116`); `by` and `at` are not checked. Old-flow `reviews` are cast unvalidated (`:133`). `implementer` not a string becomes `''` (`:130`); performers coerced with `String()` (`:122`). Unknown keys kept. |
| `verify.yaml` | `runs` is a list; each has numeric `n`, string `at`, boolean `ok`, string `intent`, `spec` (`record.ts:25-48`) | `by`, `checks`, `passed`, `failed`, `unchecked` unchecked; `n` need not be a positive integer or unique; an empty file reads as no runs (`project.ts:46-54`; `record.ts:44`). |
| `ledger.jsonl` | Each non-blank line is a JSON object (`ledger.ts:76-84`) | No field is validated; wrong types become `null` or `''` (`:204-205`); `id` falls back to `change` (`:86`). |
| `config.yaml` | `default_risk`; `verify.timeout_seconds` (`project.ts:56-77`) | Every other key ignored, including `version`, `force_high`. |
| `capability.yaml` | `risk` (`src/change/merged.ts:74-75`) | Missing file means project default (`:75`). |
| Markdown | Parsers never throw; `validate*` report `Issue`s (CLAUDE.md:141-142) | — |

- The asymmetry inside one file is stated in README only for reviews: "every `reviews:` entry a complete review record … Anything else is a broken project file" (`README.md:338-342`); it says nothing about malformed approvals.

### Inferences
- Talk slide 7/34 ("4 booleans = 16 states"; "discriminated unions", "schemas at the boundary") maps to concrete refactors not in the earlier report: `Change = Flow1Change | Flow2Change`; `Verification` and `VerifiedArchive` as tagged unions (`refused | invalid | failed | passed`, `refused | failed | archived`); derive `ok` from counts on read or reject a run whose `ok` disagrees; a single hand-written `decode<T>` per file kind (no new dependency needed, so the two-dependency rule holds) used for approvals, runs and ledger lines alike; `Issue.code` and `Gate2.reason` as literal unions, with the README tables generated or tested from them.
- The silent "bootstrap" handling of malformed approvals means a typo in a hand-recovered `change.yaml` turns an approval into "no approval" without a message, while the same typo in a review is exit 2.
- Because gate state is derived from records, the stored records are the only place impossible states can enter; tightening the decoders is where "slop doesn't compile" would have effect.

### Gaps
- `src/intent/sections.ts`, `delta.ts`, `section-delta.ts`, `fidelity/*.ts`, `outline.ts` and `capabilities.ts` bodies were not read in full; their types are cited from excerpts.

## 5. Interrupted work: what happens if the process dies part-way?

### Takeaway
No write in OpenIntend is atomic, journalled or locked: every file is written in place with `writeFileSync`, multi-file operations have no recovery state, and a re-run after a crash is safe only for `verify` and for the old-flow plan approval. A crash inside `flow: 2` archive can leave a state that the CLI refuses to continue from and that the agent rules forbid repairing by hand; the README's only guidance is "check by hand" for archive.

### Cited Findings
- No atomic-write, fsync, temp-file or lock code exists: a grep of `src/` for `fsync`, `.tmp`, `lock` found only `renameSync` of the change folder (`src/archive/verified.ts:212`; `src/archive/publish.ts:24`). Writers: `writeFileSync` for `change.yaml` (`src/change/load.ts:206`), `verify.yaml` (`src/verify/record.ts:55`), `fidelity.md` (`src/verify/verify.ts:87`), canonical files (`verified.ts:206-208`); `appendFileSync` for the ledger (`src/ledger.ts:167`).
- Stated limit: "Archive is not safe against interruption or concurrent use. If it is killed part-way, check by hand that the canonical intent and spec are the new ones, that the change folder is under `changes/archive/`, and that the ledger has one line for the change" (`README.md:994-997`); code comment `publish.ts:11-15`.
- The target design asked for more and it was deferred: "Stage the result and retain enough local recovery state to resume after interruption … Readers and writers must finish recovery or report a pending archive … Retrying a completed archive returns the original result" (`docs/superpowers/specs/2026-11-21-openintend-design.md:214-220`); deferred: "locking and recovery from an interrupted archive … are the target design and are deferred to later changes" (`:288-290`). The open change puts it out of scope (`intents/invariant-tests/intent.md:107-108`). The earlier report mentions a fault-injection test in passing (`reports/Formal methods in OpenIntend.md:65`) but it is not one of its eight options.

**`archive` (`flow: 2`) — order of writes** (`verified.ts:144`, `:203-213`): (0) `verify.yaml` + `fidelity.md` by the re-run; (1) per capability `intent.md` (if supplied), `spec.md`, `capability.yaml`; (2) rename the change folder into `changes/archive/<date>-<id>/`; (3) append the ledger line.
- Death during or after (1), before (2): canonical files are new for some or all capabilities; the change is still open; no ledger line. On re-run, `hashes.base` is computed from the canonical intent "as it is now" (`src/change/hashes.ts:57-62`) and no longer equals `approval.base`, so the intent gate is `canonical changed` (`gates.ts:45`) and `archive` refuses (`verified.ts:95`) — for any change that supplies an intent (inferred from the code). For a delta, the merged file is canonical-plus-delta, so `ADDED` items now collide (`delta-item-exists`, `README.md:479`) and validation refuses (inferred). A spec-only change with a complete `spec.md` has no capability under `intents/`, so `base` is unchanged and a re-run should succeed (inferred). Repair otherwise means reverting canonical files, which rule 4 forbids an agent to do by hand (`CLAUDE.md:54-56`) and the hook blocks for edit tools (`claude-hook.mjs:295`).
- Death between (2) and (3): the folder is archived, the ledger has no line. `archive <id>` again: not in the ledger (`src/commands/archive.ts:32`), then `loadChange` throws "No open change" — exit 2 (`load.ts:93-95`). `status <id>`: same exit 2 (`src/commands/status.ts:327-335`). `new <id>` refuses because the archive folder exists (`src/commands/new.ts:55-58`). `verdict` refuses "not an archived change" (`src/commands/verdict.ts:60`). The CI guard reports "moved to the archive without exactly one new ledger line" (`scripts/ci-guard.mjs:188-192`). The only repair is a hand-appended ledger line, which rule 4 forbids and the guard flags unless the PR also archives the change (`ci-guard.mjs:182-184`).
- Death during (3): a partial last line is not valid JSON; every ledger reader then exits 2 (`ledger.ts:76-81`) — `new`, `archive`, `status` for non-open IDs, `ledger`, `verdict`.
- Idempotence that does exist: archiving an already archived change is a no-op, exit 0 (`commands/archive.ts:32-38`; `README.md:846`); any refusal before the checks writes nothing (`verified.ts:140-142`).
- Old-flow `publish` has the same three steps (`publish.ts:16-26`).

**`verify <change>`** — `appendRun` first (`verify.ts:76-86`), `fidelity.md` second (`:87`).
- Death between them: `verify.yaml` says run N passed; `fidelity.md` is run N-1's (possibly with failures) or missing. The archive gate reads `verify.yaml` only (`gates.ts:64-70`). `review` prints the run line from `verify.yaml`, recomputed rows, and the `## Failures` section from the stale `fidelity.md` (`src/commands/review.ts:80`, `:88`, `:102`), then snapshots the stale file (`gates.ts:242-245`). Nothing compares the `Verified: run N` line of `fidelity.md` (`src/verify/report.ts:174`) with `verify.yaml` (grep: `Verified:` is only written, never read).
- Death during the `verify.yaml` rewrite (whole file each time, `record.ts:55`): unparseable means exit 2 for `gate archive`, `status`, `review`, `archive` (`record.ts:43-47`); a truncated-to-empty file parses as no runs, so history is lost and numbering restarts at 1 (`record.ts:44`, `:54`). Then "run newer than the `correct` decision" compares `run.n > previous.run` (`gates.ts:163`) and stays false until the count passes the old number (inferred).
- Re-running `verify` after any of these is safe: it appends a new run and rewrites the report.

**`approve`** — `saveChange` rewrites `change.yaml` whole (`load.ts:198-207`). Death mid-write leaves a truncated file: unparseable is exit 2 for every command on the change (`load.ts:98-100`; `README.md:341-342`) and `status` lists it as `unreadable` with "fix … change.yaml" as the implementer's next step (`commands/status.ts:246-253`) although `change.yaml` is an approved file the agent may not edit (rule 2). The command guards against concurrent edits (reload and compare, `src/commands/approve.ts:119-123`; `gates.ts:105-108`) but not against a torn write. Old flow: the plan approval is three `recordApproval` calls, each saving (`approve.ts:192`); a death between them leaves a partly approved plan that the next `approve` completes (`src/change/approvals.ts:62-64`).

**`review`** — decision saved first (`gates.ts:237-238`), snapshot copied after (`:240-245`). Death between: the gate is open with no `reviews/<NN>/`; nothing checks that the snapshot exists (nothing reads it).

**`new`** — `mkdirSync(dir)` then files with flag `wx` (`src/commands/new.ts:128-134`). Death midway leaves a partial folder; re-running refuses "already an open change" (`:52`).

### Inferences
- Talk slide 34 lists "durable execution (half-finished work after a crash)". OpenIntend's archive already has the right *order* (ledger last) but none of the mechanism. Low-cost, dependency-free steps not in the earlier report: write-temp-then-rename for `change.yaml` and `verify.yaml`; an `archive.pending` journal written before step (1) and removed after step (3), which `archive <id>` resumes and every other command reports (the 2026-11-21 design's own words); making "archive folder exists but no ledger line" a recognised state that `archive <id>` completes; writing `fidelity.md` before `verify.yaml` or having `review` refuse when the report's run number differs from the latest run; a lock file for the documented "do not run two archives" (`README.md:997`).
- The crash states interact badly with the never-broken rules: recovery needs exactly the hand edits rules 2 and 4 forbid, so today an interrupted archive always ends at the owner. A resumable archive would keep recovery inside the CLI.
- These are also the natural targets for the fault-injection test the earlier report mentions: stop after each write, then assert what `status`, `gate` and a second `archive` say.

### Gaps
- None of the crash cases was exercised; each consequence is traced from code and marked inferred where it depends on more than one function.
- `src/archive/preflight.ts:196-227` (`archiveTarget`, `destinationRefusals`) was not read line by line; the "archive folder for today exists" refusal is cited from `README.md:807-809`.

## 6. The spec as an intermediate representation: what is machine-readable?

### Takeaway
The intent and spec are parsed into structured objects internally, but no command exports them. `show --json` gives an outline (names, `Serves`, scenario names, change markers) without bodies, check commands, constraint checks or assumptions; the only JSON that contains check commands is `verify <change> --json`, as a display string, and only by running the checks and writing two files. There is no export of the merged files, no schema for any file format and no graph a tool could consume.

### Cited Findings
- Internal structure exists: `SpecFile { doc, criteria[{ name, body, serves[], scenarios[{ name, body, checks[] }] }], constraintChecks[{ name, checks[] }], assumptions[] }` (`src/intent/spec-file.ts:21-51`); merged view per capability `MergedCapability { capability, exists, oldFormat, intent, spec }` (`src/change/capabilities.ts:29-36`).
- `show <name> --json` → `{ kind, name, capabilities: [{ capability, intent: { source, file, issues }, spec: {…}, items }] }`; each item `{ marker, kind: outcome|constraint|criterion, name, serves, scenarios: [{ marker, name }] }` (`src/commands/show.ts:89-94`, `:166`; `src/outline.ts:111-118`; `README.md:657-666`). Observed on `generated-invariant-tests`: items carry only names and markers. Absent: bodies, `CHECK` commands, `CHECK: none` reasons, Constraint Checks, Assumptions, line numbers, risk, hashes.
- `status <change> --json` → `{ change, risk, flow, gates, run, decision, progress, next }` (`src/commands/status.ts:189-211`; `README.md:567-572`). Observed: `"gates": { "intent": { "open": false, "reason": "stale" }, … }, "run": null, "next": { "command": "openintend approve generated-invariant-tests", "who": "owner" }`. It reports the declared `risk`, not the effective risk (`:194`), and no named state.
- `validate --json` → `{ files: [{ path, risk, issues }], errors, warnings }` (`src/commands/validate.ts:513-514`; `README.md:457-458`); issues are `{ level, code, message, line? }` (`src/intent/types.ts:61-66`).
- `verify <change> --json` → `{ change, ok, run, rows, failures, issues }` (`src/commands/verify.ts:47-50`); `rows` are `{ capability, kind, item, via, status, changed }` where `via` is a comma-joined string of names or backticked commands (`src/verify/report.ts:12-21`, `:82`, `:117`). It runs every command and writes `verify.yaml` and `fidelity.md` (`src/verify/verify.ts:76-87`); there is no dry-run or `--list`.
- `verify --json` (project) → `{ ok, checks, capabilities, failures }` (`commands/verify.ts:24-27`); `gate --json` (`src/commands/gate.ts:42-45`); `ledger --json` (`src/commands/ledger.ts:31`); `archive --json` (`src/commands/archive.ts:25-30`); `instructions --json` → `{ artefact, purpose, contains, rules, template }` (`src/commands/instructions.ts:36`). `new`, `approve`, `review`, `verdict` have no `--json` (`src/cli.ts:61-90`, `:129-167`).
- The merged intent and spec exist only in memory until archive: "the archived folder keeps the deltas, not the merged text" (`README.md:836-838`); no command prints a merged file.
- No JSON Schema, type export or OpenAPI-style contract for `change.yaml`, `verify.yaml`, ledger lines or the JSON outputs; the shapes are described in README prose (`README.md:457-458`, `:520-521`, `:567-575`, `:609-610`, `:657-666`, `:716`, `:737`, `:847-849`, `:887-890`). `package.json` has no `exports`/`types` and `declaration` is false (`tsconfig.json:10`), so the parsers are not a library either.
- Check identity is the command string (internals notes q1); criteria, scenarios and constraints have names but no stable IDs.

### Inferences
- Talk slides 16-19: the IR should be "readable by you, readable by the agent, checkable by a machine, diffable". OpenIntend's spec is the first three as Markdown; "diffable" and "consumable by other tools" are missing. Not in the earlier report: `show --json --full` (or an `export` command) that emits the merged graph outcome/constraint ← criterion → scenario → check with bodies, commands, `none` reasons, assumptions, line numbers and hashes; `verify --list` to print the commands without running them; a structured `via` (arrays) in rows; JSON Schemas for the files and outputs, checked in tests against the README; effective risk and a named state in `status --json`.
- Such an export is the precondition for several items elsewhere in these notes: a spec diff between runs/reviews (q2), a transition table checked against docs (q3), and third-party tooling (a CI annotation, a coverage map from checks to test files).
- The talk's "the spec is not the source of truth, but still really useful" (slide 22) matches OpenIntend's own position that the verdict, not the spec, is the measurement (`README.md:987-988`).

### Gaps
- The exact JSON of `verify <change> --json`, `archive --json` and `ledger --json` was read from source and README, not observed (running `verify <change>` writes files).

## 7. Skills and agent instructions: how do agents learn the workflow?

### Takeaway
The repository ships no agent skills and no `init`; both are listed as not built. An agent learns the workflow from prose (`CLAUDE.md`, to which `AGENTS.md` only points), from `openintend instructions`, which covers how to write six artefacts but not the workflow, and from the CLI's own outputs (`status`' Next line, `gate` exit codes, refusal messages). The enforcing code that exists (hook, guard) is specific to this repository and is not distributed with the package.

### Cited Findings
- Not built: "**`init`** and installed agent skills" (`README.md:1080`); "There is no `init` command yet; create the files by hand" (`README.md:57-64`). The target design: "`init` writes Claude Code skills (`shape`, `apply`, `measure`, `archive`) and a block in `AGENTS.md`. They tell the agent to call `gate` before each step and to stop when it fails" (`docs/superpowers/specs/2026-11-21-openintend-design.md:255-257`); roadmap row 5 (`:284`).
- No skill files: `.claude/` holds only `settings.json`; a search for `SKILL.md` outside `node_modules` found none.
- `AGENTS.md:1-5` is a pointer: "The instructions for every coding agent … are in CLAUDE.md … there are no separate rules here."
- `openintend instructions <artefact>` covers `intent`, `delta`, `spec`, `design`, `tasks`, `fidelity` (`src/templates.ts:223`), each with `purpose`, `contains`, `rules`, `template` (`:226-232`, `:238-375`). It "Reads nothing but the project marker" (`src/commands/instructions.ts:26`), so it is the same text for every change and risk. Workflow content is limited to single sentences: approval covers `change.yaml` and `intents/` (`templates.ts:262-263`), the spec is written after approval (`:302-304`), "an agent never does" record a review (`:372`), "A spec runs as a script" (`:327`). There is no `instructions workflow`, nothing on gates order, the never-broken rules, closing a change, or what to do when refused.
- Where the workflow is taught mechanically:
  - `status <change>` prints "Next (<who>): <command>" with owner/implementer (`src/status.ts:104-139`; `README.md:105`).
  - `gate` exit code: "Agents call it before starting work and stop when it exits `1`" (`README.md:501-502`).
  - Refusal texts name the next command, e.g. `run "openintend approve <id>" first` (`src/change/gates.ts:153-159`), `use "openintend fidelity <id>"` (`src/verify/verify.ts:51`).
  - Hook refusals name the rule and the behaviour: "Refused by Rule 1 in CLAUDE.md … Stop and report … Name the command the owner needs to run" (`scripts/claude-hook.mjs:44`, `:170-173`).
  - Task issues link to `CLAUDE.md` "for the workflow rules, which are not copied into issues" (`README.md:1124-1126`).
  - The walkthrough, replayed by a test (`README.md:66-69`).
- Prose-only procedure for agents: closing a `flow: 2` change, stopping at `high` for the owner (`CLAUDE.md:94-98`); orchestrator intake (`CLAUDE.md:107-114`).
- Distribution: `package.json:9-12` ships `bin` and `dist`. `scripts/claude-hook.mjs`, `scripts/ci-guard.mjs`, `.claude/settings.json` and `.github/workflows/ci.yml` are not part of the package, and both scripts hard-code this layout (`claude-hook.mjs:23`, `ci-guard.mjs:29-32`) while being otherwise project-agnostic.
- Talk slide 29: "2 of 3 popular agent skills ship no code at all"; slides 32-33 present skills that carry procedures plus checks.

### Inferences
- When `init` and skills are built, the talk's advice is to ship the deterministic parts as code and keep the skill text thin: `init` could install the hook and a CI guard step (already written, already tested by `tests/claude-hook.test.ts` and `tests/ci-guard.test.ts`) instead of paragraphs saying "never run approve". This is not in the earlier report.
- A `status`-driven loop is already most of a skill: `status --json` gives `next.command` and `next.who`; a skill body could be "run `status`; if `who` is `owner`, stop and say the command; otherwise do it". That makes the CLI, not the prose, the procedure — the talk's "let the agent own the procedure, you own the model" (slide 37).
- `instructions` could take a change ID and print what applies to it now (risk-specific required elements, the gate state, the next step), turning static guidance into computed guidance; and an `instructions workflow` artefact would move `CLAUDE.md:94-98` into the CLI where the 2026-11-21 design wanted guidance to live ("so the guidance lives in the CLI rather than in copies", `:257-258`).
- The hook's coverage should follow the harness's tool list (PowerShell today); a test that the matcher covers every shell-capable tool name the hook's `check()` handles would keep the two in step (`tests/claude-hook.test.ts:193` already tests the wiring for the current list).

### Gaps
- No evidence was collected on how well agents actually follow `CLAUDE.md` here (no session logs or pull-request history were read); the talk's claim that unstructured instruction text can hurt performance (slide 30) is untested for this repository.
- Whether the Orchestrator injects further instructions into worker sessions is outside the repository.
