# Fidelity: lasting-decisions

Verified: run 5 at 2026-12-10T19:02:59.653Z, 130 of 130 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| close-in-one-pr | outcome | The closing pull request holds the archive | The instructions say the closing pull request archives | passed |  |  |  |
| close-in-one-pr | outcome | An approval survives an unrelated archive | An approval of a delta binds only its named items | passed |  |  |  |
| close-in-one-pr | outcome | A named item is still bound | A moved named item closes the gate and is named | passed |  |  |  |
| close-in-one-pr | outcome | An unmerged archive can be taken back | An unmerged archive is taken back by one command | passed |  |  |  |
| close-in-one-pr | outcome | A merged archive is never taken back | A merged archive is refused | passed |  |  |  |
| close-in-one-pr | outcome | A branch that archived can follow main | A branch that archived follows main with the CLI alone | passed |  |  |  |
| close-in-one-pr | outcome | An intent holds only what can be checked before the merge | The intent instructions keep outcomes checkable before the merge | passed |  |  |  |
| close-in-one-pr | criterion | The instructions say the closing pull request archives | The loop contract, README and CLAUDE.md | passed |  |  |  |
| close-in-one-pr | scenario | The loop contract | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions loop says the closing pull request ends with its archive"` | passed |  | regression | regression |
| close-in-one-pr | scenario | README and CLAUDE.md | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "README and CLAUDE.md say the closing pull request"` | passed |  | regression | regression |
| close-in-one-pr | criterion | An approval of a delta binds only its named items | Another archive adds an unrelated constraint, Another archive made by the CLI, seen by the guard, A replaced section is no named item, An approval recorded before bindings existed, The approval records the binding | passed |  |  |  |
| close-in-one-pr | scenario | Another archive adds an unrelated constraint | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Another archive made by the CLI, seen by the guard | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A replaced section is no named item | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed |  | regression | regression |
| close-in-one-pr | scenario | An approval recorded before bindings existed | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The approval records the binding | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A moved named item closes the gate and is named | Altered, Removed, Added under the same name, matched case-insensitively, The guard reports it, An old approval closes on a named item too | passed | yes |  |  |
| close-in-one-pr | scenario | Altered | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Removed | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Added under the same name, matched case-insensitively | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The guard reports it | `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes\|an edit of a canonical file outside the archive"` | passed | yes | new | run 1, replayed |
| close-in-one-pr | scenario | An old approval closes on a named item too | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed |  | regression | regression |
| close-in-one-pr | criterion | An unmerged archive is taken back by one command | Committed on the branch, Not committed yet, The record archive keeps, Two archives, taken back in order, Nothing to take back, or wrong usage | passed |  |  |  |
| close-in-one-pr | scenario | Committed on the branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Not committed yet | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The record archive keeps | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Two archives, taken back in order | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Nothing to take back, or wrong usage | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A merged archive is refused | The archive is on the default branch, No default branch | passed |  |  |  |
| close-in-one-pr | scenario | The archive is on the default branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed |  | regression | regression |
| close-in-one-pr | scenario | No default branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A branch that archived follows main with the CLI alone | Main archived an unrelated change meanwhile | passed |  |  |  |
| close-in-one-pr | scenario | Main archived an unrelated change meanwhile | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The intent instructions keep outcomes checkable before the merge | Both instructions | passed |  |  |  |
| close-in-one-pr | scenario | Both instructions | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed |  | regression | regression |
| close-in-one-pr | constraint | No new step for a person | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| close-in-one-pr | constraint | Recorded approvals keep their state | `npx vitest run tests/close-in-one-pr/self.test.ts`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"`, `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| close-in-one-pr | constraint | Records on the default branch only grow | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The rules for the agent stay | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed |  | regression | regression |
| close-in-one-pr | constraint | A new capability is bound as today | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`, `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed |  | regression | regression |
| close-in-one-pr | assumption | A replaced section binds nothing |  |  |  |  |  |
| close-in-one-pr | assumption | The default branch is the local origin/HEAD, not fetched |  |  |  |  |  |
| close-in-one-pr | assumption | Only the last ledger line is taken back |  |  |  |  |  |
| close-in-one-pr | assumption | The verify run archive made stays with the change |  |  |  |  |  |
| close-in-one-pr | assumption | An old approval's base is found in git history |  |  |  |  |  |
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed |  |  |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed |  |  |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed |  |  |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed |  | regression | regression |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed |  | regression | regression |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed |  | regression | regression |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed |  |  |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed |  | regression | regression |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed |  |  |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed |  | regression | regression |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed |  | regression | regression |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed |  |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression | regression |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression | regression |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation says what binds | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed |  | regression | regression |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails still refuses the build, Nothing widens the build commands | passed |  |  |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed |  | regression | regression |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed |  | regression | regression |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed |  | regression | regression |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that loads and then fails still refuses the build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed |  | regression | regression |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed |  | regression | regression |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, Stopping | passed |  |  |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed |  | regression | regression |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed |  | regression | regression |
| guard-hardening | criterion | An archive and a moved item are the only exceptions | Every other closed gate is a finding, Every other approved file is protected | passed | yes |  |  |
| guard-hardening | scenario | Every other closed gate is a finding | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed | yes | new | run 1, replayed |
| guard-hardening | scenario | Every other approved file is protected | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed | yes | new | run 1, replayed |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through, An archive and a moved item are the only exceptions | passed | yes |  |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through | passed |  |  |  |
| lasting-decisions | outcome | An acceptance survives an unrelated archive | An acceptance is bound to what it was made on | passed | yes |  |  |
| lasting-decisions | outcome | An acceptance ends when what it was made on changed | An acceptance ends when what it was made on changed | passed | yes |  |  |
| lasting-decisions | outcome | An archive may close the gate of another change | The guard lets an archive close the gate of another change | passed | yes |  |  |
| lasting-decisions | outcome | A moved intent is corrected before the owner is asked | The agent may correct a moved intent | passed | yes |  |  |
| lasting-decisions | outcome | A repeated question shows what moved | A repeated question ends with what moved | passed | yes |  |  |
| lasting-decisions | outcome | A branch that archived follows main without starting over | A branch that archived follows the default branch, A branch that cannot follow is told how to start over | passed | yes |  |  |
| lasting-decisions | outcome | The documentation says how long a decision lasts | The documentation says how long a decision lasts | passed | yes |  |  |
| lasting-decisions | criterion | An acceptance is bound to what it was made on | Another change adds an unrelated item, A capability the change only touches, A row that got a check, The five acceptances of docs-split | passed | yes |  |  |
| lasting-decisions | scenario | Another change adds an unrelated item | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A capability the change only touches | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A row that got a check | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The five acceptances of docs-split | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"` | passed | yes | new | run 1, replayed |
| lasting-decisions | criterion | An acceptance ends when what it was made on changed | The change's own spec is edited, The change's own intent is edited and approved again, A named criterion moved, A named outcome moved, A constraint and its check have one name, An unchecked row the person was not shown, A change with complete files, Several things changed, Text that moves while the person is asked, A record that cannot be read | passed | yes |  |  |
| lasting-decisions | scenario | The change's own spec is edited | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The change's own intent is edited and approved again | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A named criterion moved | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A named outcome moved | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A constraint and its check have one name | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | An unchecked row the person was not shown | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A change with complete files | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Several things changed | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Text that moves while the person is asked | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A record that cannot be read | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"` | passed | yes | new | run 1, replayed |
| lasting-decisions | criterion | The guard lets an archive close the gate of another change | An archive closes a gate, With the owner's label, In GitHub Actions, A file of the other change differs, Canonical text the archive did not write, Two archives in one pull request, A change bound to a whole intent | passed | yes |  |  |
| lasting-decisions | scenario | An archive closes a gate | `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | With the owner's label | `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | In GitHub Actions | `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A file of the other change differs | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|differs only in bytes that are not text\|the label does not turn an edited change"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Canonical text the archive did not write | `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write\|an intent that was altered before it was archived"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Two archives in one pull request | `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A change bound to a whole intent | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"` | passed | yes | new | run 1, replayed |
| lasting-decisions | criterion | The agent may correct a moved intent | A moved item, The decision is still a person's, An edit made to open the door, A gate that is open or closed for another reason, An older approval, A complete intent, Files that cannot be read | passed | yes |  |  |
| lasting-decisions | scenario | A moved item | `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The decision is still a person's | `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | An edit made to open the door | `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A gate that is open or closed for another reason | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | An older approval | `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A complete intent | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Files that cannot be read | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"` | passed | yes | new | run 1, replayed |
| lasting-decisions | criterion | A repeated question ends with what moved | The first approval, Only the replaced text moved, The intent was corrected, A section, the risk or a capability changed, An edit that changes no item, Nothing differs, The earlier text is gone, Every waiting approval in one sitting, Text that moves again while the person is asked, An acceptance asked again, An acceptance after a fix, or one that recorded less | passed | yes |  |  |
| lasting-decisions | scenario | The first approval | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Only the replaced text moved | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The intent was corrected | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A section, the risk or a capability changed | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | An edit that changes no item | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Nothing differs | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The earlier text is gone | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Every waiting approval in one sitting | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Text that moves again while the person is asked | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | An acceptance asked again | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | An acceptance after a fix, or one that recorded less | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"` | passed | yes | new | run 1, replayed |
| lasting-decisions | criterion | A branch that archived follows the default branch | During the merge, After the merge is committed, Another conflict style, Several archives and several merges, A verdict on the default branch, For a program, Nothing to put in order | passed | yes |  |  |
| lasting-decisions | scenario | During the merge | `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | After the merge is committed | `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Another conflict style | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Several archives and several merges | `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A verdict on the default branch | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | For a program | `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | Nothing to put in order | `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"` | passed | yes | baseline | baseline |
| lasting-decisions | criterion | A branch that cannot follow is told how to start over | One capability on both sides, during the merge, One capability on both sides, after a merge that kept the branch's files, One capability on both sides, with both lines kept, A line of the default branch is gone or altered, The default branch moved again, What cannot be told apart | passed | yes |  |  |
| lasting-decisions | scenario | One capability on both sides, during the merge | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | One capability on both sides, after a merge that kept the branch's files | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | One capability on both sides, with both lines kept | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | A line of the default branch is gone or altered | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The default branch moved again | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | What cannot be told apart | `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused\|a line of the default branch without content is refused"` | passed | yes | new | run 1, replayed |
| lasting-decisions | criterion | The documentation says how long a decision lasts | The workflow page, The pages of the decisions, The pages of archive and guard, The agent's instructions | passed | yes |  |  |
| lasting-decisions | scenario | The workflow page | `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The pages of the decisions | `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The pages of archive and guard | `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"` | passed | yes | new | run 1, replayed |
| lasting-decisions | scenario | The agent's instructions | `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"` | passed | yes | new | run 1, replayed |
| lasting-decisions | constraint | A person approves every intent | The guard lets an archive close the gate of another change, The agent may correct a moved intent | passed | yes |  |  |
| lasting-decisions | constraint | Nothing is decided unseen | An acceptance ends when what it was made on changed, A repeated question ends with what moved | passed | yes |  |  |
| lasting-decisions | constraint | Only passing checks publish a change | An acceptance is bound to what it was made on, A branch that archived follows the default branch | passed | yes |  |  |
| lasting-decisions | constraint | Records on the default branch only grow | A branch that archived follows the default branch, A branch that cannot follow is told how to start over | passed | yes |  |  |
| lasting-decisions | constraint | Recorded decisions keep their state | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on\|a fix answer still closes the gate"`, `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | yes | baseline | baseline |
| lasting-decisions | constraint | Nothing new for a person to do | `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person\|no label is named that was not there"` | passed | yes | baseline | baseline |
| lasting-decisions | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | baseline | baseline |
| lasting-decisions | assumption | A named item that moved ends an acceptance even when the merged text is the same |  |  | yes |  |  |
| lasting-decisions | assumption | A replaced section is no named item |  |  | yes |  |  |
| lasting-decisions | assumption | The archived change is the one the base branch holds |  |  | yes |  |  |
| lasting-decisions | assumption | A change sent back with revise-intent stays protected |  |  | yes |  |  |
| lasting-decisions | assumption | A merge that dropped a line of the default branch is refused |  |  | yes |  |  |
| lasting-decisions | assumption | The prompts are checked as the text their functions build |  |  | yes |  |  |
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
| ledger-binding | criterion | Archive and verdict decide as before | A broken chain, A branch's own line is moved | passed | yes |  |  |
| ledger-binding | scenario | A broken chain | `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"`, `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed |  | regression | regression |
| ledger-binding | scenario | A branch's own line is moved | `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | yes | new | run 1, replayed |
| ledger-binding | constraint | Earlier lines stay readable | Earlier lines are read as before | passed |  |  |  |
| ledger-binding | constraint | Only the CLI writes the ledger | Archive and verdict decide as before | passed | yes |  |  |
| ledger-binding | constraint | Nobody is named | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | constraint | No signing and no new dependency | `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed |  | regression | regression |
| ledger-binding | constraint | Archive and verdict decide as before | Archive and verdict decide as before | passed |  |  |  |
| ledger-binding | assumption | The hash covers the line's text without its line ending |  |  |  |  |  |
| ledger-binding | assumption | Too few is fewer than five |  |  |  |  |  |
| ledger-binding | assumption | The latest line with content for a capability is the reference |  |  |  |  |  |
| ledger-binding | assumption | A line without prev after the chain started is a finding |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- lasting-decisions / scenario / Nothing to put in order: archiving an archived change did nothing before either; the check holds that where there is nothing to follow
- lasting-decisions / constraint / Recorded decisions keep their state: decisions recorded before this change are read as they were; the checks hold that they still are
- lasting-decisions / constraint / Nothing new for a person to do: the commands, options and the label are those there were; the check holds that none is added
- lasting-decisions / constraint / No new runtime dependency: the runtime dependencies were commander and yaml already

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions loop says the closing pull request ends with its archive"` | passed | 0 | 1642 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "README and CLAUDE.md say the closing pull request"` | passed | 0 | 580 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed | 0 | 761 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes\|an edit of a canonical file outside the archive"` | passed | 0 | 1505 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed | 0 | 762 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed | 0 | 1012 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed | 0 | 982 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed | 0 | 921 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed | 0 | 1053 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed | 0 | 1006 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed | 0 | 1022 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed | 0 | 920 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed | 0 | 1336 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed | 0 | 601 ms | 1 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"` | passed | 0 | 731 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 761 ms | 4 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed | 0 | 1590 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed | 0 | 862 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 910 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 968 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 985 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 786 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 1046 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 2621 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 780 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 602 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 592 ms | 5 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 1439 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 1390 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 954 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 954 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 906 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 761 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | 0 | 617 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed | 0 | 3390 ms | 3 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed | 0 | 1071 ms | 3 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 613 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"` | passed | 0 | 818 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"` | passed | 0 | 696 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"` | passed | 0 | 850 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"` | passed | 0 | 759 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"` | passed | 0 | 771 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"` | passed | 0 | 1003 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"` | passed | 0 | 1009 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"` | passed | 0 | 988 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|differs only in bytes that are not text\|the label does not turn an edited change"` | passed | 0 | 2593 ms | 3 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write\|an intent that was altered before it was archived"` | passed | 0 | 1830 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"` | passed | 0 | 1034 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"` | passed | 0 | 946 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"` | passed | 0 | 736 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"` | passed | 0 | 868 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"` | passed | 0 | 870 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"` | passed | 0 | 1021 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"` | passed | 0 | 854 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"` | passed | 0 | 763 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"` | passed | 0 | 829 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"` | passed | 0 | 739 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | 0 | 1554 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"` | passed | 0 | 2163 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"` | passed | 0 | 1573 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"` | passed | 0 | 1910 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"` | passed | 0 | 1478 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"` | passed | 0 | 2092 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"` | passed | 0 | 1438 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed | 0 | 1723 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"` | passed | 0 | 1714 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"` | passed | 0 | 1419 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"` | passed | 0 | 1457 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"` | passed | 0 | 1731 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused\|a line of the default branch without content is refused"` | passed | 0 | 3406 ms | 2 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"` | passed | 0 | 579 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"` | passed | 0 | 568 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"` | passed | 0 | 581 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"` | passed | 0 | 587 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on\|a fix answer still closes the gate"` | passed | 0 | 756 ms | 2 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person\|no label is named that was not there"` | passed | 0 | 589 ms | 2 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed | 0 | 644 ms | 2 |
| `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"` | passed | 0 | 1312 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed | 0 | 626 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed | 0 | 625 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed | 0 | 638 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed | 0 | 938 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"` | passed | 0 | 620 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts` | passed | 0 | 876 ms | 16 |
| `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | 0 | 618 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"` | passed | 0 | 622 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"` | passed | 0 | 712 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed | 0 | 2043 ms | 63 |
| `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed | 0 | 633 ms | 1 |

## Dropped checks

None.

## Failures

None.
