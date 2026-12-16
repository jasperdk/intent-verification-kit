# Fidelity: runner-and-scenario-gaps

Verified: run 2 at 2026-12-16T13:22:36.975Z, 100 of 100 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| guard-coverage | outcome | A pull request from a fork is judged | The installed workflow lets the guard judge a fork, The documentation says what is new | passed |  |  |  |
| guard-coverage | outcome | Dropping an approved change is a visible decision | Dropping an approved change is a finding the label covers, The documentation says what is new | passed |  |  |  |
| guard-coverage | outcome | No protected path has a double | A double of a protected path is a finding | passed |  |  |  |
| guard-coverage | outcome | The ledger line matches the archive | An archive's ledger line is worked out again | passed |  |  |  |
| guard-coverage | outcome | An archived loop record is complete | The loop record is compared when its change is archived | passed |  |  |  |
| guard-coverage | outcome | A package address hides no command | A package address is read as the CLI | passed |  |  |  |
| guard-coverage | outcome | A runner's wording hides no command | The runner's options and text are read | passed |  |  |  |
| guard-coverage | outcome | A renamed program is read by its place | The word after a renamed program is the command | passed |  |  |  |
| guard-coverage | outcome | A bare folder is an address | A bare dot is a path | passed |  |  |  |
| guard-coverage | outcome | The guard's git starts nothing else | No filter of the machine runs on the head | passed |  |  |  |
| guard-coverage | outcome | A runner's line is read to its end | The hook reads a runner's line to its end | passed | yes |  |  |
| guard-coverage | criterion | The installed workflow lets the guard judge a fork | The pull request of a fork is asked for, This repository has the same workflow, A commit from a fork breaks a rule, A project with the workflow from before | passed |  |  |  |
| guard-coverage | scenario | The pull request of a fork is asked for | `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed |  | regression | regression |
| guard-coverage | scenario | This repository has the same workflow | `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed |  | regression | regression |
| guard-coverage | scenario | A commit from a fork breaks a rule | `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed |  | regression | regression |
| guard-coverage | scenario | A project with the workflow from before | `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed |  | regression | regression |
| guard-coverage | criterion | The guard's job runs nothing from the pull request | The steps of the job, A pull request that brings its own programs | passed |  |  |  |
| guard-coverage | scenario | The steps of the job | `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed |  | regression | regression |
| guard-coverage | scenario | A pull request that brings its own programs | `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed |  | regression | regression |
| guard-coverage | criterion | Dropping an approved change is a finding the label covers | The whole change, and only its main file, An approval that is no longer current, Dropped under another name, Deletions that are free | passed |  |  |  |
| guard-coverage | scenario | The whole change, and only its main file | `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed |  | regression | regression |
| guard-coverage | scenario | An approval that is no longer current | `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed |  | regression | regression |
| guard-coverage | scenario | Dropped under another name | `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed |  | regression | regression |
| guard-coverage | scenario | Deletions that are free | `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed |  | regression | regression |
| guard-coverage | criterion | A double of a protected path is a finding | Doubles in each protected place, The same letters, stored another way, A zone that holds no file yet, Names that are no double | passed |  |  |  |
| guard-coverage | scenario | Doubles in each protected place | `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed |  | regression | regression |
| guard-coverage | scenario | The same letters, stored another way | `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed |  | regression | regression |
| guard-coverage | scenario | A zone that holds no file yet | `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed |  | regression | regression |
| guard-coverage | scenario | Names that are no double | `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed |  | regression | regression |
| guard-coverage | criterion | An archive's ledger line is worked out again | One fact altered at a time, Several archives in one pull request, What the guard cannot know, Archives as they are made | passed |  |  |  |
| guard-coverage | scenario | One fact altered at a time | `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed |  | regression | regression |
| guard-coverage | scenario | Several archives in one pull request | `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed |  | regression | regression |
| guard-coverage | scenario | What the guard cannot know | `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed |  | regression | regression |
| guard-coverage | scenario | Archives as they are made | `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed |  | regression | regression |
| guard-coverage | criterion | The loop record is compared when its change is archived | An event gone, altered, or the whole record, A record that only grew | passed |  |  |  |
| guard-coverage | scenario | An event gone, altered, or the whole record | `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed |  | regression | regression |
| guard-coverage | scenario | A record that only grew | `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed |  | regression | regression |
| guard-coverage | criterion | A package address is read as the CLI | Every kind of address, Addresses that are used for something else | passed |  |  |  |
| guard-coverage | scenario | Every kind of address | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed |  | regression | regression |
| guard-coverage | scenario | Addresses that are used for something else | `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed |  | regression | regression |
| guard-coverage | criterion | The runner's options and text are read | Options in every place, The command as text, Text that is no command | passed |  |  |  |
| guard-coverage | scenario | Options in every place | `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed |  | regression | regression |
| guard-coverage | scenario | The command as text | `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed |  | regression | regression |
| guard-coverage | scenario | Text that is no command | `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed |  | regression | regression |
| guard-coverage | criterion | The documentation says what is new | The pages | passed |  |  |  |
| guard-coverage | scenario | The pages | `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed |  | regression | regression |
| guard-coverage | criterion | The word after a renamed program is the command | A program under another name | passed |  |  |  |
| guard-coverage | scenario | A program under another name | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed |  | regression | regression |
| guard-coverage | criterion | A bare dot is a path | The current and the parent folder | passed |  |  |  |
| guard-coverage | scenario | The current and the parent folder | `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed |  | regression | regression |
| guard-coverage | criterion | No filter of the machine runs on the head | A filter in the user's configuration | passed |  |  |  |
| guard-coverage | scenario | A filter in the user's configuration | `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed |  | regression | regression |
| guard-coverage | criterion | The hook reads a runner's line to its end | A separator before the command, A program named like a runner's word, What was refused stays refused | passed | yes |  |  |
| guard-coverage | scenario | A separator before the command | `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed | yes | new | run 1 |
| guard-coverage | scenario | A program named like a runner's word | `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed | yes | new | run 1 |
| guard-coverage | scenario | What was refused stays refused | `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed | yes | baseline | baseline |
| guard-coverage | constraint | A stranger's code is read, never run | The guard's job runs nothing from the pull request | passed |  |  |  |
| guard-coverage | constraint | Honest work passes as before | An archive's ledger line is worked out again, `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed |  | regression | regression |
| guard-coverage | constraint | Nothing gets weaker | The documentation says what is new, `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed |  | regression | regression |
| guard-coverage | assumption | Holding an approval means having one on record |  |  |  |  |  |
| guard-coverage | assumption | Two names are the same when they fold to the same |  |  |  |  |  |
| guard-coverage | assumption | The double rule is tested on lists of names |  |  |  |  |  |
| guard-coverage | assumption | An unknown key in a ledger line is no finding |  |  |  |  |  |
| guard-coverage | assumption | A path counts as an address |  |  |  |  |  |
| guard-coverage | assumption | A real fork is tried after the repository is public |  |  |  |  |  |
| guard-coverage | assumption | The base is where the branch started |  |  |  |  |  |
| guard-coverage | assumption | The workflow keeps the trigger it has |  |  |  |  |  |
| lasting-decisions | outcome | An acceptance survives an unrelated archive | An acceptance is bound to what it was made on | passed |  |  |  |
| lasting-decisions | outcome | An acceptance ends when what it was made on changed | An acceptance ends when what it was made on changed | passed |  |  |  |
| lasting-decisions | outcome | An archive may close the gate of another change | The guard lets an archive close the gate of another change | passed |  |  |  |
| lasting-decisions | outcome | A moved intent is corrected before the owner is asked | The agent may correct a moved intent | passed |  |  |  |
| lasting-decisions | outcome | A repeated question shows what moved | A repeated question ends with what moved | passed |  |  |  |
| lasting-decisions | outcome | A branch that archived follows main without starting over | A branch that archived follows the default branch, A branch that cannot follow is told how to start over | passed |  |  |  |
| lasting-decisions | outcome | The documentation says how long a decision lasts | The documentation says how long a decision lasts | passed |  |  |  |
| lasting-decisions | outcome | An unchecked scenario is bound to its own words | An unchecked scenario is bound to its own words | passed | yes |  |  |
| lasting-decisions | criterion | An acceptance is bound to what it was made on | Another change adds an unrelated item, A capability the change only touches, A row that got a check, The five acceptances of docs-split | passed |  |  |  |
| lasting-decisions | scenario | Another change adds an unrelated item | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"` | passed |  | regression | regression |
| lasting-decisions | scenario | A capability the change only touches | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"` | passed |  | regression | regression |
| lasting-decisions | scenario | A row that got a check | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | The five acceptances of docs-split | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"` | passed |  | regression | regression |
| lasting-decisions | criterion | An acceptance ends when what it was made on changed | The change's own spec is edited, The change's own intent is edited and approved again, A named criterion moved, A named outcome moved, A constraint and its check have one name, An unchecked row the person was not shown, A change with complete files, Several things changed, Text that moves while the person is asked, A record that cannot be read | passed |  |  |  |
| lasting-decisions | scenario | The change's own spec is edited | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | The change's own intent is edited and approved again | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | A named criterion moved | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"` | passed |  | regression | regression |
| lasting-decisions | scenario | A named outcome moved | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | A constraint and its check have one name | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"` | passed |  | regression | regression |
| lasting-decisions | scenario | An unchecked row the person was not shown | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"` | passed |  | regression | regression |
| lasting-decisions | scenario | A change with complete files | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"` | passed |  | regression | regression |
| lasting-decisions | scenario | Several things changed | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"` | passed |  | regression | regression |
| lasting-decisions | scenario | Text that moves while the person is asked | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"` | passed |  | regression | regression |
| lasting-decisions | scenario | A record that cannot be read | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"` | passed |  | regression | regression |
| lasting-decisions | criterion | The guard lets an archive close the gate of another change | An archive closes a gate, With the owner's label, In GitHub Actions, A file of the other change differs, Canonical text the archive did not write, Two archives in one pull request, A change bound to a whole intent | passed |  |  |  |
| lasting-decisions | scenario | An archive closes a gate | `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"` | passed |  | regression | regression |
| lasting-decisions | scenario | With the owner's label | `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"` | passed |  | regression | regression |
| lasting-decisions | scenario | In GitHub Actions | `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"` | passed |  | regression | regression |
| lasting-decisions | scenario | A file of the other change differs | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|differs only in bytes that are not text\|the label does not turn an edited change"` | passed |  | regression | regression |
| lasting-decisions | scenario | Canonical text the archive did not write | `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write\|an intent that was altered before it was archived"` | passed |  | regression | regression |
| lasting-decisions | scenario | Two archives in one pull request | `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"` | passed |  | regression | regression |
| lasting-decisions | scenario | A change bound to a whole intent | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"` | passed |  | regression | regression |
| lasting-decisions | criterion | The agent may correct a moved intent | A moved item, The decision is still a person's, An edit made to open the door, A gate that is open or closed for another reason, An older approval, A complete intent, Files that cannot be read | passed |  |  |  |
| lasting-decisions | scenario | A moved item | `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"` | passed |  | regression | regression |
| lasting-decisions | scenario | The decision is still a person's | `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"` | passed |  | regression | regression |
| lasting-decisions | scenario | An edit made to open the door | `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"` | passed |  | regression | regression |
| lasting-decisions | scenario | A gate that is open or closed for another reason | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"` | passed |  | regression | regression |
| lasting-decisions | scenario | An older approval | `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"` | passed |  | regression | regression |
| lasting-decisions | scenario | A complete intent | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"` | passed |  | regression | regression |
| lasting-decisions | scenario | Files that cannot be read | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"` | passed |  | regression | regression |
| lasting-decisions | criterion | A repeated question ends with what moved | The first approval, Only the replaced text moved, The intent was corrected, A section, the risk or a capability changed, An edit that changes no item, Nothing differs, The earlier text is gone, Every waiting approval in one sitting, Text that moves again while the person is asked, An acceptance asked again, An acceptance after a fix, or one that recorded less | passed |  |  |  |
| lasting-decisions | scenario | The first approval | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"` | passed |  | regression | regression |
| lasting-decisions | scenario | Only the replaced text moved | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"` | passed |  | regression | regression |
| lasting-decisions | scenario | The intent was corrected | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"` | passed |  | regression | regression |
| lasting-decisions | scenario | A section, the risk or a capability changed | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"` | passed |  | regression | regression |
| lasting-decisions | scenario | An edit that changes no item | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"` | passed |  | regression | regression |
| lasting-decisions | scenario | Nothing differs | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"` | passed |  | regression | regression |
| lasting-decisions | scenario | The earlier text is gone | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"` | passed |  | regression | regression |
| lasting-decisions | scenario | Every waiting approval in one sitting | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"` | passed |  | regression | regression |
| lasting-decisions | scenario | Text that moves again while the person is asked | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"` | passed |  | regression | regression |
| lasting-decisions | scenario | An acceptance asked again | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"` | passed |  | regression | regression |
| lasting-decisions | scenario | An acceptance after a fix, or one that recorded less | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"` | passed |  | regression | regression |
| lasting-decisions | criterion | A branch that archived follows the default branch | During the merge, After the merge is committed, Another conflict style, Several archives and several merges, A verdict on the default branch, For a program, Nothing to put in order | passed |  |  |  |
| lasting-decisions | scenario | During the merge | `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed |  | regression | regression |
| lasting-decisions | scenario | After the merge is committed | `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"` | passed |  | regression | regression |
| lasting-decisions | scenario | Another conflict style | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"` | passed |  | regression | regression |
| lasting-decisions | scenario | Several archives and several merges | `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"` | passed |  | regression | regression |
| lasting-decisions | scenario | A verdict on the default branch | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"` | passed |  | regression | regression |
| lasting-decisions | scenario | For a program | `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"` | passed |  | regression | regression |
| lasting-decisions | scenario | Nothing to put in order | `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"` | passed |  | regression | regression |
| lasting-decisions | criterion | A branch that cannot follow is told how to start over | One capability on both sides, during the merge, One capability on both sides, after a merge that kept the branch's files, One capability on both sides, with both lines kept, A line of the default branch is gone or altered, The default branch moved again, What cannot be told apart | passed |  |  |  |
| lasting-decisions | scenario | One capability on both sides, during the merge | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed |  | regression | regression |
| lasting-decisions | scenario | One capability on both sides, after a merge that kept the branch's files | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"` | passed |  | regression | regression |
| lasting-decisions | scenario | One capability on both sides, with both lines kept | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"` | passed |  | regression | regression |
| lasting-decisions | scenario | A line of the default branch is gone or altered | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"` | passed |  | regression | regression |
| lasting-decisions | scenario | The default branch moved again | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"` | passed |  | regression | regression |
| lasting-decisions | scenario | What cannot be told apart | `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused\|a line of the default branch without content is refused"` | passed |  | regression | regression |
| lasting-decisions | criterion | The documentation says how long a decision lasts | The workflow page, The pages of the decisions, The pages of archive and guard, The agent's instructions | passed |  |  |  |
| lasting-decisions | scenario | The workflow page | `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"` | passed |  | regression | regression |
| lasting-decisions | scenario | The pages of the decisions | `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"` | passed |  | regression | regression |
| lasting-decisions | scenario | The pages of archive and guard | `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"` | passed |  | regression | regression |
| lasting-decisions | scenario | The agent's instructions | `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"` | passed |  | regression | regression |
| lasting-decisions | criterion | An unchecked scenario is bound to its own words | A sibling scenario is edited, A sibling scenario the change names is edited, The unchecked scenario or its criterion is edited, A sibling becomes unchecked, An acceptance recorded before the narrowing | passed | yes |  |  |
| lasting-decisions | scenario | A sibling scenario is edited | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario is edited"` | passed | yes | new | run 1 |
| lasting-decisions | scenario | A sibling scenario the change names is edited | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario the change names is edited"` | passed | yes | new | run 1 |
| lasting-decisions | scenario | The unchecked scenario or its criterion is edited | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "the unchecked scenario or its criterion is edited"` | passed | yes | baseline | baseline |
| lasting-decisions | scenario | A sibling becomes unchecked | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling becomes unchecked"` | passed | yes | baseline | baseline |
| lasting-decisions | scenario | An acceptance recorded before the narrowing | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "an acceptance recorded before the narrowing"` | passed | yes | baseline | baseline |
| lasting-decisions | constraint | A person approves every intent | The guard lets an archive close the gate of another change, The agent may correct a moved intent | passed |  |  |  |
| lasting-decisions | constraint | Nothing is decided unseen | An acceptance ends when what it was made on changed, A repeated question ends with what moved | passed |  |  |  |
| lasting-decisions | constraint | Only passing checks publish a change | An acceptance is bound to what it was made on, A branch that archived follows the default branch | passed |  |  |  |
| lasting-decisions | constraint | Records on the default branch only grow | A branch that archived follows the default branch, A branch that cannot follow is told how to start over | passed |  |  |  |
| lasting-decisions | constraint | Recorded decisions keep their state | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on\|a fix answer still closes the gate"`, `npx vitest run tests/close-in-one-pr/self.test.ts` | passed |  | regression | regression |
| lasting-decisions | constraint | Nothing new for a person to do | `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person\|no label is named that was not there"` | passed |  | regression | regression |
| lasting-decisions | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| lasting-decisions | constraint | Narrowing ends no acceptance | An unchecked scenario is bound to its own words | passed | yes |  |  |
| lasting-decisions | assumption | A named item that moved ends an acceptance even when the merged text is the same |  |  |  |  |  |
| lasting-decisions | assumption | A replaced section is no named item |  |  |  |  |  |
| lasting-decisions | assumption | The archived change is the one the base branch holds |  |  |  |  |  |
| lasting-decisions | assumption | A change sent back with revise-intent stays protected |  |  |  |  |  |
| lasting-decisions | assumption | A merge that dropped a line of the default branch is refused |  |  |  |  |  |
| lasting-decisions | assumption | The prompts are checked as the text their functions build |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- guard-coverage / scenario / What was refused stays refused: #410 and #414 made the hook refuse these lines before this change; the check keeps them refused beside the new readings
- lasting-decisions / scenario / The unchecked scenario or its criterion is edited: an edit of the unchecked row's own text, or a new unchecked row, ended the acceptance before this change; the check keeps it so under the narrower binding
- lasting-decisions / scenario / A sibling becomes unchecked: an edit of the unchecked row's own text, or a new unchecked row, ended the acceptance before this change; the check keeps it so under the narrower binding
- lasting-decisions / scenario / An acceptance recorded before the narrowing: every acceptance recorded before this change binds the whole criterion and is compared on it; the check keeps that comparison

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed | 0 | 1755 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed | 0 | 1758 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed | 0 | 1693 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed | 0 | 2944 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed | 0 | 2648 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed | 0 | 2515 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed | 0 | 2119 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed | 0 | 1906 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed | 0 | 1413 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed | 0 | 1235 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed | 0 | 1881 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed | 0 | 1041 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed | 0 | 882 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed | 0 | 1786 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed | 0 | 1022 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed | 0 | 917 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed | 0 | 1311 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed | 0 | 892 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed | 0 | 25228 ms | 117 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed | 0 | 6581 ms | 309 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"` | passed | 0 | 2289 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"` | passed | 0 | 1782 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"` | passed | 0 | 1849 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"` | passed | 0 | 2535 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"` | passed | 0 | 1802 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"` | passed | 0 | 2142 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"` | passed | 0 | 2460 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"` | passed | 0 | 1722 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"` | passed | 0 | 2093 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"` | passed | 0 | 2458 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"` | passed | 0 | 1804 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"` | passed | 0 | 1806 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"` | passed | 0 | 1806 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"` | passed | 0 | 1561 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"` | passed | 0 | 2992 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"` | passed | 0 | 2513 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"` | passed | 0 | 2465 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|differs only in bytes that are not text\|the label does not turn an edited change"` | passed | 0 | 9532 ms | 3 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write\|an intent that was altered before it was archived"` | passed | 0 | 5882 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"` | passed | 0 | 2300 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"` | passed | 0 | 1880 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"` | passed | 0 | 1476 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"` | passed | 0 | 1323 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"` | passed | 0 | 1833 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"` | passed | 0 | 1538 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"` | passed | 0 | 1721 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"` | passed | 0 | 1152 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"` | passed | 0 | 1057 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"` | passed | 0 | 978 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"` | passed | 0 | 1313 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"` | passed | 0 | 1570 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"` | passed | 0 | 1176 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"` | passed | 0 | 1340 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"` | passed | 0 | 1141 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"` | passed | 0 | 1036 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"` | passed | 0 | 1215 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"` | passed | 0 | 1078 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"` | passed | 0 | 1016 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"` | passed | 0 | 987 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | 0 | 2278 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"` | passed | 0 | 2921 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"` | passed | 0 | 2160 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"` | passed | 0 | 2568 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"` | passed | 0 | 2017 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"` | passed | 0 | 2863 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"` | passed | 0 | 1665 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed | 0 | 2110 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"` | passed | 0 | 2150 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"` | passed | 0 | 1544 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"` | passed | 0 | 1603 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"` | passed | 0 | 1941 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused\|a line of the default branch without content is refused"` | passed | 0 | 3742 ms | 2 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"` | passed | 0 | 610 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"` | passed | 0 | 609 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario is edited"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario the change names is edited"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "the unchecked scenario or its criterion is edited"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling becomes unchecked"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "an acceptance recorded before the narrowing"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on\|a fix answer still closes the gate"` | passed | 0 | 782 ms | 2 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person\|no label is named that was not there"` | passed | 0 | 623 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 815 ms | 1 |

## Dropped checks

None.

## Failures

None.
