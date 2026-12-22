# Fidelity: policy-gate-gaps

Verified: run 14 at 2026-12-22T01:15:18.035Z, 103 of 103 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| owner-identities | outcome | A project names its owners | A project names its owners in its settings, The owners are documented | passed |  |  |  |
| owner-identities | outcome | Only an owner's step is accepted | The label counts only from a named owner | passed |  |  |  |
| owner-identities | outcome | The names come from the base branch | The names are the base branch's | passed |  |  |  |
| owner-identities | outcome | Changing the names is an owner's step | Changing the names is an owner step's finding | passed |  |  |  |
| owner-identities | outcome | Another's push ends the acceptance | Another's push ends the acceptance | passed |  |  |  |
| owner-identities | outcome | GitHub says who marked a request | The guard asks GitHub about a request with read access only | passed |  |  |  |
| owner-identities | outcome | This repository names its owners | This repository's owners are named | passed | yes |  |  |
| owner-identities | criterion | A project names its owners in its settings | Reading the names, Broken values | passed |  |  |  |
| owner-identities | scenario | Reading the names | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"` | passed |  | regression | regression |
| owner-identities | scenario | Broken values | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"` | passed |  | regression | regression |
| owner-identities | criterion | The label counts only from a named owner | The owner's own step, Another opened it or added the label, Logins without regard to case, Through the built binary | passed |  |  |  |
| owner-identities | scenario | The owner's own step | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"` | passed |  | regression | regression |
| owner-identities | scenario | Another opened it or added the label | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"` | passed |  | regression | regression |
| owner-identities | scenario | Logins without regard to case | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"` | passed |  | regression | regression |
| owner-identities | scenario | Through the built binary | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  | regression | regression |
| owner-identities | criterion | The names are the base branch's | A pull request names its own owner, The tip took a name out | passed |  |  |  |
| owner-identities | scenario | A pull request names its own owner | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"` | passed |  | regression | regression |
| owner-identities | scenario | The tip took a name out | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"` | passed |  | regression | regression |
| owner-identities | criterion | Changing the names is an owner step's finding | Adding, changing and removing, Another order or case, The first names | passed |  |  |  |
| owner-identities | scenario | Adding, changing and removing | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"` | passed |  | regression | regression |
| owner-identities | scenario | Another order or case | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"` | passed |  | regression | regression |
| owner-identities | scenario | The first names | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"` | passed |  | regression | regression |
| owner-identities | criterion | Another's push ends the acceptance | Pushes before and after the label | passed |  |  |  |
| owner-identities | scenario | Pushes before and after the label | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"` | passed |  | regression | regression |
| owner-identities | criterion | Not knowing fails | What cannot be found out, A base whose settings do not read | passed |  |  |  |
| owner-identities | scenario | What cannot be found out | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"` | passed |  | regression | regression |
| owner-identities | scenario | A base whose settings do not read | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"` | passed |  | regression | regression |
| owner-identities | criterion | Without names nothing changes | The label as today, The workflow as today | passed |  |  |  |
| owner-identities | scenario | The label as today | `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"` | passed |  | regression | regression |
| owner-identities | scenario | The workflow as today | `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"` | passed |  | regression | regression |
| owner-identities | criterion | The guard workflow gains read access only | The workflow with owners, Either text is current | passed |  |  |  |
| owner-identities | scenario | The workflow with owners | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"` | passed |  | regression | regression |
| owner-identities | scenario | Either text is current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"` | passed |  | regression | regression |
| owner-identities | criterion | The owners are documented | The pages | passed |  |  |  |
| owner-identities | scenario | The pages | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"` | passed |  | regression | regression |
| owner-identities | criterion | The guard asks GitHub about a request with read access only | The workflow for a request key | passed |  |  |  |
| owner-identities | scenario | The workflow for a request key | `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"` | passed |  | regression | regression |
| owner-identities | criterion | This repository's owners are named | The names and the workflow | passed | yes |  |  |
| owner-identities | scenario | The names and the workflow | `npx vitest run tests/self.test.ts -t "this repository names its owners"` | passed | yes | new | run 7 |
| owner-identities | constraint | Not knowing fails | Not knowing fails | passed |  |  |  |
| owner-identities | constraint | Without the setting, nothing changes | Without names nothing changes | passed |  |  |  |
| owner-identities | constraint | New access is read-only | The guard workflow gains read access only | passed |  |  |  |
| owner-identities | constraint | Not knowing a request fails | `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"`, `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"` | passed |  | regression | regression |
| owner-identities | assumption | The first names pass as the label does today |  |  |  |  |  |
| owner-identities | assumption | An empty list names no one |  |  |  |  |  |
| owner-identities | assumption | A label is judged whenever it is on |  |  |  |  |  |
| owner-identities | assumption | The stricter names count |  |  |  |  |  |
| owner-identities | assumption | A push at the label's second is after it |  |  |  |  |  |
| owner-identities | assumption | A pull request from another repository cannot be judged |  |  |  |  |  |
| owner-identities | assumption | Read access only where owners are named |  |  |  |  |  |
| owner-identities | assumption | The canonical sentences on the label stay |  |  |  |  |  |
| risk-policy | outcome | The required sections per class are a setting | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists | passed |  |  |  |
| risk-policy | outcome | A project can add its own section | A project section is read, required, written and shown like the others | passed |  |  |  |
| risk-policy | outcome | When an acceptance is asked is a setting per class | The policy is read per class with today's rules as defaults, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | outcome | The policy is checked | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | outcome | A weaker policy needs the owner | A weaker policy is a finding only the owner's label waives, Some steps never go to the policy | passed |  |  |  |
| risk-policy | outcome | The README documents the policy | The documentation describes the policy | passed |  |  |  |
| risk-policy | outcome | The person steps are listed | The person steps are documented | passed |  |  |  |
| risk-policy | outcome | The intent approval is a setting per class | The intent rule opens the gate per class, Some steps never go to the policy | passed |  |  |  |
| risk-policy | outcome | Lights off is possible | A lights-off change needs nobody | passed |  |  |  |
| risk-policy | outcome | The record says a policy opened it | A policy-opened gate is recorded as such | passed | yes |  |  |
| risk-policy | outcome | The setting counts from the default branch | Only the default branch's policy opens a gate | passed | yes |  |  |
| risk-policy | outcome | Open changes follow a new setting | A new setting moves open changes | passed | yes |  |  |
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
| risk-policy | criterion | A policy-opened gate is recorded as such | The records, A step recorded twice | passed | yes |  |  |
| risk-policy | scenario | The records | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed |  | regression | regression |
| risk-policy | scenario | A step recorded twice | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a step has one policy record"` | passed | yes | new | run 1 |
| risk-policy | criterion | Only the default branch's policy opens a gate | A pull request hands its own step over, A branch's default risk, A change that declares no risk, A capability without a stored risk, A zone and a change the policy opened, The limit is documented | passed | yes |  |  |
| risk-policy | scenario | A pull request hands its own step over | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  | regression | regression |
| risk-policy | scenario | A branch's default risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"` | passed | yes | new | run 1 |
| risk-policy | scenario | A change that declares no risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"` | passed | yes | new | run 7 |
| risk-policy | scenario | A capability without a stored risk | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"` | passed | yes | new | run 13 |
| risk-policy | scenario | A zone and a change the policy opened | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"` | passed | yes | new | run 11 |
| risk-policy | scenario | The limit is documented | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"` | passed | yes | new | run 1 |
| risk-policy | criterion | A new setting moves open changes | Stronger, then weaker, The owner's pull request moves the setting, A raise to a looser class | passed | yes |  |  |
| risk-policy | scenario | Stronger, then weaker | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed |  | regression | regression |
| risk-policy | scenario | The owner's pull request moves the setting | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"` | passed | yes | new | run 1 |
| risk-policy | scenario | A raise to a looser class | `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"` | passed | yes | new | run 7 |
| risk-policy | criterion | Policy-opened changes are shown | Status and ledger | passed |  |  |  |
| risk-policy | scenario | Status and ledger | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed |  | regression | regression |
| risk-policy | criterion | The agent still blocks and marks its calls | Blocked in a lights-off project, The instructions | passed |  |  |  |
| risk-policy | scenario | Blocked in a lights-off project | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed |  | regression | regression |
| risk-policy | scenario | The instructions | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed |  | regression | regression |
| risk-policy | criterion | Some steps never go to the policy | A change that lowers a risk, A lower declared class, The hook | passed |  |  |  |
| risk-policy | scenario | A change that lowers a risk | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed |  | regression | regression |
| risk-policy | scenario | A lower declared class | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed |  | regression | regression |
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
| risk-policy | constraint | The default is today | The intent rule opens the gate per class | passed |  |  |  |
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

- Revises criterion: risk-policy#R12 "A policy-opened gate is recorded as such"
- Revises criterion: risk-policy#R13 "Only the default branch's policy opens a gate"
- Revises criterion: risk-policy#R14 "A new setting moves open changes"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"` | passed | 0 | 6966 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"` | passed | 0 | 3341 ms | 6 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"` | passed | 0 | 3275 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"` | passed | 0 | 4012 ms | 2 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"` | passed | 0 | 2795 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4392 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"` | passed | 0 | 2952 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"` | passed | 0 | 2455 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"` | passed | 0 | 2064 ms | 5 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"` | passed | 0 | 2134 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"` | passed | 0 | 2640 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"` | passed | 0 | 4210 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"` | passed | 0 | 5794 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"` | passed | 0 | 3574 ms | 1 |
| `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"` | passed | 0 | 2475 ms | 1 |
| `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"` | passed | 0 | 1217 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"` | passed | 0 | 1369 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"` | passed | 0 | 2249 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"` | passed | 0 | 1140 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"` | passed | 0 | 1012 ms | 1 |
| `npx vitest run tests/self.test.ts -t "this repository names its owners"` | passed | 0 | 915 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"` | passed | 0 | 1150 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"` | passed | 0 | 1705 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | 0 | 1182 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"` | passed | 0 | 2296 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | 0 | 2188 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | 0 | 1677 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | 0 | 3064 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | 0 | 3258 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | 0 | 3287 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | 0 | 2489 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | 0 | 3568 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"` | passed | 0 | 3483 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | 0 | 2074 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "show: a project section"` | passed | 0 | 4044 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | 0 | 2756 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | 0 | 4062 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | 0 | 3043 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | 0 | 2511 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | 0 | 2346 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | 0 | 1633 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"` | passed | 0 | 1013 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | 0 | 1132 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | 0 | 1549 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"` | passed | 0 | 1994 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"` | passed | 0 | 1319 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | 0 | 1867 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | 0 | 1649 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | 0 | 1366 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | 0 | 1609 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | 0 | 1106 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"` | passed | 0 | 1683 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | 0 | 2185 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed | 0 | 3112 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"` | passed | 0 | 1830 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"` | passed | 0 | 3810 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"` | passed | 0 | 2523 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed | 0 | 2106 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a step has one policy record"` | passed | 0 | 1801 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 2525 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"` | passed | 0 | 3247 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"` | passed | 0 | 4383 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"` | passed | 0 | 3717 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"` | passed | 0 | 2198 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"` | passed | 0 | 2358 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed | 0 | 5237 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"` | passed | 0 | 2682 ms | 1 |
| `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"` | passed | 0 | 3230 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed | 0 | 3654 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed | 0 | 2491 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed | 0 | 1738 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed | 0 | 1970 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed | 0 | 1547 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"` | passed | 0 | 1813 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"` | passed | 0 | 3579 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"` | passed | 0 | 4562 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a person's step still waits with a request"` | passed | 0 | 3730 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request key that cannot work"` | passed | 0 | 2463 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an issue an owner marked counts"` | passed | 0 | 2543 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an item that is no issue of the base repository is no request"` | passed | 0 | 5122 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"` | passed | 0 | 7709 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only a title that starts with the id names the change"` | passed | 0 | 7306 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only the owner's latest labelling under that name counts"` | passed | 0 | 6878 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a reopened request counts by its current state"` | passed | 0 | 6626 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the guard judges the head's request on the change's pull requests only"` | passed | 0 | 8927 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"` | passed | 0 | 10280 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an archived change of the same id holds its request"` | passed | 0 | 12058 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"` | passed | 0 | 11238 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the instructions ask to quote the request"` | passed | 0 | 9727 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"` | passed | 0 | 15138 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: dropping the request is a weaker policy"` | passed | 0 | 11878 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the hook refuses dropping the request"` | passed | 0 | 7374 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request key is documented"` | passed | 0 | 8504 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 5800 ms | 1 |
| `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"` | passed | 0 | 8075 ms | 1 |
| `npx vitest run tests/self.test.ts -t "risk-policy-origin: this repository requires no request and opens no gate by policy"` | passed | 0 | 6676 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 17898 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 15168 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 18992 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 7277 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 11053 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 5343 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 4769 ms | 1 |

## Dropped checks

None.

## Failures

None.
