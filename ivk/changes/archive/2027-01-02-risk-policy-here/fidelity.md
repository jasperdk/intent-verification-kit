# Fidelity: risk-policy-here

Verified: run 2 at 2027-01-02T09:15:09.384Z, 97 of 97 checks passed
Removed: 1 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| risk-policy | outcome | The required sections per class are a setting | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists | passed |  |  |  |
| risk-policy | outcome | A project can add its own section | A project section is read, required, written and shown like the others | passed |  |  |  |
| risk-policy | outcome | When an acceptance is asked is a setting per class | The policy is read per class with today's rules as defaults, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | outcome | The policy is checked | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | outcome | A weaker policy needs the owner | A weaker policy is a finding only the owner's label waives, Some steps never go to the policy | passed |  |  |  |
| risk-policy | outcome | The README documents the policy | The documentation describes the policy | passed |  |  |  |
| risk-policy | outcome | The person steps are listed | The person steps are documented | passed |  |  |  |
| risk-policy | outcome | The intent approval is a setting per class | The intent rule opens the gate per class, Some steps never go to the policy | passed |  |  |  |
| risk-policy | outcome | Lights off is possible | A lights-off change needs nobody | passed |  |  |  |
| risk-policy | outcome | The record says a policy opened it | A policy-opened gate is recorded as such | passed |  |  |  |
| risk-policy | outcome | The setting counts from the default branch | Only the default branch's policy opens a gate, A new change takes the class of the default branch | passed |  |  |  |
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
| risk-policy | outcome | The check follows this repository's setting | This repository's own policy is checked and documented | passed | yes |  |  |
| risk-policy | outcome | The setting and its check reach the default branch together | This repository's own policy is checked and documented | passed | yes |  |  |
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
| risk-policy | criterion | Only the default branch's policy opens a gate | A pull request hands its own step over, A branch's default risk, A change that declares no risk, A capability without a stored risk, A zone and a change the policy opened, The limit is documented, A branch's own acceptance rule | passed |  |  |  |
| risk-policy | scenario | A pull request hands its own step over | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  | regression | regression |
| risk-policy | scenario | A branch's default risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | A change that declares no risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | A capability without a stored risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | A zone and a change the policy opened | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"` | passed |  | regression | regression |
| risk-policy | scenario | The limit is documented | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"` | passed |  | regression | regression |
| risk-policy | scenario | A branch's own acceptance rule | `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: the acceptance rule comes from the default branch"` | passed |  | regression | regression |
| risk-policy | criterion | A new setting moves open changes | Stronger, then weaker, The owner's pull request moves the setting, A raise to a looser class | passed |  |  |  |
| risk-policy | scenario | Stronger, then weaker | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed |  | regression | regression |
| risk-policy | scenario | The owner's pull request moves the setting | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"` | passed |  | regression | regression |
| risk-policy | scenario | A raise to a looser class | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"` | passed |  | regression | regression |
| risk-policy | criterion | Policy-opened changes are shown | Status and ledger | passed |  |  |  |
| risk-policy | scenario | Status and ledger | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed |  | regression | regression |
| risk-policy | criterion | The agent still blocks and marks its calls | Blocked in a lights-off project, The instructions | passed |  |  |  |
| risk-policy | scenario | Blocked in a lights-off project | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed |  | regression | regression |
| risk-policy | scenario | The instructions | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed |  | regression | regression |
| risk-policy | criterion | Some steps never go to the policy | A change that lowers a risk, A lower declared class, A zone raise is the guard's, No zones, no zone line, The hook | passed |  |  |  |
| risk-policy | scenario | A change that lowers a risk | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed |  | regression | regression |
| risk-policy | scenario | A lower declared class | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed |  | regression | regression |
| risk-policy | scenario | A zone raise is the guard's | `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: a zone raise is the guard's"` | passed |  | regression | regression |
| risk-policy | scenario | No zones, no zone line | `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: no zone line for a high change or without zones"` | passed |  | regression | regression |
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
| risk-policy | criterion | A new change takes the class of the default branch | A checkout with another default, The owner still sees the class, A class given by hand, No default branch, A copy of the default branch that is behind, A default branch that names no class, A class on the default branch that cannot be read, The page of the command | passed |  |  |  |
| risk-policy | scenario | A checkout with another default | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: new writes the class of the default branch"` | passed |  | regression | regression |
| risk-policy | scenario | The owner still sees the class | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the class is still written into change.yaml"` | passed |  | regression | regression |
| risk-policy | scenario | A class given by hand | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: --risk is written as typed"` | passed |  | regression | regression |
| risk-policy | scenario | No default branch | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: without a default branch the checkout decides"` | passed |  | regression | regression |
| risk-policy | scenario | A copy of the default branch that is behind | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the default branch is read as the checkout has it"` | passed |  | regression | regression |
| risk-policy | scenario | A default branch that names no class | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: a default branch that names no class reads standard"` | passed |  | regression | regression |
| risk-policy | scenario | A class on the default branch that cannot be read | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: an unreadable class on the default branch refuses"` | passed |  | regression | regression |
| risk-policy | scenario | The page of the command | `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the page says which default_risk"` | passed |  | regression | regression |
| risk-policy | criterion | This repository's own policy is checked and documented | The setting, Another setting fails it, The documentation | passed | yes |  |  |
| risk-policy | scenario | The setting | `npx vitest run tests/self.test.ts -t "risk-policy-here: this repository hands the intent gate to the policy at standard and high"` | passed | yes | new | run 1 |
| risk-policy | scenario | Another setting fails it | `npx vitest run tests/self.test.ts -t "risk-policy-here: the check fails a setting the constraint does not state"` | passed | yes | new | run 1 |
| risk-policy | scenario | The documentation | `npx vitest run tests/self.test.ts -t "risk-policy-here: the documentation says what this repository hands over"` | passed | yes | new | run 1 |
| risk-policy | constraint | A project without a risk map behaves as before | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | The three classes stay | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | constraint | Existing records stay valid | Approved and canonical intents stay valid under a stricter policy | passed |  |  |  |
| risk-policy | constraint | No new step for a person unless the project asks for one | The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | Never an agent-settable bypass | A weaker policy is a finding only the owner's label waives | passed |  |  |  |
| risk-policy | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| risk-policy | constraint | Checks never switch off | A lights-off change needs nobody | passed |  |  |  |
| risk-policy | constraint | Some steps are always a person's | Some steps never go to the policy | passed |  |  |  |
| risk-policy | constraint | The default is today | The intent rule opens the gate per class, Only the default branch's policy opens a gate, `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed | yes | baseline | baseline |
| risk-policy | constraint | A policy is never a person | A policy-opened gate is recorded as such | passed |  |  |  |
| risk-policy | constraint | Without the request key, nothing changes | `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"` | passed |  | regression | regression |
| risk-policy | constraint | A person needs no request | The request key limits every opener but a person | passed |  |  |  |
| risk-policy | constraint | What this repository hands to the policy | This repository's own policy is checked and documented | passed | yes |  |  |
| risk-policy | constraint | What stays a person's here | `npx vitest run tests/self.test.ts -t "risk-policy-here: what stays a person's here"` | passed | yes | baseline | baseline |
| risk-policy | assumption | The README's part is in docs/ |  |  |  |  |  |
| risk-policy | assumption | An unusable value is weaker if it lowers the bar |  |  |  |  |  |
| risk-policy | assumption | The ledger records an acceptance where the rule may ask for one |  |  |  |  |  |
| risk-policy | assumption | A default branch without the setting reads standard |  |  |  |  |  |
| risk-policy | assumption | An unreadable class on the default branch stops new |  |  |  |  |  |
| risk-policy | assumption | The template's sections are read at the class written |  |  |  |  |  |
| risk-policy | constraint | Off here until agents have their own identity | `npx vitest run tests/self.test.ts -t "risk-policy-origin: this repository requires no request and opens no gate by policy"` | removed | yes |  |  |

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

- risk-policy / constraint / The default is today: without an intent rule everything is as before already; this change only moves the sentence about this repository's own setting to its own constraint
- risk-policy / constraint / What stays a person's here: the hook, the guard and the steps that stay a person's already hold today; this change keeps them as the policy hands the intent gate over

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | 0 | 2270 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"` | passed | 0 | 2330 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | 0 | 1991 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | 0 | 1892 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | 0 | 2589 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | 0 | 3242 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | 0 | 2884 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | 0 | 2674 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | 0 | 2986 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"` | passed | 0 | 3187 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | 0 | 2729 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "show: a project section"` | passed | 0 | 2995 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | 0 | 2983 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | 0 | 3801 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | 0 | 3295 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | 0 | 3269 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | 0 | 3075 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | 0 | 2752 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"` | passed | 0 | 2170 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | 0 | 1944 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | 0 | 2639 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"` | passed | 0 | 3095 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"` | passed | 0 | 2727 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | 0 | 2708 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | 0 | 2812 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | 0 | 2976 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | 0 | 3221 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | 0 | 1953 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"` | passed | 0 | 2768 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | 0 | 3183 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed | 0 | 3665 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"` | passed | 0 | 2978 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"` | passed | 0 | 4172 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"` | passed | 0 | 3680 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed | 0 | 3320 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a step has one policy record"` | passed | 0 | 3392 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3416 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"` | passed | 0 | 3520 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"` | passed | 0 | 3963 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"` | passed | 0 | 3524 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"` | passed | 0 | 3143 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"` | passed | 0 | 2676 ms | 1 |
| `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: the acceptance rule comes from the default branch"` | passed | 0 | 3021 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed | 0 | 3608 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"` | passed | 0 | 3149 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"` | passed | 0 | 2974 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed | 0 | 3441 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed | 0 | 3179 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed | 0 | 2755 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed | 0 | 2962 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed | 0 | 3787 ms | 1 |
| `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: a zone raise is the guard's"` | passed | 0 | 3472 ms | 1 |
| `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: no zone line for a high change or without zones"` | passed | 0 | 3145 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"` | passed | 0 | 3204 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"` | passed | 0 | 3099 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"` | passed | 0 | 3317 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a person's step still waits with a request"` | passed | 0 | 3112 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request key that cannot work"` | passed | 0 | 3005 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an issue an owner marked counts"` | passed | 0 | 3034 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an item that is no issue of the base repository is no request"` | passed | 0 | 3424 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"` | passed | 0 | 3646 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only a title that starts with the id names the change"` | passed | 0 | 3153 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only the owner's latest labelling under that name counts"` | passed | 0 | 3339 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a reopened request counts by its current state"` | passed | 0 | 2889 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the guard judges the head's request on the change's pull requests only"` | passed | 0 | 3138 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"` | passed | 0 | 3507 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an archived change of the same id holds its request"` | passed | 0 | 4025 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"` | passed | 0 | 3373 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the instructions ask to quote the request"` | passed | 0 | 2789 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"` | passed | 0 | 4310 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: dropping the request is a weaker policy"` | passed | 0 | 4324 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the hook refuses dropping the request"` | passed | 0 | 3012 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request key is documented"` | passed | 0 | 2374 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: new writes the class of the default branch"` | passed | 0 | 2880 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the class is still written into change.yaml"` | passed | 0 | 2602 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: --risk is written as typed"` | passed | 0 | 2569 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: without a default branch the checkout decides"` | passed | 0 | 2313 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the default branch is read as the checkout has it"` | passed | 0 | 2631 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: a default branch that names no class reads standard"` | passed | 0 | 2831 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: an unreadable class on the default branch refuses"` | passed | 0 | 2804 ms | 1 |
| `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the page says which default_risk"` | passed | 0 | 2258 ms | 1 |
| `npx vitest run tests/self.test.ts -t "risk-policy-here: this repository hands the intent gate to the policy at standard and high"` | passed | 0 | 2425 ms | 1 |
| `npx vitest run tests/self.test.ts -t "risk-policy-here: the check fails a setting the constraint does not state"` | passed | 0 | 2543 ms | 1 |
| `npx vitest run tests/self.test.ts -t "risk-policy-here: the documentation says what this repository hands over"` | passed | 0 | 2392 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 1909 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"` | passed | 0 | 3613 ms | 1 |
| `npx vitest run tests/self.test.ts -t "risk-policy-here: what stays a person's here"` | passed | 0 | 2860 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 5222 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 3934 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 3116 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 4272 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6304 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3324 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4133 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3440 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4711 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2998 ms | 1 |

## Dropped checks

None.

## Failures

None.
