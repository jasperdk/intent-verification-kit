# Spec: project-guidance

## Criteria

### Criterion: new writes a project template
Serves: A project can replace a template
When `openintend/templates/intent.md` or `openintend/templates/delta.md` exists,
`ivk new` SHALL write it in place of the built-in template for a capability
that gets that file, with every `<capability>` replaced by the capability's name and
nothing else changed, with `--no-guide` and at a terminal.

#### Scenario: An intent template with --no-guide
- GIVEN a project with `openintend/templates/intent.md` that holds `<capability>` twice and a `## Rollout` note inside a comment
- WHEN `ivk new x --capability reports --no-guide` runs
- THEN `intents/reports/intent.md` is that file with both `<capability>` replaced by `reports`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "new writes the project intent template"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

#### Scenario: A delta template for a capability with a canonical intent
- GIVEN a project with a canonical intent for `reports` and `openintend/templates/delta.md`
- WHEN `ivk new x --capability reports` runs
- THEN `intents/reports/delta.md` is the project's delta template with the name filled in
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "new writes the project delta template"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

#### Scenario: The guided dialogue fills the project template
- GIVEN a project intent template with only `## Intent`, `## Domain Context` and `## Outcomes` headings and text of its own between them
- WHEN `new` runs at a terminal and the person answers each question
- THEN only those three elements are asked, numbered `1/3` to `3/3`, and the file is the project template with the answers in place of those sections' bodies, its headings as written and its text before the first section kept
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "the guided dialogue asks only the template's elements"`

#### Scenario: instructions shows the project template
- GIVEN a project with `openintend/templates/spec.md`
- WHEN `ivk instructions spec` runs
- THEN the project file's text is shown under the template heading in place of the built-in template
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

#### Scenario: fidelity has no project template
- GIVEN a project with `openintend/templates/fidelity.md`
- WHEN `ivk instructions fidelity` runs
- THEN the built-in report is shown under `Template:`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "fidelity cannot be replaced"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

### Criterion: instructions adds the project instructions after the built-in rules
Serves: A project can add to the instructions
When `openintend/instructions/<artefact>.md` exists, `openintend instructions
<artefact>` SHALL print every built-in rule and then the file's text under a heading
that names the file, for every artefact, `loop` and `elicit` included.

#### Scenario: Project instructions for spec
- GIVEN a project with `openintend/instructions/spec.md`
- WHEN `openintend instructions spec` runs
- THEN the output holds every built-in rule, then `Project instructions (openintend/instructions/spec.md):` and the file's text, before the template
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "project instructions follow the built-in rules"`

#### Scenario: Project instructions for an artefact without a template
- GIVEN a project with `openintend/instructions/loop.md`
- WHEN `openintend instructions loop` runs
- THEN the project text follows the built-in rules
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "project instructions for loop"`

### Criterion: instructions names the source of each part
Serves: The source of every part is shown
The human output of `openintend instructions` SHALL name a project template's path in
its heading, `Template (<path>):`, and keep `Template:` for the built-in one; `--json`
SHALL give `templateSource` (`"built-in"`, the project path, or `null` for an
artefact without a template) and `project` (`null`, or the path and text of the
project instructions) after `template`.

#### Scenario: JSON without project files
- GIVEN a project without either folder
- WHEN `openintend instructions <artefact> --json` runs for every artefact
- THEN the keys are `artefact`, `purpose`, `contains`, `rules`, `template`, `templateSource`, `project` in that order, `templateSource` is `built-in` or `null` for `loop` and `elicit`, and `project` is `null`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "json without project files"`

#### Scenario: JSON with project files
- GIVEN a project with `openintend/templates/intent.md` and `openintend/instructions/intent.md`
- WHEN `openintend instructions intent --json` runs through the built binary
- THEN `templateSource` is `openintend/templates/intent.md` and `project` holds `openintend/instructions/intent.md` and its text
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "json with project files"`

#### Scenario: The template heading names the project file
- GIVEN a project with `openintend/templates/intent.md`
- WHEN `openintend instructions intent` runs
- THEN the heading above the template is `Template (openintend/templates/intent.md):` and there is no plain `Template:` heading
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"`

### Criterion: validate checks the two folders
Serves: validate checks the project's files
A project-wide `openintend validate` SHALL report as an error, with the file's path,
`guidance-unknown-file` for a file in `openintend/templates/` that is not
`intent.md`, `delta.md`, `spec.md`, `design.md` or `tasks.md`, and for a file in
`openintend/instructions/` that is not `<artefact>.md`; and `template-unreadable`,
with the line and the parser's message, for an `intent`, `delta` or `spec` template
with a section or heading its parser cannot place. Placeholder or empty content
SHALL NOT be reported, and `design` and `tasks` templates SHALL be accepted as written.

#### Scenario: The built-in templates are readable
- GIVEN a project whose `openintend/templates/` holds the five built-in templates as `instructions` prints them, and `openintend/instructions/` a file per artefact
- WHEN `openintend validate` runs
- THEN it exits `0` with no issue
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "the built-in templates as project templates are valid"`

#### Scenario: Unknown files
- GIVEN `openintend/templates/fidelity.md`, `openintend/templates/notes.txt` and `openintend/instructions/review.md`
- WHEN `openintend validate` runs
- THEN each is a `guidance-unknown-file` error on its path and the exit code is `1`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "unknown files in the folders are errors"`

#### Scenario: Unreadable templates
- GIVEN an intent template with `## Rollout Plan`, a delta template with `## CHANGED Outcomes`, and a spec template with `## Notes` and a misplaced `### Scenario: x`
- WHEN `openintend validate` runs, also with `--json`
- THEN each is a `template-unreadable` error at that heading's line with the parser's message
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "unreadable templates are errors"`

#### Scenario: validate of a path is unchanged
- GIVEN a project with an unknown file in `openintend/templates/`
- WHEN `openintend validate <path>` runs on an intent file
- THEN the folders are not reported
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "validate of a path does not check the folders"`

### Criterion: The documentation describes the two folders
Serves: The documentation describes the two folders
The README and the pages for `instructions`, `new` and `validate` SHALL name both
folders, the artefacts each accepts, the source marks and the two codes.

#### Scenario: The pages name the folders and codes
- GIVEN the README and `docs/commands/instructions.md`, `new.md` and `validate.md`
- WHEN they are read
- THEN they name `openintend/templates/`, `openintend/instructions/`, `templateSource`, `Project instructions (`, `guidance-unknown-file` and `template-unreadable`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "the documentation describes the two folders"`

## Constraint Checks

### Constraint: Without the folders nothing changes
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "without the folders"`
- CHECK: `npx vitest run tests/commands/instructions.test.ts tests/commands/new.test.ts tests/guide.test.ts`

### Constraint: The built-in guidance stays in the tool
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders"`

### Constraint: validate still decides
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"`

### Constraint: instructions only reads
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "instructions writes nothing"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "no new runtime dependency"`

## Assumptions

### Assumption: Project instructions are printed without trailing blank lines
The human output trims the end of the project instructions so the blank line before
the template heading stays single; `--json` gives the file's text as written.

### Assumption: Structural issues of the parsers
For `template-unreadable` the intent template is judged by the intent validator's
`unknown-heading`, `mislevelled-heading`, `duplicate-element`, `duplicate-item` and
`scenario-in-intent`; the delta template by `delta-unknown-operation`,
`mislevelled-heading`, `delta-duplicate-operation`, `delta-replace-not-allowed` and
`duplicate-item`; the spec template by every heading the spec parser cannot place and
every section that appears twice. A missing title, an empty or missing element, an
empty delta and a check's content are left out: an unfilled template has them.

### Assumption: Anything that is not a regular Markdown file is unknown
A folder, or a link to nothing, inside either folder is reported as
`guidance-unknown-file`, as a file with an unknown name is.

### Assumption: The guided dialogue matches headings case-insensitively
A template's `## outcomes` counts as the Outcomes heading, as the parsers match
element names; the answer replaces that section's body and the heading is kept as
written.
