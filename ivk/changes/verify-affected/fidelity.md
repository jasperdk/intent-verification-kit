# Fidelity: verify-affected

Verified: run 6 at 2026-12-29T00:18:46.637Z, 38 of 38 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| affected-checks | outcome | Only a rule can leave a check out | A rule selects the checks it names | passed | yes |  |  |
| affected-checks | outcome | Doubt runs more | Doubt selects more | passed | yes |  |  |
| affected-checks | outcome | A wrong rule is found before CI | This repository's rules are tested | passed | yes |  |  |
| affected-checks | outcome | The output says what did not run | The output names what did not run | passed | yes |  |  |
| affected-checks | outcome | The local done condition names it | The done condition is documented | passed | yes |  |  |
| affected-checks | criterion | A rule selects the checks it names | A changed file under a rule, A changed file the rule covers, A file no rule matches, The configuration, the manifest or the lockfile changes, A project without rules, Nothing changed, Plain commands are never named | passed | yes |  |  |
| affected-checks | scenario | A changed file under a rule | `npx vitest run tests/verify-affected/selection.test.ts -t "a rule leaves out the checks it names"` | passed | yes | new | run 2 |
| affected-checks | scenario | A changed file the rule covers | `npx vitest run tests/verify-affected/selection.test.ts -t "a matching rule selects its checks"` | passed | yes | new | run 2 |
| affected-checks | scenario | A file no rule matches | `npx vitest run tests/verify-affected/selection.test.ts -t "a file no rule matches selects every check"` | passed | yes | new | run 2 |
| affected-checks | scenario | The configuration, the manifest or the lockfile changes | `npx vitest run tests/verify-affected/selection.test.ts -t "config, manifest or lockfile selects every check"` | passed | yes | new | run 2 |
| affected-checks | scenario | A project without rules | `npx vitest run tests/verify-affected/selection.test.ts -t "no rule is a full selection"` | passed | yes | new | run 2 |
| affected-checks | scenario | Nothing changed | `npx vitest run tests/verify-affected/command.test.ts -t "nothing changed runs nothing"` | passed | yes | new | run 2 |
| affected-checks | scenario | Plain commands are never named | `npx vitest run tests/verify-affected/selection.test.ts -t "only a selection with filters can be named"` | passed | yes | new | run 2 |
| affected-checks | criterion | Doubt selects more | The changed files cannot be read, A rule cannot be read, A check's own test file changed, Test files no check names, Changed files are read from the working tree | passed | yes |  |  |
| affected-checks | scenario | The changed files cannot be read | `npx vitest run tests/verify-affected/command.test.ts -t "unreadable changed files select every check"` | passed | yes | new | run 2 |
| affected-checks | scenario | A rule cannot be read | `npx vitest run tests/verify-affected/command.test.ts -t "an unreadable rule selects every check"` | passed | yes | new | run 2 |
| affected-checks | scenario | A check's own test file changed | `npx vitest run tests/verify-affected/selection.test.ts -t "a changed test file runs its own checks"` | passed | yes | new | run 2 |
| affected-checks | scenario | Test files no check names | `npx vitest run tests/verify-affected/command.test.ts -t "unnamed test files run"` | passed | yes | new | run 2 |
| affected-checks | scenario | Changed files are read from the working tree | `npx vitest run tests/verify-affected/changed.test.ts -t "changed files of the working tree"` | passed | yes | new | run 2 |
| affected-checks | criterion | This repository's rules are tested | Every named test stays inside its rule, A wrong rule is caught, CI's failure says what an affected run would have done, No note outside a pull request's run | passed | yes |  |  |
| affected-checks | scenario | Every named test stays inside its rule | `npx vitest run tests/verify-affected/rules.test.ts -t "every named test stays inside its rule"` | passed | yes | new | run 2 |
| affected-checks | scenario | A wrong rule is caught | `npx vitest run tests/verify-affected/rules.test.ts -t "a wrong rule is caught"` | passed | yes | new | run 2 |
| affected-checks | scenario | CI's failure says what an affected run would have done | `npx vitest run tests/verify-affected/command.test.ts -t "a full run's failure says what an affected run would have done"` | passed | yes | new | run 2 |
| affected-checks | scenario | No note outside a pull request's run | `npx vitest run tests/verify-affected/command.test.ts -t "no affected note without a base"` | passed | yes | baseline | baseline |
| affected-checks | criterion | The output names what did not run | The text report, The JSON report | passed | yes |  |  |
| affected-checks | scenario | The text report | `npx vitest run tests/verify-affected/command.test.ts -t "the text report of an affected run"` | passed | yes | new | run 2 |
| affected-checks | scenario | The JSON report | `npx vitest run tests/verify-affected/command.test.ts -t "the json report of an affected run"` | passed | yes | new | run 2 |
| affected-checks | criterion | The done condition is documented | The four pages name the done condition, The option and the key are documented | passed | yes |  |  |
| affected-checks | scenario | The four pages name the done condition | `npx vitest run tests/verify-affected/docs.test.ts -t "the done condition names the affected run"` | passed | yes | new | run 2 |
| affected-checks | scenario | The option and the key are documented | `npx vitest run tests/verify-affected/docs.test.ts -t "the option and the key are documented"` | passed | yes | new | run 2 |
| affected-checks | criterion | An affected run records nothing | Nothing is written, The options it cannot be given with, Answered from the test reports | passed | yes |  |  |
| affected-checks | scenario | Nothing is written | `npx vitest run tests/verify-affected/command.test.ts -t "an affected run writes nothing"` | passed | yes | new | run 2 |
| affected-checks | scenario | The options it cannot be given with | `npx vitest run tests/verify-affected/command.test.ts -t "affected cannot be given with"` | passed | yes | new | run 4 |
| affected-checks | scenario | Answered from the test reports | `npx vitest run tests/verify-affected/command.test.ts -t "an affected run answers its selected checks from the test reports"` | passed | yes | new | run 4 |
| affected-checks | criterion | The archive job does not use the affected run | The archive job | passed | yes |  |  |
| affected-checks | scenario | The archive job | `npx vitest run tests/verify-affected/rules.test.ts -t "the archive job runs no affected run"` | passed | yes | baseline | baseline |
| affected-checks | criterion | A selected failure fails the run | A failed selected check, A pending capability | passed | yes |  |  |
| affected-checks | scenario | A failed selected check | `npx vitest run tests/verify-affected/command.test.ts -t "a selected failure exits 1"` | passed | yes | new | run 2 |
| affected-checks | scenario | A pending capability | `npx vitest run tests/verify-affected/command.test.ts -t "a selected check can be pending"` | passed | yes | new | run 2 |
| affected-checks | criterion | The saving is stated | The three cases | passed | yes |  |  |
| affected-checks | scenario | The three cases | `npx vitest run tests/verify-affected/docs.test.ts -t "the page states the selection and the full run of CI"` | passed | yes | new | run 5 |
| affected-checks | constraint | An affected run is never a record | An affected run records nothing | passed | yes |  |  |
| affected-checks | constraint | The archive job stays the full run | The archive job does not use the affected run | passed | yes |  |  |
| affected-checks | constraint | A failure is a failure | A selected failure fails the run | passed | yes |  |  |
| affected-checks | constraint | The saving is measured | The saving is stated | passed | yes |  |  |
| affected-checks | assumption | The saving is measured by its selection |  |  | yes |  |  |
| affected-checks | assumption | Rules name test files |  |  | yes |  |  |
| affected-checks | assumption | Test files are found by Vitest's naming |  |  | yes |  |  |
| affected-checks | assumption | The base of CI's note is GitHub's |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Owner prompts are built once | project | current | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- affected-checks / scenario / No note outside a pull request's run: the full run prints no line about an affected run today; the test keeps it so when the note is added
- affected-checks / scenario / The archive job: no archive-job step runs `--affected` today; the test keeps it so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify-affected/selection.test.ts -t "a rule leaves out the checks it names"` | passed | 0 | 2332 ms | 1 |
| `npx vitest run tests/verify-affected/selection.test.ts -t "a matching rule selects its checks"` | passed | 0 | 2215 ms | 1 |
| `npx vitest run tests/verify-affected/selection.test.ts -t "a file no rule matches selects every check"` | passed | 0 | 2622 ms | 1 |
| `npx vitest run tests/verify-affected/selection.test.ts -t "config, manifest or lockfile selects every check"` | passed | 0 | 2306 ms | 1 |
| `npx vitest run tests/verify-affected/selection.test.ts -t "no rule is a full selection"` | passed | 0 | 2278 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "nothing changed runs nothing"` | passed | 0 | 3202 ms | 1 |
| `npx vitest run tests/verify-affected/selection.test.ts -t "only a selection with filters can be named"` | passed | 0 | 2372 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "unreadable changed files select every check"` | passed | 0 | 3125 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "an unreadable rule selects every check"` | passed | 0 | 3689 ms | 1 |
| `npx vitest run tests/verify-affected/selection.test.ts -t "a changed test file runs its own checks"` | passed | 0 | 2574 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "unnamed test files run"` | passed | 0 | 3241 ms | 1 |
| `npx vitest run tests/verify-affected/changed.test.ts -t "changed files of the working tree"` | passed | 0 | 2464 ms | 1 |
| `npx vitest run tests/verify-affected/rules.test.ts -t "every named test stays inside its rule"` | passed | 0 | 6106 ms | 1 |
| `npx vitest run tests/verify-affected/rules.test.ts -t "a wrong rule is caught"` | passed | 0 | 2495 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "a full run's failure says what an affected run would have done"` | passed | 0 | 3061 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "no affected note without a base"` | passed | 0 | 3461 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "the text report of an affected run"` | passed | 0 | 2801 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "the json report of an affected run"` | passed | 0 | 2902 ms | 1 |
| `npx vitest run tests/verify-affected/docs.test.ts -t "the done condition names the affected run"` | passed | 0 | 2069 ms | 1 |
| `npx vitest run tests/verify-affected/docs.test.ts -t "the option and the key are documented"` | passed | 0 | 1997 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "an affected run writes nothing"` | passed | 0 | 4409 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "affected cannot be given with"` | passed | 0 | 2988 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "an affected run answers its selected checks from the test reports"` | passed | 0 | 3290 ms | 1 |
| `npx vitest run tests/verify-affected/rules.test.ts -t "the archive job runs no affected run"` | passed | 0 | 2313 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "a selected failure exits 1"` | passed | 0 | 3123 ms | 1 |
| `npx vitest run tests/verify-affected/command.test.ts -t "a selected check can be pending"` | passed | 0 | 3797 ms | 1 |
| `npx vitest run tests/verify-affected/docs.test.ts -t "the page states the selection and the full run of CI"` | passed | 0 | 2182 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4398 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4409 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 2909 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3453 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 4300 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6160 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3489 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4311 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3305 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4515 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2838 ms | 1 |

## Dropped checks

None.

## Failures

None.
