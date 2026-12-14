# Fidelity: intent-first

Implementation: commit 079f80a on main (tasks 1-15: PRs #78, #84, #86, #90, #92, #91, #94, #95, #97, #99, #101, #100, #98, #102, #109)

| Capability | Kind | Item | Status | Evidence |
|---|---|---|---|---|
| governed-workflow | constraint | All dials are Red | met | openintend/dials.yaml deleted and force_high no longer read (PR #102); old-flow gateStatus needs an approval for every step (tests/change/approvals.test.ts "no approval", "editing an artefact makes its approval and later ones stale"); flow 2 is gated by risk class instead: tests/change/gates.test.ts "review: not asked below high risk, whatever else holds", "review: a low change on a capability stored high asks for it" |
| governed-workflow | constraint | Existing records stay valid | met | tests/change/load.test.ts "the step digests of a change without flow: 2 are byte-identical to before"; tests/archive/verified.test.ts "a change without flow: 2 archives as before and runs no check"; tests/archive/archive.test.ts and tests/commands/gate.test.ts old-flow tests unchanged; in this repository `gate deltas-and-authoring tasks` still exits 0 on approvals recorded on 21 Nov, before this change |
| governed-workflow | constraint | Applies to changes without flow 2 | met | flow 2 branches in approve (src/commands/approve.ts approveIntent), gate, status and archive (src/archive/verified.ts); tests/commands/verify.test.ts "an old-flow change is refused"; tests/commands/review.test.ts "an old-flow change: refused, pointing at fidelity --review"; tests/commands/approve.test.ts "flow 2: approve lists change.yaml and the intent files, then what is asked next". See finding R5 |
| intent-first-workflow | criterion | An intent holds outcomes, not scenarios | met | tests/intent/intent-file.test.ts "the design example" (clean at every risk), "scenario-in-intent for a #### Scenario: heading", "scenario-in-intent for GIVEN, WHEN and THEN list lines", "a WHEN line inside a fence is not scenario-in-intent" |
| intent-first-workflow | scenario | An intent holds outcomes, not scenarios › A scenario in an intent | met | tests/commands/validate.test.ts "flow 2: a scenario in the intent is an error on its line" |
| intent-first-workflow | criterion | Intent requirements scale with risk | met | tests/intent/intent-file.test.ts describe "required elements per risk" (6 tests), "no-outcome-or-constraint at low" |
| intent-first-workflow | scenario | Intent requirements scale with risk › Standard without an outcome | met | tests/intent/intent-file.test.ts "no-outcome at standard and high" |
| intent-first-workflow | criterion | A spec is checked against its intent | met | tests/intent/spec-file.test.ts "criterion-without-serves" (2), "unknown-serves", "criterion-without-scenario", "scenario-without-check", "constraint-not-covered, at line 1 with its name"; tests/commands/validate.test.ts "flow 2: spec issues are reported against the spec with their line" |
| intent-first-workflow | scenario | A spec is checked against its intent › An outcome nobody serves | met | tests/intent/spec-file.test.ts "outcome-not-served at standard and high, at line 1 with its name"; tests/commands/validate.test.ts "flow 2: a spec delta that leaves an outcome unserved is reported for the merged spec" |
| intent-first-workflow | scenario | A spec is checked against its intent › A scenario declared unchecked | met | tests/intent/spec-file.test.ts "scenario-check-none, at the check line" |
| intent-first-workflow | criterion | Deltas work for intents and specs | met | tests/intent/section-delta.test.ts describe "applying": "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical", the REPLACED test for each prose element, "adds, modifies and removes a criterion with scenarios, a constraint check and an assumption"; tests/change/merged.test.ts "a delta over a canonical intent is applied to it" |
| intent-first-workflow | scenario | Deltas work for intents and specs › A spec delta adds a criterion | met | tests/intent/section-delta.test.ts "adds a criterion with its scenarios after the last criterion"; tests/commands/verify.test.ts "a delta runs the checks of the whole merged spec and marks only what it changed" |
| intent-first-workflow | criterion | Old-format capabilities are replaced whole | met | tests/change/capabilities.test.ts "an old-format capability needs a complete intent.md and spec.md", "complete new files over an old-format capability are fine"; tests/commands/validate.test.ts "an old-format canonical intent is validated as before, with one old-format warning", "flow 2: a complete intent may replace an old-format canonical intent" |
| intent-first-workflow | scenario | Old-format capabilities are replaced whole › A delta against an old-format intent | met | tests/change/capabilities.test.ts "a delta against an old-format capability is delta-against-old-format"; tests/commands/validate.test.ts "flow 2: a delta against an old-format canonical intent is refused" |
| intent-first-workflow | criterion | One approval covers the intent | met | tests/change/hashes.test.ts: risk, corrects and capabilities each change the approval hash, "editing an intent file changes approval and intent", "editing implementer or performers changes no hash", "editing a spec file changes spec only"; tests/commands/gate.test.ts "flow 2: the intent gate, closed and open", "flow 2: design and tasks answer as intent". See finding R3 |
| intent-first-workflow | scenario | One approval covers the intent › The spec is edited after approval | met | tests/change/gates.test.ts "intent: stays open after editing a spec, design.md and tasks.md"; tests/ci-guard.test.ts "writing a spec for an approved flow 2 change passes" |
| intent-first-workflow | scenario | One approval covers the intent › The intent is edited after approval | met | tests/change/gates.test.ts "intent: stale after editing an intent file", "intent: stale after editing the risk" |
| intent-first-workflow | criterion | The approval is tied to the canonical intent | met | tests/change/hashes.test.ts "editing the canonical intent changes base only", "base covers a capability under intents/ that has no canonical intent yet"; tests/commands/approve.test.ts "flow 2: a canonical intent edited during confirmation is not approved" |
| intent-first-workflow | scenario | The approval is tied to the canonical intent › Another change is archived first | met | tests/change/gates.test.ts "intent: canonical changed after editing the canonical intent" |
| intent-first-workflow | criterion | Approval is a person's act in every new command | met | tests/commands/approve.test.ts "flow 2: without a terminal it exits 2 and writes nothing", "the built binary refuses piped input"; tests/commands/review.test.ts "without a terminal: exit 2, nothing written", "the CLI registers review and refuses input that is not a terminal"; tests/commands/verdict.test.ts "without a terminal: exit 2, ledger untouched" |
| intent-first-workflow | scenario | Approval is a person's act in every new command › Piped input | met | tests/commands/verdict.test.ts "piped input through the binary: exit 2, ledger untouched" |
| intent-first-workflow | criterion | The approval prompt says what follows | met | askedNext in src/commands/approve.ts; tests/commands/approve.test.ts "flow 2: approve lists change.yaml and the intent files, then what is asked next" |
| intent-first-workflow | scenario | The approval prompt says what follows › A low change on a high capability | met | tests/commands/approve.test.ts "flow 2: a low change on a high capability shows the effective risk and the high sentence" |
| intent-first-workflow | criterion | Verify runs every check once | met | tests/commands/verify.test.ts "all checks pass: exit 0, fidelity.md and run 1 in verify.yaml", "a second run is appended as run 2", "one failing check: exit 1, the failure rolls up, its tail is shown"; tests/verify/run.test.ts "runChecks runs each distinct command once, in first-seen order". Meets the text; a check that runs no test still passes, see finding R1 |
| intent-first-workflow | scenario | Verify runs every check once › A shared command | met | tests/commands/verify.test.ts "one command named by three scenarios runs once and every row shows it" |
| intent-first-workflow | scenario | Verify runs every check once › Nothing was checked | met | tests/commands/verify.test.ts "a spec whose only check is none: no check ran, exit 1" |
| intent-first-workflow | scenario | Verify runs every check once › A regression in an untouched criterion | met | tests/commands/verify.test.ts "a delta runs the checks of the whole merged spec and marks only what it changed" (the untouched criterion C fails, exit 1) |
| intent-first-workflow | criterion | An invalid spec runs nothing | met | tests/commands/verify.test.ts "a validation error runs nothing and writes nothing", "a modified outcome that only the canonical spec serves is refused: nothing runs, nothing is written"; tests/archive/verified.test.ts "a modified outcome that only the canonical spec serves is refused before anything runs", "an intent without a spec is refused before anything runs" |
| intent-first-workflow | scenario | An invalid spec runs nothing › A malformed check | met | tests/commands/verify.test.ts "a validation error runs nothing and writes nothing" (a CHECK line without backticks: exit 1, check-malformed, no call to the runner) |
| intent-first-workflow | criterion | A check has a time limit | met | tests/commands/verify.test.ts "verify.timeout_seconds sets the limit; an invalid one is exit 2 and runs nothing"; default 600 in src/project.ts; tests/verify/run.test.ts "shellRunner: a check stopped at the time limit leaves no process running" |
| intent-first-workflow | scenario | A check has a time limit › A command that never ends | met | tests/verify/run.test.ts "shellRunner: pass, fail, timeout and large output" (real commands); tests/commands/verify.test.ts "a timed-out check fails the run" |
| intent-first-workflow | criterion | Project-wide verify shows drift | met | tests/commands/verify.test.ts "project: canonical checks pass, each distinct command runs once, exit 0", "project: a failing canonical check fails it and is named with its tail", "project: nothing to verify exits 0", "project: nothing is written, even when a check fails", "project: this repository verifies"; .github/workflows/ci.yml job `verify` runs `node bin/openintend.js verify` |
| intent-first-workflow | scenario | Project-wide verify shows drift › Work in progress | met | tests/commands/verify.test.ts "project: a failure in a capability an approved flow-2 change touches is pending", "project: with that change unapproved, or not flow 2, the failure fails" |
| intent-first-workflow | criterion | A high-risk change is reviewed | met | tests/change/gates.test.ts "review: open after accept and after accept-deviation", "review: decided correct"; tests/commands/review.test.ts "a low change on a capability stored high is reviewed", "a decision stays current after another verify run", "a decision goes stale after an edit to the intent"; tests/archive/verified.test.ts "high without a decision is refused before anything runs", "a high change archives with its review" |
| intent-first-workflow | scenario | A high-risk change is reviewed › The spec changes after the review | met | tests/change/gates.test.ts "review: stale after editing the spec"; tests/commands/review.test.ts "a decision goes stale after an edit to the spec" |
| intent-first-workflow | scenario | A high-risk change is reviewed › Review at standard risk | met | tests/commands/review.test.ts "below high effective risk no review is asked" |
| intent-first-workflow | criterion | Archive runs the checks itself | met | tests/archive/verified.test.ts "a standard change archives: merged files published, folder moved, one v 3 line", "nothing verified yet is no obstacle: archive runs the checks itself", "without an approval is refused before anything runs", "a decision that is not an acceptance is refused" |
| intent-first-workflow | scenario | Archive runs the checks itself › A check fails at archive time | met | tests/archive/verified.test.ts "a check failing at archive time: exit 1, the run recorded, canonical files and ledger untouched" |
| intent-first-workflow | scenario | Archive runs the checks itself › A spec-only change | met | tests/archive/verified.test.ts "a spec-only change leaves the canonical intent.md byte-identical and does not check it" |
| intent-first-workflow | criterion | The ledger records what the agent did | met | tests/ledger.test.ts "v 3 archive and verdict lines have the fixed key order of the design", "a high-risk archive line keeps its review and corrects"; tests/archive/verified.test.ts "a standard change archives: ..." (asserts every key of the line) |
| intent-first-workflow | scenario | The ledger records what the agent did › A standard change | met | tests/archive/verified.test.ts "a failed earlier run is counted" (failed_runs 1) and "a standard change archives: ..." (review null) |
| intent-first-workflow | criterion | A person records a verdict afterwards | met | tests/commands/verdict.test.ts "met with an empty note is recorded as the design shape, with no name", "partly with a note: the note is recorded", "the prompt shows the current verdict, and a later verdict is appended and wins"; tests/commands/ledger.test.ts "summarise: the latest verdict for an ID wins" |
| intent-first-workflow | scenario | A person records a verdict afterwards › A change that is still open | met | tests/commands/verdict.test.ts "an open change: exit 1, nothing written" |
| intent-first-workflow | criterion | A change can name what it corrects | met | tests/commands/new.test.ts describe "--corrects names archived changes"; tests/archive/verified.test.ts "corrects naming a change that is not archived is refused", "corrects naming an archived change is written to the line" |
| intent-first-workflow | scenario | A change can name what it corrects › Correcting an archived change | met | tests/walkthrough.test.ts "the handover walkthrough: ..." (`ledger` row with correctedBy, totals corrected 1); tests/commands/ledger.test.ts "a corrected row names what corrected it" |
| intent-first-workflow | criterion | The ledger can be read as a result | met | tests/commands/ledger.test.ts "summarise: a v 2 row keeps its overall, a v 3 row its counts", "summarise: legacy and unknown lines", "--json prints rows and totals", "through the binary, with --json" |
| intent-first-workflow | scenario | The ledger can be read as a result › Mixed ledger | met | tests/commands/ledger.test.ts "mixed ledger: both listed, totals show one partly and one without a verdict" |
| intent-first-workflow | criterion | New changes are intent-first | met | tests/commands/new.test.ts "change.yaml has flow 2 right after risk", "a new capability gets an intent-first intent template with the six element headings"; tests/commands/instructions.test.ts "intent describes outcomes and Out of Scope ...", "spec --json has a template with CHECK: ..."; tests/status.test.ts (one test per rule of the next-step table); smoke test below |
| intent-first-workflow | scenario | New changes are intent-first › Status after approval | met | tests/commands/status.test.ts "flow 2, standard: walked from approval to archive" (implementer, "write the spec for what the change alters, then openintend verify x") |
| intent-first-workflow | criterion | Governed changes are unaffected | met | tests/change/load.test.ts "the step digests of a change without flow: 2 are byte-identical to before"; tests/commands/validate.test.ts "old flow: a change without flow: 2 validates exactly as before"; tests/archive/verified.test.ts "a change without flow: 2 archives as before and runs no check"; tests/ledger.test.ts "this repository's first ledger line is read as a legacy row" |
| intent-first-workflow | scenario | Governed changes are unaffected › An approval recorded before this capability | met | tests/change/load.test.ts "the step digests of a change without flow: 2 are byte-identical to before"; in this repository `node bin/openintend.js gate deltas-and-authoring tasks` exits 0 at 079f80a on approvals recorded 2026-11-21 |
| intent-first-workflow | constraint | The spec is never approved | met | tests/change/gates.test.ts "intent: stays open after editing a spec, design.md and tasks.md"; tests/commands/approve.test.ts: `approve <id> <step>` for archive, review, design, tasks and fidelity exits 2 on a flow 2 change; tests/claude-hook.test.ts "a flow 2 change with an approval protects change.yaml and intents/ only" |
| intent-first-workflow | constraint | No person's act without a terminal | met | the terminal checks of approve, review and verdict above; tests/commands/approve.test.ts "the published package contains no test helpers"; the packed tarball holds only bin, dist and package.json (smoke test below); in src/, recordIntentApproval and recordDecision are called only by approve and review, after their terminal check; the only other caller outside tests/ is evals/src/workspace.ts, which is not in the package |
| intent-first-workflow | constraint | Nobody is named in the ledger | met | tests/archive/verified.test.ts "a performer named as a person is refused", "an implementer with a name after the agent name is refused"; tests/commands/verdict.test.ts "met with an empty note is recorded as the design shape, with no name" |
| intent-first-workflow | constraint | Plain files and existing dependencies | met | package.json runtime dependencies are still commander and yaml; state is change.yaml, verify.yaml, fidelity.md and reviews/ in the change folder, the canonical intents and the ledger |
| intent-first-workflow | constraint | Commands run as the user | met | src/verify/run.ts runs each check through the shell from the project root with no sandbox; README "Limits": "A spec is a script ... with the permissions of whoever runs them"; `instructions spec` says the same |
| intent-first-workflow | constraint | The governed workflow stays until it is removed | met | old-flow approve steps, `fidelity --review` and the old archive are unchanged and still tested (tests/commands/approve.test.ts, tests/fidelity/review.test.ts, tests/archive/archive.test.ts); `new` writes flow 2 only, as the design says |
| intent-first-workflow | constraint | Old records stay readable | met | tests/ledger.test.ts "this repository's first ledger line is read as a legacy row", "verdict and unknown lines among archive lines"; tests/commands/ledger.test.ts "summarise: legacy and unknown lines"; tests/commands/validate.test.ts "an old-format canonical intent is validated as before, with one old-format warning" |
| intent-first-workflow | ethical | Ethical Considerations | partial | Met: a person approves every intent (gates above); a high-risk change is reviewed before archive; README "Limits" says a passing check proves only what the command tests and that a spec runs as a script; ledger lines and verdicts carry no names. Not met: the intent says "the report and the README" say plainly that a passing check proves only what the command tests; the fidelity.md that `verify` writes (renderFidelity in src/verify/report.ts) does not say it. R1 widens the gap |
| intent-format | constraint | The old format only | met | tests/commands/validate.test.ts "an old-format canonical intent is validated as before, with one old-format warning", "a canonical intent with a spec beside it is checked by the intent-first rules", "flow 2: an old-format intent in the change is the wrong format for the flow", "old flow: a new-format intent or a spec is the wrong format for the flow". See findings R5 and deltas-and-authoring |

## Scores

- Completeness: 100
- Correctness: 100

## Review

- Revision: 1
- Reviewer: Jasper Arildslund
- Date: 2026-12-07T14:05:29.729Z
- Implementation: commit 079f80a on main (tasks 1-15: PRs #78, #84, #86, #90, #92, #91, #94, #95, #97, #99, #101, #100, #98, #102, #109)
- Completeness: 100
- Correctness: 100
- Consistency: 100 — asdf
- Alignment: 100 — asdf
- Overall: 100
- Decision: accept-deviation
- Reason: asdf

## Verification

Run by the agent on 6 Dec 2026, Node v26.13.0, macOS, at commit 079f80a (`main`).
CI on `main` passed at the same commit (run started 16:44 Copenhagen time).

Plan Task 16, Step 1 (output as printed; `npm test` shows its last lines):

```text
HEAD 079f80a81055e3bbb8e561426fac3bda015a3321
v26.13.0
$ npm run build
> openintend@0.1.0 build
> tsc

exit 0
$ npm test
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  2 failed | 90 passed | 1 skipped (93)
      Tests  2 failed | 1824 passed | 1 skipped (1827)
   Start at  17:08:21
   Duration  303.67s (tests 99%, import 1%)

exit 1
$ validate
openintend/intents/intent-format/intent.md:1 warning old-format This intent is in the old format; the next change to it must supply a complete intent.md and spec.md.
openintend/intents/openintend/intent.md:1 warning old-format This intent is in the old format; the next change to it must supply a complete intent.md and spec.md.
23 file(s), 0 error(s), 3 warning(s)
exit 0
$ verify
     FAIL  tests/evals/claude-code.test.ts > starts the harness in the workspace with the prompt, the model and the turn limit
    AssertionError: expected '/private/var/folders/_h/x5y4s0_x2sngf…' to be '/var/folders/_h/x5y4s0_x2sngfy2vbg10k…' // Object.is equality
    
    Expected: "/var/folders/_h/x5y4s0_x2sngfy2vbg10kf2h0000gn/T/oi-eval-cc-test-T8dEsP"
    Received: "/private/var/folders/_h/x5y4s0_x2sngfy2vbg10kf2h0000gn/T/oi-eval-cc-test-T8dEsP"
    
     ❯ tests/evals/claude-code.test.ts:138:17
        136|   await adapterFor(s).run(ws, stop, CEILINGS, 'the-model');
        137|   const r = recorded(s);
        138|   expect(r.cwd).toBe(ws.root);
           |                 ^
        139|   expect(r.stdin).toBe(ws.prompt);
        140|   expect(r.args).toContain('-p');
    
    ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
exit 1
$ check-tasks
ok    silent-reminders
ok    silent-reorder
ok    silent-rota
exit 0
```

The two failing tests have one cause, and it lies outside this change.
`tests/evals/claude-code.test.ts` compares the agent's working folder with the
temporary folder path. On macOS, `/var/folders/...` is a link to
`/private/var/folders/...`, so the paths differ. `project: this repository verifies`
in `tests/commands/verify.test.ts` fails because it runs the canonical checks, and
that test is one of them. CI runs on Linux, where the paths match. With `TMPDIR` set
to the resolved path, both pass and project-wide `verify` exits `0`:

```text
$ export TMPDIR=/private/var/folders/_h/x5y4s0_x2sngfy2vbg10kf2h0000gn/T/
$ npx vitest run tests/evals/claude-code.test.ts tests/commands/verify.test.ts
 Test Files  2 passed (2)
      Tests  61 passed (61)
$ node bin/openintend.js verify
change-coverage: passed
evals: passed
governed-workflow: skipped (old format)
intent-format: skipped (old format)
invariant-tests: passed
openintend: skipped (old format)
task-planning: passed
59 of 59 checks passed
exit 0
```

Plan Task 16, Step 2, the installed-binary smoke test: `npm pack`, the tarball installed
in an empty folder, a new project created by hand as the README says. The path of the
installed binary is shortened to `openintend`.

```text
$ npm pack  ->  openintend-0.1.0.tgz
$ tar -tzf openintend-0.1.0.tgz
package
package/bin
package/dist
package/dist/archive
package/dist/change
package/dist/commands
package/dist/fidelity
package/dist/intent
package/dist/loop
package/dist/verify
[npm install exit 0]
$ openintend --version
0.1.0
[exit 0]
$ openintend new demo --risk low --capability greeting --implementer agent:smoke
openintend/changes/demo/change.yaml
openintend/changes/demo/intents/greeting/intent.md
[exit 0]
$ openintend instructions spec
A spec says how the agent will show that an approved intent is met: criteria that serve its outcomes and constraints, scenarios, and the commands that check them. The agent writes it after the intent is approved; it is not approved itself. It lives at openintend/changes/<id>/specs/<capability>/spec.md, and "openintend verify" runs its checks.

A good one contains:
- A title "# Spec: <capability>".
- Criteria: one "### Criterion: <name>" per behaviour, saying SHALL or MUST, with a "Serves: <name>, <name>" line naming outcomes or constraints of the intent.
- Under each criterion, at least one "#### Scenario: <name>" with GIVEN, WHEN and THEN lines and one or more "- CHECK: `<command>`" lines.
- Constraint Checks: one "### Constraint: <name>" for every constraint no criterion serves, with its CHECK lines.
- Assumptions: one "### Assumption: <name>" per decision made where the intent is silent, with the reason, decided from the intent's purpose rather than guessed.

Rules:
- Every Serves: name exists in the intent (unknown-serves); at risk standard and high every outcome is served by at least one criterion (outcome-not-served).
- Every criterion has a scenario, and every scenario has a CHECK line (scenario-without-check).
- A CHECK: holds one shell command in backticks, run from the project root; exit code 0 means it passed. Anything else is check-malformed.
- Under Constraint Checks, a constraint no command can check says so: "- CHECK: none (<reason>)". A scenario may not use "none" (scenario-check-none).
- Every constraint of the intent is served by a criterion or listed under Constraint Checks (constraint-not-covered).
- Names are unique, compared case-insensitively.
- A spec runs as a script: its checks run with the permissions of whoever runs verify or archive.
- The spec is yours and may change, but a check exists to show that an outcome or a constraint holds. Do not remove or weaken a check to get a pass. When a check and the intent conflict, record it with "openintend block <id> --reason <text>" and stop.

Template:

# Spec: <capability>

## Criteria

<!--
One criterion per behaviour that serves the intent. "Serves:" names one or more
outcomes or constraints of the intent, separated by commas. Every scenario has at
least one CHECK line: one shell command in backticks, run from the project root;
exit code 0 means it passed. Shape:

```markdown
### Criterion: <name>
Serves: <outcome or constraint>
The system SHALL ...

#### Scenario: <name>
- GIVEN ...
- WHEN ...
- THEN ...
- CHECK: `<command>`
```
-->

## Constraint Checks

<!--
Every constraint of the intent that no criterion serves, with its checks. A
constraint no command can check says why. Shape:

```markdown
### Constraint: <name>
- CHECK: `<command>`
- CHECK: none (<reason>)
```
-->

## Assumptions

<!--
Decisions you made where the intent is silent, using its purpose to decide. Shape:

```markdown
### Assumption: <name>
<what you assumed and why>
```
-->

[exit 0]
$ openintend validate
2 file(s), 0 error(s), 0 warning(s)
[exit 0]
$ openintend verify demo
demo: run 1, 1 of 1 checks passed; wrote openintend/changes/demo/fidelity.md
[exit 0]
$ openintend status demo
demo (risk low, flow 2)
  intent: closed (no approval)
  review: open (not asked at this risk)
  archive: closed (no approval)
Run 1: passed at 2026-12-06T16:09:39.469Z (1 check(s): 1 passed, 0 failed, 0 unchecked)
Loop: round 0 of 20
Next (owner): openintend approve demo
[exit 0]
$ openintend gate demo intent
demo intent: closed (no approval)
[exit 1]
$ openintend ledger
No archived changes.
[exit 0]
```

R1 reproduced with the same build: the only check names a test that does not exist,
and `verify` passes it.

```text
$ openintend verify r1   # the only check names a test that does not exist
r1: run 1, 1 of 1 checks passed; wrote openintend/changes/r1/fidelity.md
[exit 0]
| g | scenario | Hi | `node --test --test-name-pattern="no such test" g.test.js` | passed | yes |
```

Not run: `approve`, `review`, `verdict` and `fidelity --review` in a real terminal.
They are the owner's commands.

## Deviations

From the plan (`docs/superpowers/plans/2026-11-26-intent-first.md`) and its *My call* lines:

- *My call* (plan, Task 4): `Hashes.base` covers every capability under the change's
  `intents/`, whether it holds a delta or a complete file, so a complete replacement
  cannot overwrite a canonical file that moved (PR #90).
- *My calls* (Task 2, PR #84): `constraint-not-covered` at line 1 with the
  constraint's name; `missing-title` without a title has no line;
  `criterion-without-serves` at the `Serves:` line when it names nothing, otherwise at
  the heading; `unknown-serves` at the `Serves:` line.
- *My call* (Task 9, PR #97): `accept` is refused while any row is `unchecked`;
  `accept-deviation` with a reason is needed.

Plan-review findings not adopted (owner decision of 4 Dec 2026 on #72):

- R1, R3 and R5 were not built; the tasks built to the approved design (PRs #91, #94,
  #95, #99). They are recorded under "Findings for later changes".

Added on the orchestrator's instruction, beyond the plan:

- `approve`, `review`, `verdict` and `archive` are bound to what was shown or
  verified: they reload after the person answers, or after the checks ran, and refuse
  with exit `1`, writing nothing, when the hashes, the run or the ledger row changed
  meanwhile (PRs #91, #97, #99, #100).

Differences recorded in the task pull requests:

- Task 1 (#78): fences come from the shared `src/intent/fence.ts`; extra optional
  `IntentFile.scenarioLines`; only `#### Scenario:` is `scenario-in-intent`, a
  `## Scenario:` heading is an `unknown-heading` warning; a list line is `-`, `*`, `+`,
  `1.` or `1)` followed by GIVEN, WHEN or THEN in capitals.
- Task 2 (#84): extra optional `SpecFile.titleLine`; a malformed check counts as a
  check, so it is not also `scenario-without-check`; a `CHECK:` line in a criterion's
  own body is ignored.
- Task 3 (#86): extra optional `SectionDelta.unplacedText`; sections the canonical file
  lacks are appended in schema order; the blank-line defect of `applyDelta` was kept
  and filed as #87 (closed).
- Task 4 (#90): `corrects:` and `capabilities:` of a flow 2 change are validated
  (exit `2` on bad values); an explicit `flow: 1` means the old flow; a malformed
  `reviews:` entry of a flow 2 change is exit `2`.
- Task 5 (#92): a canonical intent is new-format only when it is not old-format and
  has `Outcomes` or `Out of Scope`, or a `spec.md` beside it; issues of a capability
  with no file in the change are reported against `change.yaml`; inherited files are
  checked at the effective risk; this repository's `validate` now prints
  `old-format` warnings for its own canonical intents.
- Task 6 (#91): an approval after a `reopen` gets a higher `seq` and opens the gate;
  `approve x intent` with the gate open prints `nothing to approve`; `approve x <step>`
  for any other step exits `2`.
- Task 7 (#94): an outcome no criterion serves is `unchecked`; validation warnings
  do not stop a run; `verify.timeout_seconds` is rounded to whole milliseconds with a
  minimum of 1 ms.
- Task 8 (#95): extra `checks` count and `skipped (no check)` note in the project
  result; each failing command is listed once on stderr; open changes are loaded only
  when a check fails.
- Task 9 (#97): `Decision2.run` ties a decision to its run; no separate `[y/N]`
  confirmation, as in `fidelity --review`.
- Task 10 (#99): re-checks after the run (`changed while the checks ran`); refusals
  kept from the old preflight (reserved names, merge errors, an intent without a spec,
  a change that touches no capability).
- Task 11 (#101): the delta template fails `validate` until filled in; the intent
  template has a real `### Outcome:` heading; an old-format capability still needs a
  spec after its intent is filled in; `change.yaml` values are written quoted and the
  implementer is checked with an anchored rule (two deltas-and-authoring findings).
- Task 12 (#100): `summarise` keeps the first archive line of a repeated ID; `verdict`
  accepts `v` 1 and `v` 2 archived changes.
- Task 13 (#98): the effective risk is shown in the first status line; `run.current`
  in `--json`; one unreadable `change.yaml` no longer stops the status list (both
  flows).
- Task 14 (#102): `openintend/config.yaml` drops its `force_high` entry for the
  deleted `dials.yaml`; CLAUDE.md wording updated beyond the plan's list.
- Task 15 (#109): the walkthrough starts from an empty project and `new`; the
  correcting change shows a failing run first; the test parses the README's blocks.

Later changes on `main`: the implementation reference includes changes archived or in
flight after tasks 1-15 (`loop-contract`, `optional-tasks`, `optional-design`,
`verify-changed-outcomes` and others). They added the loop, the round budget and
optional `design.md` and `tasks.md` to flow 2; the evidence above is from the tests at
079f80a, and every row still holds there.

## Findings for later changes

By the owner's decision of 4 Dec 2026 on #72, R1, R3 and R5 are not fixed in
`intent-first`. They become the first tasks of the next change, the one that retires
the old flow, R1 first. The findings, their evidence and proposed wording are in the
plan review on #55 and its appendices ("Appendix to R1", "Appendix to R3", "Appendix
to R5").

1. **R1. A check that ran no test counts as passed.** A test runner filtered by name
   exits `0` when the name matches nothing, so a mistyped, renamed or deleted test
   passes. `verify`, `archive` and project-wide `verify` record it as `passed`.
   Reproduced at 079f80a (see Verification). In the code: `CheckStatus` in
   `src/verify/run.ts:10` has no `no tests`; `runChecks` takes bare command strings
   and keeps only a 20-line tail, so counting tests needs the whole output. The README
   "Limits" states the gap; nothing enforces it.
   - Rows: "Verify runs every check once" and its three scenarios; "Archive runs the
     checks itself" and "A check fails at archive time"; "Project-wide verify shows
     drift" and "Work in progress"; "A high-risk change is reviewed" (a review can
     accept a vacuous run); "Ethical Considerations".
   - Proposal: the appendix's TAP counting (a check passes only when it exits `0`,
     at least one test passed and none failed; status `no tests`), with
     `CHECK (exit):` for Constraint Checks that are not test runs; or the cheaper
     variant that applies it to scenario checks only.
2. **R3. `approve` accepts an unfilled or empty change.** `approveIntent`
   (`src/commands/approve.ts`) reads no validation result and does not refuse a change
   that touches no capability. Run straight after `new`, it records the approval of an
   untouched template. At `low` and `standard` that approval is the only decision a
   person makes. The archive refuses a change that touches no capability, but the
   `intent` gate reports open. At 079f80a, `status` of a change created by `new` with
   no `--capability` says `Next (owner): openintend approve <id>`, and `validate`
   reports `0 file(s), 0 error(s)`.
   - Rows: "One approval covers the intent" and its two scenarios; "Approval is a
     person's act in every new command"; "New changes are intent-first" (`status`
     can send the owner to approve such a change).
   - Proposal: the appendix's wording: `approve` refuses with exit `1`, before asking
     for a name and writing nothing, while `validate` reports an error in
     `change.yaml` or the merged intents, or the change touches no capability; the
     scenarios "An untouched template" and "A change that touches nothing"; the error
     `change-touches-nothing` in `validate`.
3. **R5. Guarantees scoped away from flow 2 and not restated.** The constraints
   "Applies to changes without flow 2" (`governed-workflow`) and "The old format only"
   (`intent-format`) limit both capabilities to the old flow. `intent-first-workflow`
   does not restate their format-independent guarantees: "Stored risk never falls",
   "Git is optional", "Machine-readable results", "Pure core" and "No Markdown
   library"; also archive run twice is a no-op, every review is kept, not safe against
   interruption, and the typed-answer and "Confirmation declined" scenarios. The code
   keeps them today (`storedRisk` in `src/change/merged.ts`, tested by
   "storedRisk never falls below the canonical risk"; "a second archive is a no-op";
   `--json` on `verify` and `ledger`), but no intent requires it. Once the old flow is
   removed, nothing stops a `low` change from lowering a capability's stored risk and
   switching off the high-risk review.
   - Rows: governed-workflow "Applies to changes without flow 2"; intent-format "The
     old format only"; "A high-risk change is reviewed" and "Archive runs the checks
     itself" (both depend on the stored risk).
   - Proposal: the appendix's four constraints for `intent-first-workflow` (Git is
     optional, Stored risk never falls, Machine-readable results, Pure parsers), or
     narrowing the two "Applies to…" constraints.
4. **`deltas-and-authoring` is not archived yet, and its archive must keep the
   constraints `intent-first` adds.** By the owner's decision of 6 Dec 2026,
   `intent-first` closes first. `deltas-and-authoring` holds complete replacements of
   `governed-workflow` and `intent-format`
   (`openintend/changes/deltas-and-authoring/intents/{governed-workflow,intent-format}/intent.md`),
   written before this change, and an old-flow archive publishes complete files. As
   they read now, archiving them would drop from the canonical intents:
   - governed-workflow: the added "Applies to changes without flow 2", and the
     modified "All dials are Red" (gated by risk class for flow 2) and "Existing
     records stay valid" (no format change and unchanged `gate` and `archive` for
     changes without flow 2);
   - intent-format: the added "The old format only".

   The agent that archives `deltas-and-authoring` must keep these four constraints.
   Its intent files are approved, so adding them closes its gates and needs the
   owner's approval (CLAUDE.md rule 2). Rows: the three governed-workflow rows and the
   intent-format row of this report.
5. **The report `verify` writes does not state its limit.** The intent's Ethical
   Considerations say "the report and the README" say a passing check proves only
   what the command tests; only the README does. A line under the table that
   `renderFidelity` writes (`src/verify/report.ts`) would close it. Row: "Ethical
   Considerations" (partial).
