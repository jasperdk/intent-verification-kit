# Fidelity: review-leftovers

Verified: run 3 at 2026-12-11T06:44:38.390Z, 155 of 155 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| ci | outcome | No test runs twice in one CI run | CI runs each test once, A selection selects what Vitest would | passed | yes |  |  |
| ci | outcome | CI still fails when a canonical check would fail | A selection selects what Vitest would, A failing check fails the run and is named | passed |  |  |  |
| ci | outcome | A check that selects no test fails CI | A selection that matches no test fails | passed |  |  |  |
| ci | outcome | The time saved is visible | The documents say what CI runs | passed |  |  |  |
| ci | criterion | CI runs each test once | The workflow runs each test in one place, The replay is a job of its own, A selection is answered and not run, A test in two reports fails the run | passed | yes |  |  |
| ci | scenario | The workflow runs each test in one place | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | yes | baseline | baseline |
| ci | scenario | The replay is a job of its own | `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"`, `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | yes | baseline | baseline |
| ci | scenario | A selection is answered and not run | `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed |  | regression | regression |
| ci | scenario | A test in two reports fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed |  | regression | regression |
| ci | criterion | A selection selects what Vitest would | Commands are read as shell words, The selection agrees with Vitest | passed |  |  |  |
| ci | scenario | Commands are read as shell words | `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed |  | regression | regression |
| ci | scenario | The selection agrees with Vitest | `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed |  | regression | regression |
| ci | criterion | A failing check fails the run and is named | A selected test failed, A selected file failed to load, An other check fails or times out, A failed test no check selects, The verify step runs after a failed suite | passed |  |  |  |
| ci | scenario | A selected test failed | `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed |  | regression | regression |
| ci | scenario | A selected file failed to load | `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed |  | regression | regression |
| ci | scenario | An other check fails or times out | `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed |  | regression | regression |
| ci | scenario | A failed test no check selects | `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed |  | regression | regression |
| ci | scenario | The verify step runs after a failed suite | `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed |  | regression | regression |
| ci | criterion | A selection that matches no test fails | A renamed test, Only skipped tests | passed |  |  |  |
| ci | scenario | A renamed test | `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed |  | regression | regression |
| ci | scenario | Only skipped tests | `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed |  | regression | regression |
| ci | criterion | A check that cannot be placed fails | Unreadable vitest commands, An unplaceable check fails the run | passed |  |  |  |
| ci | scenario | Unreadable vitest commands | `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed |  | regression | regression |
| ci | scenario | An unplaceable check fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed |  | regression | regression |
| ci | criterion | Pending capabilities stay pending | A pending selection | passed |  |  |  |
| ci | scenario | A pending selection | `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed |  | regression | regression |
| ci | criterion | Without the option verify is unchanged | Project and change verify as before, The option only without a change | passed |  |  |  |
| ci | scenario | Project and change verify as before | `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed |  | regression | regression |
| ci | scenario | The option only without a change | `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed |  | regression | regression |
| ci | criterion | The local rule holds | The local configuration | passed |  |  |  |
| ci | scenario | The local configuration | `npx vitest run tests/ci.test.ts -t "the local rule"` | passed |  | regression | regression |
| ci | criterion | The documents say what CI runs | The documents, The time saved | passed |  |  |  |
| ci | scenario | The documents | `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed |  | regression | regression |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed |  | regression | regression |
| ci | constraint | The CLI behaves as before for its users | Without the option verify is unchanged | passed |  |  |  |
| ci | constraint | Pending capabilities do not fail CI | Pending capabilities stay pending | passed |  |  |  |
| ci | constraint | No check is skipped unseen | A check that cannot be placed fails | passed |  |  |  |
| ci | constraint | The local rule is unchanged | The local rule holds | passed |  |  |  |
| ci | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| ci | constraint | The documents say what CI does | The documents say what CI runs | passed |  |  |  |
| ci | assumption | The invariant tests are run by their budget check, not by the suite step |  |  |  |  |  |
| ci | assumption | The nested repository verify test is skipped in CI |  |  |  |  |  |
| ci | assumption | Every failed test fails a run with --results |  |  |  |  |  |
| event-commands | outcome | A project can name commands per event | Each step fires its event after it has recorded its result | passed |  |  |  |
| event-commands | outcome | The command gets the event as JSON on stdin | The payload is the event as JSON on stdin | passed |  |  |  |
| event-commands | outcome | A failing event command never changes the step | A failing event command is a warning | passed |  |  |  |
| event-commands | outcome | Each command has the time limit of a check | An event command has the time limit of a check | passed |  |  |  |
| event-commands | outcome | The JSON output of a step lists its event commands | verify and archive list the event commands in JSON | passed |  |  |  |
| event-commands | outcome | The map is checked | validate checks the on map | passed |  |  |  |
| event-commands | outcome | An agent cannot add a command to an owner event | The guard reports owner-event commands and the files they name | passed |  |  |  |
| event-commands | outcome | The README documents event commands | The documentation describes event commands | passed |  |  |  |
| event-commands | criterion | Each step fires its event after it has recorded its result | verified runs a list in order from the project root, One command written as text, A failing run, a red run and a project-wide verify fire nothing, block fires blocked and a lift fires nothing, archive fires archived and undo fires nothing, approve fires approved, approve --all fires once per approved change, accept fires accepted | passed |  |  |  |
| event-commands | scenario | verified runs a list in order from the project root | `npx vitest run tests/event-commands.test.ts -t "verified runs each command in order from the project root"` | passed |  | regression | regression |
| event-commands | scenario | One command written as text | `npx vitest run tests/event-commands.test.ts -t "a single command written as text runs"` | passed |  | regression | regression |
| event-commands | scenario | A failing run, a red run and a project-wide verify fire nothing | `npx vitest run tests/event-commands.test.ts -t "a failing run, a red run and a project-wide verify fire nothing"` | passed |  | regression | regression |
| event-commands | scenario | block fires blocked and a lift fires nothing | `npx vitest run tests/event-commands.test.ts -t "block fires blocked and a lift or a refused block fires nothing"` | passed |  | regression | regression |
| event-commands | scenario | archive fires archived and undo fires nothing | `npx vitest run tests/event-commands.test.ts -t "archive fires archived and undo or a second archive fires nothing"` | passed |  | regression | regression |
| event-commands | scenario | approve fires approved | `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"` | passed |  | regression | regression |
| event-commands | scenario | approve --all fires once per approved change | `npx vitest run tests/event-commands.test.ts -t "approve --all fires approved once per approved change"` | passed |  | regression | regression |
| event-commands | scenario | accept fires accepted | `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"` | passed |  | regression | regression |
| event-commands | criterion | The payload is the event as JSON on stdin | The verified payload, The blocked payload, The archived payload, The approved and accepted payloads | passed |  |  |  |
| event-commands | scenario | The verified payload | `npx vitest run tests/event-commands.test.ts -t "the verified payload carries the run's counts"` | passed |  | regression | regression |
| event-commands | scenario | The blocked payload | `npx vitest run tests/event-commands.test.ts -t "the blocked payload carries the reason"` | passed |  | regression | regression |
| event-commands | scenario | The archived payload | `npx vitest run tests/event-commands.test.ts -t "the archived payload carries the ledger line"` | passed |  | regression | regression |
| event-commands | scenario | The approved and accepted payloads | `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"`, `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"` | passed |  | regression | regression |
| event-commands | criterion | A failing event command is a warning | A failing command is a warning and the next still runs, A command that does not exist, A succeeding command prints nothing, The warning keeps the last 20 lines, A config the step cannot read | passed |  |  |  |
| event-commands | scenario | A failing command is a warning and the next still runs | `npx vitest run tests/event-commands.test.ts -t "a failing command is a warning and the next still runs"` | passed |  | regression | regression |
| event-commands | scenario | A command that does not exist | `npx vitest run tests/event-commands.test.ts -t "a missing program is a warning"` | passed |  | regression | regression |
| event-commands | scenario | A succeeding command prints nothing | `npx vitest run tests/event-commands.test.ts -t "a succeeding command prints nothing"` | passed |  | regression | regression |
| event-commands | scenario | The warning keeps the last 20 lines | `npx vitest run tests/event-commands.test.ts -t "the warning keeps the last 20 lines of output"` | passed |  | regression | regression |
| event-commands | scenario | A config the step cannot read | `npx vitest run tests/event-commands.test.ts -t "an on map the step cannot read is one warning"` | passed |  | regression | regression |
| event-commands | criterion | An event command has the time limit of a check | A command past the limit is stopped, A command within the limit passes | passed |  |  |  |
| event-commands | scenario | A command past the limit is stopped | `npx vitest run tests/event-commands.test.ts -t "a command past the time limit is stopped with what it started"` | passed |  | regression | regression |
| event-commands | scenario | A command within the limit passes | `npx vitest run tests/event-commands.test.ts -t "a command within the time limit passes"` | passed |  | regression | regression |
| event-commands | criterion | verify and archive list the event commands in JSON | verify --json lists each command, archive --json lists each command | passed |  |  |  |
| event-commands | scenario | verify --json lists each command | `npx vitest run tests/event-commands.test.ts -t "verify --json lists the event commands that ran"` | passed |  | regression | regression |
| event-commands | scenario | archive --json lists each command | `npx vitest run tests/event-commands.test.ts -t "archive --json lists the event commands that ran"` | passed |  | regression | regression |
| event-commands | criterion | validate checks the on map | An unknown event key, Values that are not commands, Valid maps | passed |  |  |  |
| event-commands | scenario | An unknown event key | `npx vitest run tests/event-commands.test.ts -t "validate reports an unknown event as an error with its line"` | passed |  | regression | regression |
| event-commands | scenario | Values that are not commands | `npx vitest run tests/event-commands.test.ts -t "validate reports a value that is not a command"` | passed |  | regression | regression |
| event-commands | scenario | Valid maps | `npx vitest run tests/event-commands.test.ts -t "validate accepts commands and lists"` | passed |  | regression | regression |
| event-commands | criterion | The guard reports owner-event commands and the files they name | An added or changed owner-event command, Removed, reordered and agent-event commands, A file an owner-event command names, An npm script, Only the owner's label waives it | passed |  |  |  |
| event-commands | scenario | An added or changed owner-event command | `npx vitest run tests/event-commands.test.ts -t "guard reports an added or changed owner-event command"` | passed |  | regression | regression |
| event-commands | scenario | Removed, reordered and agent-event commands | `npx vitest run tests/event-commands.test.ts -t "guard passes removed and reordered commands and agent events"` | passed |  | regression | regression |
| event-commands | scenario | A file an owner-event command names | `npx vitest run tests/event-commands.test.ts -t "guard reports a changed file an owner-event command names"` | passed |  | regression | regression |
| event-commands | scenario | An npm script | `npx vitest run tests/event-commands.test.ts -t "guard names package.json for an npm script"` | passed |  | regression | regression |
| event-commands | scenario | Only the owner's label waives it | `npx vitest run tests/event-commands.test.ts -t "only the owner-step label waives an owner-event finding"` | passed |  | regression | regression |
| event-commands | criterion | A project without an on map is unchanged | No on map | passed |  |  |  |
| event-commands | scenario | No on map | `npx vitest run tests/event-commands.test.ts -t "without an on map nothing changes"` | passed |  | regression | regression |
| event-commands | criterion | The command runs as the step's runner | The step's environment | passed |  |  |  |
| event-commands | scenario | The step's environment | `npx vitest run tests/event-commands.test.ts -t "an event command runs in the step's environment"` | passed |  | regression | regression |
| event-commands | criterion | The record is written before the event fires | Commands read the records | passed |  |  |  |
| event-commands | scenario | Commands read the records | `npx vitest run tests/event-commands.test.ts -t "an event command sees the step's records"` | passed |  | regression | regression |
| event-commands | criterion | The documentation describes event commands | README and the config page | passed |  |  |  |
| event-commands | scenario | README and the config page | `npx vitest run tests/event-commands.test.ts -t "the documentation describes event commands"` | passed |  | regression | regression |
| event-commands | constraint | A project without an on map behaves as before | A project without an on map is unchanged | passed |  |  |  |
| event-commands | constraint | Event commands run with the runner's permissions | The command runs as the step's runner, The documentation describes event commands | passed |  |  |  |
| event-commands | constraint | Never an agent-settable bypass | The guard reports owner-event commands and the files they name | passed |  |  |  |
| event-commands | constraint | Records are written before events fire | The record is written before the event fires | passed |  |  |  |
| event-commands | constraint | No new runtime dependency | `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| event-commands | assumption | The payload's risk is the change's declared risk |  |  |  |  |  |
| event-commands | assumption | The events key appears only with an on map |  |  |  |  |  |
| event-commands | assumption | An unknown event key is an error, not a warning |  |  | yes |  |  |
| event-commands | assumption | The ledger line is given as JSON |  |  |  |  |  |
| event-commands | assumption | A refused or broken on map at step time is one warning |  |  |  |  |  |
| ledger-binding | outcome | An archive line names the content it published | Archive lines carry the hashes of the canonical files | passed |  |  |  |
| ledger-binding | outcome | Each new line is chained to the one before | Every appended line is chained | passed |  |  |  |
| ledger-binding | outcome | One command checks the ledger | ledger --check reports every broken link and differing file | passed |  |  |  |
| ledger-binding | outcome | CI runs the check | CI runs the check | passed |  |  |  |
| ledger-binding | outcome | The owner sees corrections by risk class | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | outcome | The README states what the check proves | The README documents the keys, the check and its limit | passed |  |  |  |
| ledger-binding | criterion | Archive lines carry the hashes of the canonical files | A change is archived, The keys round-trip | passed |  |  |  |
| ledger-binding | scenario | A change is archived | `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed |  | regression | regression |
| ledger-binding | scenario | The keys round-trip | `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed |  | regression | regression |
| ledger-binding | criterion | Every appended line is chained | Lines appended in turn, A verdict, A verdict published onto a moved default branch | passed |  |  |  |
| ledger-binding | scenario | Lines appended in turn | `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed |  | regression | regression |
| ledger-binding | scenario | A verdict | `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed |  | regression | regression |
| ledger-binding | scenario | A verdict published onto a moved default branch | `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"`, `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed |  | regression | regression |
| ledger-binding | criterion | ledger --check reports every broken link and differing file | An intact ledger, An edited, removed or unchained line, A canonical file edited, removed or added, After a real archive, and through the binary | passed |  |  |  |
| ledger-binding | scenario | An intact ledger | `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed |  | regression | regression |
| ledger-binding | scenario | An edited, removed or unchained line | `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed |  | regression | regression |
| ledger-binding | scenario | A canonical file edited, removed or added | `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed |  | regression | regression |
| ledger-binding | scenario | After a real archive, and through the binary | `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed |  | regression | regression |
| ledger-binding | criterion | CI runs the check | The workflow file | passed |  |  |  |
| ledger-binding | scenario | The workflow file | `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed |  | regression | regression |
| ledger-binding | criterion | ledger shows figures per risk class | Two classes, one too small for a rate | passed |  |  |  |
| ledger-binding | scenario | Two classes, one too small for a rate | `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"`, `npx vitest run tests/commands/ledger.test.ts` | passed |  | regression | regression |
| ledger-binding | criterion | The README documents the keys, the check and its limit | The README | passed |  |  |  |
| ledger-binding | scenario | The README | `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed |  | regression | regression |
| ledger-binding | criterion | Earlier lines are read as before | A ledger from before the chain | passed |  |  |  |
| ledger-binding | scenario | A ledger from before the chain | `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"`, `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed |  | regression | regression |
| ledger-binding | criterion | Archive and verdict decide as before | A broken chain, A branch's own line is moved, A branch that cannot follow | passed | yes |  |  |
| ledger-binding | scenario | A broken chain | `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"`, `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed |  | regression | regression |
| ledger-binding | scenario | A branch's own line is moved | `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed |  | regression | regression |
| ledger-binding | scenario | A branch that cannot follow | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed | yes | baseline | baseline |
| ledger-binding | constraint | Earlier lines stay readable | Earlier lines are read as before | passed |  |  |  |
| ledger-binding | constraint | Only the CLI writes the ledger | Archive and verdict decide as before | passed |  |  |  |
| ledger-binding | constraint | Nobody is named | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | constraint | No signing and no new dependency | `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed |  | regression | regression |
| ledger-binding | constraint | Archive and verdict decide as before | Archive and verdict decide as before | passed | yes |  |  |
| ledger-binding | assumption | The hash covers the line's text without its line ending |  |  |  |  |  |
| ledger-binding | assumption | Too few is fewer than five |  |  |  |  |  |
| ledger-binding | assumption | The latest line with content for a capability is the reference |  |  |  |  |  |
| ledger-binding | assumption | A line without prev after the chain started is a finding |  |  |  |  |  |
| openintend | outcome | Intent lives in the repository | Intent and spec live in the repository | passed |  |  |  |
| openintend | outcome | Every change follows one workflow | Every change follows one workflow | passed |  |  |  |
| openintend | outcome | A person's decisions are enforced by gates | A person's decisions are enforced by gates | passed |  |  |  |
| openintend | outcome | Every archived change is checked and recorded | Every archived change is checked and recorded | passed |  |  |  |
| openintend | outcome | What is asked scales with risk | What is asked scales with risk | passed |  |  |  |
| openintend | outcome | The tool is built with itself | The tool is built with itself | passed |  |  |  |
| openintend | criterion | Intent and spec live in the repository | A capability is described | passed |  |  |  |
| openintend | scenario | A capability is described | `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed |  | regression | regression |
| openintend | criterion | Every change follows one workflow | A change from start to finish, A change is archived, A delta is merged | passed |  |  |  |
| openintend | scenario | A change from start to finish | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed |  | regression | regression |
| openintend | scenario | A change is archived | `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed |  | regression | regression |
| openintend | scenario | A delta is merged | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed |  | regression | regression |
| openintend | criterion | A person's decisions are enforced by gates | Approval is missing, Edited after approval, Something no check shows, An agent tries to decide, Any order of steps | passed |  |  |  |
| openintend | scenario | Approval is missing | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed |  | regression | regression |
| openintend | scenario | Edited after approval | `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed |  | regression | regression |
| openintend | scenario | Something no check shows | `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed |  | regression | regression |
| openintend | scenario | An agent tries to decide | `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed |  | regression | regression |
| openintend | scenario | Any order of steps | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| openintend | criterion | Every archived change is checked and recorded | Archive of failing work, Archive refused before its checks, One line per archived change, A human and an agent, A command that cannot run, A write that is interrupted | passed |  |  |  |
| openintend | scenario | Archive of failing work | `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed |  | regression | regression |
| openintend | scenario | Archive refused before its checks | `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed |  | regression | regression |
| openintend | scenario | One line per archived change | `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed |  | regression | regression |
| openintend | scenario | A human and an agent | `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed |  | regression | regression |
| openintend | scenario | A command that cannot run | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed |  | regression | regression |
| openintend | scenario | A write that is interrupted | `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed |  | regression | regression |
| openintend | criterion | What is asked scales with risk | A low-risk change, Who accepts | passed |  |  |  |
| openintend | scenario | A low-risk change | `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed |  | regression | regression |
| openintend | scenario | Who accepts | `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed |  | regression | regression |
| openintend | criterion | The tool is built with itself | The repository checks itself, Every capability came through a change, A step done by hand is listed | passed |  |  |  |
| openintend | scenario | The repository checks itself | `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed |  | regression | regression |
| openintend | scenario | Every capability came through a change | `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed |  | regression | regression |
| openintend | scenario | A step done by hand is listed | `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed |  | regression | regression |
| openintend | constraint | No OpenSpec dependency | `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed |  | regression | regression |
| openintend | constraint | Platform | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| openintend | constraint | Minimal dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| openintend | constraint | Plain files only | `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`, `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote, without gh"`, `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed | yes | baseline | baseline |
| openintend | constraint | Agent-drivable | `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed |  | regression | regression |
| openintend | constraint | Failures are clear and leave nothing half-written | Every archived change is checked and recorded | passed |  |  |  |
| openintend | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| openintend | assumption | Building with the tool is shown by its traces |  |  |  |  |  |
| owner-step-publishing | outcome | The publish route is a setting | publish.via chooses the route of an owner step | passed |  |  |  |
| owner-step-publishing | outcome | A publish command gets the step as JSON on stdin | The publish command reads the step as JSON | passed |  |  |  |
| owner-step-publishing | outcome | The outcome of a publish command is reported | The step reports how the publish command ended | passed |  |  |  |
| owner-step-publishing | outcome | The setting is checked | validate checks the publish map, An owner step stops on an unknown publish key | passed | yes |  |  |
| owner-step-publishing | outcome | An agent cannot change the route | The guard reports a changed route | passed |  |  |  |
| owner-step-publishing | outcome | The README has a recipe for one other host | The documentation describes the routes | passed |  |  |  |
| owner-step-publishing | criterion | publish.via chooses the route of an owner step | none prints the commands, command runs the publish command, github is what a project without the setting gets, --no-pr wins over every setting, A project outside git, A setting that cannot be used | passed |  |  |  |
| owner-step-publishing | scenario | none prints the commands | `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed |  | regression | regression |
| owner-step-publishing | scenario | command runs the publish command | `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed |  | regression | regression |
| owner-step-publishing | scenario | github is what a project without the setting gets | `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed |  | regression | regression |
| owner-step-publishing | scenario | --no-pr wins over every setting | `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A project outside git | `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A setting that cannot be used | `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The publish command reads the step as JSON | The payload of an approval, A change new to the default branch, Every owner step, A branch name already taken | passed |  |  |  |
| owner-step-publishing | scenario | The payload of an approval | `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A change new to the default branch | `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Every owner step | `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A branch name already taken | `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The step reports how the publish command ended | The command fails, The program is not there, The command runs out of time, Long output | passed |  |  |  |
| owner-step-publishing | scenario | The command fails | `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The program is not there | `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The command runs out of time | `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Long output | `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed |  | regression | regression |
| owner-step-publishing | criterion | validate checks the publish map | Values that are refused, A key that is not known, Values that pass, The published schema agrees | passed | yes |  |  |
| owner-step-publishing | scenario | Values that are refused | `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A key that is not known | `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"` | passed | yes | new | run 1 |
| owner-step-publishing | scenario | Values that pass | `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"` | passed | yes | baseline | baseline |
| owner-step-publishing | scenario | The published schema agrees | `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed | yes | new | run 1 |
| owner-step-publishing | criterion | The guard reports a changed route | The setting changes, A file the command names, An npm script, Only the owner's label waives it, A config that cannot be read | passed |  |  |  |
| owner-step-publishing | scenario | The setting changes | `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A file the command names | `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed |  | regression | regression |
| owner-step-publishing | scenario | An npm script | `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Only the owner's label waives it | `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A config that cannot be read | `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The documentation describes the routes | README and the pages, The recipe works | passed |  |  |  |
| owner-step-publishing | scenario | README and the pages | `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The recipe works | `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed |  | regression | regression |
| owner-step-publishing | criterion | Nothing is published before a person answered | No terminal, no answer, then an answer | passed |  |  |  |
| owner-step-publishing | scenario | No terminal, no answer, then an answer | `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The record is written before the publish command runs | The command reads the records | passed |  |  |  |
| owner-step-publishing | scenario | The command reads the records | `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed |  | regression | regression |
| owner-step-publishing | criterion | A project without the setting is unchanged | The github route and its fallbacks, validate and the guard | passed |  |  |  |
| owner-step-publishing | scenario | The github route and its fallbacks | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`, `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed |  | regression | regression |
| owner-step-publishing | scenario | validate and the guard | `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed |  | regression | regression |
| owner-step-publishing | criterion | An owner step stops on an unknown publish key | A misspelled key stops the step, A decision can still be recorded | passed | yes |  |  |
| owner-step-publishing | scenario | A misspelled key stops the step | `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"` | passed | yes | new | run 1 |
| owner-step-publishing | scenario | A decision can still be recorded | `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"` | passed | yes | baseline | baseline |
| owner-step-publishing | constraint | Publishing only after a person answered | Nothing is published before a person answered | passed |  |  |  |
| owner-step-publishing | constraint | A project without the setting behaves as before | A project without the setting is unchanged | passed |  |  |  |
| owner-step-publishing | constraint | The owner's label stays unforgeable | The guard reports a changed route | passed |  |  |  |
| owner-step-publishing | constraint | Records are written before publishing | The record is written before the publish command runs | passed |  |  |  |
| owner-step-publishing | constraint | No new runtime dependency | `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| owner-step-publishing | assumption | A setting the step cannot use is refused before asking |  |  |  |  |  |
| owner-step-publishing | assumption | The command is the one read when the step starts |  |  |  |  |  |
| owner-step-publishing | assumption | The files are those the github route would commit |  |  |  |  |  |
| owner-step-publishing | assumption | The command route reads git and changes nothing in it |  |  |  |  |  |
| owner-step-publishing | assumption | The guard compares the keys as written |  |  |  |  |  |
| owner-step-publishing | assumption | An empty value is refused |  |  |  |  |  |
| owner-step-publishing | assumption | The README names the setting and the page holds the detail |  |  |  |  |  |
| project-guidance | outcome | A project can replace a template | new writes a project template | passed |  |  |  |
| project-guidance | outcome | A project can add to the instructions | instructions adds the project instructions after the built-in rules | passed |  |  |  |
| project-guidance | outcome | The source of every part is shown | instructions names the source of each part | passed |  |  |  |
| project-guidance | outcome | validate checks the project's files | validate checks the two folders | passed |  |  |  |
| project-guidance | outcome | The documentation describes the two folders | The documentation describes the two folders | passed |  |  |  |
| project-guidance | criterion | new writes a project template | An intent template with --no-guide, A delta template for a capability with a canonical intent, The guided dialogue fills the project template, instructions shows the project template, fidelity has no project template | passed | yes |  |  |
| project-guidance | scenario | An intent template with --no-guide | `npx vitest run tests/project-guidance.test.ts -t "new writes the project intent template"` | passed | yes | baseline | baseline |
| project-guidance | scenario | A delta template for a capability with a canonical intent | `npx vitest run tests/project-guidance.test.ts -t "new writes the project delta template"` | passed | yes | baseline | baseline |
| project-guidance | scenario | The guided dialogue fills the project template | `npx vitest run tests/project-guidance.test.ts -t "the guided dialogue asks only the template's elements"` | passed |  | regression | regression |
| project-guidance | scenario | instructions shows the project template | `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"` | passed | yes | baseline | baseline |
| project-guidance | scenario | fidelity has no project template | `npx vitest run tests/project-guidance.test.ts -t "fidelity cannot be replaced"` | passed | yes | baseline | baseline |
| project-guidance | criterion | instructions adds the project instructions after the built-in rules | Project instructions for spec, Project instructions for an artefact without a template | passed |  |  |  |
| project-guidance | scenario | Project instructions for spec | `npx vitest run tests/project-guidance.test.ts -t "project instructions follow the built-in rules"` | passed |  | regression | regression |
| project-guidance | scenario | Project instructions for an artefact without a template | `npx vitest run tests/project-guidance.test.ts -t "project instructions for loop"` | passed |  | regression | regression |
| project-guidance | criterion | instructions names the source of each part | JSON without project files, JSON with project files, The template heading names the project file | passed |  |  |  |
| project-guidance | scenario | JSON without project files | `npx vitest run tests/project-guidance.test.ts -t "json without project files"` | passed |  | regression | regression |
| project-guidance | scenario | JSON with project files | `npx vitest run tests/project-guidance.test.ts -t "json with project files"` | passed |  | regression | regression |
| project-guidance | scenario | The template heading names the project file | `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"` | passed |  | regression | regression |
| project-guidance | criterion | validate checks the two folders | The built-in templates are readable, Unknown files, Unreadable templates, validate of a path is unchanged | passed |  |  |  |
| project-guidance | scenario | The built-in templates are readable | `npx vitest run tests/project-guidance.test.ts -t "the built-in templates as project templates are valid"` | passed |  | regression | regression |
| project-guidance | scenario | Unknown files | `npx vitest run tests/project-guidance.test.ts -t "unknown files in the folders are errors"` | passed |  | regression | regression |
| project-guidance | scenario | Unreadable templates | `npx vitest run tests/project-guidance.test.ts -t "unreadable templates are errors"` | passed |  | regression | regression |
| project-guidance | scenario | validate of a path is unchanged | `npx vitest run tests/project-guidance.test.ts -t "validate of a path does not check the folders"` | passed |  | regression | regression |
| project-guidance | criterion | The documentation describes the two folders | The pages name the folders and codes | passed |  |  |  |
| project-guidance | scenario | The pages name the folders and codes | `npx vitest run tests/project-guidance.test.ts -t "the documentation describes the two folders"` | passed |  | regression | regression |
| project-guidance | constraint | Without the folders nothing changes | `npx vitest run tests/project-guidance.test.ts -t "without the folders"`, `npx vitest run tests/commands/instructions.test.ts tests/commands/new.test.ts tests/guide.test.ts` | passed |  | regression | regression |
| project-guidance | constraint | The built-in guidance stays in the tool | `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders"` | passed |  | regression | regression |
| project-guidance | constraint | validate still decides | `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed |  | regression | regression |
| project-guidance | constraint | instructions only reads | `npx vitest run tests/project-guidance.test.ts -t "instructions writes nothing"` | passed |  | regression | regression |
| project-guidance | constraint | No new runtime dependency | `npx vitest run tests/project-guidance.test.ts -t "no new runtime dependency"` | passed |  | regression | regression |
| project-guidance | assumption | Project instructions are printed without trailing blank lines |  |  |  |  |  |
| project-guidance | assumption | Structural issues of the parsers |  |  |  |  |  |
| project-guidance | assumption | Anything that is not a regular Markdown file is unknown |  |  |  |  |  |
| project-guidance | assumption | The guided dialogue matches headings case-insensitively |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- ci / scenario / The workflow runs each test in one place: CI has run this way since `ci-tests-once`
- ci / scenario / The replay is a job of its own: CI has replayed in a job of its own since `replay-red`; only this text did not mention it
- ledger-binding / scenario / A branch that cannot follow: the refusal came with `lasting-decisions`; only this text did not mention it
- openintend / constraint / Plain files only: state has been in plain files since the seed, and the publish route a setting since `publish-providers`; only the sentence was out of date
- owner-step-publishing / scenario / Values that pass: these values have passed since `publish-providers`
- owner-step-publishing / scenario / A decision can still be recorded: `--no-pr` does not read the setting today; the check guards that it stays so
- project-guidance / scenario / An intent template with --no-guide: templates have worked this way since `project-guidance`; only the words change
- project-guidance / scenario / A delta template for a capability with a canonical intent: templates have worked this way since `project-guidance`; only the words change
- project-guidance / scenario / instructions shows the project template: templates have worked this way since `project-guidance`; only the words change
- project-guidance / scenario / fidelity has no project template: templates have worked this way since `project-guidance`; only the words change

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | 0 | 1843 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed | 0 | 938 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed | 0 | 721 ms | 35 |
| `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed | 0 | 4533 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed | 0 | 941 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed | 0 | 1822 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed | 0 | 1819 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed | 0 | 1814 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed | 0 | 1391 ms | 18 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed | 0 | 2292 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed | 0 | 1873 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed | 0 | 4957 ms | 27 |
| `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed | 0 | 2337 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the local rule"` | passed | 0 | 1808 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | 0 | 1859 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | 0 | 1137 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 933 ms | 2 |
| `npx vitest run tests/event-commands.test.ts -t "verified runs each command in order from the project root"` | passed | 0 | 1508 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a single command written as text runs"` | passed | 0 | 1377 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a failing run, a red run and a project-wide verify fire nothing"` | passed | 0 | 1034 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "block fires blocked and a lift or a refused block fires nothing"` | passed | 0 | 1302 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "archive fires archived and undo or a second archive fires nothing"` | passed | 0 | 2496 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"` | passed | 0 | 1640 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "approve --all fires approved once per approved change"` | passed | 0 | 1127 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"` | passed | 0 | 1152 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the verified payload carries the run's counts"` | passed | 0 | 940 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the blocked payload carries the reason"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the archived payload carries the ledger line"` | passed | 0 | 902 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a failing command is a warning and the next still runs"` | passed | 0 | 1021 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a missing program is a warning"` | passed | 0 | 951 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a succeeding command prints nothing"` | passed | 0 | 1006 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the warning keeps the last 20 lines of output"` | passed | 0 | 1029 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "an on map the step cannot read is one warning"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a command past the time limit is stopped with what it started"` | passed | 0 | 5904 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a command within the time limit passes"` | passed | 0 | 1414 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "verify --json lists the event commands that ran"` | passed | 0 | 957 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "archive --json lists the event commands that ran"` | passed | 0 | 897 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "validate reports an unknown event as an error with its line"` | passed | 0 | 1089 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "validate reports a value that is not a command"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "validate accepts commands and lists"` | passed | 0 | 696 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard reports an added or changed owner-event command"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard passes removed and reordered commands and agent events"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard reports a changed file an owner-event command names"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard names package.json for an npm script"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "only the owner-step label waives an owner-event finding"` | passed | 0 | 807 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "without an on map nothing changes"` | passed | 0 | 830 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "an event command runs in the step's environment"` | passed | 0 | 863 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "an event command sees the step's records"` | passed | 0 | 1235 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the documentation describes event commands"` | passed | 0 | 789 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed | 0 | 711 ms | 2 |
| `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"` | passed | 0 | 1231 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed | 0 | 741 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed | 0 | 698 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed | 0 | 755 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed | 0 | 1264 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"` | passed | 0 | 681 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts` | passed | 0 | 926 ms | 16 |
| `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"` | passed | 0 | 756 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed | 0 | 2306 ms | 64 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | 0 | 1847 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed | 0 | 1921 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed | 0 | 829 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed | 0 | 1039 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed | 0 | 9739 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed | 0 | 1071 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed | 0 | 718 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed | 0 | 807 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed | 0 | 731 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed | 0 | 837 ms | 110 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 4705 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed | 0 | 800 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed | 0 | 879 ms | 8 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed | 0 | 851 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed | 0 | 860 ms | 11 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 2761 ms | 2 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed | 0 | 781 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed | 0 | 641 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed | 0 | 677 ms | 3 |
| `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed | 0 | 828 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed | 0 | 694 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote, without gh"` | passed | 0 | 2482 ms | 2 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1662 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed | 0 | 5600 ms | 2 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed | 0 | 1159 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1143 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed | 0 | 1237 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed | 0 | 1259 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed | 0 | 941 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed | 0 | 1482 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed | 0 | 1683 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed | 0 | 1120 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed | 0 | 2621 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed | 0 | 1237 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed | 0 | 1642 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed | 0 | 1373 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed | 0 | 3145 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed | 0 | 1429 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed | 0 | 935 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"` | passed | 0 | 837 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"` | passed | 0 | 946 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed | 0 | 1166 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed | 0 | 746 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed | 0 | 742 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed | 0 | 1401 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed | 0 | 1067 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed | 0 | 1931 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1475 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 2438 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed | 0 | 963 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"` | passed | 0 | 1657 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"` | passed | 0 | 1705 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "new writes the project intent template"` | passed | 0 | 922 ms | 2 |
| `npx vitest run tests/project-guidance.test.ts -t "new writes the project delta template"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "the guided dialogue asks only the template's elements"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "fidelity cannot be replaced"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "project instructions follow the built-in rules"` | passed | 0 | 736 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "project instructions for loop"` | passed | 0 | 923 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "json without project files"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "json with project files"` | passed | 0 | 871 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "the built-in templates as project templates are valid"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "unknown files in the folders are errors"` | passed | 0 | 788 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "unreadable templates are errors"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "validate of a path does not check the folders"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "the documentation describes the two folders"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "without the folders"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/new.test.ts tests/guide.test.ts` | passed | 0 | 2636 ms | 109 |
| `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "instructions writes nothing"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "no new runtime dependency"` | passed | 0 | 721 ms | 1 |

## Dropped checks

None.

## Failures

None.
