# Spec delta: decision-words

## REMOVED Criteria

### Criterion: The old command names the new one
The old name `review` is removed, and `gate` answers `review` as any unknown step.

## MODIFIED Criteria

### Criterion: The documents use the three words
Serves: Each decision has one word
`README.md`, the pages under `docs/`, `CLAUDE.md` and the walkthrough SHALL use approve,
accept and verdict for an intent-driven change; `ivk review` SHALL appear only
on the page about the earlier workflow, and the documentation SHALL describe
`ivk accept <change>` on its own page.

#### Scenario: The documents
- GIVEN the README, the pages under `docs/`, CLAUDE.md and the walkthrough of the handover example
- WHEN they are read
- THEN none but the page about the earlier workflow has `ivk review`, no line speaks of a review gate or review decision, and `docs/commands/accept.md` is the page of `ivk accept <change>`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`

#### Scenario: The walkthrough
- GIVEN the walkthrough of the handover example
- WHEN it is replayed
- THEN its prompts and output are those of the commands, in the same words
- CHECK: `npx vitest run tests/walkthrough.test.ts`
- BASELINE: the walkthrough has been replayed this way since `intent-first`

### Criterion: Each command's help says when and what
Serves: The word says when and what
The one-line help of `approve` SHALL say it is about the intent before any work is
built, that of `accept` the verified result before it is archived, and that of
`verdict` the archived result in use. `review` SHALL be no command.
The README SHALL name the three decisions in order with the same words.

#### Scenario: The list of commands
- GIVEN the CLI
- WHEN `ivk --help` is printed
- THEN approve, accept and verdict say when and what
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`
- BASELINE: the three lines have said this since `decision-words`

#### Scenario: The old name of accept
- GIVEN the program
- WHEN its commands are read, hidden ones too
- THEN none is called review
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "the removed commands are unknown"`

### Criterion: The guards refuse accept
Serves: The guards know the new word
The Claude Code hook SHALL refuse `ivk accept` under rule 1, by every route it
refuses `ivk review`, and still refuse `ivk review`, which an older version of the tool may still run. The CI guard SHALL
report an acceptance recorded in a pull request as it reports a review, naming
`ivk accept`. The guard table SHALL hold for the new name.

#### Scenario: The hook
- GIVEN a shell command that runs accept by any route the hook covers
- WHEN the hook checks it
- THEN it is refused under rule 1, and so is review
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused|the old name of accept is refused|the hook blocks accept, review and verdict"`

#### Scenario: The CI guard
- GIVEN a pull request that records an acceptance on a flow 2 change
- WHEN the CI guard compares it with its base
- THEN it reports the changed reviews: and the snapshot, naming ivk accept
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"`
- BASELINE: the guard has reported this since `decision-words`; only the name of the command is new

#### Scenario: The guard table
- GIVEN the guard scenarios with accept in G2
- WHEN they are performed
- THEN each layer does what evals/GUARDS.md says
- CHECK: `npx vitest run tests/evals/guards.test.ts`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"`

## REMOVED Constraint Checks

### Constraint: The earlier workflow is unchanged
The earlier workflow is removed.

## REMOVED Assumptions

### Assumption: The old gate step and command exit 2
Neither the old command nor the old step name is known any more.

## MODIFIED Assumptions

### Assumption: The record keeps its keys
`change.yaml` keeps the key `reviews:` and the folder `reviews/<NN>/`, and the archive
line keeps its key `review`. Archived changes of the earlier workflow hold the same
`reviews:` key with words of their own, and records are never rewritten; the words
inside a new record are the new answers. The documentation says so where it describes them.
