# Delta: decision-prompts

## MODIFIED Outcomes

### Outcome: Every pending approval in one sitting
`approve --all` goes through every open change whose intent is waiting for approval,
one after the other. For each it shows the change, its risk, the purpose and the names
of its outcomes and constraints, and the path to the full text, and offers two numbered
choices: approve or skip. The name is asked once. Approvals are recorded for the
changes chosen to approve, together, at the end.
*My call:* a change whose intent does not validate is listed as skipped, with why, and
is not asked about. So is a stopped loop, with the `approve <change>` command that asks
about it, and a change without `flow: 2`, with the message that says how to go on.

## REMOVED Outcomes

### Outcome: A plain accept asks for nothing more
It describes only `fidelity <change> --review`, which is removed with the earlier workflow. What an acceptance asks is said by "A decision is picked from a few options" and "A reason is picked, not composed".

### Outcome: Known findings do not block an accept
Findings are a section of the earlier workflow's hand-filled report. An intent-first report is written by `verify` and has no row a person marks.

### Outcome: An earlier-workflow change closes with one owner command
The earlier workflow and its closing command are removed.

## REMOVED Constraints

### Constraint: The earlier workflow is unchanged
The earlier workflow is removed. `governed-workflow` says what stays of it.

### Constraint: An accept that relied on findings says so
It limits the record of a fidelity review, which can no longer be made. Records that hold such a reason are not rewritten.
