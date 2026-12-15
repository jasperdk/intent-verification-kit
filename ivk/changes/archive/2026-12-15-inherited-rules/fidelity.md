# Fidelity: inherited-rules

Verified: run 4 at 2026-12-15T02:22:29.255Z, 33 of 33 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| inherited-rules | outcome | A rule is stated once | A rule set is kept once, in its own place | passed | yes |  |  |
| inherited-rules | outcome | A context can make a rule apply everywhere | A context's rule can apply everywhere | passed | yes |  |  |
| inherited-rules | outcome | A change inherits the rules in scope | A change inherits the rules in scope | passed | yes |  |  |
| inherited-rules | outcome | The owner sees inherited rules by name | The owner sees inherited rules by name | passed | yes |  |  |
| inherited-rules | outcome | The agent is told the rules of its change | The agent is told the rules of its change | passed | yes |  |  |
| inherited-rules | outcome | Inherited checks run with the change | Inherited checks run with the change | passed | yes |  |  |
| inherited-rules | outcome | An unchecked rule is judged once | An unchecked rule is asked about once | passed | yes |  |  |
| inherited-rules | outcome | The documentation describes rules | The documentation describes rules | passed | yes |  |  |
| inherited-rules | criterion | A rule set is kept once, in its own place | A change creates the project rule set, A change alters a context's rule set, A rule set holds constraints only, The rule-set names are reserved | passed | yes |  |  |
| inherited-rules | scenario | A change creates the project rule set | `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive creates the project rule set"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A change alters a context's rule set | `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive alters a context's rule set by a delta"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A rule set holds constraints only | `npx vitest run tests/inherited-rules/sets.test.ts -t "a rule set with an outcome, a criterion or no constraint is reported"` | passed | yes | new | run 2 |
| inherited-rules | scenario | The rule-set names are reserved | `npx vitest run tests/inherited-rules/sets.test.ts -t "the rule-set names are reserved"` | passed | yes | new | run 2 |
| inherited-rules | criterion | A context's rule can apply everywhere | A context's rule stays in its context, A platform rule applies everywhere, The line in the project rule set | passed | yes |  |  |
| inherited-rules | scenario | A context's rule stays in its context | `npx vitest run tests/inherited-rules/scope.test.ts -t "a context's rule is in scope for its own context only"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A platform rule applies everywhere | `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule that applies to every context is in scope everywhere"` | passed | yes | new | run 2 |
| inherited-rules | scenario | The line in the project rule set | `npx vitest run tests/inherited-rules/scope.test.ts -t "the every-context line in the project rule set is a warning"` | passed | yes | new | run 2 |
| inherited-rules | criterion | A change inherits the rules in scope | The project rules reach every capability, Project rules without contexts, A placed capability inherits its new context's rules, A rule the change alters is read as altered, A constraint that differs from a rule, A repeat of a rule, A context's rule under a project rule's name | passed | yes |  |  |
| inherited-rules | scenario | The project rules reach every capability | `npx vitest run tests/inherited-rules/scope.test.ts -t "project rules are in scope for every capability, each once"` | passed | yes | new | run 2 |
| inherited-rules | scenario | Project rules without contexts | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "project rules work without contexts"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A placed capability inherits its new context's rules | `npx vitest run tests/inherited-rules/scope.test.ts -t "a placed capability inherits the rules of the context it is placed in"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A rule the change alters is read as altered | `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule set the change alters is read as the change leaves it"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A constraint that differs from a rule | `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint with a rule's name and other text is an error"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A repeat of a rule | `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint that repeats a rule with the same text is no issue"` | passed | yes | baseline | baseline |
| inherited-rules | scenario | A context's rule under a project rule's name | `npx vitest run tests/inherited-rules/validate.test.ts -t "a rule name in two rule sets is an error"` | passed | yes | new | run 2 |
| inherited-rules | criterion | The owner sees inherited rules by name | The names, not the text, The reading limit, Approving a rule shows its text | passed | yes |  |  |
| inherited-rules | scenario | The names, not the text | `npx vitest run tests/inherited-rules/shown.test.ts -t "the approval summary names the inherited rules without their text"` | passed | yes | new | run 2 |
| inherited-rules | scenario | The reading limit | `npx vitest run tests/inherited-rules/shown.test.ts -t "inherited rules add no word to the reading limit"` | passed | yes | baseline | baseline |
| inherited-rules | scenario | Approving a rule shows its text | `npx vitest run tests/inherited-rules/shown.test.ts -t "a change that adds a rule shows its full text"` | passed | yes | baseline | baseline |
| inherited-rules | criterion | The agent is told the rules of its change | status names the rule sets, show prints the rules in full | passed | yes |  |  |
| inherited-rules | scenario | status names the rule sets | `npx vitest run tests/inherited-rules/shown.test.ts -t "status names the rule sets in scope"` | passed | yes | new | run 2 |
| inherited-rules | scenario | show prints the rules in full | `npx vitest run tests/inherited-rules/shown.test.ts -t "show prints the rules in scope in full and no other"` | passed | yes | new | run 2 |
| inherited-rules | criterion | Inherited checks run with the change | The rows of the fidelity report, A failing rule, A check shared by a rule and a capability, verify without a change | passed | yes |  |  |
| inherited-rules | scenario | The rows of the fidelity report | `npx vitest run tests/inherited-rules/verify.test.ts -t "fidelity has a row for each inherited rule with its rule set"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A failing rule | `npx vitest run tests/inherited-rules/verify.test.ts -t "a failing inherited check fails verify and refuses the archive"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A check shared by a rule and a capability | `npx vitest run tests/inherited-rules/verify.test.ts -t "a check shared with a rule runs once"` | passed | yes | new | run 2 |
| inherited-rules | scenario | verify without a change | `npx vitest run tests/inherited-rules/verify.test.ts -t "verify without a change runs every rule set once"` | passed | yes | new | run 2 |
| inherited-rules | criterion | An unchecked rule is asked about once | The change that adds the rule, A change that inherits it | passed | yes |  |  |
| inherited-rules | scenario | The change that adds the rule | `npx vitest run tests/inherited-rules/judged.test.ts -t "an unchecked rule asks for an acceptance in the change that adds it"` | passed | yes | new | run 2 |
| inherited-rules | scenario | A change that inherits it | `npx vitest run tests/inherited-rules/judged.test.ts -t "an inherited unchecked rule is listed and asks nothing"` | passed | yes | new | run 2 |
| inherited-rules | criterion | The documentation describes rules | The pages | passed | yes |  |  |
| inherited-rules | scenario | The pages | `npx vitest run tests/inherited-rules/docs.test.ts -t "the documentation describes rule sets, scope and what the commands show"` | passed | yes | new | run 2 |
| inherited-rules | constraint | A rule only adds | A change inherits the rules in scope, Inherited checks run with the change | passed | yes |  |  |
| inherited-rules | constraint | Without rule sets nothing changes | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "a project without rule sets prints and writes the same"` | passed | yes | baseline | baseline |
| inherited-rules | constraint | Decisions already made keep their state | `npx vitest run tests/inherited-rules/judged.test.ts -t "an added rule ends no decision and the archive runs its check"` | passed | yes | new | run 2 |
| inherited-rules | constraint | Nothing gets weaker | `npx vitest run tests/inherited-rules/protect.test.ts -t "the hook refuses an edit of a rule set"`, `npx vitest run tests/inherited-rules/protect.test.ts -t "the guard finds a rule set changed other than by an archive"`, `npx vitest run tests/inherited-rules/protect.test.ts -t "ledger check finds a rule set that differs from its ledger line"` | passed | yes | new | run 2 |
| inherited-rules | constraint | No new step for a person | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "no command, option or question is added"` | passed | yes | baseline | baseline |
| inherited-rules | constraint | No new runtime dependency | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "the runtime dependencies stay commander and yaml"` | passed | yes | baseline | baseline |
| inherited-rules | assumption | A rule set is named like a capability |  |  | yes |  |  |
| inherited-rules | assumption | How a rule says it applies everywhere |  |  | yes |  |  |
| inherited-rules | assumption | A repeat with the same text is allowed |  |  | yes |  |  |
| inherited-rules | assumption | Altering a rule set asks about its other unchecked rules |  |  | yes |  |  |
| inherited-rules | assumption | Rules bind by the checked state, not by the change's hashes |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- inherited-rules / scenario / A repeat of a rule: before this change no constraint was compared with a rule, so a repeat was valid; the check keeps it valid once rules are read
- inherited-rules / scenario / The reading limit: before this change no rule was read, so none was counted; the check keeps the count once rules are
- inherited-rules / scenario / Approving a rule shows its text: the summary shows the constraints of a new intent in full today; the check keeps it so for a rule set, and keeps it out of the inherited list
- inherited-rules / constraint / Without rule sets nothing changes: before this change no command reads a rule set; the check keeps every output the same in a project without one
- inherited-rules / constraint / No new step for a person: the commands and options are those of today; the check keeps the list unchanged
- inherited-rules / constraint / No new runtime dependency: the runtime dependencies are `commander` and `yaml` before this change

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive creates the project rule set"` | passed | 0 | 755 ms | 1 |
| `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive alters a context's rule set by a delta"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/inherited-rules/sets.test.ts -t "a rule set with an outcome, a criterion or no constraint is reported"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/inherited-rules/sets.test.ts -t "the rule-set names are reserved"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a context's rule is in scope for its own context only"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule that applies to every context is in scope everywhere"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "the every-context line in the project rule set is a warning"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "project rules are in scope for every capability, each once"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "project rules work without contexts"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a placed capability inherits the rules of the context it is placed in"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule set the change alters is read as the change leaves it"` | passed | 0 | 757 ms | 1 |
| `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint with a rule's name and other text is an error"` | passed | 0 | 739 ms | 1 |
| `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint that repeats a rule with the same text is no issue"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/inherited-rules/validate.test.ts -t "a rule name in two rule sets is an error"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "the approval summary names the inherited rules without their text"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "inherited rules add no word to the reading limit"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "a change that adds a rule shows its full text"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "status names the rule sets in scope"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "show prints the rules in scope in full and no other"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "fidelity has a row for each inherited rule with its rule set"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "a failing inherited check fails verify and refuses the archive"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "a check shared with a rule runs once"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "verify without a change runs every rule set once"` | passed | 0 | 729 ms | 1 |
| `npx vitest run tests/inherited-rules/judged.test.ts -t "an unchecked rule asks for an acceptance in the change that adds it"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/inherited-rules/judged.test.ts -t "an inherited unchecked rule is listed and asks nothing"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/inherited-rules/docs.test.ts -t "the documentation describes rule sets, scope and what the commands show"` | passed | 0 | 593 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "a project without rule sets prints and writes the same"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/inherited-rules/judged.test.ts -t "an added rule ends no decision and the archive runs its check"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/inherited-rules/protect.test.ts -t "the hook refuses an edit of a rule set"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/inherited-rules/protect.test.ts -t "the guard finds a rule set changed other than by an archive"` | passed | 0 | 760 ms | 1 |
| `npx vitest run tests/inherited-rules/protect.test.ts -t "ledger check finds a rule set that differs from its ledger line"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "no command, option or question is added"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "the runtime dependencies stay commander and yaml"` | passed | 0 | 681 ms | 1 |

## Dropped checks

None.

## Failures

None.
