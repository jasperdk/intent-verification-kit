# after-merge-evidence

## Intent

**Weak evidence; first ask whether this is worth doing (#719).** Of about 127 changes, one (`ci-skips-unchanged-code`, #714) was split into two pull requests because its evidence could exist only after the merge, and one (`review-check`) checked a proxy instead.

Some evidence cannot exist before the merge: a real run on the default branch of behaviour that runs from the base branch, or a duration measured on such runs. Today such a change is split, checks a proxy, or drops the evidence. Success: one pull request carries it, the evidence is checked on the default branch before the change is archived, and nothing else passes review unchecked.

## Domain Context

- **After-merge criterion:** a spec criterion marked as one whose evidence can exist only after the closing pull request is merged, with the reason.
- **Waiting change:** a queued change whose after-merge criteria have not yet passed.

## Outcomes

### Outcome: A criterion can be marked after the merge
A spec criterion can carry a marker and a one-line reason. Its checks are test selections, like every check of a queued change. `validate` reports the marker as an error unless the approved intent outcome the criterion serves says that it is seen after the merge.

### Outcome: Before the merge it is reported as awaiting evidence
`ivk verify` runs every other check as today and passes when they pass. The fidelity report lists each after-merge criterion as awaiting evidence after the merge, never as passed. `ivk loop` lets the agent stop once the change is queued and names the criteria awaiting evidence. `ivk status` names them and says the archive job checks them after the merge.

### Outcome: The archive job checks it on the default branch
After the queuing merge, each archive job run answers a waiting change's after-merge checks on the default branch. When they pass, it archives the change as today. The archive's fidelity report records what was checked, the run it came from and when. When the evidence is not there yet, the change stays queued, and the run's summary lists it with what it awaits and its deadline.

### Outcome: Evidence that fails or never comes is a refusal
When an after-merge check fails, or has not passed by the deadline, the job archives nothing for that change. It records a refusal, as for any refused queued change. `ivk status` shows the refusal and the criterion, and names the next step: a new pull request that fixes the cause or removes the criterion under a revised intent. *My call:* the deadline is 14 days after the queuing merge, set per criterion in the spec up to 30.

### Outcome: The documentation says how it works
The README and the pages under `docs/` that cover specs, `verify`, `loop`, `status` and the archive job say how to mark a criterion, what it may not be used for, and what happens on failure and on the deadline.

## Constraints

### Constraint: Not a way past review
Only the approved intent can allow a marker, so the owner sees every deferral before the build. Every scenario of a marked criterion that can run before the merge still runs and passes before it. The guard fails a pull request that adds the marker to a criterion that is not allowed one. *My call:* nothing beyond the intent's own wording limits how many criteria a change may mark.

### Constraint: No new owner step
Nothing new is added for a person to approve, accept or tick. At `high` risk, an after-merge criterion that passes asks no acceptance; one that fails is a refusal, not a question. *My call:* the owner may record `verdict` on the archived evidence, as today.

### Constraint: The job's edits reach the owner as a patch
`.github/workflows/archive.yml` and `scripts/archive-job.mjs` are the owner's. The build delivers its edits to them as a patch, with the commands to apply and push it, as #682 did. The build's pull request does not touch them. The job stays without the push credential while it runs checks.

### Constraint: The other promises hold
The promises of `close-in-one-pr` (a test selection only, no command run by the job, merge commit, refusal record) and `archive-keeps-main-green` stay unchanged. Red before green applies to every new item. An after-merge scenario is seen red against the code at red, and fails or is skipped there.

### Constraint: Elicitation still challenges after-merge outcomes
The guided dialogue still challenges an outcome seen only after the merge. Marking applies only to evidence the project's own CI or tools produce on the default branch, never to an outcome such as "fewer support tickets". *My call:* open change `draft-checks` (#717) does not warn about an outcome this change allows.

## Out of Scope

- Evidence from outside the repository's CI and the archive job's reach (a deploy, a user report).
- Waiting for a person to supply evidence.
- Deferring a check that can run in the pull request, also to save time.
- The guard bootstrap split (`full-rename`, `untrusted-pull-requests`), which concerns the judge, not evidence.

## Ethical Considerations

The people affected are owners who trust an archived change's fidelity report. The harm is a report that reads as verified when part of it was checked later, or never. Every after-merge row says when and by what it was checked, and a change whose evidence fails or does not come is never archived.
