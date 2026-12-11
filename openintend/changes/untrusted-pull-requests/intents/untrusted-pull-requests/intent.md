# Untrusted pull requests

## Intent

Once the repository is public, anyone can open a pull request. A security check found no way to run their code in the guard's job. But they can get a green guard on changes it promises to stop, or mislead the owner at the prompt.

Success is that a green guard and a prompt mean what the owner reads in them, whoever wrote the pull request.

## Domain Context

- **Guard:** compares a pull request with its base branch.
- **Hook:** refuses an agent's command or edit.
- **Zone:** a path only an approved high-risk change may touch.
- **Label:** `owner-step`, which only the owner adds.

## Outcomes

### Outcome: Today's rules count
The guard applies the rules its base branch has today, also to a pull request started before them.

### Outcome: Nothing protected is out of sight
The guard fails when anything in the project folder, or a hook's file, becomes a link out of the project, when the guard's workflow becomes a link, or when the project folder gets a submodule. In a zone, submodules and committed packages count as changed files.

### Outcome: Another target means another judgement
When a pull request is pointed at another branch, the guard judges it again.

### Outcome: The prompt hides nothing
Before a decision, invisible characters and terminal codes are shown as visible marks, so no text can erase or imitate what the tool says. The prompt says where an intent holds a comment.

### Outcome: The guard's output is its own
No text from a pull request can look like a line of the guard or act as a command in the CI log.

### Outcome: A notice says what the label covered
It names each added decision, who it says made it, and any approved file changed beside it. *My call (recommended):* this, not a label that ends at the next push, which needs a job that may write.

### Outcome: Weaker defaults are visible
Lowering the default risk, or no longer requiring replays, is a finding the label covers.

### Outcome: The hook sees through common disguises
It refuses a protected file's name in other capitals; an owner-only command behind a common program or in quoted text the shell runs; and other ways to add the label or skip the pre-push check. Its page promises no more. *My call (recommended):* include it; it is small.

## Constraints

### Constraint: Honest work passes as before
The guard's new rules add no finding to any pull request merged here before. Being behind is no finding. Other links inside the project stay allowed.

### Constraint: Nothing gets weaker
Today's findings and refusals remain, and the guard's job gains no rights. Of the new findings the label covers only a weaker default.

### Constraint: The words stay the author's
Prompts add only the marks and the note, also where `decision-prompts` says a new capability is shown as before. What an approval covers does not change.

## Out of Scope

What still cannot be held:

- The label covers what is pushed after it: the owner merges what they read.
- Look-alike letters are shown as they are.
- The guard binds only as a required check, and another workflow may use its name: the documentation says what to set.
- The hook does not follow scripts, aliases, variables or settings.

## Ethical Considerations

The harm is false comfort: approving what one was not shown. The opposite harm is refusing a newcomer's honest work, so every finding says what to do.
