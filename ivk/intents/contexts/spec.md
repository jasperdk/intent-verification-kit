# Spec: contexts

Every scenario builds a temporary project. "A context" below is a folder `ivk/contexts/<context>/` with its context file; "the flat layout" is `ivk/intents/`.

## Criteria

### Criterion: A capability in a context is canonical
Serves: A capability can live in a context
Every command SHALL read, check and publish to a capability under `ivk/contexts/<context>/intents/` as it does to one in the flat layout.

#### Scenario: Shown and verified in a context
- GIVEN a capability that lives in a context, and an open change that touches it
- WHEN the agent runs show on the capability and verify on the change
- THEN show prints its intent and verify runs the checks of its spec
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "a capability in a context is shown and its checks run"`

#### Scenario: Published in place
- GIVEN a capability that lives in a context, and a change with a new spec for it
- WHEN the change is archived
- THEN the new spec is in the context, and nothing is written to the flat layout
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "archive publishes to a capability where it lives"`

#### Scenario: Both layouts in one project
- GIVEN a project with one capability in the flat layout and one in a context
- WHEN the agent runs validate and show
- THEN validate passes and show finds both
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "both layouts in one project"`

### Criterion: Validate checks contexts
Serves: A context says what it is
Validate SHALL report a context file it cannot read or that lacks its purpose, language or paths, a path that two contexts claim, and a capability name that exists twice.

#### Scenario: An unreadable or incomplete context file
- GIVEN a context without a context file, and one whose file has no Paths and a language line that is not a term
- WHEN the agent runs validate
- THEN it fails and names each context and what is wrong
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "validate reports a context file it cannot read or that is incomplete"`

#### Scenario: A path two contexts claim
- GIVEN two contexts that list the same path pattern, and two others where one pattern covers the other
- WHEN the agent runs validate
- THEN it fails and names the pattern and both contexts, each time
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "validate reports a path two contexts claim"`

#### Scenario: Two contexts with paths apart
- GIVEN two contexts whose patterns do not cover each other
- WHEN the agent runs validate
- THEN it passes
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "contexts with separate paths pass"`

#### Scenario: A name twice
- GIVEN a capability name in two contexts, and another in a context and the flat layout
- WHEN the agent runs validate
- THEN it fails and names each capability and both places
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "validate reports a capability name that exists twice"`

### Criterion: A change finds a capability by its name
Serves: A capability keeps its name wherever it lives
A change SHALL name a capability by its name alone, wherever it lives, and validate SHALL report a `place:` that names an unknown context or capability.

#### Scenario: A delta for a capability in a context
- GIVEN a capability in a context and a change with a delta for it under the change's `intents/<capability>/`
- WHEN the change is approved, verified and archived
- THEN the merged intent is written in the context
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "a change names a capability by its name wherever it lives"`

#### Scenario: A place nobody knows
- GIVEN a change whose `place:` names a context the project and the change lack, and a capability that is neither canonical nor in the change
- WHEN the agent runs validate and archive
- THEN validate fails for each, and archive refuses and writes nothing
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "validate reports a place to an unknown context or capability"`

### Criterion: Only an approved change alters contexts
Serves: Contexts change only through an approved change, A move alters no text and ends no decision
Archive SHALL create a context, write its context file and move a capability only as the approved files of the change say, and approve and the ledger SHALL show and record each of them. A move SHALL leave the capability's intent, spec and stored risk as they were.

#### Scenario: A context is created and a new capability placed in it
- GIVEN an approved change with a context file under its `contexts/` and `place:` for its new capability
- WHEN it is archived
- THEN the context file and the capability are in the context, and the flat layout has no such capability
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "a change creates a context and places a new capability in it"`

#### Scenario: A context file is altered
- GIVEN a context and an approved change with a new context file for it
- WHEN it is archived
- THEN the context file is the change's
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "a change alters a context file"`

#### Scenario: A move in and back
- GIVEN a capability in the flat layout with a stored risk, and a change that places it in a context; then a change that places it back
- WHEN each is archived
- THEN the intent, spec and stored risk are byte for byte as before, and only one place holds the capability
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "a move keeps the text and the stored risk"`

#### Scenario: The approved files cover contexts
- GIVEN an approved change with a context file and `place:`
- WHEN the context file or `place:` is edited
- THEN the intent gate closes
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "context files and place are approved files"`

#### Scenario: The ledger line records them
- GIVEN a change that creates a context, moves one capability and places another
- WHEN it is archived
- THEN its ledger line holds the hash of the context file, the move, and the context of each published capability
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "the ledger line records the context files, the moves and where each capability lives"`

#### Scenario: Approve shows them
- GIVEN a change that creates a context and moves a capability
- WHEN the owner is shown the approval summary
- THEN it names the context file it creates and the move
- CHECK: `npx vitest run tests/contexts/show.test.ts -t "the approval summary shows the context files and the moves"`

#### Scenario: Undo takes it back
- GIVEN an archive that created a context and moved a capability, not on the default branch
- WHEN the agent runs archive with undo
- THEN the context file is gone, the capability is back where it was, and the change is open again
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "archive --undo takes back a move and a context file"`

### Criterion: The language comes with the capability
Serves: The context's language reaches its capabilities
Show and the approval summary SHALL give a capability's context language with it, and validate SHALL take the context's language for the Domain Context of a capability in a context.

#### Scenario: Show gives the language
- GIVEN a capability in a context whose language defines a term
- WHEN the agent runs show on the capability
- THEN the output names the context and the term with its meaning
- CHECK: `npx vitest run tests/contexts/show.test.ts -t "show gives the language of a capability's context"`

#### Scenario: The summary gives the language
- GIVEN a change for a capability in a context
- WHEN the owner is shown the approval summary
- THEN it gives the context's terms beside the capability
- CHECK: `npx vitest run tests/contexts/show.test.ts -t "the approval summary gives the language of the context"`

#### Scenario: No Domain Context of its own
- GIVEN a canonical intent in a context and a change's intent placed in one, at standard risk, neither with a Domain Context section
- WHEN the agent runs validate
- THEN it reports no missing Domain Context
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "a capability in a context needs no Domain Context of its own"`

#### Scenario: A flat capability still needs it
- GIVEN the same intent in the flat layout
- WHEN the agent runs validate
- THEN it reports the missing Domain Context
- BASELINE: validate requires Domain Context at standard risk today; the check keeps it so for the flat layout
- CHECK: `npx vitest run tests/contexts/validate.test.ts -t "a flat capability still needs its Domain Context"`

### Criterion: A change names its contexts
Serves: A change says which contexts it touches
Status and show of a change SHALL name the context of each capability it touches that is or will be in a context.

#### Scenario: Status and show name the contexts
- GIVEN a change that touches a capability in a context and moves another into one
- WHEN the agent runs status and show on the change
- THEN each names both capabilities with their context
- CHECK: `npx vitest run tests/contexts/show.test.ts -t "status and show of a change name the context of each capability"`

### Criterion: The documentation covers contexts
Serves: The documentation describes contexts
The README and the documentation pages SHALL describe the layout, the context file, how a capability is moved and what validate checks.

#### Scenario: The pages say it
- GIVEN the README and the pages under docs/
- WHEN they are read
- THEN they describe `ivk/contexts/`, `context.md` with its sections, `place:` and the change's `contexts/`, and the validate codes
- CHECK: `npx vitest run tests/contexts/docs.test.ts -t "the documentation describes contexts"`

### Criterion: The protections reach contexts
Serves: Nothing gets weaker
The hooks, the guard and the ledger check SHALL protect files under `ivk/contexts/` and the context files of an approved change as they protect the flat layout and its approved files.

#### Scenario: The hook refuses canonical context files
- GIVEN a project with a context
- WHEN the agent edits its context file or a capability file in it, or writes a new context file
- THEN the hook refuses each under rule 4, and judges a shell command that removes the context as it judges one that removes a flat capability
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit under ivk/contexts"`

#### Scenario: The hook refuses an approved context file
- GIVEN an approved change with a context file
- WHEN the agent edits that file
- THEN the hook refuses it under rule 2
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the hook refuses an edit of an approved change's context file"`

#### Scenario: The guard reports hand edits
- GIVEN a pull request that edits a context file, a capability file in a context, or moves a capability by hand
- WHEN the guard judges it
- THEN each is a finding the label does not cover
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports context files changed outside an archive"`

#### Scenario: The guard passes a real archive
- GIVEN a pull request that archives a change which creates a context, moves one capability and places another
- WHEN the guard judges it
- THEN it reports nothing
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard passes an archive that creates a context and moves a capability"`

#### Scenario: The guard checks the archive against the approval
- GIVEN a pull request whose archive wrote a context file other than the change's, or whose ledger line names other moves or context hashes
- WHEN the guard judges it
- THEN each is a finding the label does not cover
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "the guard reports an archive that differs from what the change gives"`

#### Scenario: The ledger check covers contexts
- GIVEN an archived change that created a context and moved a capability
- WHEN a context file is edited, a capability file in the context is edited, or the capability is copied back to the flat layout, and the ledger is checked
- THEN each is reported
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "ledger --check reports context files and capabilities in contexts that differ"`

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

## Constraint Checks

### Constraint: Without contexts nothing changes
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "a project without contexts writes and prints what it did before"`
- BASELINE: a project without contexts is archived and shown today exactly as this test expects

### Constraint: A move alters no text and ends no decision
- CHECK: `npx vitest run tests/contexts/archive.test.ts -t "a move ends no decision of another open change"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/contexts/protect.test.ts -t "records written before contexts read as before"`
- BASELINE: approvals, ledger lines and archive folders written today read as this test expects

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"`
- BASELINE: the commands and options of today are the ones this test lists

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"`
- BASELINE: the package depends on commander and yaml today

## Assumptions

### Assumption: Covering patterns count as claimed twice
"A path that two contexts claim" is read as two patterns where one covers the other, the same pattern included, decided with the zones' `covers`. Two globs that only partly overlap are not found: deciding that in general needs a matcher the project does not have, and a runtime dependency is ruled out.

### Assumption: A move rewrites capability.yaml with the same risk
Archive writes `capability.yaml` of every capability it touches as `risk: <value>`. A move keeps the value; a comment in the file is not kept, as for any archive today.

### Assumption: A context folder is never removed by a change
The intent names creating and altering a context, not removing one. A context without capabilities stays until a later change decides how one is removed.
