# Delta: risk-policy

## ADDED Outcomes

### Outcome: An approver can take a person step
`risk.<class>.intent` may be `approver`, and `risk.<class>.accept_by` (`person` or `approver`) says who answers an asked acceptance. The approver, an agent with its own GitHub identity, answers by pull request review; its yes is bound by hash to the files. At `high` only where `risk.high` names it, never by default or a catch-all; a change raised to `high` by a zone stays a person's.

### Outcome: The record names the approver
The answer is recorded under its own key `approver:` with the review it came from, and the ledger line names the login, never a person or the policy. `status` and `ledger` count approver-passed changes and list refusals apart. *My call:* a step has at most one record across `policy:` and `approver:`.

### Outcome: An approver's answer counts from the default branch
The setting is read from the default branch. An answer is recorded on it only after the merge, by the workflow that records an owner's approval by review (`owner-identities`), and counts only while its login is named in `approvers` on it: removing the login closes every gate it opened. The guard and the archive job check each record against its GitHub review before queuing or archiving.

### Outcome: A refusal goes to the owner with its reason
A review asking for changes refuses, its text the reason. That step of that change is then a person's for good: no later yes is recorded while GitHub shows an approver's or an owner's refusal of it on any pull request, dismissed or closed, and `status`, `gate` and `loop` give the reason and the owner's command. Dropping a change that holds an approver record needs the owner's label.

## ADDED Constraints

### Constraint: Off unless the owner turns it on
Handing a step to the approver is a weaker policy (intent: `person` > `approver` > `policy`, and any move between `approver` and `request` counts as weaker; `accept_by`: `person` > `approver`), so only the owner's label turns it on or widens it. It needs owners and approvers named on the default branch. This repository names no approver until its agents have their own identity (#31).

### Constraint: What the approver never decides
The approver never takes a step that stays a person's whatever the policy. While any step is handed to it, a pull request that changes what the guard treats as owner-only or a `force_high` zone, a file that records or judges approvals (the recording workflow, the review check, ivk's dependency entry) or an agent instruction file fails the guard unless a person-approved change it builds covers it; one carrying an approver-opened change gets no other cover. Zones extend this.

### Constraint: One workflow records every review
An approver's answer is recorded only by the workflow and script that record an owner's approval by review, under `owner-identities`' "The pull request cannot change its judge"; there is no second recorder. These deltas were restated against `approve-by-review` once it was archived.
