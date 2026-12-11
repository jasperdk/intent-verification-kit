# Spec delta: agent-skills

## MODIFIED Criteria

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

## REMOVED Criteria

### Criterion: Only OpenIntend's own file is written
Renamed to "Only Intent Verification Kit's own file is written"; nothing else changes.

## ADDED Criteria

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

## MODIFIED Assumptions

### Assumption: A file without the marker also fails the status
The intent lists it as a state and says the status exits 1 when any file is not current, so a file that is not Intent Verification Kit's exits 1 although the install will not change it.

### Assumption: The marker decides whose file it is
A file that holds the marker is Intent Verification Kit's, wherever the rest of its text came from, and is replaced when it differs. A person who wants to keep an edited copy takes the marker out. The marker's wording stays fixed across versions so that a later version recognises the file.
