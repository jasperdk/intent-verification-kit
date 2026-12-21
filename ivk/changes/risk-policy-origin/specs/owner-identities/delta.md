# Spec delta: owner-identities

## ADDED Criteria

### Criterion: The guard asks GitHub about a request with read access only
Serves: GitHub says who marked a request
Where the base branch's policy requires a request at a class, the guard SHALL ask GitHub what each request a pull request relies on is and in which repository, who added and removed the label `ivk-request` and when, who changed its title or text and when, and how it was closed, judged by the owners on the base branch; the guard workflow `ivk hooks install` writes SHALL add read access to issues and no other permission.

#### Scenario: The workflow for a request key
- GIVEN a project with owners and `risk.standard.request: required`
- WHEN `ivk hooks install` writes the guard workflow
- THEN its permissions are those for a project with owners plus `issues: read`, and none other
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"`

## ADDED Constraint Checks

### Constraint: Not knowing a request fails
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"`
