# Spec delta: untrusted-pull-requests

## ADDED Criteria

### Criterion: The guard's job gains read access to pull requests only
Serves: Nothing gets weaker
The guard workflow the tool writes SHALL ask for no permission other than reading the repository's contents, and, only where the project names owners, reading pull requests. It SHALL write nothing, keep no credential in a checkout, and hand the job's token to no step that runs before the pull request is read or that the pull request's files can start.

#### Scenario: The rights of the guard's job
- GIVEN the guard workflow the tool writes with and without owners named
- WHEN its permissions and steps are read
- THEN neither asks to write anything, both keep no credentials in a checkout, only the one with owners asks to read pull requests, and only its guard step gets the token
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the guard's job gains no other right"`
