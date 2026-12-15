# Spec delta: contexts

## ADDED Criteria

### Criterion: A copy outside the recorded place is reported
Serves: A capability has one canonical place
The guard SHALL report every canonical file of a capability that lies outside the place the archive gives it, in the flat layout or in another context, also when the pull request archives a change to that capability.

#### Scenario: A flat copy of a capability in a context, in an archiving pull request
- GIVEN a capability that an approved change places in a context, and a pull request that archives that change
- WHEN the pull request also holds canonical files of that capability in the flat layout
- THEN the guard fails and names those files
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a flat copy of a capability that an archive places in a context"`

#### Scenario: A flat copy of a capability already in a context
- GIVEN a capability that lives in a context, and a pull request that archives a change to it
- WHEN the pull request also holds canonical files of that capability in the flat layout
- THEN the guard fails and names those files
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a flat copy of a capability that lives in a context"`

#### Scenario: A copy in a second context, in an archiving pull request
- GIVEN a capability that lives in or is placed in a context, and a pull request that archives a change to it
- WHEN the pull request also holds canonical files of that capability under another context
- THEN the guard fails and names those files
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a copy in a second context in an archiving pull request"`
- BASELINE: the guard reported a copy under another context before this change; the scenario keeps that from weakening while the flat case is fixed

### Criterion: A layout folder in another case is reported
Serves: The layout folders are named exactly
The guard SHALL report an added file under `ivk/` whose path, folded to one case, starts with `ivk/contexts/` or `ivk/intents/` but is not written so.

#### Scenario: A contexts folder in another case
- GIVEN a project whose base branch has no `ivk/contexts/`
- WHEN a pull request adds files under a folder whose name differs from `ivk/contexts` only in case
- THEN the guard fails and names those files
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports a contexts folder in another case without one on the base"`

#### Scenario: An intents folder in another case
- GIVEN a project whose base branch has neither `ivk/intents/` nor `ivk/contexts/`
- WHEN a pull request adds files under a folder whose name differs from `ivk/intents` only in case
- THEN the guard fails and names those files
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an intents folder in another case without either on the base"`

### Criterion: Undo refuses the default branch's record in a context
Serves: Undo keeps the default branch's records in a context
`ivk archive --undo` SHALL refuse, and change nothing, when a canonical file of a capability in a context is as it is on the default branch.

#### Scenario: The default branch holds the same record
- GIVEN an archive that edited a capability in a context, and a default branch that holds the same published file
- WHEN the agent runs archive with `--undo`
- THEN it exits `1`, names the file, and the file is unchanged
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "undo refuses a record of the default branch in a context"`

#### Scenario: An archive of a rule set is taken back
- GIVEN an unmerged archive of a change that publishes a rule set, of the project or of a context
- WHEN the agent runs archive with `--undo`
- THEN it exits `0`, the rule set is as it was before, and the change is open again
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "undo takes back an archive of a rule set"`

### Criterion: Archive refuses an invalid context file
Serves: Archive refuses an invalid context file
`ivk archive` SHALL refuse a change that holds a context file on which `ivk validate` reports an error, such as one under a name that is not a context name or one without its Paths or Language, and write nothing.

#### Scenario: A context file under an invalid name
- GIVEN an approved and verified change whose `contexts/` holds a folder with a name that is not a context name
- WHEN the agent runs archive
- THEN it exits `1`, names the folder, and writes nothing to the canonical files or the ledger
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "archive refuses a context file under an invalid name"`

#### Scenario: An incomplete context file
- GIVEN an approved and verified change whose context file has no Paths
- WHEN the agent runs archive
- THEN it exits `1`, names the file, and writes nothing to the canonical files or the ledger
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "archive refuses an incomplete context file"`
