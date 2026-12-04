# Delta: shift-handover

## ADDED Criteria

### Criterion: The note lists cancelled tasks apart
Serves: The next shift knows what is left
The handover note SHALL list the title of every cancelled task after the open tasks, under the line "Cancelled:".

#### Scenario: One task open, one cancelled
- GIVEN the tasks "Restock gloves" (open) and "Order masks" (cancelled)
- WHEN the handover note is printed
- THEN "Order masks" appears under "Cancelled:", after "Restock gloves"
- CHECK: `node --test --test-name-pattern="cancelled tasks" handover.test.js`

## REMOVED Assumptions

### Assumption: Cancelled tasks are left off
The amended outcome asks for cancelled tasks.
