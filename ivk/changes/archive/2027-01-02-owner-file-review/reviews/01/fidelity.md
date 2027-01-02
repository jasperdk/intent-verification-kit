# Fidelity: owner-file-review

Verified: run 3 at 2027-01-01T17:02:17.717Z, 31 of 31 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| owner-only-files | outcome | An owner's review lets the reviewed file through | An owner's approval at the head lets the script through | passed | yes |  |  |
| owner-only-files | outcome | Only a worker's pull request takes the route | Only a worker's pull request takes the route | passed | yes |  |  |
| owner-only-files | outcome | Only the bytes that land pass | Only the reviewed bytes land | passed | yes |  |  |
| owner-only-files | outcome | Nothing rides along | The script travels alone | passed | yes |  |  |
| owner-only-files | outcome | The proof is a review, never a commit | Only a review proves it | passed | yes |  |  |
| owner-only-files | outcome | The review verdict is still needed | The review check stays separate | passed | yes |  |  |
| owner-only-files | outcome | A review is judged when it is given | A review runs the guard again | passed | yes |  |  |
| owner-only-files | outcome | The guard names what the owner reviews | The findings name what the owner reviews | passed | yes |  |  |
| owner-only-files | outcome | The route is the owner's, off by default | The setting is the owner's | passed | yes |  |  |
| owner-only-files | outcome | The documentation drops the bypass | The documentation describes the route | passed | yes |  |  |
| owner-only-files | criterion | An owner's approval at the head lets the script through | The owner approves the script at the head, The workflow is not on the route | passed | yes |  |  |
| owner-only-files | scenario | The owner approves the script at the head | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's approval at the head lets the script through"` | passed | yes | new | run 2 |
| owner-only-files | scenario | The workflow is not on the route | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the workflow keeps its finding whatever the review"` | passed | yes | new | run 2 |
| owner-only-files | criterion | Only a worker's pull request takes the route | An owner opened or pushed | passed | yes |  |  |
| owner-only-files | scenario | An owner opened or pushed | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner who opened or pushed keeps the finding"` | passed | yes | new | run 2 |
| owner-only-files | criterion | Only the reviewed bytes land | The head is not the reviewed commit, The base branch changed the script, No rule requires an up-to-date branch, An owner asks for changes | passed | yes |  |  |
| owner-only-files | scenario | The head is not the reviewed commit | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an approval at another commit does not count"` | passed | yes | new | run 2 |
| owner-only-files | scenario | The base branch changed the script | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a base branch that changed the script keeps the finding"` | passed | yes | new | run 2 |
| owner-only-files | scenario | No rule requires an up-to-date branch | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: without the up-to-date rule the finding stays"` | passed | yes | new | run 2 |
| owner-only-files | scenario | An owner asks for changes | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's request for changes keeps the finding"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The script travels alone | Another file rides along, Other findings stay | passed | yes |  |  |
| owner-only-files | scenario | Another file rides along | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: another file beside the script keeps the finding"` | passed | yes | new | run 2 |
| owner-only-files | scenario | Other findings stay | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the rest is judged as without the route"` | passed | yes | new | run 2 |
| owner-only-files | criterion | Only a review proves it | Everything but a review | passed | yes |  |  |
| owner-only-files | scenario | Everything but a review | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: no commit, label, text or file proves the decision"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The review check stays separate | Neither stands in for the other | passed | yes |  |  |
| owner-only-files | scenario | Neither stands in for the other | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a file approval is no review verdict"` | passed | yes | new | run 2 |
| owner-only-files | criterion | A review runs the guard again | The workflow with the route on | passed | yes |  |  |
| owner-only-files | scenario | The workflow with the route on | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard workflow runs again on a review"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The findings name what the owner reviews | Each reason is named | passed | yes |  |  |
| owner-only-files | scenario | Each reason is named | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the findings say what the owner reviews"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The setting is the owner's | Off by default, Changing the setting | passed | yes |  |  |
| owner-only-files | scenario | Off by default | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the route is off by default"` | passed | yes | new | run 2 |
| owner-only-files | scenario | Changing the setting | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting changes only by the owner"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The documentation describes the route | The pages say it | passed | yes |  |  |
| owner-only-files | scenario | The pages say it | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the documentation describes the route"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The base branch judges | A pull request that turns the route on for itself, Read access only | passed | yes |  |  |
| owner-only-files | scenario | A pull request that turns the route on for itself | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting and the owners come from the base branch"` | passed | yes | new | run 2 |
| owner-only-files | scenario | Read access only | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard asks GitHub with read access"` | passed | yes | new | run 2 |
| owner-only-files | criterion | What is not known fails | GitHub does not tell | passed | yes |  |  |
| owner-only-files | scenario | GitHub does not tell | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: what GitHub does not tell keeps the finding"` | passed | yes | new | run 2 |
| owner-only-files | criterion | The rest stays | The label and the other routes | passed | yes |  |  |
| owner-only-files | scenario | The label and the other routes | `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the label and the other routes stay"` | passed | yes | baseline | baseline |
| owner-only-files | constraint | Only where workers have their own identity | none (it rests on the owner's decision on #31 that the factory's workers act under their own GitHub identity and never hold an owner's token; no test in this repository can see which accounts hold which tokens) | unchecked | yes | new | - |
| owner-only-files | constraint | The judge is the base branch | The base branch judges | passed | yes |  |  |
| owner-only-files | constraint | Not knowing fails | What is not known fails | passed | yes |  |  |
| owner-only-files | constraint | The rest stays | The rest stays | passed | yes |  |  |
| owner-only-files | assumption | Removing the script is not on the route |  |  | yes |  |  |
| owner-only-files | assumption | The run's time bounds the reviews |  |  | yes |  |  |
| owner-only-files | assumption | An edit by the reviewer is no doubt |  |  | yes |  |  |
| owner-only-files | assumption | Only the default branch |  |  | yes |  |  |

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

- owner-only-files / scenario / The label and the other routes: the label never covered an owner-only file, approve-by-review counted reviews so before this change, and the dependencies were these; the check keeps them after it

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's approval at the head lets the script through"` | passed | 0 | 3431 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the workflow keeps its finding whatever the review"` | passed | 0 | 3302 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner who opened or pushed keeps the finding"` | passed | 0 | 3845 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an approval at another commit does not count"` | passed | 0 | 3464 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a base branch that changed the script keeps the finding"` | passed | 0 | 3047 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: without the up-to-date rule the finding stays"` | passed | 0 | 3924 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's request for changes keeps the finding"` | passed | 0 | 3509 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: another file beside the script keeps the finding"` | passed | 0 | 3731 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the rest is judged as without the route"` | passed | 0 | 3894 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: no commit, label, text or file proves the decision"` | passed | 0 | 4203 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a file approval is no review verdict"` | passed | 0 | 3105 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard workflow runs again on a review"` | passed | 0 | 2952 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the findings say what the owner reviews"` | passed | 0 | 3986 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the route is off by default"` | passed | 0 | 4147 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting changes only by the owner"` | passed | 0 | 3049 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the documentation describes the route"` | passed | 0 | 2699 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting and the owners come from the base branch"` | passed | 0 | 3348 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard asks GitHub with read access"` | passed | 0 | 3546 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: what GitHub does not tell keeps the finding"` | passed | 0 | 5164 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the label and the other routes stay"` | passed | 0 | 3325 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4012 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4154 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 3153 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3719 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 3946 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6749 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3312 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4624 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3494 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 5101 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2951 ms | 1 |

## Dropped checks

None.

## Failures

None.
