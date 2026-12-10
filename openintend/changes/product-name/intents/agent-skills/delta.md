# Delta: agent-skills

## REPLACED Intent

An agent in a project that uses Intent Verification Kit is told how to work by the block
`ivk init` writes into `AGENTS.md`. Every session reads that block, so it must
stay short: it carries the rules and the loop contract, and only names
`ivk instructions spec` in its last line. Writing the spec is where an agent
decides what "done" means, and nothing puts that guidance in front of it when it
starts.

Some harnesses load a skill, a text with a one-line description, when the work at hand
matches the description. This capability lets a project install such a skill. Whether a
skill beats the block is not known, so it starts with one skill and a way to measure
it. Success is that a project can have the skill with one command, that the skill can
never say anything other than the tool does, and that the owner can find out whether it
helps before more of them are built.

## REPLACED Domain Context

- **Harness:** the program that runs an agent, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`. Everything
  specific to a harness is there.
- **Skill:** a file a harness offers its agent by a name and a description, and whose
  text the agent reads only when it takes the skill up.
- **Spec skill:** the one skill of this change. Its step is writing or changing the
  spec of a change whose intent is approved.
- **Instructions block:** the text `ivk init` writes into `AGENTS.md`.
- **Skill file:** the spec skill as installed in a project, at the place a harness
  reads it. It holds a marker that says Intent Verification Kit wrote it.
- **Setting:** a variant of an arm of the adoption evals that differs from the arm in
  one thing.

## MODIFIED Outcomes

### Outcome: The state of the skill is shown
`ivk skills status` lists the skill file of each harness as current, out of date
with this version of Intent Verification Kit, missing, or not Intent Verification Kit's, and exits `1` when any
is not current, otherwise `0`. *My call:* `validate` says nothing about skills: one
that is missing or old breaks no rule.

## MODIFIED Constraints

### Constraint: Only its own file
Installing writes the skill file and nothing else. A file at that place without
Intent Verification Kit's marker is named and left as it is, exit `2`. A file with the marker is
Intent Verification Kit's and is replaced when it differs.

## REPLACED Ethical Considerations

A skill is text Intent Verification Kit puts in a person's repository that steers how every agent
there behaves. So a person asks for it, sees it with `--dry-run`, and finds a file that
says who wrote it. The harm to avoid is false assurance: an installed skill can read as
a guarantee that specs are written well, while it is text an agent may ignore and whose
effect nobody has measured. The documentation says so, and a result that shows no
effect is a reason to stop at this one.
