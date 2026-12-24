# Delta: owner-identities

## ADDED Outcomes

### Outcome: An owner accepts a result by a review
The owner's words, 23 December 2026: the owner's steps are "still too technical", "both when shell commands must be run and when review comments must be posted in GitHub". Where the review route is on, an owner answers an asked acceptance by an approving review of the change's closing pull request, the one that holds its passing verify run, the review's first line being `Accept: <change-id>`. After the merge the acceptance is recorded on the default branch with no terminal and no `owner-step` pull request: `accept-with-gaps` while a row is unchecked, `accept` otherwise. An approving review without that line records nothing.

### Outcome: Only the yes is recorded by review
*My call:* a review that asks for changes records nothing: it holds the pull request as today. `fix` and `revise-intent` are recorded only by `ivk accept`.

### Outcome: The owner is shown the rows that are recorded
An acceptance is recorded only when `fidelity.md` at the reviewed commit names exactly the unchecked rows, each with its reason, that the tool works out from the merged files and puts on record. Any other report records nothing.

### Outcome: Only the reviewed result is accepted
Nothing is recorded when the pull request's head at the merge differs from the reviewed commit by more than a merge of the default branch that changes no file on both sides and adds nothing of its own, or when the verify run or what an acceptance is bound to differs between the two. The conditions on the change under which `ivk accept` refuses apply at the merge; those on the computer do not. Only a pull request merged into the default branch counts.

### Outcome: The same reviews count as for an approval
Which review counts is decided as for an approval by review: by whom, the latest of each owner, and never one edited by another login or after the merge. If any owner's counted review asks for changes, nothing is recorded.

### Outcome: A gap is accepted with a reason
While a row is unchecked, the review's text after its first line is the reason, and a review without such text records nothing. *My call:* by review the reason is the owner's own words; reasons to pick from stay with the terminal prompt.

### Outcome: The acceptance says it came from a review
The record keeps every key `ivk accept` writes, `by` being the owner's login, and adds `via: review`, the review's id and link, and the reviewed commit. `ivk status` shows it as given by review.

### Outcome: The archive follows without another step
A queued change whose acceptance was recorded by review is archived as after `ivk accept`, with no further step of the owner.

### Outcome: What an acceptance by review proves is written down
The README and the `accept` page say what the owner reads, what an acceptance by review proves, and that a later approving review without the line takes the acceptance back before the merge.

## ADDED Constraints

### Constraint: The acceptance route has no judge of its own
An acceptance by review is recorded by the workflow and script that record approvals by review, under the same protections and the same setting.

### Constraint: Doubt records no acceptance
When GitHub cannot be asked, or a condition above does not hold, nothing is recorded and the run's log says why and names `ivk accept <change-id>`. A change already accepted on that verify run gets no second acceptance.

### Constraint: Agents still record no acceptance
No command, option or file lets an agent record an acceptance by review: what the recording script writes outside its workflow is a change of `reviews:`, which the guard fails. The tool-call hook refuses an agent's approving review.

### Constraint: Built on approval by review
This change is built only after `approve-by-review` is archived. `ivk accept`, `verdict` and `override` are unchanged.
