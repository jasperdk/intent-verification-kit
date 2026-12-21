# Spec delta: owner-identities

## ADDED Criteria

### Criterion: The guard asks GitHub about a request with read access only
Serves: GitHub says who made a request
Where the base branch's policy has `request` at a class, the guard SHALL ask GitHub who opened each request a pull request relies on, who changed its title or text and how it was closed, and the guard workflow `ivk hooks install` writes SHALL add read access to issues and no other permission.

#### Scenario: The workflow for a request rule
- GIVEN a project with owners and `risk.standard.intent: request`
- WHEN `ivk hooks install` writes the guard workflow
- THEN its permissions are those for a project with owners plus `issues: read`, and none other
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request rule reads issues and nothing more"`

## ADDED Constraint Checks

### Constraint: Not knowing a request fails
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"`
