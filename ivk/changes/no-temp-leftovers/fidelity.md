# Fidelity: no-temp-leftovers

Verified: run 2 at 2026-12-19T12:29:58.449Z, 57 of 58 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| ivk | outcome | Intent lives in the repository | Intent and spec live in the repository | passed |  |  |  |
| ivk | outcome | Every change follows one workflow | Every change follows one workflow | passed |  |  |  |
| ivk | outcome | A person's decisions are enforced by gates | A person's decisions are enforced by gates | passed |  |  |  |
| ivk | outcome | Every archived change is checked and recorded | Every archived change is checked and recorded | passed |  |  |  |
| ivk | outcome | What is asked scales with risk | What is asked scales with risk | passed |  |  |  |
| ivk | outcome | The tool is built with itself | The tool is built with itself | passed |  |  |  |
| ivk | outcome | Wrong usage exits 2 for every command | Every usage error exits 2 | passed |  |  |  |
| ivk | criterion | Intent and spec live in the repository | A capability is described | passed |  |  |  |
| ivk | scenario | A capability is described | `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed |  | regression | regression |
| ivk | criterion | Every change follows one workflow | A change from start to finish, A change is archived, A delta is merged | passed |  |  |  |
| ivk | scenario | A change from start to finish | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed |  | regression | regression |
| ivk | scenario | A change is archived | `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed |  | regression | regression |
| ivk | scenario | A delta is merged | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed |  | regression | regression |
| ivk | criterion | A person's decisions are enforced by gates | Approval is missing, Edited after approval, Something no check shows, An agent tries to decide, Any order of steps | passed |  |  |  |
| ivk | scenario | Approval is missing | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed |  | regression | regression |
| ivk | scenario | Edited after approval | `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed |  | regression | regression |
| ivk | scenario | Something no check shows | `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed |  | regression | regression |
| ivk | scenario | An agent tries to decide | `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed |  | regression | regression |
| ivk | scenario | Any order of steps | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| ivk | criterion | Every archived change is checked and recorded | Archive of failing work, Archive refused before its checks, One line per archived change, A human and an agent, A command that cannot run, A write that is interrupted | passed |  |  |  |
| ivk | scenario | Archive of failing work | `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed |  | regression | regression |
| ivk | scenario | Archive refused before its checks | `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed |  | regression | regression |
| ivk | scenario | One line per archived change | `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed |  | regression | regression |
| ivk | scenario | A human and an agent | `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed |  | regression | regression |
| ivk | scenario | A command that cannot run | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed |  | regression | regression |
| ivk | scenario | A write that is interrupted | `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed |  | regression | regression |
| ivk | criterion | What is asked scales with risk | A low-risk change, Who accepts | passed |  |  |  |
| ivk | scenario | A low-risk change | `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed |  | regression | regression |
| ivk | scenario | Who accepts | `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed |  | regression | regression |
| ivk | criterion | The tool is built with itself | The repository checks itself, Every capability came through a change, A step done by hand is listed | passed |  |  |  |
| ivk | scenario | The repository checks itself | `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed |  | regression | regression |
| ivk | scenario | Every capability came through a change | `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed |  | regression | regression |
| ivk | scenario | A step done by hand is listed | `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed |  | regression | regression |
| ivk | criterion | Every usage error exits 2 | A typo in loop is not keep working, Each kind of parser error, JSON, help and version, The documentation says so | passed |  |  |  |
| ivk | scenario | A typo in loop is not keep working | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"` | passed |  | regression | regression |
| ivk | scenario | Each kind of parser error | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"` | passed |  | regression | regression |
| ivk | scenario | JSON, help and version | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"` | passed |  | regression | regression |
| ivk | scenario | The documentation says so | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"` | passed |  | regression | regression |
| ivk | criterion | A run leaves the temp folder as it found it | The guard, every way out, Verify, every way out, A thrown error, Interrupted, Killed, Owner steps, The scripts, The eval runner, every entry point, An eval run interrupted, An eval workspace that cannot be removed, Every creator is covered and named ivk-, The documentation states the promise and its limit | failed | yes |  |  |
| ivk | scenario | The guard, every way out | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: guard passes, fails, moves an item and is misused, and leaves nothing"` | passed | yes | new | run 1 |
| ivk | scenario | Verify, every way out | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: verify passes, fails, reads reports, replays and is misused, and leaves nothing"` | passed | yes | baseline | baseline |
| ivk | scenario | A thrown error | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a thrown error after the folder was made leaves nothing"` | passed | yes | baseline | baseline |
| ivk | scenario | Interrupted | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | yes | new | run 1 |
| ivk | scenario | Killed | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a verify killed with SIGKILL is cleaned up by its watcher"` | passed | yes | baseline | baseline |
| ivk | scenario | Owner steps | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: owner steps leave nothing but the copy they print"` | passed | yes | baseline | baseline |
| ivk | scenario | The scripts | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the archive job and prepublish leave nothing"` | failed | yes | new | run 1 |
| ivk | scenario | The eval runner, every entry point | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every eval runner entry point leaves nothing"` | passed | yes | baseline | baseline |
| ivk | scenario | An eval run interrupted | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval run stopped by SIGINT or SIGTERM leaves nothing"` | passed | yes | baseline | baseline |
| ivk | scenario | An eval workspace that cannot be removed | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval workspace that cannot be removed is named"` | passed | yes | new | run 1 |
| ivk | scenario | Every creator is covered and named ivk- | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every file that creates under the temp folder is covered and names it ivk-"` | passed | yes | new | run 1 |
| ivk | scenario | The documentation states the promise and its limit | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the documentation states the promise and its limit"` | passed | yes | new | run 1 |
| ivk | criterion | ivk sweeps its own old leftovers | An old leftover is removed, A fresh folder and a long run are kept, Another user's or another name is kept, A link is not followed, The owner's copy is kept, A sweep that cannot remove something, Hooks and read commands do not sweep | passed | yes |  |  |
| ivk | scenario | An old leftover is removed | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: an old ivk folder is removed"` | passed | yes | new | run 1 |
| ivk | scenario | A fresh folder and a long run are kept | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a fresh folder and the folder of a long run are kept"` | passed | yes | new | run 1 |
| ivk | scenario | Another user's or another name is kept | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: another user's entry and another prefix are kept"` | passed | yes | new | run 1 |
| ivk | scenario | A link is not followed | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a link is not followed"` | passed | yes | new | run 1 |
| ivk | scenario | The owner's copy is kept | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: the owner step's copy is never swept"` | passed | yes | new | run 1 |
| ivk | scenario | A sweep that cannot remove something | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a failure to remove and a full temp folder do not change the command"` | passed | yes | new | run 1 |
| ivk | scenario | Hooks and read commands do not sweep | `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: hooks and commands that create no temp folder do not sweep"` | passed | yes | new | run 1 |
| ivk | constraint | No OpenSpec dependency | `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed |  | regression | regression |
| ivk | constraint | Platform | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| ivk | constraint | Minimal dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| ivk | constraint | Plain files only | `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`, `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote or with --no-pr"`, `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed |  | regression | regression |
| ivk | constraint | Agent-drivable | `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed |  | regression | regression |
| ivk | constraint | Failures are clear and leave nothing half-written | Every archived change is checked and recorded | passed |  |  |  |
| ivk | constraint | No temporary folder is left behind | A run leaves the temp folder as it found it, ivk sweeps its own old leftovers | failed | yes |  |  |
| ivk | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| ivk | assumption | Building with the tool is shown by its traces |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| Signals are the watcher's | project | added | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | red |
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- ivk / scenario / Verify, every way out: #625 moved verify's report folders onto src/temp.ts (one root, one watcher: the item also counts 1 watcher for 71 checks), and a replay's tree had its own watcher before; this change adds the sweep and the touch, which the sweep items check
- ivk / scenario / A thrown error: #625 (src/temp.ts) made a process remove its root at exit, also after an uncaught error; this change keeps that and adds the sweep, which other items check
- ivk / scenario / Killed: a replay's tree has had its detached watcher since verify --replay was built, and #625 gave the process root one; this change keeps both
- ivk / scenario / Owner steps: #625 moved the owner step onto src/temp.ts and kept only the printed ivk-before- copy; this change keeps that copy out of the sweep, which the owner's-copy item checks
- ivk / scenario / The eval runner, every entry point: #625 moved every eval runner entry point onto src/temp.ts; this change renames their folders to ivk- (checked by the every-creator item) and adds the sweep
- ivk / scenario / An eval run interrupted: #625 put the eval workspace and the shared tools in the process root, whose watcher removes them when the runner is ended by a signal

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed | 0 | 1524 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed | 0 | 13721 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed | 0 | 1697 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed | 0 | 1411 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed | 0 | 1289 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed | 0 | 1249 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed | 0 | 1492 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed | 0 | 1970 ms | 110 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 43842 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed | 0 | 1707 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed | 0 | 2416 ms | 8 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed | 0 | 1696 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed | 0 | 1738 ms | 11 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 3794 ms | 2 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed | 0 | 1160 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed | 0 | 991 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed | 0 | 1224 ms | 3 |
| `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed | 0 | 1436 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed | 0 | 1054 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed | 0 | 1055 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"` | passed | 0 | 1290 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"` | passed | 0 | 2032 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"` | passed | 0 | 1623 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"` | passed | 0 | 957 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: guard passes, fails, moves an item and is misused, and leaves nothing"` | passed | 0 | 3156 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: verify passes, fails, reads reports, replays and is misused, and leaves nothing"` | passed | 0 | 18560 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a thrown error after the folder was made leaves nothing"` | passed | 0 | 1149 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 3444 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a verify killed with SIGKILL is cleaned up by its watcher"` | passed | 0 | 2159 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: owner steps leave nothing but the copy they print"` | passed | 0 | 3123 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the archive job and prepublish leave nothing"` | failed | 1 | 2765 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every eval runner entry point leaves nothing"` | passed | 0 | 34217 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval run stopped by SIGINT or SIGTERM leaves nothing"` | passed | 0 | 2344 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval workspace that cannot be removed is named"` | passed | 0 | 5630 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every file that creates under the temp folder is covered and names it ivk-"` | passed | 0 | 1240 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the documentation states the promise and its limit"` | passed | 0 | 1175 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: an old ivk folder is removed"` | passed | 0 | 2240 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a fresh folder and the folder of a long run are kept"` | passed | 0 | 5518 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: another user's entry and another prefix are kept"` | passed | 0 | 972 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a link is not followed"` | passed | 0 | 982 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: the owner step's copy is never swept"` | passed | 0 | 1757 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a failure to remove and a full temp folder do not change the command"` | passed | 0 | 4874 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: hooks and commands that create no temp folder do not sweep"` | passed | 0 | 2388 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed | 0 | 876 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | 0 | 830 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed | 0 | 882 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"` | passed | 0 | 1438 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote or with --no-pr"` | passed | 0 | 3807 ms | 2 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 3175 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed | 0 | 11378 ms | 2 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1448 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1956 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1496 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 1525 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 2342 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 1229 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2947 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 1292 ms | 1 |

## Dropped checks

None.

## Failures

### `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the archive job and prepublish leave nothing"`: failed (exit 1)

```
 FAIL  tests/no-temp-leftovers.test.ts > a run leaves the temp folder as it found it > temp: the archive job and prepublish leave nothing
AssertionError: expected [ 'ivk-archive-commit-KK3kwY' ] to deeply equal []

- Expected
+ Received

- []
+ [
+   "ivk-archive-commit-KK3kwY",
+ ]

 ❯ tests/no-temp-leftovers.test.ts:354:22
    352|     expect(r1.exitCode, r1.out).toBe(0);
    353|     expect(r1.out).toContain('a');
    354|     expect(left(t1)).toEqual([]);
       |                      ^
    355|
    356|     // One it refuses: after the queuing, a check is no test selection.

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```
