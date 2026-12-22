# Spec delta: owner-identities

## ADDED Criteria

### Criterion: This repository's owners are named
Serves: This repository names its owners
This repository's `ivk/config.yaml` SHALL name at least one owner under `owners`, and its guard workflow SHALL be the one `ivk hooks install` writes for a project with owners.

#### Scenario: The names and the workflow
- GIVEN this repository's `ivk/config.yaml` and `.github/workflows/ivk-guard.yml`
- WHEN the owners are read and the workflow is compared with the one `ivk hooks install` writes
- THEN at least one owner is named and the workflow is the one for a project with owners
- CHECK: `npx vitest run tests/self.test.ts -t "this repository names its owners"`
