# Delta: risk-policy

## ADDED Outcomes

### Outcome: The check follows this repository's setting
The canonical check of this repository's own policy asserts what "What this repository hands to the policy" says, and fails when `ivk/config.yaml` says otherwise, in either direction. Its test, `README.md` and `docs/` say the same, including that `high` is handed over although the documentation advises switching it off last; none still says the intent gate here waits for a person at every class.

### Outcome: The setting and its check reach the default branch together
The owner's config edit, the changed check, its test, the documentation and this change's archive reach `main` in one merge, so no commit of `main` fails `verify`, before or after it. The order: the worker pushes a branch with the check, its test and the documentation; the owner commits the config lines on it; the worker then runs `ivk verify` and `ivk archive risk-policy-here` (in the pull request, not `--queue`: with only a queue the merge would still hold the old canonical check, which the new config fails), removes the old check's test in the same commit, and pushes that commit; last, the owner opens the pull request from that branch and adds the label `owner-step`, so the owner opened it, added the label and made every push after it. The worker never writes the config edit, never opens that pull request and never adds the label; a fix needed after the label is the owner's push.

## MODIFIED Constraints

### Constraint: The default is today
Without an intent rule every command, record and guard result is as before, with two exceptions: the hook refuses an edit that weakens the policy, and *My call:* the acceptance rule is read from the default branch, so a checkout whose `acceptance` differs from it gets the default branch's answer. What this repository sets is in "What this repository hands to the policy".

## REMOVED Constraints

### Constraint: Off here until agents have their own identity
Its condition is met: the agents that work on this repository act as a GitHub app of their own, outside `owners`. "What this repository hands to the policy" restates it for the present state.

## ADDED Constraints

### Constraint: What this repository hands to the policy
This repository hands the `intent` gate to the policy at `standard` and `high` (`risk.standard.intent: policy`, `risk.high.intent: policy`) and requires no request at any class, as the owner settled on 29 December 2026 (#832): the terminal the owner steps need does not work for the owner, and the factory should run without it. `low` keeps `person`, as #832 leaves it; *My call:* this changes nothing in practice, since `default_risk` is `standard` and a change's governing class is never below it. The acceptance rule is not handed over: it stays the default at every class. *My call:* `high` is handed over with no end set, not only until `ai-approver` (#675) can approve; the owner decides this in the approval of this intent, and a later return of `high` to `person` is a stronger policy that needs no label.

### Constraint: What stays a person's here
The owner merges every pull request; no worker merges one. Making the risk policy or the zones weaker still needs the owner's label `owner-step`, on a pull request the owner opened and pushed. `ivk override` and `ivk verdict` stay the owner's, and a change that weakens the risk policy or the zones, sets a risk statement or declares a risk below `default_risk` still waits for `ivk approve`. The hook still refuses an agent an edit that makes the policy weaker, and the guard still judges every policy record against the base branch.
