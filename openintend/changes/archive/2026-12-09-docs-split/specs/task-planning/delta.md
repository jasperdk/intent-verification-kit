# Spec delta: task-planning

## MODIFIED Criteria

### Criterion: The documentation says a task list is optional
Serves: The documentation presents tasks as a choice
The documentation (`README.md` and the pages under `docs/`), `instructions tasks`, `CLAUDE.md` and the walkthrough SHALL say that a task list is optional for an intent-first change and when one is worth writing (several pull requests, or workers that run in parallel), and SHALL NOT say that `new` writes one or that tasks are a step every change goes through.

#### Scenario: The README and the agent instructions
- GIVEN `docs/workflow.md`, `docs/commands/status.md`, `CLAUDE.md` and `examples/handover/README.md`
- WHEN they are read
- THEN the workflow page and `CLAUDE.md` say a task list is optional and when to write one, the workflow page says `new` writes neither file, the page of `status` says when it shows the count, and the walkthrough does not mention `tasks.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"`

#### Scenario: The tool's own explanation
- GIVEN the explanation `instructions tasks` prints
- WHEN it is read
- THEN it says the task list is optional, names both reasons to write one, and says `new` does not write it
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"`

#### Scenario: The walkthrough still replays
- GIVEN the walkthrough README, which no longer says `new` writes a task list
- WHEN its commands are replayed from `new` to `ledger`
- THEN every step gives the output the README shows
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: The guidance says when a design is worth writing
Serves: The guidance says when a design is worth writing
`instructions design`, the documentation (`README.md` and the pages under `docs/`) and `CLAUDE.md` SHALL say that a design is optional for an intent-first change, that the size of the change and its risk decide it, what calls for one (several modules; an interface, file format or exit code; decisions a reader would guess; high risk unless trivial), that a change without one is built from its intent and spec, and that where a change has a design and a task description differs from it the design wins. The walkthrough SHALL NOT say that `new` writes a design.

#### Scenario: The tool's own explanation
- GIVEN the explanation `instructions design` prints
- WHEN it is read
- THEN it says the design is optional, names size and risk, several modules and high risk, says `new` does not write it, that a change without one is built from its intent and spec, and that the design wins over a task description
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"`

#### Scenario: The README, the agent instructions and the walkthrough
- GIVEN `docs/workflow.md`, the rest of the documentation, `CLAUDE.md` and `examples/handover/README.md`
- WHEN they are read
- THEN the workflow page and `CLAUDE.md` say what the tool's explanation says, the documentation no longer lists `design.md` among the files `new` writes, and the walkthrough does not mention `design.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"`

#### Scenario: The walkthrough still replays
- GIVEN the walkthrough README, which no longer says `new` writes a design
- WHEN its commands are replayed from `new` to `ledger`
- THEN every step gives the output the README shows
- CHECK: `npx vitest run tests/walkthrough.test.ts`
