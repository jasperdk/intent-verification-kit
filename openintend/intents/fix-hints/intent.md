# Fix hints

## Intent

An agent that is refused acts on the text of the refusal. Intent Verification Kit's messages are uneven in what they give it. `ivk loop` and `ivk status` name the next command. Many `validate` issues and command refusals say only what is wrong, and the agent has to work out what to do, or guesses. One message tells the implementer to do something the rules forbid: `status` says to fix `change.yaml` when it cannot be read, although the implementer may not edit that file. Teams that run agents at scale report that the cheapest control they have is an error message written as the instruction for what to do next.

Success is that every issue and every refusal Intent Verification Kit reports says what to do next and whose step it is, that a tool can read that as a field, and that a test keeps it so when new codes are added.

## Domain Context

- **Issue:** a problem `validate` or a check function reports about a file, with a code, a message and a line.
- **Refusal:** a command's answer when the workflow does not allow what was asked; exit code `1`.
- **Usage error:** a command's answer to wrong usage or a broken project file; exit code `2`.
- **Finding:** a rule the guard reports as broken, or a call the hook refuses.
- **Fix hint:** one or two sentences that say what to do next and who does it: the agent, or the owner with the command the owner runs.

## Outcomes

### Outcome: Every issue code has a fix hint
Each issue code that `openintend validate` or another command can report carries a fix hint, shown with the issue. The hint names the edit or the command that resolves it.

### Outcome: Every refusal and usage error says the next step
Each refusal and each usage error ends with what to do next and whose step it is. When the step is the owner's, it names the owner's command and tells the agent to stop.

### Outcome: No message tells the implementer to break a rule
No hint tells the implementer to edit a file the rules forbid them to edit or to run a command that is the owner's. The message for an unreadable `change.yaml` gives that step to the owner.

### Outcome: Tools can read the hint
Wherever a command has `--json`, each issue and the refusal carry the hint as a field of its own, apart from the message.

### Outcome: Hook and guard findings carry a hint too
Each call the hook refuses and each finding the guard reports names the rule and says what to do instead.

### Outcome: A test keeps it complete
A test fails when an issue code, a refusal or a finding has no fix hint, and the README's table of issue codes shows the hint for each code.

## Constraints

### Constraint: Exit codes and decisions are unchanged
What each command accepts and refuses, and every exit code, is the same as before. Only the text and the JSON gain the hint.

### Constraint: Hints are fixed text
A hint comes from the code, with names and paths filled in from the files. No model writes or rewrites it, and the same state always gives the same hint.

### Constraint: Existing JSON fields stay
Fields that `--json` output has today keep their names and meaning; the hint is added.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Applying a fix automatically. Rewording messages beyond adding the hint and correcting the one that breaks a rule. Translating messages. New issue codes or new checks.

## Ethical Considerations

The people affected are agents' users, who pay for every round an agent spends guessing, and owners, who are handed work that a clearer message would have kept with the agent. The harm to avoid is a hint that is wrong: an agent follows it with more confidence than it would follow a bare error. That is why no hint may point at an owner's command as something the agent runs, and why the test covers that rule as well as completeness.
