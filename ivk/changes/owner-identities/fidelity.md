# Fidelity: owner-identities

Verified: run 5 at 2026-12-16T23:31:24.622Z, 60 of 60 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| owner-identities | outcome | A project names its owners | A project names its owners in its settings, The owners are documented | passed | yes |  |  |
| owner-identities | outcome | Only an owner's step is accepted | The label counts only from a named owner | passed | yes |  |  |
| owner-identities | outcome | The names come from the base branch | The names are the base branch's | passed | yes |  |  |
| owner-identities | outcome | Changing the names is an owner's step | Changing the names is an owner step's finding | passed | yes |  |  |
| owner-identities | outcome | Another's push ends the acceptance | Another's push ends the acceptance | passed | yes |  |  |
| owner-identities | criterion | A project names its owners in its settings | Reading the names, Broken values | passed | yes |  |  |
| owner-identities | scenario | Reading the names | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"` | passed | yes | new | run 1 |
| owner-identities | scenario | Broken values | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"` | passed | yes | new | run 1 |
| owner-identities | criterion | The label counts only from a named owner | The owner's own step, Another opened it or added the label, Logins without regard to case, Through the built binary | passed | yes |  |  |
| owner-identities | scenario | The owner's own step | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"` | passed | yes | new | run 1 |
| owner-identities | scenario | Another opened it or added the label | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"` | passed | yes | new | run 1 |
| owner-identities | scenario | Logins without regard to case | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"` | passed | yes | new | run 1 |
| owner-identities | scenario | Through the built binary | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | yes | new | run 1 |
| owner-identities | criterion | The names are the base branch's | A pull request names its own owner, The tip took a name out | passed | yes |  |  |
| owner-identities | scenario | A pull request names its own owner | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"` | passed | yes | new | run 1 |
| owner-identities | scenario | The tip took a name out | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"` | passed | yes | new | run 1 |
| owner-identities | criterion | Changing the names is an owner step's finding | Adding, changing and removing, Another order or case, The first names | passed | yes |  |  |
| owner-identities | scenario | Adding, changing and removing | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"` | passed | yes | new | run 1 |
| owner-identities | scenario | Another order or case | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"` | passed | yes | new | run 1 |
| owner-identities | scenario | The first names | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"` | passed | yes | new | run 1 |
| owner-identities | criterion | Another's push ends the acceptance | Pushes before and after the label | passed | yes |  |  |
| owner-identities | scenario | Pushes before and after the label | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"` | passed | yes | new | run 1 |
| owner-identities | criterion | Not knowing fails | What cannot be found out, A base whose settings do not read | passed | yes |  |  |
| owner-identities | scenario | What cannot be found out | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"` | passed | yes | new | run 1 |
| owner-identities | scenario | A base whose settings do not read | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"` | passed | yes | new | run 1 |
| owner-identities | criterion | Without names nothing changes | The label as today, The workflow as today | passed | yes |  |  |
| owner-identities | scenario | The label as today | `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"` | passed | yes | baseline | baseline |
| owner-identities | scenario | The workflow as today | `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"` | passed | yes | baseline | baseline |
| owner-identities | criterion | The guard workflow gains read access only | The workflow with owners, Either text is current | passed | yes |  |  |
| owner-identities | scenario | The workflow with owners | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"` | passed | yes | new | run 1 |
| owner-identities | scenario | Either text is current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"` | passed | yes | new | run 1 |
| owner-identities | criterion | The owners are documented | The pages | passed | yes |  |  |
| owner-identities | scenario | The pages | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"` | passed | yes | new | run 1 |
| owner-identities | constraint | Not knowing fails | Not knowing fails | passed | yes |  |  |
| owner-identities | constraint | Without the setting, nothing changes | Without names nothing changes | passed | yes |  |  |
| owner-identities | constraint | New access is read-only | The guard workflow gains read access only | passed | yes |  |  |
| owner-identities | assumption | The first names pass as the label does today |  |  | yes |  |  |
| owner-identities | assumption | An empty list names no one |  |  | yes |  |  |
| owner-identities | assumption | A label is judged whenever it is on |  |  | yes |  |  |
| owner-identities | assumption | The stricter names count |  |  | yes |  |  |
| owner-identities | assumption | A push at the label's second is after it |  |  | yes |  |  |
| owner-identities | assumption | A pull request from another repository cannot be judged |  |  | yes |  |  |
| owner-identities | assumption | Read access only where owners are named |  |  | yes |  |  |
| owner-identities | assumption | The canonical sentences on the label stay |  |  | yes |  |  |
| untrusted-pull-requests | outcome | Today's rules count | The rules of the base branch's tip apply, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | Nothing protected is out of sight | What the guard cannot read is a finding, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | Another target means another judgement | A new target branch is judged again, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | The prompt hides nothing | Prompts show what text hides | passed |  |  |  |
| untrusted-pull-requests | outcome | The guard's output is its own | Every line of the guard is the guard's, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | A notice says what the label covered | A notice names what the label covered | passed |  |  |  |
| untrusted-pull-requests | outcome | Weaker defaults are visible | Weaker defaults are findings the label covers, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | The hook sees through common disguises | The hook reads the common disguises | passed |  |  |  |
| untrusted-pull-requests | criterion | The rules of the base branch's tip apply | A branch from before the rules, A change the tip approved, A branch that is only behind, The tip is the less strict one | passed |  |  |  |
| untrusted-pull-requests | scenario | A branch from before the rules | `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A change the tip approved | `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A branch that is only behind | `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The tip is the less strict one | `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | What the guard cannot read is a finding | Links out, at every level, Two steps to another intent, The guard workflow as a link, Submodules, A package folder in a zone, Two paths that land on one, Two project folders, and no favourite, Links that stay | passed |  |  |  |
| untrusted-pull-requests | scenario | Links out, at every level | `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Two steps to another intent | `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The guard workflow as a link | `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Submodules | `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A package folder in a zone | `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Two paths that land on one | `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Two project folders, and no favourite | `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Links that stay | `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | A new target branch is judged again | The trigger, Judged against the new target, The update in two steps | passed |  |  |  |
| untrusted-pull-requests | scenario | The trigger | `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Judged against the new target | `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The update in two steps | `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Prompts show what text hides | Codes in an intent, Codes in what an acceptance and a verdict show, A comment in a new capability, Text in other scripts and plain text | passed |  |  |  |
| untrusted-pull-requests | scenario | Codes in an intent | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Codes in what an acceptance and a verdict show | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A comment in a new capability | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Text in other scripts and plain text | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Every line of the guard is the guard's | A command with line breaks, and a file name | passed |  |  |  |
| untrusted-pull-requests | scenario | A command with line breaks, and a file name | `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | A notice names what the label covered | A labelled pull request, then a push | passed |  |  |  |
| untrusted-pull-requests | scenario | A labelled pull request, then a push | `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Weaker defaults are findings the label covers | Lowered and switched off, Raised, or the same | passed |  |  |  |
| untrusted-pull-requests | scenario | Lowered and switched off | `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Raised, or the same | `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The hook reads the common disguises | Other capitals, Common programs and quoted text, The label and git's hooks folder, A second guard workflow, A path that only looks like the project's, What still passes, The page | passed |  |  |  |
| untrusted-pull-requests | scenario | Other capitals | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Common programs and quoted text | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The label and git's hooks folder | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A second guard workflow | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A path that only looks like the project's | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | What still passes | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The page | `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Honest history passes | Every merged pull request | passed |  |  |  |
| untrusted-pull-requests | scenario | Every merged pull request | `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The guard opens to forks only with these rules | Any workflow text the tool writes | passed |  |  |  |
| untrusted-pull-requests | scenario | Any workflow text the tool writes | `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The documentation says what binds and what to set | The pages | passed |  |  |  |
| untrusted-pull-requests | scenario | The pages | `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The guard's job gains read access to pull requests only | The rights of the guard's job | passed | yes |  |  |
| untrusted-pull-requests | scenario | The rights of the guard's job | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the guard's job gains no other right"` | passed | yes | new | run 1 |
| untrusted-pull-requests | constraint | Honest work passes as before | Honest history passes | passed |  |  |  |
| untrusted-pull-requests | constraint | Nothing gets weaker | The guard's job gains read access to pull requests only, `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts` | passed | yes | regression | regression |
| untrusted-pull-requests | constraint | Forks wait for this | The guard opens to forks only with these rules | passed |  |  |  |
| untrusted-pull-requests | constraint | The words stay the author's | Prompts show what text hides | passed |  |  |  |
| untrusted-pull-requests | assumption | One project, one guard workflow |  |  |  |  |  |
| untrusted-pull-requests | assumption | Stricter of the start and the tip |  |  |  |  |  |
| untrusted-pull-requests | assumption | Only links new on the pull request fail |  |  |  |  |  |
| untrusted-pull-requests | assumption | Committed, not installed |  |  |  |  |  |
| untrusted-pull-requests | assumption | Every edit of a pull request's details runs the guard |  |  |  |  |  |
| untrusted-pull-requests | assumption | Marks, not refusals |  |  |  |  |  |
| untrusted-pull-requests | assumption | Pushing with --dry-run skips nothing |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The guard asks GitHub with gh | project | added | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | red |
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- owner-identities / scenario / The label as today: without owners this is what the guard does today
- owner-identities / scenario / The workflow as today: without owners this is the workflow the tool writes today

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"` | passed | 0 | 1524 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"` | passed | 0 | 1911 ms | 6 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"` | passed | 0 | 2172 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"` | passed | 0 | 2583 ms | 2 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"` | passed | 0 | 2329 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 3878 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"` | passed | 0 | 2040 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"` | passed | 0 | 2082 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"` | passed | 0 | 1620 ms | 5 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"` | passed | 0 | 1477 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"` | passed | 0 | 1956 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"` | passed | 0 | 3493 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"` | passed | 0 | 5838 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"` | passed | 0 | 1892 ms | 1 |
| `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"` | passed | 0 | 2597 ms | 1 |
| `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"` | passed | 0 | 1742 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"` | passed | 0 | 1649 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"` | passed | 0 | 2378 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"` | passed | 0 | 1517 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"` | passed | 0 | 3692 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"` | passed | 0 | 3721 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"` | passed | 0 | 3920 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"` | passed | 0 | 2600 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"` | passed | 0 | 14488 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"` | passed | 0 | 2795 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"` | passed | 0 | 3067 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"` | passed | 0 | 6365 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"` | passed | 0 | 2920 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"` | passed | 0 | 2464 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"` | passed | 0 | 2362 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"` | passed | 0 | 3316 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"` | passed | 0 | 2141 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"` | passed | 0 | 3142 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"` | passed | 0 | 2511 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"` | passed | 0 | 1734 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"` | passed | 0 | 1945 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"` | passed | 0 | 1802 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"` | passed | 0 | 2037 ms | 1 |
| `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"` | passed | 0 | 3649 ms | 1 |
| `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"` | passed | 0 | 2555 ms | 1 |
| `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"` | passed | 0 | 2342 ms | 1 |
| `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"` | passed | 0 | 2068 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"` | passed | 0 | 1854 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"` | passed | 0 | 1528 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"` | passed | 0 | 1595 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"` | passed | 0 | 1356 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"` | passed | 0 | 1719 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"` | passed | 0 | 1566 ms | 1 |
| `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"` | passed | 0 | 1584 ms | 1 |
| `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"` | passed | 0 | 33316 ms | 1 |
| `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"` | passed | 0 | 892 ms | 1 |
| `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the guard's job gains no other right"` | passed | 0 | 824 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts` | passed | 0 | 5182 ms | 315 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1011 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1398 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 891 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1224 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 806 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 717 ms | 1 |

## Dropped checks

None.

## Failures

None.
