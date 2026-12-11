# Spec delta: project-init

## MODIFIED Criteria

### Criterion: init is safe to run again
Serves: Running it again is safe, Nothing existing is lost
In a folder that is already a project, `init` SHALL create only what is missing,
replace its block only when its text differs from this version's, keep every byte
outside its markers, never overwrite `config.yaml`, the ledger, an intent or a change,
and say what it did or that nothing needed doing.

#### Scenario: A second run does nothing
- GIVEN a folder where `ivk init` has run
- WHEN it runs again
- THEN it exits 0, says nothing needed doing, and no file changed
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"`

#### Scenario: An existing project keeps its files
- GIVEN a project with its own config.yaml, a ledger line, an intent and a change, and no AGENTS.md
- WHEN `ivk init --risk high` runs
- THEN those files are unchanged, AGENTS.md is created and a note says --risk was not applied
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"`

#### Scenario: An outdated block is replaced and the rest is kept
- GIVEN an AGENTS.md with text before and after an Intent Verification Kit block whose text is old
- WHEN `ivk init` runs
- THEN the block is the current one and the text outside the markers is byte for byte the same
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"`

#### Scenario: An AGENTS.md without a block
- GIVEN an AGENTS.md with the project's own text and no markers
- WHEN `ivk init` runs
- THEN the block is appended and the existing text is kept as it was
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"`
