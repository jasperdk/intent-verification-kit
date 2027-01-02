# Fidelity: owner-file-review

Verified: run 4 at 2027-01-02T09:41:22.398Z, 31 of 31 checks passed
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
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's approval at the head lets the script through"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the workflow keeps its finding whatever the review"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner who opened or pushed keeps the finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an approval at another commit does not count"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a base branch that changed the script keeps the finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: without the up-to-date rule the finding stays"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's request for changes keeps the finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: another file beside the script keeps the finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the rest is judged as without the route"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: no commit, label, text or file proves the decision"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a file approval is no review verdict"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard workflow runs again on a review"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the findings say what the owner reviews"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the route is off by default"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting changes only by the owner"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the documentation describes the route"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting and the owners come from the base branch"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard asks GitHub with read access"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: what GitHub does not tell keeps the finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the label and the other routes stay"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

None.

## Failures

None.

## Changed after acceptance

Acceptance 1: 354 file(s) changed after it (0 added, 1 changed, 353 removed)

- removed: dist/approval-changes.d.ts
- removed: dist/approval-changes.js
- removed: dist/archive/default-branch.d.ts
- removed: dist/archive/default-branch.js
- removed: dist/archive/follow.d.ts
- removed: dist/archive/follow.js
- removed: dist/archive/plan.d.ts
- removed: dist/archive/plan.js
- removed: dist/archive/preflight.d.ts
- removed: dist/archive/preflight.js
- removed: dist/archive/publish.d.ts
- removed: dist/archive/publish.js
- removed: dist/archive/queue.d.ts
- removed: dist/archive/queue.js
- removed: dist/archive/undo.d.ts
- removed: dist/archive/undo.js
- removed: dist/archive/verified.d.ts
- removed: dist/archive/verified.js
- removed: dist/atomic.d.ts
- removed: dist/atomic.js
- removed: dist/build-identity.d.ts
- removed: dist/build-identity.js
- removed: dist/build.json
- removed: dist/change/accepted.d.ts
- removed: dist/change/accepted.js
- removed: dist/change/approvals.d.ts
- removed: dist/change/approvals.js
- removed: dist/change/binding.d.ts
- removed: dist/change/binding.js
- removed: dist/change/capabilities.d.ts
- removed: dist/change/capabilities.js
- removed: dist/change/carried.d.ts
- removed: dist/change/carried.js
- removed: dist/change/classes.d.ts
- removed: dist/change/classes.js
- removed: dist/change/coverage.d.ts
- removed: dist/change/coverage.js
- removed: dist/change/digest.d.ts
- removed: dist/change/digest.js
- removed: dist/change/folders.d.ts
- removed: dist/change/folders.js
- removed: dist/change/gates.d.ts
- removed: dist/change/gates.js
- removed: dist/change/hashes.d.ts
- removed: dist/change/hashes.js
- removed: dist/change/history.d.ts
- removed: dist/change/history.js
- removed: dist/change/in-flight.d.ts
- removed: dist/change/in-flight.js
- removed: dist/change/load.d.ts
- removed: dist/change/load.js
- removed: dist/change/merge3.d.ts
- removed: dist/change/merge3.js
- removed: dist/change/merged.d.ts
- removed: dist/change/merged.js
- removed: dist/change/moved-items.d.ts
- removed: dist/change/moved-items.js
- removed: dist/change/policy.d.ts
- removed: dist/change/policy.js
- removed: dist/change/request.d.ts
- removed: dist/change/request.js
- removed: dist/change/risk-statements.d.ts
- removed: dist/change/risk-statements.js
- removed: dist/change/steps.d.ts
- removed: dist/change/steps.js
- removed: dist/cli.d.ts
- removed: dist/cli.js
- removed: dist/commands/accept.d.ts
- removed: dist/commands/accept.js
- removed: dist/commands/approve.d.ts
- removed: dist/commands/approve.js
- removed: dist/commands/archive.d.ts
- removed: dist/commands/archive.js
- removed: dist/commands/block.d.ts
- removed: dist/commands/block.js
- removed: dist/commands/decisions.d.ts
- removed: dist/commands/decisions.js
- removed: dist/commands/gate.d.ts
- removed: dist/commands/gate.js
- removed: dist/commands/guard.d.ts
- removed: dist/commands/guard.js
- removed: dist/commands/hook.d.ts
- removed: dist/commands/hook.js
- removed: dist/commands/hooks.d.ts
- removed: dist/commands/hooks.js
- removed: dist/commands/init.d.ts
- removed: dist/commands/init.js
- removed: dist/commands/instructions.d.ts
- removed: dist/commands/instructions.js
- removed: dist/commands/ledger.d.ts
- removed: dist/commands/ledger.js
- removed: dist/commands/loop.d.ts
- removed: dist/commands/loop.js
- removed: dist/commands/new.d.ts
- removed: dist/commands/new.js
- removed: dist/commands/override.d.ts
- removed: dist/commands/override.js
- removed: dist/commands/show.d.ts
- removed: dist/commands/show.js
- removed: dist/commands/skills.d.ts
- removed: dist/commands/skills.js
- removed: dist/commands/status.d.ts
- removed: dist/commands/status.js
- removed: dist/commands/validate.d.ts
- removed: dist/commands/validate.js
- removed: dist/commands/verdict.d.ts
- removed: dist/commands/verdict.js
- removed: dist/commands/verify.d.ts
- removed: dist/commands/verify.js
- removed: dist/config.d.ts
- removed: dist/config.js
- removed: dist/context/checks.d.ts
- removed: dist/context/checks.js
- removed: dist/context/context-file.d.ts
- removed: dist/context/context-file.js
- removed: dist/context/display.d.ts
- removed: dist/context/display.js
- removed: dist/context/layout.d.ts
- removed: dist/context/layout.js
- removed: dist/decision/change.d.ts
- removed: dist/decision/change.js
- removed: dist/decision/design.d.ts
- removed: dist/decision/design.js
- removed: dist/decision/display.d.ts
- removed: dist/decision/display.js
- removed: dist/decision/protect.d.ts
- removed: dist/decision/protect.js
- removed: dist/decision/record.d.ts
- removed: dist/decision/record.js
- removed: dist/decision/records.d.ts
- removed: dist/decision/records.js
- removed: dist/decision/rules.d.ts
- removed: dist/decision/rules.js
- removed: dist/decision/summary.d.ts
- removed: dist/decision/summary.js
- removed: dist/decision/validate.d.ts
- removed: dist/decision/validate.js
- removed: dist/earlier-names.d.ts
- removed: dist/earlier-names.js
- removed: dist/events.d.ts
- removed: dist/events.js
- removed: dist/git.d.ts
- removed: dist/git.js
- removed: dist/guard/approved.d.ts
- removed: dist/guard/approved.js
- removed: dist/guard/doubles.d.ts
- removed: dist/guard/doubles.js
- removed: dist/guard/events.d.ts
- removed: dist/guard/events.js
- removed: dist/guard/fingerprint.d.ts
- removed: dist/guard/fingerprint.js
- removed: dist/guard/github.d.ts
- removed: dist/guard/github.js
- removed: dist/guard/guard.d.ts
- removed: dist/guard/guard.js
- removed: dist/guard/intent-coverage.d.ts
- removed: dist/guard/intent-coverage.js
- removed: dist/guard/move.d.ts
- removed: dist/guard/move.js
- removed: dist/guard/moved.d.ts
- removed: dist/guard/moved.js
- removed: dist/guard/owner-file.d.ts
- removed: dist/guard/owner-file.js
- removed: dist/guard/owners.d.ts
- removed: dist/guard/owners.js
- removed: dist/guard/publish.d.ts
- removed: dist/guard/publish.js
- removed: dist/guard/queued-validate.d.ts
- removed: dist/guard/queued-validate.js
- removed: dist/guard/refused.d.ts
- removed: dist/guard/refused.js
- removed: dist/guard/request.d.ts
- removed: dist/guard/request.js
- removed: dist/guard/unseen.d.ts
- removed: dist/guard/unseen.js
- removed: dist/guard/zones.d.ts
- removed: dist/guard/zones.js
- removed: dist/guidance.d.ts
- removed: dist/guidance.js
- removed: dist/guide.d.ts
- removed: dist/guide.js
- removed: dist/hints.d.ts
- removed: dist/hints.js
- removed: dist/hooks/answers.d.ts
- removed: dist/hooks/answers.js
- removed: dist/hooks/budget.d.ts
- removed: dist/hooks/budget.js
- removed: dist/hooks/case.d.ts
- removed: dist/hooks/case.js
- removed: dist/hooks/fixture.d.ts
- removed: dist/hooks/fixture.js
- removed: dist/hooks/harness.d.ts
- removed: dist/hooks/harness.js
- removed: dist/hooks/installed.d.ts
- removed: dist/hooks/installed.js
- removed: dist/hooks/intact.d.ts
- removed: dist/hooks/intact.js
- removed: dist/hooks/intent-rule.d.ts
- removed: dist/hooks/intent-rule.js
- removed: dist/hooks/package.d.ts
- removed: dist/hooks/package.js
- removed: dist/hooks/policy.d.ts
- removed: dist/hooks/policy.js
- removed: dist/hooks/refs.d.ts
- removed: dist/hooks/refs.js
- removed: dist/hooks/rules.d.ts
- removed: dist/hooks/rules.js
- removed: dist/hooks/scratch.d.ts
- removed: dist/hooks/scratch.js
- removed: dist/hooks/shell.d.ts
- removed: dist/hooks/shell.js
- removed: dist/index.d.ts
- removed: dist/index.js
- removed: dist/intent-rule.d.ts
- removed: dist/intent-rule.js
- removed: dist/intent/compare.d.ts
- removed: dist/intent/compare.js
- removed: dist/intent/draft-findings.d.ts
- removed: dist/intent/draft-findings.js
- removed: dist/intent/empty-items.d.ts
- removed: dist/intent/empty-items.js
- removed: dist/intent/fence.d.ts
- removed: dist/intent/fence.js
- removed: dist/intent/intent-file.d.ts
- removed: dist/intent/intent-file.js
- removed: dist/intent/parse.d.ts
- removed: dist/intent/parse.js
- removed: dist/intent/section-delta.d.ts
- removed: dist/intent/section-delta.js
- removed: dist/intent/sections.d.ts
- removed: dist/intent/sections.js
- removed: dist/intent/security-lists.d.ts
- removed: dist/intent/security-lists.js
- removed: dist/intent/serves.d.ts
- removed: dist/intent/serves.js
- removed: dist/intent/spec-file.d.ts
- removed: dist/intent/spec-file.js
- removed: dist/intent/types.d.ts
- removed: dist/intent/types.js
- removed: dist/issue-hints.d.ts
- removed: dist/issue-hints.js
- removed: dist/items/change.d.ts
- removed: dist/items/change.js
- removed: dist/items/decisions.d.ts
- removed: dist/items/decisions.js
- removed: dist/items/delta.d.ts
- removed: dist/items/delta.js
- removed: dist/items/entries.d.ts
- removed: dist/items/entries.js
- removed: dist/items/plan.d.ts
- removed: dist/items/plan.js
- removed: dist/ledger-check.d.ts
- removed: dist/ledger-check.js
- removed: dist/ledger.d.ts
- removed: dist/ledger.js
- removed: dist/library-deltas.d.ts
- removed: dist/library-deltas.js
- removed: dist/loop/progress.d.ts
- removed: dist/loop/progress.js
- removed: dist/loop/record.d.ts
- removed: dist/loop/record.js
- removed: dist/loop/state.d.ts
- removed: dist/loop/state.js
- removed: dist/nearest.d.ts
- removed: dist/nearest.js
- removed: dist/outline.d.ts
- removed: dist/outline.js
- removed: dist/owner-prompts.d.ts
- removed: dist/owner-prompts.js
- removed: dist/owner-step.d.ts
- removed: dist/owner-step.js
- removed: dist/owners.d.ts
- removed: dist/owners.js
- removed: dist/probes.d.ts
- removed: dist/probes.js
- removed: dist/process-rules.d.ts
- removed: dist/process-rules.js
- removed: dist/project.d.ts
- removed: dist/project.js
- removed: dist/prompt.d.ts
- removed: dist/prompt.js
- removed: dist/readme/render.d.ts
- removed: dist/readme/render.js
- removed: dist/review-approval/job.d.ts
- removed: dist/review-approval/job.js
- removed: dist/review-approval/reviews.d.ts
- removed: dist/review-approval/reviews.js
- removed: dist/risk-policy.d.ts
- removed: dist/risk-policy.js
- removed: dist/rules/display.d.ts
- removed: dist/rules/display.js
- removed: dist/rules/issues.d.ts
- removed: dist/rules/issues.js
- removed: dist/rules/scope.d.ts
- removed: dist/rules/scope.js
- removed: dist/rules/sets.d.ts
- removed: dist/rules/sets.js
- removed: dist/same-text.d.ts
- removed: dist/same-text.js
- removed: dist/since.d.ts
- removed: dist/since.js
- removed: dist/skills.d.ts
- removed: dist/skills.js
- removed: dist/status.d.ts
- removed: dist/status.js
- removed: dist/summary.d.ts
- removed: dist/summary.js
- removed: dist/temp.d.ts
- removed: dist/temp.js
- removed: dist/templates.d.ts
- removed: dist/templates.js
- removed: dist/verdict-evidence.d.ts
- removed: dist/verdict-evidence.js
- removed: dist/verdicts-waiting.d.ts
- removed: dist/verdicts-waiting.js
- removed: dist/verify/child.d.ts
- removed: dist/verify/child.js
- removed: dist/verify/cleanup.d.ts
- removed: dist/verify/cleanup.js
- removed: dist/verify/evidence.d.ts
- removed: dist/verify/evidence.js
- removed: dist/verify/junit.d.ts
- removed: dist/verify/junit.js
- removed: dist/verify/list.d.ts
- removed: dist/verify/list.js
- removed: dist/verify/record.d.ts
- removed: dist/verify/record.js
- removed: dist/verify/red.d.ts
- removed: dist/verify/red.js
- removed: dist/verify/replay-config.d.ts
- removed: dist/verify/replay-config.js
- removed: dist/verify/replay-owed.d.ts
- removed: dist/verify/replay-owed.js
- removed: dist/verify/replay.d.ts
- removed: dist/verify/replay.js
- removed: dist/verify/report.d.ts
- removed: dist/verify/report.js
- removed: dist/verify/results.d.ts
- removed: dist/verify/results.js
- removed: dist/verify/run.d.ts
- removed: dist/verify/run.js
- removed: dist/verify/selection.d.ts
- removed: dist/verify/selection.js
- removed: dist/verify/state.d.ts
- removed: dist/verify/state.js
- removed: dist/verify/tree.d.ts
- removed: dist/verify/tree.js
- removed: dist/verify/verify.d.ts
- removed: dist/verify/verify.js
- removed: dist/visible.d.ts
- removed: dist/visible.js
- removed: dist/wrap.d.ts
- removed: dist/wrap.js
- changed: ivk/changes/strict-base/change.yaml
