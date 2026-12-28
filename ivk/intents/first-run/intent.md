# First run

## Intent

A newcomer installs the tool in minutes, then gets stuck. Nothing says what happens after the
first approval, and their agent does not know how to start. Where `ivk` is missing, the agent
hook fails and the agent goes on unchecked.

Success is that the README and the tool's output alone lead a person to an agent at work on an
approved intent, and that a missing tool never leaves an agent unchecked.

## Domain Context

- **Agent hook:** the check Claude Code runs before an agent's command or edit, or when it stops.
- **Only on this machine:** the project does not bring `ivk`, so teammates and CI lack it.
- **Label:** `owner-step`, which tells CI that a pull request holds the owner's decision.

## Outcomes

### Outcome: A missing tool stops the agent
Where `ivk` is missing, the agent hook refuses the command or edit and says what to install.
Only `npm ci` passes: it installs what the project brings.
*My call (recommended):* refuse, though a teammate's agent then waits for the install.

### Outcome: Hooks say when they work only here
`hooks install` and `hooks status` say when `ivk` is only on this machine, whom that leaves out,
and how to fix it. *My call (recommended):* a warning with the same exit code, so working alone
is no error.

### Outcome: After approving, you know what comes next
The README and `approve` say it in order: merge the pull request, pull, then the agent can
start. `approve` says so before it asks and after it publishes.

### Outcome: A missing label does not stop an approval
When the label is missing, the owner's step creates it, or prints the exact command if it cannot.
Only a step the owner answered does this, never an agent.

### Outcome: A project without GitHub can go on
There the step says that the decision already counts in the project folder, how to commit it, and
that the agent can start. The pull request commands stay printed, marked as GitHub only.

### Outcome: Claude Code finds the rules
`init` says how to point Claude Code to `AGENTS.md`, also when there is no `CLAUDE.md`. A refusal
names a file that exists and holds the rules.

### Outcome: An agent knows how to start
The instructions in `AGENTS.md` say what to do when someone asks for new behaviour and no change
covers it: open one, write the intent from their answers, then stop for the approval. The README
has one prompt to paste.

### Outcome: An empty change does not look ready
A change is empty when it has none of these: an intent, a spec, a named capability, a risk
statement. Then `validate` reports an error, `status` asks for the intent, not an approval, and
`approve` refuses. The command `init` suggests includes a capability.

### Outcome: A public repository is told what lets the guard start
GitHub blocks `pull_request_target` in a public repository unless an Actions policy allows it, so there the guard workflow never starts, the required `guard` check never reports, and no pull request can be merged. Wherever the guard workflow is installed, `hooks install` and `hooks status` say that a public repository on GitHub needs an Actions policy that allows `pull_request_target` for the guard workflow, and where to create it; a private repository needs none. The hooks documentation lists the policy beside the branch protection steps: where to create it in the repository's settings, and the API request that creates the same policy. *My call (recommended):* a note with the same exit code, printed whether or not the repository is public, since the tool cannot tell without asking GitHub.

## Constraints

### Constraint: No local hook goes online for the tool
No agent hook or pre-push hook asks a package registry for `ivk`: the name may be another's.

### Constraint: Nothing gets weaker
Every refusal, finding and gate stays. An agent still cannot add the label or record a decision.

### Constraint: The README stays an overview
It stays under 250 lines.

## Out of Scope

Publishing the package. Agents other than Claude Code. Refusing product code while a gate is
closed. Merging or pulling for the owner. Creating the Actions policy for the owner, or asking
GitHub whether a repository is public or already has the policy.

## Ethical Considerations

The harm is believing an agent is checked when it is not. A refusal costs minutes, silence trust.
The hook stays an early warning, not a security boundary.
