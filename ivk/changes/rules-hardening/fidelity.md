# Fidelity: rules-hardening

Verified: run 6 at 2026-12-15T08:43:07.535Z, 39 of 39 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| inherited-rules | outcome | A rule is stated once | A rule set is kept once, in its own place | passed |  |  |  |
| inherited-rules | outcome | A context can make a rule apply everywhere | A context's rule can apply everywhere | passed |  |  |  |
| inherited-rules | outcome | A change inherits the rules in scope | A change inherits the rules in scope | passed |  |  |  |
| inherited-rules | outcome | The owner sees inherited rules by name | The owner sees inherited rules by name | passed |  |  |  |
| inherited-rules | outcome | The agent is told the rules of its change | The agent is told the rules of its change | passed |  |  |  |
| inherited-rules | outcome | Inherited checks run with the change | Inherited checks run with the change | passed |  |  |  |
| inherited-rules | outcome | An unchecked rule is judged once | An unchecked rule is asked about once | passed |  |  |  |
| inherited-rules | outcome | The documentation describes rules | The documentation describes rules | passed |  |  |  |
| inherited-rules | outcome | A changed rule set is checked against what it will govern | A changed rule set is checked against the canonical intents | passed | yes |  |  |
| inherited-rules | outcome | A rule name is used once across rule sets in the change that adds it | A rule name is checked against every other rule set | passed | yes |  |  |
| inherited-rules | criterion | A rule set is kept once, in its own place | A change creates the project rule set, A change alters a context's rule set, A rule set holds constraints only, The rule-set names are reserved | passed |  |  |  |
| inherited-rules | scenario | A change creates the project rule set | `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive creates the project rule set"` | passed |  | regression | regression |
| inherited-rules | scenario | A change alters a context's rule set | `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive alters a context's rule set by a delta"` | passed |  | regression | regression |
| inherited-rules | scenario | A rule set holds constraints only | `npx vitest run tests/inherited-rules/sets.test.ts -t "a rule set with an outcome, a criterion or no constraint is reported"` | passed |  | regression | regression |
| inherited-rules | scenario | The rule-set names are reserved | `npx vitest run tests/inherited-rules/sets.test.ts -t "the rule-set names are reserved"` | passed |  | regression | regression |
| inherited-rules | criterion | A context's rule can apply everywhere | A context's rule stays in its context, A platform rule applies everywhere, The line in the project rule set | passed |  |  |  |
| inherited-rules | scenario | A context's rule stays in its context | `npx vitest run tests/inherited-rules/scope.test.ts -t "a context's rule is in scope for its own context only"` | passed |  | regression | regression |
| inherited-rules | scenario | A platform rule applies everywhere | `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule that applies to every context is in scope everywhere"` | passed |  | regression | regression |
| inherited-rules | scenario | The line in the project rule set | `npx vitest run tests/inherited-rules/scope.test.ts -t "the every-context line in the project rule set is a warning"` | passed |  | regression | regression |
| inherited-rules | criterion | A change inherits the rules in scope | The project rules reach every capability, Project rules without contexts, A placed capability inherits its new context's rules, A rule the change alters is read as altered, A constraint that differs from a rule, A repeat of a rule, A context's rule under a project rule's name | passed |  |  |  |
| inherited-rules | scenario | The project rules reach every capability | `npx vitest run tests/inherited-rules/scope.test.ts -t "project rules are in scope for every capability, each once"` | passed |  | regression | regression |
| inherited-rules | scenario | Project rules without contexts | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "project rules work without contexts"` | passed |  | regression | regression |
| inherited-rules | scenario | A placed capability inherits its new context's rules | `npx vitest run tests/inherited-rules/scope.test.ts -t "a placed capability inherits the rules of the context it is placed in"` | passed |  | regression | regression |
| inherited-rules | scenario | A rule the change alters is read as altered | `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule set the change alters is read as the change leaves it"` | passed |  | regression | regression |
| inherited-rules | scenario | A constraint that differs from a rule | `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint with a rule's name and other text is an error"` | passed |  | regression | regression |
| inherited-rules | scenario | A repeat of a rule | `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint that repeats a rule with the same text is no issue"` | passed |  | regression | regression |
| inherited-rules | scenario | A context's rule under a project rule's name | `npx vitest run tests/inherited-rules/validate.test.ts -t "a rule name in two rule sets is an error"` | passed |  | regression | regression |
| inherited-rules | criterion | The owner sees inherited rules by name | The names, not the text, The reading limit, Approving a rule shows its text | passed |  |  |  |
| inherited-rules | scenario | The names, not the text | `npx vitest run tests/inherited-rules/shown.test.ts -t "the approval summary names the inherited rules without their text"` | passed |  | regression | regression |
| inherited-rules | scenario | The reading limit | `npx vitest run tests/inherited-rules/shown.test.ts -t "inherited rules add no word to the reading limit"` | passed |  | regression | regression |
| inherited-rules | scenario | Approving a rule shows its text | `npx vitest run tests/inherited-rules/shown.test.ts -t "a change that adds a rule shows its full text"` | passed |  | regression | regression |
| inherited-rules | criterion | The agent is told the rules of its change | status names the rule sets, show prints the rules in full | passed |  |  |  |
| inherited-rules | scenario | status names the rule sets | `npx vitest run tests/inherited-rules/shown.test.ts -t "status names the rule sets in scope"` | passed |  | regression | regression |
| inherited-rules | scenario | show prints the rules in full | `npx vitest run tests/inherited-rules/shown.test.ts -t "show prints the rules in scope in full and no other"` | passed |  | regression | regression |
| inherited-rules | criterion | Inherited checks run with the change | The rows of the fidelity report, A failing rule, A check shared by a rule and a capability, verify without a change | passed |  |  |  |
| inherited-rules | scenario | The rows of the fidelity report | `npx vitest run tests/inherited-rules/verify.test.ts -t "fidelity has a row for each inherited rule with its rule set"` | passed |  | regression | regression |
| inherited-rules | scenario | A failing rule | `npx vitest run tests/inherited-rules/verify.test.ts -t "a failing inherited check fails verify and refuses the archive"` | passed |  | regression | regression |
| inherited-rules | scenario | A check shared by a rule and a capability | `npx vitest run tests/inherited-rules/verify.test.ts -t "a check shared with a rule runs once"` | passed |  | regression | regression |
| inherited-rules | scenario | verify without a change | `npx vitest run tests/inherited-rules/verify.test.ts -t "verify without a change runs every rule set once"` | passed |  | regression | regression |
| inherited-rules | criterion | An unchecked rule is asked about once | The change that adds the rule, A change that inherits it | passed |  |  |  |
| inherited-rules | scenario | The change that adds the rule | `npx vitest run tests/inherited-rules/judged.test.ts -t "an unchecked rule asks for an acceptance in the change that adds it"` | passed |  | regression | regression |
| inherited-rules | scenario | A change that inherits it | `npx vitest run tests/inherited-rules/judged.test.ts -t "an inherited unchecked rule is listed and asks nothing"` | passed |  | regression | regression |
| inherited-rules | criterion | The documentation describes rules | The pages | passed |  |  |  |
| inherited-rules | scenario | The pages | `npx vitest run tests/inherited-rules/docs.test.ts -t "the documentation describes rule sets, scope and what the commands show"` | passed |  | regression | regression |
| inherited-rules | criterion | A changed rule set is checked against the canonical intents | A new project rule that differs from a canonical constraint, A capability the change touches only by its spec, A context's rule reaches only its context, A rule that repeats a canonical constraint | passed | yes |  |  |
| inherited-rules | scenario | A new project rule that differs from a canonical constraint | `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that differs from an untouched canonical constraint is refused"` | passed | yes | new | run 1 |
| inherited-rules | scenario | A capability the change touches only by its spec | `npx vitest run tests/inherited-rules/reach.test.ts -t "a capability the change touches only by its spec is checked against the new rule"` | passed | yes | new | run 4 |
| inherited-rules | scenario | A context's rule reaches only its context | `npx vitest run tests/inherited-rules/reach.test.ts -t "an added context rule is checked against its own context's intents only"` | passed | yes | new | run 1 |
| inherited-rules | scenario | A rule that repeats a canonical constraint | `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that repeats an untouched canonical constraint is no issue"` | passed | yes | baseline | baseline |
| inherited-rules | criterion | A rule name is checked against every other rule set | A project rule under a context rule's name, Two context rules under one name, one applying everywhere | passed | yes |  |  |
| inherited-rules | scenario | A project rule under a context rule's name | `npx vitest run tests/inherited-rules/reach.test.ts -t "a new project rule under a context rule's name is refused"` | passed | yes | new | run 1 |
| inherited-rules | scenario | Two context rules under one name, one applying everywhere | `npx vitest run tests/inherited-rules/reach.test.ts -t "a new context rule under another context rule's name is refused"` | passed | yes | baseline | baseline |
| inherited-rules | constraint | A rule only adds | A change inherits the rules in scope, Inherited checks run with the change | passed |  |  |  |
| inherited-rules | constraint | Without rule sets nothing changes | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "a project without rule sets prints and writes the same"` | passed |  | regression | regression |
| inherited-rules | constraint | Decisions already made keep their state | `npx vitest run tests/inherited-rules/judged.test.ts -t "an added rule ends no decision and the archive runs its check"` | passed |  | regression | regression |
| inherited-rules | constraint | Nothing gets weaker | `npx vitest run tests/inherited-rules/protect.test.ts -t "the hook refuses an edit of a rule set"`, `npx vitest run tests/inherited-rules/protect.test.ts -t "the guard finds a rule set changed other than by an archive"`, `npx vitest run tests/inherited-rules/protect.test.ts -t "ledger check finds a rule set that differs from its ledger line"` | passed |  | regression | regression |
| inherited-rules | constraint | No new step for a person | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "no command, option or question is added"` | passed |  | regression | regression |
| inherited-rules | constraint | No new runtime dependency | `npx vitest run tests/inherited-rules/unchanged.test.ts -t "the runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| inherited-rules | assumption | A rule set is named like a capability |  |  |  |  |  |
| inherited-rules | assumption | How a rule says it applies everywhere |  |  |  |  |  |
| inherited-rules | assumption | A repeat with the same text is allowed |  |  |  |  |  |
| inherited-rules | assumption | Altering a rule set asks about its other unchecked rules |  |  |  |  |  |
| inherited-rules | assumption | Rules bind by the checked state, not by the change's hashes |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- inherited-rules / scenario / A rule that repeats a canonical constraint: before this change a new rule was compared with no canonical intent, so a repeat was valid; the check keeps it valid once it is
- inherited-rules / scenario / Two context rules under one name, one applying everywhere: a context's rule name is already checked against every other rule set; the check keeps it so for a rule that applies to every context

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive creates the project rule set"` | passed | 0 | 2004 ms | 1 |
| `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive alters a context's rule set by a delta"` | passed | 0 | 1560 ms | 1 |
| `npx vitest run tests/inherited-rules/sets.test.ts -t "a rule set with an outcome, a criterion or no constraint is reported"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/inherited-rules/sets.test.ts -t "the rule-set names are reserved"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a context's rule is in scope for its own context only"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule that applies to every context is in scope everywhere"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "the every-context line in the project rule set is a warning"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "project rules are in scope for every capability, each once"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "project rules work without contexts"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a placed capability inherits the rules of the context it is placed in"` | passed | 0 | 771 ms | 1 |
| `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule set the change alters is read as the change leaves it"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint with a rule's name and other text is an error"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint that repeats a rule with the same text is no issue"` | passed | 0 | 755 ms | 1 |
| `npx vitest run tests/inherited-rules/validate.test.ts -t "a rule name in two rule sets is an error"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "the approval summary names the inherited rules without their text"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "inherited rules add no word to the reading limit"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "a change that adds a rule shows its full text"` | passed | 0 | 737 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "status names the rule sets in scope"` | passed | 0 | 744 ms | 1 |
| `npx vitest run tests/inherited-rules/shown.test.ts -t "show prints the rules in scope in full and no other"` | passed | 0 | 812 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "fidelity has a row for each inherited rule with its rule set"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "a failing inherited check fails verify and refuses the archive"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "a check shared with a rule runs once"` | passed | 0 | 729 ms | 1 |
| `npx vitest run tests/inherited-rules/verify.test.ts -t "verify without a change runs every rule set once"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/inherited-rules/judged.test.ts -t "an unchecked rule asks for an acceptance in the change that adds it"` | passed | 0 | 801 ms | 1 |
| `npx vitest run tests/inherited-rules/judged.test.ts -t "an inherited unchecked rule is listed and asks nothing"` | passed | 0 | 1444 ms | 1 |
| `npx vitest run tests/inherited-rules/docs.test.ts -t "the documentation describes rule sets, scope and what the commands show"` | passed | 0 | 892 ms | 1 |
| `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that differs from an untouched canonical constraint is refused"` | passed | 0 | 1058 ms | 1 |
| `npx vitest run tests/inherited-rules/reach.test.ts -t "a capability the change touches only by its spec is checked against the new rule"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/inherited-rules/reach.test.ts -t "an added context rule is checked against its own context's intents only"` | passed | 0 | 923 ms | 1 |
| `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that repeats an untouched canonical constraint is no issue"` | passed | 0 | 895 ms | 1 |
| `npx vitest run tests/inherited-rules/reach.test.ts -t "a new project rule under a context rule's name is refused"` | passed | 0 | 1324 ms | 1 |
| `npx vitest run tests/inherited-rules/reach.test.ts -t "a new context rule under another context rule's name is refused"` | passed | 0 | 1193 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "a project without rule sets prints and writes the same"` | passed | 0 | 1535 ms | 1 |
| `npx vitest run tests/inherited-rules/judged.test.ts -t "an added rule ends no decision and the archive runs its check"` | passed | 0 | 831 ms | 1 |
| `npx vitest run tests/inherited-rules/protect.test.ts -t "the hook refuses an edit of a rule set"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/inherited-rules/protect.test.ts -t "the guard finds a rule set changed other than by an archive"` | passed | 0 | 932 ms | 1 |
| `npx vitest run tests/inherited-rules/protect.test.ts -t "ledger check finds a rule set that differs from its ledger line"` | passed | 0 | 921 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "no command, option or question is added"` | passed | 0 | 725 ms | 1 |
| `npx vitest run tests/inherited-rules/unchanged.test.ts -t "the runtime dependencies stay commander and yaml"` | passed | 0 | 710 ms | 1 |

## Dropped checks

None.

## Failures

None.
