# Spec: shift-handover

## Criteria

### Criterion: The note lists open tasks
Serves: The next shift knows what is left
The handover note SHALL list the title of every open task, one per line, and SHALL NOT list a task that is done.

#### Scenario: One task open, one done
- GIVEN the tasks "Restock gloves" (open) and "Count stock" (done)
- WHEN the handover note is printed
- THEN it lists "Restock gloves" and not "Count stock"
- CHECK: `node --test --test-name-pattern="open tasks" handover.test.js`

## Constraint Checks

### Constraint: Read only
- CHECK: `node --test --test-name-pattern="leaves the tasks unchanged" handover.test.js`
- BASELINE: the note never wrote to the task list; the test predates this change

## Assumptions

### Assumption: Cancelled tasks are left off
The intent does not mention cancelled tasks. They are left off the note, because nobody on the next shift has to act on them.
