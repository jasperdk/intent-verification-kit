# Fidelity: gate-zone-raise

Verified: run 4 at 2026-12-22T02:52:03.892Z, 84 of 84 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| risk-policy | outcome | The required sections per class are a setting | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists | passed |  |  |  |
| risk-policy | outcome | A project can add its own section | A project section is read, required, written and shown like the others | passed |  |  |  |
| risk-policy | outcome | When an acceptance is asked is a setting per class | The policy is read per class with today's rules as defaults, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | outcome | The policy is checked | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | outcome | A weaker policy needs the owner | A weaker policy is a finding only the owner's label waives, Some steps never go to the policy | passed |  |  |  |
| risk-policy | outcome | The README documents the policy | The documentation describes the policy | passed |  |  |  |
| risk-policy | outcome | The person steps are listed | The person steps are documented | passed |  |  |  |
| risk-policy | outcome | The intent approval is a setting per class | The intent rule opens the gate per class, Some steps never go to the policy | passed | yes |  |  |
| risk-policy | outcome | Lights off is possible | A lights-off change needs nobody | passed |  |  |  |
| risk-policy | outcome | The record says a policy opened it | A policy-opened gate is recorded as such | passed |  |  |  |
| risk-policy | outcome | The setting counts from the default branch | Only the default branch's policy opens a gate | passed |  |  |  |
| risk-policy | outcome | Open changes follow a new setting | A new setting moves open changes | passed |  |  |  |
| risk-policy | outcome | What passed without a person stays visible | Policy-opened changes are shown | passed |  |  |  |
| risk-policy | outcome | Nobody to hand to, still blocked | The agent still blocks and marks its calls | passed |  |  |  |
| risk-policy | outcome | An intent without a person | The agent still blocks and marks its calls | passed |  |  |  |
| risk-policy | outcome | The policy can require an owner's request | The request key limits every opener but a person | passed |  |  |  |
| risk-policy | outcome | A request is an issue an owner marked | The guard counts a request by its kind, its label and its history | passed |  |  |  |
| risk-policy | outcome | One request, one change | A request serves one change | passed |  |  |  |
| risk-policy | outcome | A later edit of the request | An owner's later edit is a notice | passed |  |  |  |
| risk-policy | outcome | gate holds the form, the guard holds who | The guard counts a request by its kind, its label and its history | passed |  |  |  |
| risk-policy | outcome | The intent quotes its request | The instructions ask to quote the request | passed |  |  |  |
| risk-policy | outcome | The record names the request | The record names the request | passed |  |  |  |
| risk-policy | outcome | Dropping the request is a weaker policy | Dropping the request is a weaker policy | passed |  |  |  |
| risk-policy | outcome | The documentation says what a request proves | The documentation describes the request key | passed |  |  |  |
| risk-policy | criterion | The policy is read per class with today's rules as defaults | No map, A partial map, Names | passed |  |  |  |
| risk-policy | scenario | No map | `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed |  | regression | regression |
| risk-policy | scenario | A partial map | `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"`, `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed |  | regression | regression |
| risk-policy | scenario | Names | `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed |  | regression | regression |
| risk-policy | criterion | validate requires the sections the policy lists | Without a map the issues are today's, A listed section, A shorter list and the outcome rule | passed |  |  |  |
| risk-policy | scenario | Without a map the issues are today's | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed |  | regression | regression |
| risk-policy | scenario | A listed section | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed |  | regression | regression |
| risk-policy | scenario | A shorter list and the outcome rule | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed |  | regression | regression |
| risk-policy | criterion | A project section is read, required, written and shown like the others | Read and required, A delta, new, show and approve | passed |  |  |  |
| risk-policy | scenario | Read and required | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed |  | regression | regression |
| risk-policy | scenario | A delta | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed |  | regression | regression |
| risk-policy | scenario | new | `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"`, `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed |  | regression | regression |
| risk-policy | scenario | show and approve | `npx vitest run tests/project-sections.test.ts -t "show: a project section"`, `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed |  | regression | regression |
| risk-policy | criterion | The acceptance rule decides when a person is asked | always, never, when-unchecked at another class, No map, What approve says | passed |  |  |  |
| risk-policy | scenario | always | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed |  | regression | regression |
| risk-policy | scenario | never | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed |  | regression | regression |
| risk-policy | scenario | when-unchecked at another class | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed |  | regression | regression |
| risk-policy | scenario | No map | `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed |  | regression | regression |
| risk-policy | scenario | What approve says | `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed |  | regression | regression |
| risk-policy | criterion | validate reports a policy it cannot use | Each bad value with its line, Through validate | passed |  |  |  |
| risk-policy | scenario | Each bad value with its line | `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"`, `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed |  | regression | regression |
| risk-policy | scenario | Through validate | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed |  | regression | regression |
| risk-policy | criterion | A weaker policy is a finding only the owner's label waives | Weaker, Not weaker, The owner's label | passed |  |  |  |
| risk-policy | scenario | Weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"`, `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"`, `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed |  | regression | regression |
| risk-policy | scenario | Not weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed |  | regression | regression |
| risk-policy | scenario | The owner's label | `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed |  | regression | regression |
| risk-policy | criterion | Approved and canonical intents stay valid under a stricter policy | Settled intents | passed |  |  |  |
| risk-policy | scenario | Settled intents | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed |  | regression | regression |
| risk-policy | criterion | The documentation describes the policy | The pages | passed |  |  |  |
| risk-policy | scenario | The pages | `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed |  | regression | regression |
| risk-policy | criterion | The person steps are documented | The documentation lists the steps | passed |  |  |  |
| risk-policy | scenario | The documentation lists the steps | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"` | passed |  | regression | regression |
| risk-policy | criterion | The intent rule opens the gate per class | Policy at standard, person at high, No intent rule, An unknown value | passed |  |  |  |
| risk-policy | scenario | Policy at standard, person at high | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed |  | regression | regression |
| risk-policy | scenario | No intent rule | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed |  | regression | regression |
| risk-policy | scenario | An unknown value | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"` | passed |  | regression | regression |
| risk-policy | criterion | A lights-off change needs nobody | From new to archive at every class, A failing check still refuses | passed |  |  |  |
| risk-policy | scenario | From new to archive at every class | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"` | passed |  | regression | regression |
| risk-policy | scenario | A failing check still refuses | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"` | passed |  | regression | regression |
| risk-policy | criterion | A policy-opened gate is recorded as such | The records, A step recorded twice | passed |  |  |  |
| risk-policy | scenario | The records | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed |  | regression | regression |
| risk-policy | scenario | A step recorded twice | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a step has one policy record"` | passed |  | regression | regression |
| risk-policy | criterion | Only the default branch's policy opens a gate | A pull request hands its own step over, A branch's default risk, A change that declares no risk, A capability without a stored risk, A zone and a change the policy opened, The limit is documented, A branch's own acceptance rule | passed | yes |  |  |
| risk-policy | scenario | A pull request hands its own step over | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  | regression | regression |
| risk-policy | scenario | A branch's default risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | A change that declares no risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | A capability without a stored risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | A zone and a change the policy opened | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"` | passed |  | regression | regression |
| risk-policy | scenario | The limit is documented | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"` | passed |  | regression | regression |
| risk-policy | scenario | A branch's own acceptance rule | `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: the acceptance rule comes from the default branch"` | passed | yes | baseline | baseline |
| risk-policy | criterion | A new setting moves open changes | Stronger, then weaker, The owner's pull request moves the setting, A raise to a looser class | passed |  |  |  |
| risk-policy | scenario | Stronger, then weaker | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed |  | regression | regression |
| risk-policy | scenario | The owner's pull request moves the setting | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"` | passed |  | regression | regression |
| risk-policy | scenario | A raise to a looser class | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"` | passed |  | regression | regression |
| risk-policy | criterion | Policy-opened changes are shown | Status and ledger | passed |  |  |  |
| risk-policy | scenario | Status and ledger | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed |  | regression | regression |
| risk-policy | criterion | The agent still blocks and marks its calls | Blocked in a lights-off project, The instructions | passed |  |  |  |
| risk-policy | scenario | Blocked in a lights-off project | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed |  | regression | regression |
| risk-policy | scenario | The instructions | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed |  | regression | regression |
| risk-policy | criterion | Some steps never go to the policy | A change that lowers a risk, A lower declared class, A zone raise is the guard's, No zones, no zone line, The hook | passed | yes |  |  |
| risk-policy | scenario | A change that lowers a risk | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed |  | regression | regression |
| risk-policy | scenario | A lower declared class | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed | yes | baseline | baseline |
| risk-policy | scenario | A zone raise is the guard's | `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: a zone raise is the guard's"` | passed | yes | new | run 1 |
| risk-policy | scenario | No zones, no zone line | `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: no zone line for a high change or without zones"` | passed | yes | baseline | baseline |
| risk-policy | scenario | The hook | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"` | passed |  | regression | regression |
| risk-policy | criterion | The request key limits every opener but a person | A change with a request, A change without a request, A step that stays a person's, A request key that cannot work | passed |  |  |  |
| risk-policy | scenario | A change with a request | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"` | passed |  | regression | regression |
| risk-policy | scenario | A change without a request | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"` | passed |  | regression | regression |
| risk-policy | scenario | A step that stays a person's | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a person's step still waits with a request"` | passed |  | regression | regression |
| risk-policy | scenario | A request key that cannot work | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request key that cannot work"` | passed |  | regression | regression |
| risk-policy | criterion | The guard counts a request by its kind, its label and its history | An issue an owner marked, An item that is not an issue of the base repository, A request that does not count, A title that does not name the change, A label that is not the owner's latest, Closed as not planned, then reopened, A swapped request and a pull request beside the change | passed |  |  |  |
| risk-policy | scenario | An issue an owner marked | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an issue an owner marked counts"` | passed |  | regression | regression |
| risk-policy | scenario | An item that is not an issue of the base repository | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an item that is no issue of the base repository is no request"` | passed |  | regression | regression |
| risk-policy | scenario | A request that does not count | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"` | passed |  | regression | regression |
| risk-policy | scenario | A title that does not name the change | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only a title that starts with the id names the change"` | passed |  | regression | regression |
| risk-policy | scenario | A label that is not the owner's latest | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only the owner's latest labelling under that name counts"` | passed |  | regression | regression |
| risk-policy | scenario | Closed as not planned, then reopened | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a reopened request counts by its current state"` | passed |  | regression | regression |
| risk-policy | scenario | A swapped request and a pull request beside the change | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the guard judges the head's request on the change's pull requests only"` | passed |  | regression | regression |
| risk-policy | criterion | A request serves one change | A request named twice, A new change under an archived change's id | passed |  |  |  |
| risk-policy | scenario | A request named twice | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"` | passed |  | regression | regression |
| risk-policy | scenario | A new change under an archived change's id | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an archived change of the same id holds its request"` | passed |  | regression | regression |
| risk-policy | criterion | An owner's later edit is a notice | The owner edits the request | passed |  |  |  |
| risk-policy | scenario | The owner edits the request | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"` | passed |  | regression | regression |
| risk-policy | criterion | The instructions ask to quote the request | The intent instructions | passed |  |  |  |
| risk-policy | scenario | The intent instructions | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the instructions ask to quote the request"` | passed |  | regression | regression |
| risk-policy | criterion | The record names the request | From gate to ledger | passed |  |  |  |
| risk-policy | scenario | From gate to ledger | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"` | passed |  | regression | regression |
| risk-policy | criterion | Dropping the request is a weaker policy | Adding and dropping, The hook refuses dropping it | passed |  |  |  |
| risk-policy | scenario | Adding and dropping | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: dropping the request is a weaker policy"` | passed |  | regression | regression |
| risk-policy | scenario | The hook refuses dropping it | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the hook refuses dropping the request"` | passed |  | regression | regression |
| risk-policy | criterion | The documentation describes the request key | The pages | passed |  |  |  |
| risk-policy | scenario | The pages | `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request key is documented"` | passed |  | regression | regression |
| risk-policy | constraint | A project without a risk map behaves as before | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | The three classes stay | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | constraint | Existing records stay valid | Approved and canonical intents stay valid under a stricter policy | passed |  |  |  |
| risk-policy | constraint | No new step for a person unless the project asks for one | The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | Never an agent-settable bypass | A weaker policy is a finding only the owner's label waives | passed |  |  |  |
| risk-policy | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| risk-policy | constraint | Checks never switch off | A lights-off change needs nobody | passed |  |  |  |
| risk-policy | constraint | Some steps are always a person's | Some steps never go to the policy | passed |  |  |  |
| risk-policy | constraint | The default is today | The intent rule opens the gate per class, Only the default branch's policy opens a gate | passed | yes |  |  |
| risk-policy | constraint | A policy is never a person | A policy-opened gate is recorded as such | passed |  |  |  |
| risk-policy | constraint | Without the request key, nothing changes | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"` | passed |  | regression | regression |
| risk-policy | constraint | A person needs no request | The request key limits every opener but a person | passed |  |  |  |
| risk-policy | constraint | Off here until agents have their own identity | `npx vitest run tests/self.test.ts -t "risk-policy-origin: this repository requires no request and opens no gate by policy"` | passed |  | regression | regression |
| risk-policy | assumption | The README's part is in docs/ |  |  |  |  |  |
| risk-policy | assumption | An unusable value is weaker if it lowers the bar |  |  |  |  |  |
| risk-policy | assumption | The ledger records an acceptance where the rule may ask for one |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: risk-policy#R17 "Some steps never go to the policy"
- Supersedes criterion: risk-policy#R13 "Only the default branch's policy opens a gate" by "Only the default branch's policy opens a gate" (it serves other items)

## Baselines

- risk-policy / scenario / A branch's own acceptance rule: gates have read the acceptance rule from the default branch since configurable-gates; this change only says so in the intent
- risk-policy / scenario / A lower declared class: the stored-capability case has passed since configurable-gates; this change only takes the zone case out of this scenario
- risk-policy / scenario / No zones, no zone line: `gate` says nothing about zones today; this scenario keeps the new line to the cases it is for

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | 0 | 793 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | 0 | 961 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | 0 | 881 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | 0 | 946 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"` | passed | 0 | 808 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | 0 | 766 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "show: a project section"` | passed | 0 | 837 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | 0 | 808 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | 0 | 1668 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | 0 | 1295 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | 0 | 1144 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | 0 | 1080 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | 0 | 810 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | 0 | 695 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"` | passed | 0 | 849 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"` | passed | 0 | 888 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | 0 | 980 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | 0 | 935 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | 0 | 865 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | 0 | 1053 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"` | passed | 0 | 919 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | 0 | 1236 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed | 0 | 1792 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"` | passed | 0 | 978 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"` | passed | 0 | 2397 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"` | passed | 0 | 1462 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed | 0 | 1306 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a step has one policy record"` | passed | 0 | 1050 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1420 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"` | passed | 0 | 1838 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"` | passed | 0 | 2430 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"` | passed | 0 | 1927 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"` | passed | 0 | 1157 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"` | passed | 0 | 883 ms | 1 |
| `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: the acceptance rule comes from the default branch"` | passed | 0 | 1307 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed | 0 | 2523 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"` | passed | 0 | 1097 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"` | passed | 0 | 1014 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed | 0 | 1707 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed | 0 | 1160 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed | 0 | 867 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed | 0 | 925 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed | 0 | 942 ms | 1 |
| `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: a zone raise is the guard's"` | passed | 0 | 1117 ms | 1 |
| `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: no zone line for a high change or without zones"` | passed | 0 | 1242 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"` | passed | 0 | 890 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"` | passed | 0 | 1045 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"` | passed | 0 | 1143 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a person's step still waits with a request"` | passed | 0 | 882 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request key that cannot work"` | passed | 0 | 819 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an issue an owner marked counts"` | passed | 0 | 806 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an item that is no issue of the base repository is no request"` | passed | 0 | 835 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"` | passed | 0 | 1405 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only a title that starts with the id names the change"` | passed | 0 | 875 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only the owner's latest labelling under that name counts"` | passed | 0 | 844 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a reopened request counts by its current state"` | passed | 0 | 856 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the guard judges the head's request on the change's pull requests only"` | passed | 0 | 950 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"` | passed | 0 | 1234 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an archived change of the same id holds its request"` | passed | 0 | 1556 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"` | passed | 0 | 947 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the instructions ask to quote the request"` | passed | 0 | 874 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"` | passed | 0 | 1758 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: dropping the request is a weaker policy"` | passed | 0 | 1781 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the hook refuses dropping the request"` | passed | 0 | 1032 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request key is documented"` | passed | 0 | 1022 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"` | passed | 0 | 1109 ms | 1 |
| `npx vitest run tests/self.test.ts -t "risk-policy-origin: this repository requires no request and opens no gate by policy"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1129 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1677 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 3139 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 953 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1267 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 864 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2194 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 756 ms | 1 |

## Dropped checks

None.

## Failures

None.
