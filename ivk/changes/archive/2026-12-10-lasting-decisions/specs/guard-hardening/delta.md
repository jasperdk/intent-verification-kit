# Spec delta: guard-hardening

## ADDED Criteria

### Criterion: An archive and a moved item are the only exceptions
Serves: No finding is lost, Never an agent-settable bypass
The guard SHALL report a closed intent gate as a notice only for a change whose files are untouched and whose canonical text moved only through the pull request's own archive, and the hook SHALL let an agent edit only the files under `intents/` of a change whose approved items another archive moved.

#### Scenario: Every other closed gate is a finding
- GIVEN a pull request whose archive closes the gate of another change
- WHEN it also edits a file of that change, or the canonical text by hand
- THEN the guard fails as before, with or without the label
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes|canonical text the archive did not write|the label does not turn an edited change"`

#### Scenario: Every other approved file is protected
- GIVEN a change whose gate is open or closed for another reason, and one with a moved item
- WHEN an agent edits the intents of the first and the `change.yaml` of the second
- THEN both are refused as before, and no edit of the first makes the hook let it through
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason|change.yaml stays protected|an agent cannot open the door"`
