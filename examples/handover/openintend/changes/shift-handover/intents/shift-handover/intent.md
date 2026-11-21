# Shift handover

## Intent

When a shift ends, the next shift needs to know what is on the task list. Today that
is passed on by word of mouth and things are forgotten. Print a handover note from
the task list so that nothing depends on memory.

## Domain Context

- **Task:** something the team does during a shift. It has a title and is either done
  or not done.
- **Handover note:** the text the outgoing shift leaves for the incoming one.

## Success Criteria

### Criterion: The note lists the tasks
The handover note SHALL list every task title, one per line.

#### Scenario: Two tasks on the list
- GIVEN the tasks "Restock gloves" (not done) and "Count stock" (done)
- WHEN the handover note is printed
- THEN it lists every task title: "Restock gloves" and "Count stock"

## Validation

Run the scenario as an automated test. Check that printing the note does not change
the task data.

## Constraints

### Constraint: Task data is left untouched
Printing a handover note never changes the task list.
