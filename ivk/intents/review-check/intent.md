# review-check

## Intent

The rule that a pull request merges only once the latest review verdict on it says
approved at its head commit is written down, but nothing checks it. On 15 and 16
December 2026, eleven pull requests merged without that verdict (#479, #480, #482,
#488, #489, #505, #511, #520, #531, #534, #536). #488, for one, merged at `7e0856db`;
its last verdict was "changes requested", at `8071840a`.

Success is that this repository's `main` refuses such a merge by accident. One required
check says whether the head has the approval, and its result never comes from code in
the pull request.

## Domain Context

- **Review verdict:** a review or comment on a pull request whose first line says
  `Verdict: approved` or `Verdict: changes requested`. Not `ivk verdict`, which records
  the owner's verdict on a change in the ledger.
- **Head commit:** the commit a pull request would merge now.
- **Owner-step pull request:** one an owner step opens, labelled `owner-step`.
- **The `review` check:** the required status this change adds.

## Outcomes

### Outcome: The check passes only on an approval at the head
`review` passes when the latest review verdict on the pull request names its head
commit and says approved, and fails otherwise, naming the head and the latest verdict.
A review's commit is the one GitHub records for it; a comment names a full commit hash.

### Outcome: The check follows the pull request
`review` is decided again when commits are pushed, when a review or comment is posted
or edited, and when a label changes. The result is always set on the current head, so
a push after an approval leaves `review` failing until a new verdict.

### Outcome: Doubt fails
A verdict whose text names another commit than the one GitHub records counts for
neither. A review or comment at the head that says "changes requested" in its first
line, in any form, posted after the approval, makes `review` fail.

### Outcome: Only someone with write access gives a verdict
A review verdict counts only from an account that may push to the repository. Anyone
else's text is ignored.

### Outcome: An owner step's pull request passes
An owner-step pull request, labelled `owner-step` on a branch named `owner-step/…`,
passes `review` without a verdict, and the check says why.

### Outcome: The owner's step is named
The documentation, and the pull request that completes this change, give the one step
the owner takes once: add `review` as a required status check in the `Main` ruleset.

## Constraints

### Constraint: No pull request code runs
The check runs only workflow and code from the base branch, as the guard does. It reads
the pull request through GitHub's API and never checks it out. It holds no right but
reading the repository and setting a commit status. A pull request from a fork is
judged the same way.

### Constraint: Fast enough not to race the merge
The status on a new head is set within a minute of the event, so the habit of merging
soon after CI passes meets a failing or pending `review`, not a missing one.

### Constraint: Its code is a zone
The check's script is added to `force_high` in `ivk/config.yaml`, like the workflows.

### Constraint: The CLI is unchanged
No `ivk` command, output or exit code changes, and no runtime dependency is added.

## Out of Scope

The limit, said plainly: every verdict here is posted from the owner's own account,
also by Orchestrator's reviewer, and agents work with that account's token. So
`review` stops an accidental merge, not a deliberate one: anyone holding the token can
post `Verdict: approved` or set the status. It is a reminder that binds, not a proof
of review.

Shipping the check to other projects through `ivk hooks install`; the verdict form is
this repository's convention. Judging what a review says beyond its first line.
Branch protection settings other than the one required check.

## Ethical Considerations

The owner and the agents are affected. The harm to avoid is false comfort: a green
`review` read as proof that someone read the code. Its description says it shows only
that an approval text exists at the head. The opposite harm is blocking honest work, so
every failure names the head and what is missing, and an owner step's pull request is
not held up.
