# Delta: intent-first-workflow

## MODIFIED Outcomes

### Outcome: One approval covers the intent
The `intent` gate of an intent-driven change is open only while a person's approval, or where `risk-policy` hands the step over the policy, matches `change.yaml` (ID, risk, `corrects`, `capabilities`, the loop budget and the `red` mark) and every file under the change's `intents/`. Editing the spec, the design or the tasks does not close it.

## REPLACED Out of Scope

Earned autonomy, or any rule that lets the record of past changes remove a person's decision; the one dial is the owner's risk policy (`risk-policy`). A sandbox for checks. A second agent that verifies the work inside the product. What later capabilities add to this workflow and describe themselves: loops and their budget (`loops`), coverage of changed items (`change-coverage`), scenario classes and baselines (`scenario-classes`), check evidence (`check-evidence`), reuse of a verify run (`check-reuse`), the decision prompts and their pull requests (`decision-prompts`, `decision-words`), and closing a change in one pull request (`close-in-one-pr`).
