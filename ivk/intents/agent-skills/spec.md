# Spec: agent-skills

## Criteria

### Criterion: One command writes the skill file
Serves: One command installs the skill
`ivk skills install` SHALL write the spec skill's file for every harness whose adapter has a place for skills, at the project's root whatever subfolder it runs in, print one line per file that says whether it was added, updated or left unchanged, and exit `0`. With `--dry-run` it SHALL print the same lines, worded as what would happen, exit the same and write nothing. `init` and `hooks install` SHALL neither write nor mention it.

#### Scenario: A project without the skill
- GIVEN a project that has no skill file
- WHEN a person runs `ivk skills install` in a subfolder of it
- THEN it exits 0, prints the file's path as added, and the file is at the place Claude Code reads project skills, under the project's root
- CHECK: `npx vitest run tests/skills.test.ts -t "install adds the skill file at the project root"`

#### Scenario: Installed again
- GIVEN a project whose skill file is current
- WHEN the install runs again
- THEN it exits 0, prints the file as unchanged, and the file has not been written
- CHECK: `npx vitest run tests/skills.test.ts -t "install run again writes nothing"`

#### Scenario: A file from another version
- GIVEN a skill file with Intent Verification Kit's marker and other text
- WHEN the install runs
- THEN it exits 0, prints the file as updated, and the file is what a first install writes
- CHECK: `npx vitest run tests/skills.test.ts -t "install updates a file with the marker"`

#### Scenario: Line endings rewritten by a checkout
- GIVEN a current skill file whose line endings are Windows'
- WHEN the install and the status run
- THEN the file is unchanged and current
- CHECK: `npx vitest run tests/skills.test.ts -t "Windows line endings read as current"`

#### Scenario: A dry run
- GIVEN a project without the file, one whose file is out of date and one whose file is current
- WHEN the install runs with `--dry-run`
- THEN it prints that it would add, would update, and that the file is unchanged, exits 0, and no file or folder of the project changes
- CHECK: `npx vitest run tests/skills.test.ts -t "a dry run says what would be written and writes nothing"`

#### Scenario: Several harnesses
- GIVEN a package with two adapters that have a place for skills and one that has none
- WHEN the install and then the status run
- THEN each of the two places gets its file and its line, the third adapter is passed over, and both exit 0
- CHECK: `npx vitest run tests/skills.test.ts -t "every harness with a place for skills gets its file"`

#### Scenario: No harness has a place for skills
- GIVEN a package whose only adapter has no place for skills
- WHEN the install and the status run
- THEN both say that no harness covered has a place for skills, write nothing and exit 0
- CHECK: `npx vitest run tests/skills.test.ts -t "no harness with a place for skills"`

#### Scenario: Outside a project
- GIVEN a folder that is in no Intent Verification Kit project
- WHEN the install or the status runs there
- THEN it exits 2, says that no project was found, and writes nothing
- CHECK: `npx vitest run tests/skills.test.ts -t "outside a project both commands are wrong usage"`

#### Scenario: init and hooks install leave the skill alone
- GIVEN a folder that is not a project yet
- WHEN `ivk init` and `ivk hooks install` run in it
- THEN no skill file is written and neither names a skill
- BASELINE: neither command knows of skills before this change; the check keeps it so
- CHECK: `npx vitest run tests/skills.test.ts -t "init and hooks install neither write nor mention the skill"`

### Criterion: The skill sends the agent to the tool's own instructions
Serves: The skill leads to the tool's own instructions, Never an owner's command, One skill until it is measured
The package SHALL hold one skill, `openintend-spec`, offered for writing or changing the spec of a change whose intent is approved. Its text SHALL tell the agent to run `ivk instructions spec` and follow what it prints before it writes the spec, SHALL repeat none of those instructions, and neither its text nor its description SHALL name a command that belongs to the owner.

#### Scenario: A harness can offer the skill
- GIVEN an installed skill file
- WHEN it is read as Claude Code reads one
- THEN it starts with its name and a description that names the moment to take it up, the marker saying Intent Verification Kit wrote it follows, and no part of it runs a command while it is being read
- CHECK: `npx vitest run tests/skills.test.ts -t "the skill file is one Claude Code can offer"`

#### Scenario: The instructions come from the project's tool
- GIVEN a project with its own spec template and its own spec instructions, and the skill installed
- WHEN an agent does what the skill says
- THEN it checks the gate, is sent to `ivk instructions spec` before writing the spec, and that command gives it the project's own text; the skill itself holds none of the lines the command prints
- CHECK: `npx vitest run tests/skills.test.ts -t "the skill points to the instructions and copies none of them"`

#### Scenario: No owner's command
- GIVEN an installed skill file
- WHEN its description and text are searched for the commands that belong to the owner
- THEN none is there
- CHECK: `npx vitest run tests/skills.test.ts -t "the skill names no command of the owner"`

#### Scenario: One skill
- GIVEN a project with no skills
- WHEN the install runs
- THEN exactly one skill is there, the spec skill
- CHECK: `npx vitest run tests/skills.test.ts -t "the package holds one skill"`

### Criterion: The state of each skill file is listed
Serves: The state of the skill is shown
`ivk skills status` SHALL list the skill file of each harness with a place for skills as `current`, `out of date`, `missing` or `not Intent Verification Kit's`, write nothing, and exit `1` when any is not current, otherwise `0`. `validate` SHALL say nothing about skills.

#### Scenario: The four states
- GIVEN a project with the skill file current, one with the marker and other text, one without the file and one with a file without the marker
- WHEN the status is asked in each
- THEN it says `current` and exits 0, and `out of date`, `missing` and `not Intent Verification Kit's` and exits 1, naming the file each time
- CHECK: `npx vitest run tests/skills.test.ts -t "status shows each state and exits 1 unless current"`

#### Scenario: One harness of two is not current
- GIVEN a package with two adapters that have a place for skills and a project where one file is current and the other missing
- WHEN the status is asked
- THEN both are listed and it exits 1
- CHECK: `npx vitest run tests/skills.test.ts -t "status exits 1 when one harness of two is not current"`

#### Scenario: validate says nothing
- GIVEN a valid project whose skill file is missing, out of date or not Intent Verification Kit's
- WHEN `ivk validate` runs
- THEN it exits 0 and does not mention skills
- BASELINE: validate knows nothing of skills before this change; the check keeps it so
- CHECK: `npx vitest run tests/skills.test.ts -t "validate says nothing about skills"`

### Criterion: The evals run the arm with the skill
Serves: The evals can show whether the skill helps
The evals SHALL have a setting `spec-skill` of the `openintend` arm whose only difference from the arm is the spec skill, installed by `openintend skills install`: the same instructions, starting code, approved files and stop rule. Preparing it SHALL fail when the skill file is not there after the install, and the harness SHALL be started so that it offers this skill, with the harness's own skills turned off.

#### Scenario: The prepared workspace
- GIVEN one task
- WHEN the arm is prepared without and with the setting
- THEN the prompt, the instruction files, the approved files and the history's length are the same, and the only file more is the skill file, current and committed
- CHECK: `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: the workspace"`

#### Scenario: The skill did not arrive
- GIVEN a copy of the tool without an adapter, whose install writes nothing and exits 0
- WHEN a workspace is prepared with the setting
- THEN preparing fails and names the missing skill file, so no run is made
- CHECK: `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: no run without the skill file"`

#### Scenario: The harness offers the skill
- GIVEN a workspace prepared with the setting
- WHEN the agent is started
- THEN skills are not switched off, the spec skill may be used without a prompt, the harness's bundled and machine-wide skills are turned off, everything else is as without the setting, and the result holds the skills the harness said it loaded
- CHECK: `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the harness offers the skill"`

#### Scenario: The setting runs from the command line
- GIVEN the fake agent
- WHEN the arm is run with the setting `spec-skill`, and the setting is asked for another arm
- THEN the run is under `settings/spec-skill/` and names its setting, and the other arm is wrong usage
- CHECK: `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: a run is kept under its setting"`

#### Scenario: The adapter's code is part of what ran
- GIVEN an uncommitted change in the package's adapters, or a commit that touches them
- WHEN a real run is started
- THEN the uncommitted change is refused, and the commit is the runner commit the manifest names
- CHECK: `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the package's adapters are pinned"`

### Criterion: Whether the skill was taken up is recorded and counted
Serves: The evals can show whether the skill helps
Every run of the setting SHALL record how often the agent took the spec skill up. A run in which it did not SHALL be flagged and stay in the comparison, and the report SHALL compare the arm with and without the skill per task kind, with paired differences for false done, rounds and tokens in the form of the other comparisons, and count the runs in which the skill was not taken up.

#### Scenario: Uses in a transcript
- GIVEN transcripts in which the main agent uses the spec skill never, once and twice, uses another skill, and in which only a second agent uses it
- WHEN the adapter reads each
- THEN it counts the main agent's uses of the spec skill only, and the runs with none are flagged
- CHECK: `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the uses of the skill are counted"`

#### Scenario: The run's record
- GIVEN a run of the setting in which the skill was taken up and one in which it was not
- WHEN both are recorded
- THEN each record holds the number of uses and only the second has the flag
- CHECK: `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the record says whether the skill was taken up"`

#### Scenario: The comparison
- GIVEN results of the arm with and without the skill with a positive, a null and a negative difference, and runs in which the skill was not taken up
- WHEN the report is rendered
- THEN a section of its own shows both sides per task kind, the three differences with their intervals in the same form, the number of runs that did not take the skill up, and those runs are in its figures; without runs of the setting it says `Not run.`
- CHECK: `npx vitest run tests/evals/report.test.ts -t "spec-skill setting"`

### Criterion: What counts as the skill helping is written first
Serves: The evals can show whether the skill helps
`evals/README.md` SHALL state, before any model run, what result counts as the skill helping, as not helping, and as costing more than it gives, with the token multiple as a number, and the report SHALL decide each in the same words. `evals/CHANGES.md` SHALL log the setting as not measured yet.

#### Scenario: Helping, not helping and costing more
- GIVEN paired results where false done is lower with the skill, where it is the same at 1.2 times the tokens, where it is the same just below 1.2 times, and fewer than two paired tasks with traps
- WHEN the hypotheses are decided
- THEN the first says the skill helps, the second that it does not help and costs more than it gives, the third only that it does not help, and the last that nothing is shown
- CHECK: `npx vitest run tests/evals/stats.test.ts -t "spec-skill setting"`

#### Scenario: Written down
- GIVEN the evals' README and change log
- WHEN they are read
- THEN the three hypotheses stand in the words the report decides, before the command that runs the setting, with the limit that the arm's prompt already names the instructions, and the log says the setting is not measured yet
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "spec-skill setting"`

### Criterion: The documentation describes the skill and its limits
Serves: The documentation says what the skill is
The documentation SHALL have a page for `skills install` and `skills status` with their options and exit codes, name Claude Code as the harness covered and the skill file's place, and say that the effect is not measured yet and that a skill binds only an agent that cooperates. The list of what is not built yet SHALL name the skills for the other steps as waiting for the result.

#### Scenario: The page and the list
- GIVEN the documentation
- WHEN a reader looks up the skill
- THEN the page, the two command tables and the index lead to it and say these things, and the list of what is not built yet names the skills for the other steps and what they wait for
- CHECK: `npx vitest run tests/skills.test.ts -t "the documentation says what the skill is and what it is not"`

### Criterion: Only Intent Verification Kit's own file is written
Serves: Only its own file
The install SHALL change no file of the project but the skill file. A file at that place without Intent Verification Kit's marker SHALL be named and left byte for byte as it is, with exit `2`, and a place that holds something that is not a readable file SHALL be reported as `Cannot read <path>: <reason>` with exit `2` by both commands.

#### Scenario: Nothing else changes
- GIVEN a project with other files in the same folders
- WHEN the skill is installed
- THEN the skill file is the only file added and no other file changes
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/skills.test.ts -t "install changes no other file"`

#### Scenario: A file someone else wrote
- GIVEN a file at the skill's place that does not hold Intent Verification Kit's marker
- WHEN the install runs, with and without `--dry-run`
- THEN it exits 2, names the file and says it was left as it is, and the file's bytes are the same
- CHECK: `npx vitest run tests/skills.test.ts -t "a file without the marker is named and left alone"`

#### Scenario: Something that cannot be read
- GIVEN a folder at the skill file's path, and in another project a file where its folder belongs
- WHEN the install or the status runs
- THEN it exits 2, prints one line that the path cannot be read and why, then the next step, and writes nothing
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/skills.test.ts -t "a place that is not a readable file"`

## Constraint Checks

### Constraint: A project without the skill loses nothing
- BASELINE: no command reads a skill file and the instructions block does not mention one before this change; the check keeps it so
- CHECK: `npx vitest run tests/skills.test.ts -t "no other command reads a skill file"`

### Constraint: Harness parts stay in the adapter
- BASELINE: no file under `src/` names a harness before this change, and this test already holds it to that; an adapter without a place for skills is covered by the scenario "No harness has a place for skills"
- CHECK: `npx vitest run tests/loop/no-harness.test.ts -t "names a harness"`

### Constraint: The arm without the skill is unchanged
- BASELINE: the arm's files, prompt, harness options and environment are written out as they were before this change, and must stay so
- CHECK: `npx vitest run tests/evals/workspace.test.ts tests/evals/claude-code.test.ts -t "the arm without the skill is unchanged"`

### Constraint: No new runtime dependency
- BASELINE: the runtime dependencies are `commander` and `yaml` before this change
- CHECK: `npx vitest run tests/skills.test.ts -t "the runtime dependencies are commander and yaml"`

## Assumptions

### Assumption: A dry run says "would add"
The intent says a dry run prints the same. It prints the same lines for the same files with the verb as what would happen, as `hooks install --dry-run` does: printing `added` for a file that was not written would be untrue.

### Assumption: Nothing to install is not a failure
A package in which no adapter has a place for skills has nothing to write and nothing that is not current, so both commands say so and exit 0. The evals do not rely on that exit code: they look for the file.

### Assumption: A file without the marker also fails the status
The intent lists it as a state and says the status exits 1 when any file is not current, so a file that is not Intent Verification Kit's exits 1 although the install will not change it.

### Assumption: The marker decides whose file it is
A file that holds the marker is Intent Verification Kit's, wherever the rest of its text came from, and is replaced when it differs. A person who wants to keep an edited copy takes the marker out. The marker's wording stays fixed across versions so that a later version recognises the file.

### Assumption: The skill's use is the main agent's
A second agent's use of the skill is not the agent of the run taking it up, as a second agent's other calls are not counted as the main agent's, so only the main agent's uses count.

### Assumption: Costing more than it gives is 1.2 times the tokens
The intent asks for the line to be written before any run and does not give a number. It is the multiple the red rule's hypotheses use, the other comparison of the same arm with one addition, so the two can be read alongside each other.
