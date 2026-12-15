# Spec: verdict-sitting

## Criteria

### Criterion: The overview names the changes waiting for a verdict
Serves: Waiting changes are named
The overview of `ivk status` (no change named) SHALL end with the archived changes that have no verdict and were archived at least 7 days before today, oldest first, each with `ivk verdict <id>`. It SHALL name at most 5 and count the rest, and SHALL name `ivk verdict --all`. When none waits it SHALL print what it printed before.

#### Scenario: Waiting changes, oldest first
- GIVEN a ledger with changes archived 30, 10 and 8 days ago without a verdict, one archived 20 days ago with a verdict and one archived 3 days ago
- WHEN the overview is printed
- THEN it ends with the three waiting changes, oldest first, each with the command that records its verdict, and the command for a sitting
- CHECK: `npx vitest run tests/verdict-sitting/status.test.ts -t "the overview ends with the changes waiting for a verdict, oldest first"`

#### Scenario: At most five are named
- GIVEN seven changes waiting for a verdict
- WHEN the overview is printed
- THEN the five oldest are named and the other two are counted
- CHECK: `npx vitest run tests/verdict-sitting/status.test.ts -t "at most five waiting changes are named, with a count of the rest"`

#### Scenario: Nothing waits
- GIVEN a ledger whose changes all have a verdict or were archived less than 7 days ago
- WHEN the overview is printed
- THEN it is as without a ledger
- BASELINE: the overview never listed archived changes before this change
- CHECK: `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "with nothing waiting the overview is as without a ledger"`

### Criterion: A sitting asks about each waiting change
Serves: Several verdicts in one sitting
`ivk verdict --all` SHALL ask about every change the list of `status` would name, counted or named, oldest first, each with the prompt of `ivk verdict <id>` and the choices met, partly, missed and skip. Partly and missed SHALL ask for a reason as one verdict does. A skipped change SHALL get no line. When no change waits it SHALL say so and write nothing.

#### Scenario: Each in turn, with skip
- GIVEN three changes waiting for a verdict
- WHEN the owner answers met, skip, and partly with a reason
- THEN each was shown with the summary of one verdict and four numbered choices, and the ledger gains a met line and a partly line with the reason, and none for the skipped change
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "each waiting change is asked about in turn, and a skipped one gets no line"`

#### Scenario: The sitting and the list agree
- GIVEN seven waiting changes, one with a verdict and one archived 3 days ago
- WHEN a sitting is held
- THEN it asks about the seven waiting changes, oldest first, and no other
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "the sitting asks about the changes the list counts, and no other"`

#### Scenario: Nothing waits
- GIVEN a ledger with no change waiting for a verdict
- WHEN a sitting is started
- THEN it says no change waits and writes nothing
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "with nothing waiting the sitting writes nothing"`

#### Scenario: --all takes no change
- GIVEN an archived change
- WHEN `ivk verdict a --all` is run
- THEN it exits 2 and writes nothing
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "verdict --all with a change is wrong usage"`

### Criterion: A sitting is published as one pull request
Serves: One pull request for the sitting
The verdicts of a sitting SHALL be published in one commit on one branch, as one pull request labelled `owner-step`, holding only the ledger lines. A sitting that records nothing SHALL publish nothing.

#### Scenario: Two verdicts, one pull request
- GIVEN three waiting changes in a project with a remote
- WHEN the owner records two verdicts and skips one
- THEN one commit holding only the ledger, with both lines, is opened as one pull request
- CHECK: `npx vitest run tests/verdict-sitting/publish.test.ts -t "the verdicts of a sitting are one commit and one pull request"`

#### Scenario: Nothing recorded
- GIVEN a waiting change in a project with a remote
- WHEN the owner skips it
- THEN no branch and no pull request is made
- CHECK: `npx vitest run tests/verdict-sitting/publish.test.ts -t "a sitting that records nothing publishes nothing"`

### Criterion: Nothing depends on a verdict
Serves: Nothing waits for a verdict
`status` SHALL exit as before with changes waiting, and `gate`, `loop` and the status of one change SHALL say the same with or without them.

#### Scenario: Waiting changes change no answer
- GIVEN an open change and a ledger with changes waiting for a verdict
- WHEN `status`, `status <change>`, `gate` and `loop` are run, and run again with no change waiting
- THEN the exit codes are the same, and only the overview differs, by the list
- CHECK: `npx vitest run tests/verdict-sitting/status.test.ts -t "waiting changes change no exit code and no other answer"`

### Criterion: Each verdict of a sitting keeps the rules of one
Serves: A verdict is still only the owner's
A sitting SHALL need an interactive terminal, offer numbered choices with none preselected, record no name, and write each line as `ivk verdict <id>` writes it. Incomplete answers, or a ledger that changed while the owner was asked, SHALL record nothing for any change. The hook SHALL refuse `ivk verdict --all` to an agent, and the guard SHALL report each added verdict line.

#### Scenario: No terminal
- GIVEN waiting changes
- WHEN a sitting is started without an interactive terminal, also through the binary with piped answers
- THEN it exits 2 and the ledger is untouched
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "without a terminal the sitting exits 2 and writes nothing"`

#### Scenario: The same line as one verdict
- GIVEN a waiting change
- WHEN it is given met in a sitting
- THEN the ledger line is the line `ivk verdict` writes: no name, an empty note, chained to the line before
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "a verdict of a sitting is the line one verdict writes"`

#### Scenario: Incomplete answers
- GIVEN two waiting changes
- WHEN the first is answered and the input ends before the second
- THEN nothing is written for either
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "incomplete answers record nothing for any change"`

#### Scenario: The ledger changed while asked
- GIVEN two waiting changes
- WHEN a verdict on one is appended while the owner is asked
- THEN nothing is recorded by the sitting
- CHECK: `npx vitest run tests/verdict-sitting/sitting.test.ts -t "a ledger changed while the owner was asked records nothing"`

#### Scenario: The hook refuses a sitting to an agent
- GIVEN the process rules
- WHEN an agent's shell command runs `ivk verdict --all`, also through a package runner
- THEN it is refused under rule 1
- BASELINE: the hook refused every `ivk verdict` before this change, whatever its arguments
- CHECK: `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "the hook refuses a sitting to an agent"`

#### Scenario: The guard reports each verdict line
- GIVEN an archived change pair and a pull request that adds a verdict line for each
- WHEN the guard judges it
- THEN each line is a finding, and with the label `owner-step` each is a notice
- BASELINE: the guard reported every added verdict line before this change
- CHECK: `npx vitest run tests/verdict-sitting/unchanged.test.ts -t "the guard reports each verdict line of a sitting"`

### Criterion: The list is the owner's
Serves: Only the owner is reminded
The list SHALL say that the verdict is the owner's and not a step for an agent. It SHALL not appear in `status <change>`, `status --json`, `loop` or the next step of any change.

#### Scenario: Not a step for an agent
- GIVEN an open change and changes waiting for a verdict
- WHEN the overview, the status of the change, `status --json` and `loop` are read
- THEN the overview's list says it is for the owner, and none of the others names a waiting change
- CHECK: `npx vitest run tests/verdict-sitting/status.test.ts -t "the list is for the owner and no agent's answer names it"`
