# Spec delta: process-hooks

<!--
Draft only, written so that the change validates while its intent waits for approval.
The builder rewrites it from the approved intent.
-->

## ADDED Criteria

### Criterion: A copy into the project folder passes
Serves: A copy into the project folder passes again
On a machine whose settings hold ivk's entry, a shell command that copies, moves or links into the project folder or a folder above it SHALL pass unless what it writes lands on the project's `ivk`, a package it loads or a place Node.js would look for one, which SHALL stay refused.

#### Scenario: Copy into the project folder
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent copies a file into the project folder and a folder above it, and copies a package onto a place Node.js would look for one
- THEN the first two pass and the last is refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: copy into the project folder"`

### Criterion: Optional and peer packages are protected
Serves: Optional and peer packages are protected too
On a machine whose settings hold ivk's entry, an agent's write into an optional or peer dependency of the project's `ivk` SHALL be refused as one into its other dependencies.

#### Scenario: Optional and peer packages
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent writes into an optional and a peer dependency of the project's `ivk`
- THEN both are refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: optional and peer packages"`

### Criterion: The keys that choose the judge are refused
Serves: Settings cannot choose the machine's judge
On a machine whose settings hold ivk's entry, an agent's edit or shell write that adds, changes or removes one of the keys that choose the program the entry runs, its runtime options, the home folder or the harness's config folder, in a project's settings or the machine's, in any letter case, SHALL be refused, and other `env` keys SHALL pass.

#### Scenario: Env keys
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent sets each of those keys in a project's settings and in the machine's, and an unrelated key
- THEN each of the first is refused and the unrelated key passes
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: env keys"`

### Criterion: The machine's ivk and runtime are protected
Serves: The machine's ivk and its runtime are not an agent's to edit
On a machine whose settings hold ivk's entry, an agent's edit or shell write of a file of the `ivk` the entry runs or of the Node.js program that runs it SHALL be refused.

#### Scenario: The machine's ivk and runtime
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent writes a file of the machine's `ivk` and the Node.js program by an edit and by a shell command
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: the machine's ivk and runtime"`

### Criterion: A turn-off in another folder is refused
Serves: No folder's settings turn the entry off
On a machine whose settings hold ivk's entry, an agent's edit or shell write that turns hooks off in a harness's project settings of any folder SHALL be refused.

#### Scenario: Another folder's settings
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent working in one project turns hooks off in another folder's settings
- THEN it is refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: another folder's settings"`

### Criterion: Folders above the settings are kept
Serves: Folders above the machine's settings are kept
On a machine whose settings hold ivk's entry, a shell command that removes or moves a folder holding the machine's settings file at any depth SHALL be refused.

#### Scenario: Folders above
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN a shell command would remove or move the home folder or a folder above the harness's config folder
- THEN it is refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: folders above"`

### Criterion: A missing package is named
Serves: A missing package says why
On a machine whose settings hold ivk's entry, after a folder holding the project's `ivk` or a package it loads is moved away, the refusal of the next call SHALL name what is missing and how to restore it, and the move SHALL pass.

#### Scenario: Moved away
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent moves such a folder away and makes another call
- THEN the move passes and the call is refused with a message naming the missing package and `npm ci`
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: moved away"`

### Criterion: Hooks status reads the entry exactly
Serves: Hooks status reads the entry exactly
`hooks status` SHALL read the machine's entry as current only in the forms the outcome names, and SHALL say for an entry in user settings of a harness with managed settings that it is within reach and that managed settings put it out of reach.

#### Scenario: Entry forms
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN `hooks status` reads the printed entry, the entry with an absolute `ivk`, an entry with another prefix, and an entry in user settings
- THEN the first two read current, the third out of date, and the last carries the managed-settings advice
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: entry forms"`

### Criterion: The pages name what is left
Serves: The pages name what is left
The hooks page, the pages of `hooks` and `hook`, and the README SHALL say what the outcome lists.

#### Scenario: The pages
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN the documentation is read
- THEN it says what is refused and let through, and names the limits that stay
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: the pages"`

### Criterion: Ordinary work is not refused
Serves: Ordinary work keeps passing
On a machine without the entry nothing SHALL change, and where it holds it, other `env` keys, permissions, other settings edits and an agent's own command environment SHALL pass.

#### Scenario: Ordinary work
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent adds an unrelated `env` key and a permission and sets a variable for its own command, on a machine with and one without the entry
- THEN each passes
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: ordinary work"`

### Criterion: The hand-over is bounded by the budget
Serves: The hand-over answers within the call's budget
A project `ivk` a call is handed to SHALL get the time left of the call's budget, and one that does not answer in time SHALL be ended and the call refused.

#### Scenario: A hand-over that hangs
- GIVEN a project whose own `ivk` of another version does not answer
- WHEN a call is handed to it
- THEN the call is refused within the budget, with a message that the hook ran out of time
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: a hand-over that hangs"`
