# Delta: owner-identities

## ADDED Outcomes

### Outcome: An owner accepts a result by a review
The owner's words, 23 December 2026: the owner's steps are "still too technical", "both when shell commands must be run and when review comments must be posted in GitHub". After `approve-by-review` an acceptance is the step that still needs a terminal before a change can be archived. Where the review route is on, an owner answers an asked acceptance by an approving review of the change's closing pull request, the one that holds its passing verify run, the review's first line being `Accept: <change-id>`. After the merge the acceptance is recorded on the default branch with no terminal and no `owner-step` pull request: `accept-with-gaps` while a row is unchecked, `accept` otherwise. An approving review without that line records nothing.

### Outcome: A review that asks for changes records no acceptance
*My call:* only the yes is recorded by review. A review that asks for changes holds the pull request as it does today and its text tells the implementer what is wrong; the answers `fix` and `revise-intent` are recorded only by `ivk accept`. The README says so.

### Outcome: Only the verified result is accepted
An acceptance is recorded only when `ivk accept` would not refuse the change at the merge, and when the verify run and the files an acceptance is bound to are the same at the merge as at the commit of every owner's counted review naming the change. Only a pull request merged into the default branch counts.

### Outcome: The same reviews count as for an approval
Which review counts is decided as for an approval by review: only logins in `owners`, of each the latest review that approves or asks for changes, never a comment review, a dismissed review, or one whose text was last edited by another login or after the merge. If any owner's counted review asks for changes, nothing is recorded.

### Outcome: The acceptance says it came from a review
The record keeps every key `ivk accept` writes, `by` being the owner's login, and adds `via: review`, the review's id and link, and the reviewed commit. Each unchecked row is on record as accepted without a check; the reason is the review's text after its first line, or says that none was given. `ivk status` shows the acceptance as given by review.

### Outcome: The archive follows as after ivk accept
A queued change whose acceptance was recorded by review is archived by the archive job as after `ivk accept`.

### Outcome: What the owner reads is written down
The README and the `accept` page say that the owner reads the rows no check shows in the pull request's `fidelity.md`, and what an acceptance by review proves and does not prove, as for an approval by review.

## ADDED Constraints

### Constraint: The acceptance route has no judge of its own
An acceptance by review is recorded by the workflow and script that record approvals by review, under the same protections and the same setting; no second setting turns it on.

### Constraint: Doubt records no acceptance
When GitHub cannot be asked, or a condition above does not hold, nothing is recorded and the run's log says why and names `ivk accept <change-id>`. A change already accepted on that verify run gets no second acceptance.

### Constraint: Agents still record no acceptance
No command, option or file lets an agent record an acceptance by review. The tool-call hook refuses an agent's approving review as `approve-by-review` makes it.

### Constraint: Built on approval by review
This change is built only after `approve-by-review` is archived. `ivk accept`, `verdict` and `override` are unchanged.
