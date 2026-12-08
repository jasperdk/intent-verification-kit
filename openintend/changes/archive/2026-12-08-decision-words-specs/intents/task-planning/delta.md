# Delta: task-planning

## MODIFIED Outcomes

### Outcome: A change needs no task list
An intent-first change that has neither a task list nor a progress file can be
validated, approved, verified, accepted where an acceptance is asked, and archived,
and no command reports either file as missing.

### Outcome: A change needs no design
An intent-first change that has no design can be validated, approved, verified,
accepted where an acceptance is asked, and archived, at any risk, and no command
reports the file as missing.

## MODIFIED Constraints

### Constraint: Nothing about approval changes
No gate, digest, approval, acceptance, verify run or ledger line of any change is
computed differently. Neither the task list nor the design of an intent-first change
was approved before, and neither is approved now. Nothing is refused because of a
change's risk that was not refused before: risk is guidance for whether to write a
design, not a rule the tool enforces.
