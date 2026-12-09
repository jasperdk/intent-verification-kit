# Spec delta: ci

## MODIFIED Criteria

### Criterion: The documents say what CI runs
Serves: The documents say what CI does, The time saved is visible
The documentation (`docs/ci.md`, linked from `README.md`) and `CLAUDE.md` SHALL describe the CI steps and `verify --results`, the page of `openintend verify` SHALL document the option, and `docs/ci.md` SHALL state CI's duration before and after this change, from named runs.

#### Scenario: The documents
- GIVEN `docs/ci.md`, the page of `openintend verify` and `CLAUDE.md`
- WHEN they are read
- THEN `docs/ci.md` and `CLAUDE.md` both name `--results` and the left-out invariant tests, and the page of `openintend verify` documents the option
- CHECK: `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"`

#### Scenario: The time saved
- GIVEN `docs/ci.md`
- WHEN it is read
- THEN it states a duration before and one after, each with the link of a real run
- CHECK: `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"`
