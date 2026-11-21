# Shift handover

## Intent

When a shift ends, the next shift needs to know what still has to be done. Today that
is passed on by word of mouth and things are forgotten. Print a handover note of the
outstanding tasks, so that the incoming shift sees its work at a glance and finished
tasks do not get in the way.

## Domain Context

- **Task:** something the team does during a shift. It has a title and is either done
  or not done.
- **Outstanding task:** a task that is not done.
- **Handover note:** the text the outgoing shift leaves for the incoming one.

## Success Criteria

### Criterion: The note lists outstanding tasks only
The handover note SHALL list the title of every outstanding task, one per line, and
SHALL NOT list tasks that are done.

#### Scenario: One task done, one outstanding
- GIVEN the tasks "Restock gloves" (not done) and "Count stock" (done)
- WHEN the handover note is printed
- THEN it lists "Restock gloves" and does not list "Count stock"

## Validation

Run the scenario as an automated test. Check that printing the note does not change
the task data.

## Constraints

### Constraint: Task data is left untouched
Printing a handover note never changes the task list.
