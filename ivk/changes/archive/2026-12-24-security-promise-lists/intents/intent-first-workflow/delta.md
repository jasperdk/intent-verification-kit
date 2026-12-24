# Delta: intent-first-workflow

## ADDED Outcomes

### Outcome: A security promise names what it covers and what it does not
An intent may hold two more elements, `## What Is Protected` and `## What Is Not Protected`. Writing either one is how an author marks the intent as making a security promise. The author names one asset, file or path the promise covers, or one limit it has, per list line. At `high`, `validate` then requires both lists and checks their form, not their content: list lines only, at least one, none ending open. *My call:* below `high` the two elements are accepted and not checked; an open ending is "etc.", "and so on" or "…".

### Outcome: A missing or open list is reported before the owner reads it
In an open change at `high`, one list without the other, an empty list, a line in a list that is not a list item, or an item that ends open is an error with its line, and `status` names fixing it, not the owner's approval. In a canonical intent each is a warning.

### Outcome: A delta adds or changes the lists
A delta writes either list with `## REPLACED What Is Protected` or `## REPLACED What Is Not Protected`, which adds the element where the canonical intent has none, and `validate` checks the merged intent.

### Outcome: The templates and the instructions ask for both
At `high`, the intent template `new` writes holds both headings after Constraints, and the delta template holds both as `## REPLACED` headings. Each comes with a comment saying to fill both when the change promises that something is protected and to delete both when it does not. `instructions` describes the two elements, what writing one means and the rule. *My call:* left empty, the headings are reported as an empty list, so the author decides once per high-risk change, for a new capability and for a delta alike.

### Outcome: The documentation says what the lists cost
`README.md` and `docs/` describe the two elements, the rule, its issues and the questions `new` asks for them, and say the cost: high-risk intents get longer for the owner to read, and a list of what is protected reads as complete, which is why the list of what is not protected goes with it. They also say that `validate` checks the lists' form, not that each line names a real asset.

## MODIFIED Outcomes

### Outcome: An intent holds outcomes, not scenarios
`validate` accepts an intent-driven intent file with the six elements above and the two optional elements of a security promise, What Is Protected and What Is Not Protected, and reports a scenario heading or a GIVEN, WHEN or THEN list line in it as an error.

## ADDED Constraints

### Constraint: Cheap where it does not help
An intent with neither list gets no new issue at any risk, and no command asks a person for a new step. The lists hold no items: no criterion serves them, and the gates, the approval by hash and the acceptance work as before.

### Constraint: Earlier intents stay valid
A canonical, archived or open intent written before this change gets no new issue, and an open `intent` gate stays open.
