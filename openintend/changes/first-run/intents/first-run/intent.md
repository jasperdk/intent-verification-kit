# First run

## Intent

A newcomer installs the tool in minutes, then gets stuck in their own project. Nothing says what
happens after the first approval, and their agent does not know how to start. Worse, where `ivk`
is missing the agent hook fails, and the agent goes on unchecked.

Success is that someone who reads only the README and the tool's output gets to an agent at work
on an approved intent, and that a missing tool never leaves an agent unchecked.

## Domain Context

- **Agent hook:** the check Claude Code runs before an agent's command or edit.
- **Only on this machine:** the project does not bring `ivk`, so teammates and CI lack it.
- **Label:** `owner-step`, which tells CI that a pull request holds the owner's decision.

## Outcomes

### Outcome: A missing tool stops the agent
Where `ivk` is missing, the agent hook refuses the call and says what a person must install.
Only `npm ci` passes, since it installs what the project brings. Today every call passes.
*My call (recommended):* refuse, although a teammate's agent then waits for the install.

### Outcome: Hooks say when they work only here
`hooks install` and `hooks status` say when `ivk` is only on this machine, whom that leaves
uncovered, and which steps fix it. *My call (recommended):* a warning; the exit code
stays, so working alone is no error.

### Outcome: After approving, you know what comes next
The README and `approve` say it in order: merge the pull request, pull, then the agent can
start. `approve` says so before it asks and after it publishes.

### Outcome: A missing label does not stop an approval
When the project lacks the label, the owner's step creates it. If it cannot, it prints the exact
command. Only a step the owner answered does this, never an agent.

### Outcome: A project without GitHub can go on
There the step says that the decision already counts in this folder, how to commit it, and that
the agent can start. The pull request commands are still printed, marked as GitHub only.

### Outcome: Claude Code finds the rules
`init` says how to point Claude Code to `AGENTS.md`, also when there is no `CLAUDE.md`. A refusal
names a file that exists and holds the rules.

### Outcome: An agent knows how to start
The instructions in `AGENTS.md` say what to do when someone asks for new behaviour and no change
covers it: open one, write the intent from the person's answers, then stop for the approval. The
README has one prompt to paste.

### Outcome: An empty change does not look ready
`validate` reports a change without any intent as an error, `status` asks for the intent instead
of an approval, and `approve` refuses it. The command `init` suggests includes a capability.

## Constraints

### Constraint: No hook goes to the internet for the tool
No installed hook asks a package registry for `ivk`. The name may be someone else's there.

### Constraint: Nothing gets weaker
Every refusal, finding and gate stays. An agent still cannot add the label or record a decision.

### Constraint: The README stays an overview
It stays under 250 lines; the detail goes to `docs/`.

## Out of Scope

Publishing the package. Agents other than Claude Code. Refusing product code while a gate is
closed. Merging or pulling for the owner.

## Ethical Considerations

The harm is believing an agent is checked when it is not. A refusal costs a teammate minutes;
silence costs the owner's trust. The hook stays an early warning, not a security boundary.
