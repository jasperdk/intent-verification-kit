# Delta: intent-first-workflow

## ADDED Outcomes

### Outcome: A security promise names what it covers and what it does not
An intent may hold two elements after Constraints: `## What Is Protected` and `## What Is Not Protected`. Writing either one is how an author marks the intent as making a security promise. At `high`, `validate` then requires both, each a closed list: list lines only, at least one, each naming one asset, file or path the promise covers, or one limit it has. *My call:* below `high` the two elements are accepted and not checked; a delta changes them with `## REPLACED`, and the merged intent is what is checked.

### Outcome: A missing or open list is reported before the owner reads it
In an open change at `high`, one list without the other, an empty list, or a line in a list that is not a list item is an error with its line, and `status` names fixing it, not the owner's approval. *My call:* an item that ends open ("etc.", "and so on", "…") is the same error. In a canonical intent each is a warning.

### Outcome: The template and the instructions ask for both
At `high`, the intent template `new` writes holds both headings, with a comment saying to fill both when the change promises that something is protected and to delete both when it does not. `instructions` describes the two elements, what writing one means and the rule. *My call:* left empty, the headings are reported as an empty list, so the author decides once per high-risk change.

### Outcome: The documentation says what the lists cost
`README.md` and `docs/` describe the two elements, the rule, its issues and the questions `new` asks for them, and say the cost: high-risk intents get longer for the owner to read, and a list of what is protected reads as complete, which is why the list of what is not protected goes with it.

## ADDED Constraints

### Constraint: Cheap where it does not help
An intent with neither list gets no new issue at any risk, and no command asks a person for a new step. The lists hold no items: no criterion serves them, and the gates, the approval by hash and the acceptance work as before.

### Constraint: Earlier intents stay valid
A canonical, archived or open intent written before this change gets no new issue, and an open `intent` gate stays open.
