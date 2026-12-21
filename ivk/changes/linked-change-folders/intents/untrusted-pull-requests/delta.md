# Delta: untrusted-pull-requests

## REPLACED Intent

Once the repository is public, anyone can open a pull request. A security check found no way to run their code in the guard's job, but they can get a green guard on changes it promises to stop, or mislead the owner at the prompt.

Success is that a green guard and a prompt mean what the owner reads in them.

A change folder that a pull request turns into a link inside the project is no finding today, and the tool does not agree on what such a folder is. The guard counts it as an open change; `ivk status`, `ivk verify`, `ivk validate` and the request check (`risk-policy`, "One request, one change") skip it; `ivk gate` and every command that names the change read through it. The reviews of `refused-record-bound` and `risk-policy-origin` found no way around a rule through this, but each new rule must handle links again. Success is also one answer, everywhere: a change folder is a plain folder, and nothing in the project folder is a link a pull request adds.

## ADDED Outcomes

### Outcome: A change folder is a plain folder
An entry directly under `ivk/changes/`, other than `archive`, that is a link is no change folder, wherever it leads. `ivk status`, `ivk verify`, `ivk validate`, the request check and the guard list the same open changes, and none of them lists it. A command that names it (`status`, `gate`, `verify`, `loop`, `block`, `archive`) exits `2`, saying the change folder is a link and to put the folder itself there. `validate` reports it as an error. *My call (recommended):* refuse, not follow; no use of a linked change folder is known, and following it everywhere keeps the question open for each new rule.

### Outcome: Nothing in the project folder is a link
The guard fails, with or without the label, when a pull request makes the project folder, or anything in it, a link that the base did not have, also one that stays inside the project and leads to the same contents. The finding names the path and says to put the folder or file itself there. A link the base already holds is not the pull request's doing: the guard leaves it as today, and `validate` reports a linked change folder. *My call (recommended):* the whole project folder, not only change folders: nothing the tool writes there is a link, and one rule is easier to keep than a list.

## ADDED Constraints

### Constraint: Findings behind a link stay
A pull request that edits a change's `refused.yaml`, `loop.yaml` or an approved file through a linked change folder still gets each finding it gets today, beside the new one.

## MODIFIED Constraints

### Constraint: Honest work passes as before
The guard gives no pull request merged here before a new finding. Being behind is no finding. Links outside the project folder that stay within the project stay allowed.

## REPLACED Out of Scope

What still cannot be held:

- The label covers what is pushed after it: the owner merges what they read. Where a project names its owners, `owner-identities` ends that when someone else pushes.
- Look-alike letters are not marked.
- The guard binds only as a required check, and another workflow may use its name: the documentation says what to set.
- The hook does not follow scripts, aliases, variables or settings, and it does not refuse making a link; the guard binds.
- Outside the project folder, a hook's file, a zone path or a file an owner's step runs is judged as before: only a link out of the project fails.
