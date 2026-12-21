# Spec delta: documentation

## MODIFIED Criteria

### Criterion: The canonical intents point at the documentation
Serves: Canonical intents point at the documentation
Every outcome and constraint of a canonical intent in the new format that says the
README documents, describes, shows or states something SHALL be re-pointed to the
documentation by a delta of this change, or SHALL belong to a capability archived on or
after the day this change was drafted (see the assumption), whose statement the
documentation meets. The README is the `README.md` at the repository root: a mention
of another file named README, as a path with a folder before `README.md` (such as
`ivk/README.md`, `examples/handover/README.md` or `evals/README.md`), SHALL not make an
outcome or constraint a README statement.

#### Scenario: Each README statement is re-pointed or met
- GIVEN the canonical intents in the new format, and this change's deltas while it is open
- WHEN each outcome and constraint that names the README, not counting a path to another file named README, is read
- THEN it is re-pointed by a delta, says "documentation" or `docs/` itself, or belongs to a capability archived on or after the change's `created` date and not touched by a delta of this change
- CHECK: `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"`
- REPLAY: none (its test is beside its code: the rule this change makes is the test's own reading of the README, so on the code at red the present test file is already the new code)

#### Scenario: Another file named README
- GIVEN outcome texts that say "the README", `README.md`, `ivk/README.md` beside "the README", only `ivk/README.md`, only `examples/handover/README.md` and `evals/README.md`, and only a README in another folder
- WHEN each is read for whether it names the README
- THEN the first three name the README and the last three do not
- CHECK: `npx vitest run tests/docs.test.ts -t "names README.md still names the README"`
- REPLAY: none (its test is beside its code: the rule this change makes is the test's own reading of the README, so on the code at red the present test file is already the new code)
