# Fidelity: strict-base

Verified: run 4 at 2027-01-02T09:47:39.715Z, 31 of 31 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| base-refs | outcome | The guard judges against the base branch | The guard reads its base strictly | passed | yes |  |  |
| base-refs | outcome | Every other step reads its base the same way | Every other place reads its base the same way | passed | yes |  |  |
| base-refs | outcome | A failure says what it found | A refusal says what it found | passed | yes |  |  |
| base-refs | outcome | Each place is tested with a look-alike ref | The guard reads its base strictly, Every other place reads its base the same way | passed | yes |  |  |
| base-refs | outcome | Projects are told to guard their tags | Projects are told to guard their tags | passed | yes |  |  |
| base-refs | criterion | The guard reads its base strictly | A look-alike of the base, A base that does not resolve as the ref it means, The forms in use still name the base, A hash one character short of full | passed | yes |  |  |
| base-refs | scenario | A look-alike of the base | `npx vitest run tests/base-refs.test.ts -t "guard: a look-alike of the base fails the guard instead of judging against it"` | passed | yes | new | run 2 |
| base-refs | scenario | A base that does not resolve as the ref it means | `npx vitest run tests/base-refs.test.ts -t "guard: a base that does not resolve as the ref it means fails the guard"` | passed | yes | new | run 2 |
| base-refs | scenario | The forms in use still name the base | `npx vitest run tests/base-refs.test.ts -t "guard: a remote-tracking branch, a local branch, a full ref name and a full hash still name the base"` | passed | yes | new | run 2 |
| base-refs | scenario | A hash one character short of full | `npx vitest run tests/base-refs.test.ts -t "guard: a hash one character short of full is refused"` | passed | yes | new | run 2 |
| base-refs | criterion | Every other place reads its base the same way | Replay since a look-alike, Replay since the base, The CI class with a look-alike, The CI class with the base, The pending-reinstall check with a look-alike, The pending-reinstall check with the base, The pre-push hook with a look-alike, The pre-push hook with the base, The default branch with a look-alike, The default branch without a look-alike | passed | yes |  |  |
| base-refs | scenario | Replay since a look-alike | `npx vitest run tests/base-refs.test.ts -t "replay since: a look-alike of the base fails the replay"` | passed | yes | new | run 2 |
| base-refs | scenario | Replay since the base | `npx vitest run tests/base-refs.test.ts -t "replay since: a remote-tracking branch or a full hash still names the base"` | passed | yes | new | run 2 |
| base-refs | scenario | The CI class with a look-alike | `npx vitest run tests/base-refs.test.ts -t "ci scope: a look-alike of the base makes the class code"` | passed | yes | new | run 2 |
| base-refs | scenario | The CI class with the base | `npx vitest run tests/base-refs.test.ts -t "ci scope: a remote-tracking branch still names the base"` | passed | yes | new | run 2 |
| base-refs | scenario | The pending-reinstall check with a look-alike | `npx vitest run tests/base-refs.test.ts -t "pending reinstall: a look-alike of the base fails the check"` | passed | yes | new | run 2 |
| base-refs | scenario | The pending-reinstall check with the base | `npx vitest run tests/base-refs.test.ts -t "pending reinstall: a remote-tracking branch still names the base"` | passed | yes | new | run 2 |
| base-refs | scenario | The pre-push hook with a look-alike | `npx vitest run tests/base-refs.test.ts -t "pre-push hook: a look-alike of the base stops the push"` | passed | yes | new | run 2 |
| base-refs | scenario | The pre-push hook with the base | `npx vitest run tests/base-refs.test.ts -t "pre-push hook: a remote-tracking branch still names the base"` | passed | yes | new | run 2 |
| base-refs | scenario | The default branch with a look-alike | `npx vitest run tests/base-refs.test.ts -t "default branch: a look-alike of the default branch stops what reads it"` | passed | yes | new | run 2 |
| base-refs | scenario | The default branch without a look-alike | `npx vitest run tests/base-refs.test.ts -t "default branch: the default branch is still read from its remote-tracking branch"` | passed | yes | new | run 2 |
| base-refs | criterion | A refusal says what it found | A look-alike is named, A missing base is named | passed | yes |  |  |
| base-refs | scenario | A look-alike is named | `npx vitest run tests/base-refs.test.ts -t "refusal: a look-alike is named by kind and full name with how to clear it"` | passed | yes | new | run 2 |
| base-refs | scenario | A missing base is named | `npx vitest run tests/base-refs.test.ts -t "refusal: a base that does not resolve says so and says to fetch it"` | passed | yes | new | run 2 |
| base-refs | criterion | Projects are told to guard their tags | The documentation says it | passed | yes |  |  |
| base-refs | scenario | The documentation says it | `npx vitest run tests/base-refs.test.ts -t "docs: projects are told to restrict who may create, move and delete tags"` | passed | yes | new | run 2 |
| base-refs | criterion | The workflows' arguments keep working | The workflows' base | passed | yes |  |  |
| base-refs | scenario | The workflows' base | `npx vitest run tests/base-refs.test.ts -t "workflows: the base the workflows name still reads as the remote-tracking branch"` | passed | yes | new | run 2 |
| base-refs | criterion | No public text of the change holds an exact input | The change's text | passed | yes |  |  |
| base-refs | scenario | The change's text | `npx vitest run tests/base-refs.test.ts -t "public text: the change and the pages it edits name no planted ref"` | passed | yes | new | run 2 |
| base-refs | criterion | One reader | Each place takes the reader | passed | yes |  |  |
| base-refs | scenario | Each place takes the reader | `npx vitest run tests/base-refs.test.ts -t "one reading: every place the change alters reads its base through the shared reader"` | passed | yes | new | run 2 |
| base-refs | constraint | Fail closed | The guard reads its base strictly, Every other place reads its base the same way | passed | yes |  |  |
| base-refs | constraint | No workflow edit is needed | The workflows' arguments keep working | passed | yes |  |  |
| base-refs | constraint | The way in stays in the tests | No public text of the change holds an exact input | passed | yes |  |  |
| base-refs | constraint | One reading, used everywhere | One reader | passed | yes |  |  |
| base-refs | assumption | What counts as a look-alike |  |  | yes |  |  |
| base-refs | assumption | The default branch is read by its full name |  |  | yes |  |  |
| base-refs | assumption | Commit messages and the pull request |  |  | yes |  |  |
| base-refs | assumption | A hook that cannot read its base |  |  | yes |  |  |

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

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/base-refs.test.ts -t "guard: a look-alike of the base fails the guard instead of judging against it"` | passed | 0 | 3375 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "guard: a base that does not resolve as the ref it means fails the guard"` | passed | 0 | 2989 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "guard: a remote-tracking branch, a local branch, a full ref name and a full hash still name the base"` | passed | 0 | 4205 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "guard: a hash one character short of full is refused"` | passed | 0 | 2795 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "replay since: a look-alike of the base fails the replay"` | passed | 0 | 3038 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "replay since: a remote-tracking branch or a full hash still names the base"` | passed | 0 | 3821 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "ci scope: a look-alike of the base makes the class code"` | passed | 0 | 3085 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "ci scope: a remote-tracking branch still names the base"` | passed | 0 | 3253 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "pending reinstall: a look-alike of the base fails the check"` | passed | 0 | 2934 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "pending reinstall: a remote-tracking branch still names the base"` | passed | 0 | 3066 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "pre-push hook: a look-alike of the base stops the push"` | passed | 0 | 3265 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "pre-push hook: a remote-tracking branch still names the base"` | passed | 0 | 3547 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "default branch: a look-alike of the default branch stops what reads it"` | passed | 0 | 4129 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "default branch: the default branch is still read from its remote-tracking branch"` | passed | 0 | 3515 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "refusal: a look-alike is named by kind and full name with how to clear it"` | passed | 0 | 2946 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "refusal: a base that does not resolve says so and says to fetch it"` | passed | 0 | 2982 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "docs: projects are told to restrict who may create, move and delete tags"` | passed | 0 | 2599 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "workflows: the base the workflows name still reads as the remote-tracking branch"` | passed | 0 | 2958 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "public text: the change and the pages it edits name no planted ref"` | passed | 0 | 2702 ms | 1 |
| `npx vitest run tests/base-refs.test.ts -t "one reading: every place the change alters reads its base through the shared reader"` | passed | 0 | 2614 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 3724 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4002 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 2770 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3410 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 3737 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6049 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3136 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 3742 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3261 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4798 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2755 ms | 1 |

## Dropped checks

None.

## Failures

None.
