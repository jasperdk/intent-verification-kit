# Spec delta: decision-prompts

## MODIFIED Criteria

### Criterion: The documentation states the rule and the prompts
Serves: A person is asked only when there is a real choice, The summary is in the prompt
The documentation (`README.md` and the pages under `docs/`) SHALL state when an acceptance is asked and describe the three prompts; the walkthrough's README SHALL be replayable with the prompts as they are; the invariant list SHALL quote sentences the documentation holds.

#### Scenario: The walkthrough and the invariant list follow the README
- GIVEN the documentation, the walkthrough and the invariant list
- WHEN the walkthrough is replayed and the invariant list is checked against the documentation
- THEN the replay passes with numbered answers and every quoted sentence is in the README or a page under `docs/`
- CHECK: `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts`
