# agent-skills

## Intent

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

## Domain Context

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

## Outcomes

### Outcome: One command installs the skill
`openintend skills install` writes the skill file for every harness whose adapter has a
place for skills, and prints each file and whether it was added, updated or left
unchanged. Run again, it changes nothing. `--dry-run` prints the same and writes
nothing. *My call:* a command of its own, run by whoever wants the skill; `init` and
`hooks install` neither install nor mention it, because its effect is not measured yet.

### Outcome: The skill leads to the tool's own instructions
The skill tells the agent to run `openintend instructions spec` and follow what it
prints before it writes the spec. An agent that takes it up gets the text of the
installed version of the tool, with the project's own template and instructions where
the project has them. *My call:* the skill points to the command and holds no copy of
its rules; a copy would be out of date as soon as the project edits
`openintend/instructions/spec.md`.

### Outcome: The state of the skill is shown
`ivk skills status` lists the skill file of each harness as current, out of date
with this version of Intent Verification Kit, missing, or not Intent Verification Kit's, and exits `1` when any
is not current, otherwise `0`. *My call:* `validate` says nothing about skills: one
that is missing or old breaks no rule.

### Outcome: The evals can show whether the skill helps
The adoption evals have a setting that runs the `openintend` arm with the spec skill
installed by `openintend skills install`, and the report compares it with the arm
without it, in the form the other settings are compared in. Every run of the setting
records whether the agent took the skill up, and the report counts the runs where it
did not. `evals/README.md` states, before any model run, what result counts as the
skill helping, as not helping, and as costing more than it gives. *My call:* the model
runs are not part of this change. The owner starts them when they choose, and the
change closes without them.

### Outcome: The documentation says what the skill is
The documentation describes both commands, names the harnesses covered (Claude Code)
and where the skill file is, and says that the effect is not measured yet and that a
skill binds only an agent that cooperates. The list of what is not built yet names the
skills for the other steps, as waiting for the result.

## Constraints

### Constraint: One skill until it is measured
The package holds one skill, the spec skill. Skills for working a change in a loop, for
closing a change and for leading a person through an intent are a later change, opened
only if the result supports it.

### Constraint: Never an owner's command
Neither the skill's description nor its text tells an agent to run a command that
belongs to the owner.

### Constraint: Only its own file
Installing writes the skill file and nothing else. A file at that place without
Intent Verification Kit's marker is named and left as it is, exit `2`. A file with the marker is
Intent Verification Kit's and is replaced when it differs.

### Constraint: A project without the skill loses nothing
No other command's options, output or exit codes change. The instructions block stays
as it is, and no gate, check or guard reads a skill file.

### Constraint: Harness parts stay in the adapter
Nothing under `src/` names a harness: where a skill file goes and its format come from
the adapter. An adapter without a place for skills still works.

### Constraint: The arm without the skill is unchanged
An eval run without the setting gives the agent the same instructions, files and
harness options as before this change.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

- Skills for the other steps, and running the evals.
- Harnesses other than Claude Code, and skills in a person's own settings folder
  outside the project.
- Removing the skill: deleting its file is enough, and nothing else refers to it.
- Changing the instructions block or the text of `openintend instructions`.
- Letting a project add its own skills or change this one. A project changes what the
  agent is told through its project instructions.
- Guarding the skill file in the hooks or the CI guard.

## Ethical Considerations

A skill is text Intent Verification Kit puts in a person's repository that steers how every agent
there behaves. So a person asks for it, sees it with `--dry-run`, and finds a file that
says who wrote it. The harm to avoid is false assurance: an installed skill can read as
a guarantee that specs are written well, while it is text an agent may ignore and whose
effect nobody has measured. The documentation says so, and a result that shows no
effect is a reason to stop at this one.
