# Spec delta: ci

## MODIFIED Criteria

### Criterion: The local rule holds
Serves: The local rule is unchanged
Without `IVK_TEST_RESULTS` and its old name `OPENINTEND_TEST_RESULTS`, `npm test` SHALL run every test, the nested repository `verify` test included, with no extra reporter, and `CLAUDE.md` SHALL still ask for build, test, `validate` and `verify`.

#### Scenario: The local configuration
- GIVEN `vitest.config.ts`, `package.json` and `CLAUDE.md`
- WHEN they are read without the variable set
- THEN no reporter or exclusion is added, the test script is `vitest run`, and the four commands are required
- CHECK: `npx vitest run tests/ci.test.ts -t "the local rule"`

## MODIFIED Assumptions

### Assumption: The nested repository verify test is skipped in CI
`project: this repository verifies` runs every canonical check from inside the suite. In CI the verify step answers the same question in the same job, so the test is skipped when `IVK_TEST_RESULTS`, or its old name `OPENINTEND_TEST_RESULTS`, is set. Locally it runs as before.
