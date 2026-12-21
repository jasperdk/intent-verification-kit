# Spec delta: process-hooks

<!--
Draft only, written so that the change validates while its intent waits for approval.
The builder rewrites it from the approved intent.
-->

## ADDED Criteria

### Criterion: The keys that choose the judge are refused in project settings
Serves: Settings cannot choose the machine's judge
Wherever the machine's settings hold ivk's entry, the tool-call hook SHALL refuse an agent's edit or shell write of a project's settings that adds, changes or removes one of the keys that choose the program the entry runs, its runtime options, the home folder or the harness's config folder, in any letter case, and SHALL let other `env` keys through.

#### Scenario: Project env keys
- GIVEN a machine whose settings hold ivk's entry, and a project
- WHEN an agent's edit sets each of those keys in the project's settings, and another sets an unrelated key
- THEN each of the first is refused and the second passes
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: project env keys"`

### Criterion: The same keys are refused in the machine's settings
Serves: The machine's settings cannot choose it either
The tool-call hook SHALL refuse an agent's edit of the machine's settings that holds the entry when it adds, changes or removes one of those keys.

#### Scenario: Machine env keys
- GIVEN a machine whose settings hold ivk's entry
- WHEN an agent's edit sets one of those keys in the machine's settings
- THEN it is refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: machine env keys"`

### Criterion: The machine's ivk is protected
Serves: The machine's ivk is not an agent's to edit
Wherever the machine's settings hold ivk's entry, the tool-call hook SHALL refuse an agent's edit or shell write of a file of the `ivk` the entry runs.

#### Scenario: The machine's ivk
- GIVEN a machine whose settings hold ivk's entry
- WHEN an agent's edit and a shell command would write a file of the `ivk` that entry runs
- THEN both are refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: the machine's ivk"`

### Criterion: Folders above the settings are kept
Serves: Folders above the machine's settings are kept
Wherever the machine's settings hold ivk's entry, the tool-call hook SHALL refuse a shell command that removes or moves a folder holding that file at any depth.

#### Scenario: Folders above
- GIVEN a machine whose settings hold ivk's entry
- WHEN a shell command would remove or move the home folder, or a folder above the harness's config folder
- THEN it is refused
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: folders above"`

### Criterion: Hooks status names an entry within reach
Serves: Hooks status says when the entry is within reach
`hooks status` SHALL say, for an entry installed in user settings of a harness that has managed settings, that it is within reach of a program an agent runs and that managed settings put it out of reach, with its exit code unchanged.

#### Scenario: Entry in user settings
- GIVEN a machine whose user settings hold ivk's entry
- WHEN `hooks status` runs
- THEN it says so and recommends managed settings, and exits as it does today
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: entry in user settings"`

### Criterion: The pages name what is left
Serves: The pages name what is left
The hooks page, the pages of `hooks` and `hook`, and the README SHALL name what the intent's outcome lists.

#### Scenario: The pages
- GIVEN the documentation
- WHEN it is read
- THEN it names the refused keys, the protected machine `ivk` and folders, and the limits that stay, and no longer calls `env` a limit
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: the pages"`

### Criterion: Ordinary work is not refused
Serves: Ordinary work keeps passing
On a machine whose settings do not hold the entry nothing SHALL change, and where they hold it, other `env` keys, permissions and other settings edits SHALL pass.

#### Scenario: Ordinary work
- GIVEN a machine with and one without ivk's entry
- WHEN an agent adds an unrelated `env` key and a permission, and sets a variable for its own command
- THEN each passes
- CHECK: `npx vitest run tests/hooks/machine-entry-judge.test.ts -t "machine-entry-judge: ordinary work"`
