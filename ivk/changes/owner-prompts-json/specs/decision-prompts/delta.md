# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: An owner prompt is printed on request
Serves: An owner prompt can be read as JSON
`ivk show <change> --prompt approve|accept|verdict --json` SHALL print as JSON everything
the step would show and offer for the change, from its first line to its last question:
for an approval the outcomes and constraints with their text, what the approval changes
and the digest; for an acceptance the verify run, whether the files are the verified
ones, the counts, every row no check shows with its reason and the assumptions; for a
verdict the ledger row, the current verdict and the outcomes; for each, the answers and
the reasons on offer with what each leads to. It SHALL need no terminal and ask nothing.
Without `--json` it SHALL print the same as text. Where the step would refuse because of
the change, it SHALL print that reason and exit `1`.

#### Scenario: The approval prompt as JSON
- GIVEN a change with a new capability whose intent waits for approval
- WHEN its approval prompt is read as JSON
- THEN it holds each outcome and constraint with its text, the digest the approval would record, every line the prompt shows, that a name is asked, and Approve and Do not approve with what each leads to
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt as JSON"`

#### Scenario: The approval prompt of a change to an existing capability
- GIVEN a change that alters one outcome of a canonical capability and adds another
- WHEN its approval prompt is read as JSON
- THEN the added outcome is there with its text, the altered one is marked changed, and the lines hold what differs
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt of a change to an existing capability"`

#### Scenario: The acceptance prompt as JSON
- GIVEN a verified high-risk change with one constraint no check shows and one assumption
- WHEN its acceptance prompt is read as JSON
- THEN it holds the verify run, that the files are the verified ones, the counts, the unchecked row with its reason, the assumption, and the three answers each with what it leads to and the reasons it offers
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt as JSON"`

#### Scenario: The acceptance prompt after the files changed
- GIVEN a verified change, and a file of the project written after its verify run
- WHEN its acceptance prompt is read as JSON
- THEN the files are said to have changed since the run
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt after the files changed"`

#### Scenario: The verdict prompt as JSON
- GIVEN an archived change with an outcome and an earlier verdict in the ledger
- WHEN its verdict prompt is read as JSON
- THEN it holds the ledger row, the current verdict with its note, the outcome with its text, and met, partly and missed, the last two with a reason per outcome
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the verdict prompt as JSON"`

#### Scenario: Without --json the prompt is text
- GIVEN a change whose approval prompt can be shown
- WHEN it is shown without `--json`
- THEN the output is the prompt's lines, then its answers numbered as the terminal offers them
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "without --json the prompt is text"`

#### Scenario: A change the step would refuse
- GIVEN a change that changes nothing, a change whose intent is approved and whose loop runs, a change with no verify run, and a name that is not archived
- WHEN the approval, approval, acceptance and verdict prompts are read
- THEN each exits 1 with the reason the step gives, and with `--json` prints the error object
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "a change the step would refuse"`

#### Scenario: It needs no terminal and asks nothing
- GIVEN input that is not a terminal and holds an answer
- WHEN each prompt is read through the binary
- THEN it exits 0 and the answer is not read as one
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "it needs no terminal and asks nothing"`

#### Scenario: A step that is not one
- GIVEN an open change
- WHEN `--prompt` names `review`, or the change does not exist
- THEN it exits 2
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "a step that is not one"`

### Criterion: The terminal and the JSON come from one source
Serves: The JSON and the terminal say the same
What `approve`, `accept` and `verdict` print and offer SHALL be what the prompt's JSON holds:
a test SHALL fail when a prompt shows or offers something the JSON lacks, or the other way round.

#### Scenario: The terminal shows and offers what the JSON holds
- GIVEN a change for each step, and every answer of each
- WHEN the step is run at a terminal and answered, and the prompt is read as JSON
- THEN the terminal printed the JSON's lines before the first question, offered its answers in order with what each leads to, and after each answer offered its reasons
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"`

#### Scenario: The JSON holds nothing the terminal does not show
- GIVEN the prompts of the scenarios above
- WHEN each fact of the JSON is looked for in its lines
- THEN every outcome, constraint, text, digest, run, count, row, assumption, verdict and path is in them
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the JSON holds nothing the terminal does not show"`

### Criterion: The prompt shapes have schemas and a page
Serves: The prompt shapes have schemas and a page
Each of the three shapes SHALL have a JSON Schema under `schemas/json/` in the package, and
the page of `show` and the library page SHALL name them.

#### Scenario: Each prompt matches its schema
- GIVEN the prompts of the scenarios above and a refusal
- WHEN each is validated against its schema
- THEN each is valid, and a prompt of one step is not valid against the schema of another
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "each prompt matches its schema"`

#### Scenario: The pages name the schemas
- GIVEN the page of `show` and the library page
- WHEN they are read
- THEN each names the three schemas, and the package holds them
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the pages name the schemas"`

### Criterion: Reading a prompt records nothing
Serves: Reading a prompt records nothing
Reading a prompt SHALL write no file, commit, push or open nothing, and give no way to
answer. `approve`, `accept` and `verdict` SHALL still need a terminal. The tool-call hook
SHALL let an agent read a prompt. The pages SHALL say that a tool which shows a person
less than this output, or other words, lets them decide on what they did not see, and that
the output gives a tool that answers for a person nothing to answer with.

#### Scenario: Reading a prompt writes nothing
- GIVEN a project in a git repository with a change for each step
- WHEN every prompt is read, with and without `--json`
- THEN no file of the project and nothing in git changed
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "reading a prompt writes nothing"`

#### Scenario: The owner steps still need a terminal
- GIVEN the same changes and input that is not a terminal
- WHEN `approve`, `accept` and `verdict` are run through the binary
- THEN each exits 2 and nothing is recorded
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the owner steps still need a terminal"`
- BASELINE: the three steps refuse input that is not a terminal since decision-prompts; this change must leave that as it is

#### Scenario: The hook lets an agent read a prompt
- GIVEN the Claude Code hook
- WHEN an agent runs `ivk show <change> --prompt approve --json`, and the same for accept and verdict
- THEN the hook lets each call through, and still refuses `ivk approve <change>`
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the hook lets an agent read a prompt"`
- BASELINE: the hook refuses only the owner commands by name and lets `ivk show` through, as it does `ivk status`; this change keeps that and adds `--prompt`

#### Scenario: The pages warn a tool that shows less
- GIVEN the page of `show` and the library page
- WHEN they are read
- THEN each says that a tool showing a person less than this output, or other words, lets them decide on what they did not see, and that the output gives a tool nothing to answer with
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the pages warn a tool that shows less"`

## ADDED Assumptions

### Assumption: Publishing is not part of the prompt
The line `approve` prints about how the approval is published, and whether an owner
step's pull request is still open, depend on the computer, not on the change. The intent
says what the step asks of the computer is not asked here, so both are left out.

### Assumption: Nothing to approve exits 1
`approve` on a change whose intent is approved and whose loop runs prints "nothing to
approve" and exits 0, because it asks nothing. There is no prompt to show, so reading the
prompt prints that reason and exits 1, like a refusal, so a page does not show an empty
prompt.

### Assumption: One change, the verdict picked
The intent names `ivk show <change> --prompt <step>`: one change. The run over several
changes (`--all`, several names) and a verdict named on the command line are not shown;
their per-change lines are those of the one change.

### Assumption: Wrapped as for 80 columns
The lines are wrapped as the terminal wraps them for 80 columns, the width of output that
is not a terminal, so they are the same lines a person at a wide terminal reads.
