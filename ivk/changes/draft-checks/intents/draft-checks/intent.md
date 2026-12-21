# draft-checks

## Intent

A drafted intent reaches its reviewer unchecked. `validate` checks its structure, not whether an outcome names anything a test or a person could observe, and nothing shows the drafter which open changes touch the same capability or zone. Intent drafts have needed more review rounds than builds (#712), for findings that recur: an outcome nothing could check, and a conflict with another open change. Success: the mechanical faults and the work in flight are named before a reviewer reads the draft, and the reviewer's rounds go to what only a person can judge.

## Domain Context

- **Draft:** an intent file of an open `flow: 2` change for which no approval of the intent is recorded. Not the intent-only state of `intent-first-workflow`, which concerns the spec.
- **Draft finding:** a `validate` warning about a draft's text, found by fixed rules in the tool.
- **Observable:** an outcome's text holds a term in backticks (a command, an option, a file, a code or a value), a number, or a word from a fixed list of what a person or a system sees happen (such as prints, lists, refuses, exits, shows, sends).
- **Change in flight:** another open change in the checkout.
- **Zone path:** a path in backticks in a change's intent, spec, design or task list that a `force_high` zone matches.

## Outcomes

### Outcome: A draft's mechanical faults are named
`ivk validate`, also with `--json`, reports as warnings, each with its code, the item and the agent's step: an outcome that names nothing observable; a word of the guided dialogue's vague-word list in an outcome or a constraint; an outcome whose only result shows after the merge, by the dialogue's list; and a zone path in a draft whose change's effective risk is not `high`. *My call:* only drafts are checked, as `intent-too-long` is. Once an approval of the intent is recorded, also when its gate later closes again, the text is the owner's to change, so it gives no draft finding, and neither does a canonical intent.

### Outcome: The changes in flight are listed
`ivk status <change>`, also with `--json`, lists every change in flight that touches a capability of the change, or names a zone path in a zone the change also names, with the capability or the zone they share. `ivk new` prints the same list after it writes the change. With none, `status` says there are none. *My call:* the list does not say whether two changes conflict.

### Outcome: The guides say what to run before review
`ivk instructions intent` and `ivk instructions elicit` tell the agent to run `ivk validate` and `ivk status <change>` before asking for review, to fix each draft finding or answer it in the pull request, never to quiet it by taking information out of the draft, and to name each change in flight in the pull request with how the draft fits beside it.

### Outcome: The documentation says what the check cannot judge
`docs/commands/validate.md` lists the draft findings and their codes, `docs/commands/status.md` the list of changes in flight, and the README the two in brief. Each says that a draft with no finding is not a reviewed draft: no fixed rule tells whether a promise can be kept (as the packing step in #702 could not), whether two changes really conflict, or whether an outcome can be evaded. A check that finds nothing may also mean only that the text was worded around its rules.

## Constraints

### Constraint: A warning is never a gate
A draft finding is a warning in every output and changes no exit code of `validate`, `approve`, `gate`, `verify`, `loop`, `archive`, `guard` or the hook, and no next step that `status` names. The list of changes in flight changes nothing either. No option turns a draft finding into an error.

### Constraint: Fixed rules from the checkout
The rules and word lists are fixed text in the tool; the vague-word and after-the-merge lists are the guided dialogue's own, not copies. Nothing calls a model or the network, and runtime dependencies stay `commander` and `yaml`. `validate` and `status` still write nothing.

## Out of Scope

- Judging feasibility, whether a conflict is real, whether an outcome can be evaded, or what an undefined term means.
- Changes and pull requests that are not in the checkout: open pull requests, other branches and forks.
- Checking specs, designs or task lists for these faults (`then-names-code` already checks a scenario's `THEN`).
- A strict mode, and rewording an intent for the drafter.

## Ethical Considerations

The people affected are the owner, who approves an intent, and the reviewers who read drafts. The harm to avoid is false confidence: a draft with no finding can look reviewed when only the easy faults were looked for. So the documentation says what the check cannot judge, and a finding never blocks: a fixed word list is wrong at times, and a blocking warning would push drafters to write around it instead of saying what they mean.
