# Delta: loops

## ADDED Outcomes

### Outcome: A loop gets three rounds unless someone sets another number
A new change gets a budget of 3 rounds when neither the project's `config.yaml` nor
`ivk new --max-rounds` gives one. Of the 93 changes archived here by 18 December 2026,
91 used two rounds or fewer. A project that `ivk init` creates holds the setting in its
`config.yaml` as `loop.max_rounds: 3`, with a comment saying what it sets, so a person
finds the default where the project's other settings are.

### Outcome: The budget is shown with where it is set
Where the owner reads the budget, in the approve prompt, the text names the change's
own number and that it is `loop.max_rounds` in the change's `change.yaml`. The help of
`--max-rounds` and the documentation give 3 as the default and name the three places
to set another number: the project's `config.yaml`, `ivk new --max-rounds`, and the
change's `change.yaml` before the owner approves it. No text gives 20 as the default.

## ADDED Constraints

### Constraint: Budgets already set stay as they are
A change whose `change.yaml` already holds `loop.max_rounds` keeps that number, and its
approval stays valid: nothing rewrites an approved file. A project whose `config.yaml`
sets `loop.max_rounds` keeps its number. A change without the key still has no budget
and is never stopped for one. More rounds still come only from the owner approving
again.
