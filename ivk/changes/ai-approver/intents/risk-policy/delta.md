# Delta: risk-policy

## ADDED Outcomes

### Outcome: An approver can take a person step
`risk.<class>.intent` may be `approver` at `low` and `standard`, and `risk.<class>.accept_by` (`person` or `approver`) says who answers an asked acceptance. The approver, an agent with its own GitHub identity, answers by pull request review; its yes is bound by hash to the files. *My call:* not the intent at `high` (`validate` error); the acceptance at any class. *My call:* the product starts no approver.

### Outcome: The record names the approver
The answer is recorded under its own key `approver:` with the review it came from, and the archive's ledger line names the login, never a person, `human` or the policy. `status` and `ledger` count approver-passed changes and list refusals apart. *My call:* a step has at most one record across `policy:` and `approver:`.

### Outcome: An approver's answer counts from the default branch
The setting is read from the default branch. An answer is recorded there only after the merge, by `approve-by-review`'s workflow, and counts only while its login is named in `approvers` there: removing the login closes every gate it opened. *My call:* without `approve-by-review`, this change brings that workflow, for approvers only, on its terms.

### Outcome: A refusal goes to the owner with its reason
A review asking for changes is a refusal, its text the reason. That step of that change is then a person's: no later yes is recorded while GitHub shows a refusal of it on any pull request, dismissed or closed, and `status`, `gate` and `loop` give the reason and the owner's command. Dropping a change that holds an approver record needs the owner's label.

## ADDED Constraints

### Constraint: Off unless the owner turns it on
Handing a step to the approver is a weaker policy (intent: `person` > `approver` > `policy`, and any move between `approver` and `request` counts as weaker; `accept_by`: `person` > `approver`), so only the owner's label turns it on or widens it. It takes effect only where the default branch names owners and approvers. This repository names no approver until its agents have their own identity (#31).

### Constraint: What the approver never decides
The approver never takes a step that stays a person's whatever the policy. While any step is handed to it, a pull request that changes `.github/`, `ivk/config.yaml`, the hook configuration, a zone or the dependency entry that supplies ivk fails the guard unless it carries a change a person approved. *My call:* the approver's own instructions live outside the repository or under `.github/`.
