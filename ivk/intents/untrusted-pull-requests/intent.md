# Untrusted pull requests

## Intent

Once the repository is public, anyone can open a pull request. A security check found no way to run their code in the guard's job, but they can get a green guard on changes it promises to stop, or mislead the owner at the prompt.

Success is that a green guard and a prompt mean what the owner reads in them.

The reviews of `refused-record-bound` and `risk-policy-origin` found that a change folder a pull request turned into a link inside the project was no finding, and that the tool's lists of changes did not agree on such a folder: some counted it as an open change, others left it out. They found no way around a rule through this, but each new rule had to handle links again. Success is also one answer, everywhere: a change folder is a plain folder, and nothing in the project folder is a link a pull request adds.

## Domain Context

- **Guard:** compares a pull request with its base branch.
- **Hook:** refuses an agent's command or edit.
- **Zone:** a path for approved high-risk changes only.
- **Label:** `owner-step`, added only by the owner.

## Outcomes

### Outcome: Today's rules count
The guard applies the rules its base branch has today, also to a branch that started before them.

### Outcome: Nothing protected is out of sight
The guard fails when the project folder, anything in it, a hook's file, a zone path or a file an owner's step runs, or any folder above one of them, becomes a link out of the project; when the guard's workflow, or a folder above it, becomes a link at all; or when the project folder becomes or gets a submodule. In a zone, submodules and committed packages count as changed files.

### Outcome: Another target means another judgement
When a pull request is pointed at another branch, the guard judges it again.

### Outcome: The prompt hides nothing
Invisible characters and terminal codes are shown as visible marks, so no text can erase or imitate the tool's own. The prompt says where an intent holds a comment.

### Outcome: The guard's output is its own
No text from a pull request can look like a line of the guard or act as a command in the CI log.

### Outcome: A notice says what the label covered
It names each added decision, who it says made it and any approved file changed beside it. *My call (recommended):* not a label that ends at the next push, which needs write access.

### Outcome: Weaker defaults are visible
Lowering the default risk, or no longer requiring replays, is a finding the label covers.

### Outcome: The hook sees through common disguises
It refuses a protected file's name in other capitals; an owner-only command behind a common program or in quoted text the shell runs; and other ways to add the label or skip the pre-push check. Its page promises no more. *My call (recommended):* include it; it is small.

### Outcome: A change folder is a plain folder
An entry directly under `ivk/changes/`, other than `archive`, that is a link is no change folder, wherever it leads. `ivk status`, `ivk verify`, `ivk validate`, the request check and the guard list the same open changes, and none of them lists it. A command that names it (`status`, `gate`, `verify`, `loop`, `block`, `archive`) exits `2`, saying the change folder is a link and to put the folder itself there. `validate` reports it as an error.

### Outcome: Nothing in the project folder is a link
The guard fails, with or without the label, when a pull request makes the project folder, or anything in it, a link that the base did not have, also one that stays inside the project and leads to the same contents. The finding names the path and says to put the folder or file itself there. A link the base already holds is not the pull request's doing: the guard does not report it, and `validate` reports a linked change folder as an error.

## Constraints

### Constraint: Honest work passes as before
The guard gives no pull request merged here before a new finding. Being behind is no finding. Links outside the project folder that stay within the project stay allowed.

### Constraint: Nothing gets weaker
Today's findings and refusals remain. The guard's job gains no rights, except read-only access to what GitHub records about a pull request, where `owner-identities` needs it to see who added the label. The label covers zone findings as today; of the new kinds it covers only a weaker default.

### Constraint: Forks wait for this
The guard is opened to pull requests from forks, as `guard-gaps` plans, only after this change is on `main`.

### Constraint: The words stay the author's
Prompts add only the marks and the note, also where `decision-prompts` says a new capability is shown as before. What an approval covers does not change.

### Constraint: Findings behind a link stay
A pull request that edits a change's `refused.yaml`, `loop.yaml` or an approved file through a linked change folder still gets each finding it got before this change, beside the new one.

## Out of Scope

What still cannot be held:

- The label covers what is pushed after it: the owner merges what they read. Where a project names its owners, `owner-identities` ends that when someone else pushes.
- Look-alike letters are not marked.
- The guard binds only as a required check, and another workflow may use its name: the documentation says what to set.
- The hook does not follow scripts, aliases, variables or settings, and it does not refuse making a link; the guard binds.
- Outside the project folder, a hook's file, a zone path or a file an owner's step runs is judged as before: only a link out of the project fails.

## Ethical Considerations

The harm is false comfort: approving what one was not shown. The opposite is refusing honest work, so every finding says what to do.
