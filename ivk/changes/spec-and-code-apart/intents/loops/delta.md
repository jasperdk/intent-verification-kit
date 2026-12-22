# Delta: loops

## ADDED Outcomes

### Outcome: The next step names a role
For a change in a loop, `ivk status --json` and `ivk loop --json` say whether the next
step belongs to the spec role or to the implementing role. Writing the spec and its
checks and recording the red run belong to the spec role; every step after the red run,
up to closing the change, belongs to the implementing role. An owner's step names no
role.

### Outcome: A harness can stop a session at the hand-over
*My call (the issue's):* `ivk loop <change> --role spec|implement` answers stop, exit
`0`, when the next step belongs to the other role, and records that stop in `loop.yaml`
with a reason of its own, so an outer loop can start a fresh session for the other
role. Asked again while the hand-over stands, it writes nothing more. When the next
step belongs to the role it was given, it answers as `ivk loop` does without the option.

### Outcome: An implementer does not edit the spec
With the implementing role set, the Claude Code hook refuses an edit under the change's
`specs/` once a red run is on record, and the refusal names the way out: an implementer
who thinks a scenario is wrong runs `ivk block <change> --item <scenario> --reason "…"`.

### Outcome: An objection goes to the spec role first
A block that names a scenario or a criterion, raised after the red run, makes the next
step the spec role's: the next spec session reads the item and the reason in `status`
and in the loop's answer, changes the spec or leaves it, and lifts the block. Changing
the spec makes the red run stale, as it does today, so red is recorded again before the
implementing role goes on. A block without an item, or one that names an outcome or a
constraint, is the owner's, as today.

### Outcome: The record shows who did what
A change whose spec and code were written by different sessions holds different names
in `performers.spec` and `performers.implement`, written by the CLI when a session asks
the loop with its role, and the change's ledger line carries them as it carries
`performers` today.

### Outcome: A recipe for two sessions
The documentation page on loops has a recipe for an outer loop that runs the spec role
and the implementing role in separate sessions, beside the existing recipes and run as
they were: on the handover example, with the harness version it names.

## ADDED Constraints

### Constraint: One session works as today
A change run by one session behaves exactly as it does today. Nothing requires two
sessions or a role: without `--role` the loop's answers, exit codes and `loop.yaml`
records are unchanged, the hook refuses nothing it does not refuse today, and the role
in the `--json` output is an added key.

### Constraint: The role is advisory
The role is a statement by the session, not a lock. The CLI does not stop an agent that
ignores it, and nothing checks that two sessions were different models or contexts; only
the replay holds against a spec changed after red. The documentation page on loops says
so under its limits.

### Constraint: A hand-over adds no owner step
No approval, acceptance or other owner step is added. A hand-over between the roles
never waits for the owner, and a block raised by the implementing role reaches the owner
only when the intent itself is in question.
