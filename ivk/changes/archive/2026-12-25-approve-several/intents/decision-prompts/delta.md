# Delta: decision-prompts

## ADDED Outcomes

### Outcome: One approve run asks about several named changes
`ivk approve <change> <change>...` asks about each named change in turn, in the order named, each with the whole prompt `ivk approve <change>` shows for it alone. The name is asked once. Each change gets the two numbered choices of `ivk approve`, nothing preselected. The approvals are recorded together after the last answer, for the changes answered approve; when none is, nothing is recorded and it exits `1`, as `ivk approve <change>` does. `--all` beside a name is a usage error (exit `2`), as today. *My call:* the owner names the changes, so the owner decides which drafts go together; `approve --all`, `verdict --all`, `accept` and `override` stay as they are. *Open question, recommended:* `ivk approve <change> intent`, exactly two words, keeps today's meaning, the step.

### Outcome: The run publishes one pull request
Every approval of the run is published in one commit and one pull request labelled `owner-step`, listing the changes; the tool commits only each approved change's `change.yaml`. With `--no-pr` it prints the commands for that one commit. A run that records nothing publishes nothing, and no run adds to an `owner-step` pull request already open. *My call:* two or more approvals take the branch, subject and body of `approve --all`; one takes those of `ivk approve <change>`.

### Outcome: A named change that cannot be asked stops the run before it asks
Before asking anything, the run checks every named change as `ivk approve <change>` would alone. A name of no change is a usage error (exit `2`), naming it. When any would be refused, has nothing to approve, or its folder is not on the default branch, the run asks and records nothing, names each such change with its reason and command, and exits `1`. A change whose loop stopped is asked about, as `ivk approve <change>` asks. A name given twice is asked once. *Open question, recommended:* nothing to approve stops the run rather than being passed over, since a list that does not match the owner's is corrected, not guessed. *Open question, recommended:* a change not yet on the default branch is approved alone, as today, so a run publishes `change.yaml` files and nothing else.

### Outcome: The documentation shows the run
`docs/commands/approve.md` describes the form: the prompt per change, the one name, when the run stops before it asks, and the one pull request. The README's commands table and `docs/commands.md` give it, and say when to use it: several drafts ready at once, each read in full.

## ADDED Constraints

### Constraint: Each approval is bound to its own change
Each approval of the run is the entry `ivk approve <change>` would record for that change alone at that moment: the same digest, `base`, bound items, numbering and keys. No entry depends on another change of the run. Every reader treats it as an approval recorded alone, and an edit to one change's approved files closes that change's gate only.

### Constraint: A run records every chosen approval or none
Answering do not approve for one change is a choice: the others answered approve are recorded. Otherwise nothing is recorded for any change, and the run names the change and why, when three invalid answers are given to any change, input ends, a change shown is edited or its loop moves before recording, the default branch's tip does not hold what was shown, or git fails before the push. No `change.yaml` keeps an approval that is not in the pushed commit.

### Constraint: The guard lets nothing new through
The CI guard is unchanged and judges the pull request change by change, as it judges one of `approve --all`: with the owner's `owner-step` label each added approval is a notice and every other finding fails; without it each added approval fails. So it passes exactly when the same approvals one by one would. The guard does not check which files an `owner-step` pull request holds, as today for `ivk approve <change>` and `--all`: only the tool keeps the commit to `change.yaml` files. The run needs an interactive terminal, the hooks refuse `ivk approve` to an agent whatever it names, and no option, file or label is added: an agent gains nothing.

### Constraint: It fits the open changes
The run records intent approvals only, at a terminal. Approval by review (open change `approve-by-review`) is unchanged; whether one review may name several changes is that change's to decide, and a change approved by review has nothing to approve. The pull request only adds approval entries to `change.yaml` files, so `ci-skips-unchanged-code` classes it as an owner record. The run never records an override: an override keeps its own pull request with the companion files `override-with-spec-edits` allows, and a change whose gate an override closed is approved again like any other.
