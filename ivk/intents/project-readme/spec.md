# Spec: project-readme

## Criteria

### Criterion: The README lists the purpose, the rules, the capabilities and the current decisions
Serves: The README gives the overview
`ivk/README.md` SHALL hold, in this order, a section for the purpose, one for the rules of each rule set (each rule's name and the first sentence of its text), one for the capabilities (each context with the first sentence of its purpose, then each capability of that context, then those in the flat layout under "Not in a context"), and one for the current decision records (name, where it applies and the first sentence of what was chosen). Each entry SHALL link to the file it comes from, relative to `ivk/`. A capability's line SHALL be the first sentence of the `## Intent` section of its intent: the text up to the first `.`, `!` or `?` that is followed by a space or the end of the paragraph and that is not inside code, read across the lines of its paragraph. A sentence of up to 200 characters SHALL be kept whole, and a longer one SHALL be cut at the last word that fits and end in `…`. A superseded or removed decision SHALL not be listed.

#### Scenario: A project with every part
- GIVEN a project with a purpose, a project and a context rule set, a context with a capability, a capability in the flat layout, and current and superseded decisions
- WHEN its README is written
- THEN its headings come in the order purpose, rules by rule set, capabilities by context then "Not in a context", decisions, and each rule, context, capability and decision has its line
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "the README gives the purpose, the rules, the capabilities by context and the current decisions, in that order"`

#### Scenario: A superseded decision
- GIVEN a decision record that a later one superseded
- WHEN the README is written
- THEN it does not name that decision
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "a superseded decision is not listed"`

#### Scenario: Links
- GIVEN the same project
- WHEN the README is written
- THEN every link leads to a file of the project, and every intent and context file of it is linked
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "each entry links to the file it comes from"`

#### Scenario: The first sentence
- GIVEN an intent whose first sentence runs over two lines, and one with a full stop inside code and inside a version number
- WHEN the README is written
- THEN each capability's line is its whole first sentence, on one line, and no more
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "a capability's line is the first sentence of its intent"`

#### Scenario: The length limit
- GIVEN a first sentence of exactly 200 characters and one of 201
- WHEN the README is written
- THEN the first is kept whole and the second is cut at a word and ends in `…`
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "a first sentence of 200 characters is kept and a longer one is cut at a word"`

### Criterion: The purpose is the Intent section of the project rule set
Serves: The purpose is the owner's, approved once
The README's purpose SHALL be the `## Intent` section of `ivk/rules/intent.md` as written, every paragraph of it. A project without a project rule set SHALL get the sentence that says the purpose is the `## Intent` section of `ivk/rules/intent.md`, which a change adds.

#### Scenario: A project rule set
- GIVEN a project rule set whose Intent section has two paragraphs
- WHEN the README is written
- THEN its purpose section holds both paragraphs exactly as written
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "the purpose is the Intent section of the project rule set, as written"`

#### Scenario: No project rule set
- GIVEN a project with a capability and no project rule set
- WHEN the README is written
- THEN the purpose section says where the purpose is written
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "without a project rule set the README says where the purpose is written"`

### Criterion: init, archive and undo write the README and keep it current
Serves: The tool writes it and keeps it current
`ivk init` SHALL create the README with the other project files, list it in `--dry-run` and `--json` like them, rewrite it when it is stale or in another format, say that it did, and leave it when it is current. It SHALL leave a README that has no format line (one ivk did not write) and say so. When no line of `.gitattributes` gives `ivk/README.md` `merge=union`, `init` SHALL print that line. `ivk archive` and `ivk archive --undo` SHALL rewrite the README from the canonical files they leave and say so, when it is missing or in the format this version writes; otherwise they SHALL leave it, say why, and still archive. `ivk status <change>` SHALL tell the agent to run `ivk init` when the README is in an older format. The README's first line SHALL name its format, and its text SHALL depend only on the canonical files.

#### Scenario: init in a new folder
- GIVEN a folder that is not a project
- WHEN `ivk init` runs
- THEN it says it created `ivk/README.md`, whose text is the overview of an empty project
- CHECK: `npx vitest run tests/project-readme/init.test.ts -t "init creates the README with the other project files"`

#### Scenario: init again
- GIVEN a project whose README is stale, then one whose README is in an older format, then one whose README is current
- WHEN `ivk init` runs each time
- THEN it rewrites the first two and says so, and the third time it has nothing to do
- CHECK: `npx vitest run tests/project-readme/init.test.ts -t "init rewrites a stale README and says so, and leaves a current one"`

#### Scenario: init shows what it would do
- GIVEN a new folder, then a project with a stale README
- WHEN `ivk init --dry-run` runs, with and without `--json`
- THEN the README is listed as created, then as updated, and nothing is written
- CHECK: `npx vitest run tests/project-readme/init.test.ts -t "init --dry-run and --json list the README"`

#### Scenario: A README ivk did not write
- GIVEN a folder with an `ivk/README.md` of the team's own
- WHEN `ivk init` runs
- THEN the file is as it was and the output says it was not written by ivk
- CHECK: `npx vitest run tests/project-readme/init.test.ts -t "init leaves a README that ivk did not write"`

#### Scenario: The merge line
- GIVEN a folder without the line `ivk/README.md merge=union` in `.gitattributes`, and one with it
- WHEN `ivk init` runs in each
- THEN only the first prints the line
- CHECK: `npx vitest run tests/project-readme/init.test.ts -t "init names the merge=union line when .gitattributes lacks it"`

#### Scenario: Archive
- GIVEN a project with a current README, and one without a README, each with a verified change that adds a capability
- WHEN the change is archived
- THEN the README is what the tool writes from the canonical files after the archive, it lists the new capability, and the output says it was rewritten
- CHECK: `npx vitest run tests/project-readme/archive.test.ts -t "archive rewrites the README from the canonical files it leaves"`

#### Scenario: Undo
- GIVEN an archived change that is not on the default branch
- WHEN `ivk archive <change> --undo` runs
- THEN the README is again what it was before the archive, and the output says it was rewritten
- CHECK: `npx vitest run tests/project-readme/archive.test.ts -t "archive --undo rewrites the README from the canonical files it restores"`

#### Scenario: Archive and another format
- GIVEN a README in format 0, then one ivk did not write
- WHEN a verified change is archived
- THEN the archive succeeds, the README is left as it was, and the output says why and what follows
- CHECK: `npx vitest run tests/project-readme/archive.test.ts -t "archive leaves a README of another format as it is and says so"`

#### Scenario: status after a format change
- GIVEN a project with an open change and a README in format 0
- WHEN `ivk status <change>` runs, and again once the README is current
- THEN the first output tells the agent to run `ivk init` in its pull request, and the second has no `README:` line
- CHECK: `npx vitest run tests/project-readme/report.test.ts -t "status tells the agent to run init when the README has an older format"`

#### Scenario: Nothing of a machine
- GIVEN two projects with the same canonical files at different paths, one of them with an open change
- WHEN the README of each is written
- THEN both are the same bytes, with no date and no path of the machine in them
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "two projects with the same canonical files at different paths and times get the same README"`

#### Scenario: Format 1
- GIVEN the fixture project
- WHEN its README is written by this version
- THEN it is exactly the text of format 1, whose first line names format 1
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "format 1: the README of the fixture project"`

### Criterion: validate warns about a README that is not current
Serves: A stale README is reported
`ivk validate` SHALL report a missing README as the warning `readme-missing`, one in an older format as `readme-format-old`, and any other README that differs from what the tool writes as `readme-stale`, each on `ivk/README.md` and naming `ivk init`. These are warnings: they SHALL not change the exit code. A current README SHALL get no issue.

#### Scenario: Missing, stale and older
- GIVEN a project without a README, then with a stale one, then with one in format 0
- WHEN `ivk validate` runs each time
- THEN it exits `0` and warns `readme-missing`, `readme-stale` and `readme-format-old` in turn, naming `ivk init`
- CHECK: `npx vitest run tests/project-readme/report.test.ts -t "validate warns about a stale, a missing and an older-format README and names ivk init"`

#### Scenario: Current
- GIVEN a project with a current README
- WHEN `ivk validate` runs
- THEN it says nothing about the README
- CHECK: `npx vitest run tests/project-readme/report.test.ts -t "validate reports nothing about a current README"`

### Criterion: Only the tool changes the README
Serves: Nobody edits it by hand
The hook SHALL refuse an edit of `ivk/README.md`, in any upper and lower case, under Rule 4, naming `ivk init`. The guard SHALL fail a pull request whose README differs both from the base branch's and from what the base branch's tool writes from the pull request's canonical files, with a message that says how to rewrite it after a format change. The label `owner-step` SHALL not waive it, and a finding the label waives, such as one for a path in a `force_high` zone, SHALL not turn it off.

#### Scenario: The hook
- GIVEN a project with a README
- WHEN an agent edits `ivk/README.md`, `ivk/readme.md` or the README by its absolute path
- THEN each edit is refused under Rule 4, and the message names `ivk init`
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the hook refuses an edit of the project README"`

#### Scenario: A hand edit
- GIVEN a base branch with a current README
- WHEN a pull request adds a line to it, empties it, or puts in the README of another project, with and without the label
- THEN the guard reports one finding on `ivk/README.md` each time
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a pull request that edits the README by hand"`

#### Scenario: A hand edit beside a finding the label waives
- GIVEN a base branch with a current README, a verified change at standard risk and a `force_high` zone over `ivk/intents/**`
- WHEN a pull request archives the change, which writes a canonical intent in the zone, and adds a line to the README by hand, with the label
- THEN the guard still fails it with one finding on `ivk/README.md`, while the zone finding is a notice
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "a finding the label waives does not turn off the README finding"`

#### Scenario: Written by archive, or left alone
- GIVEN a base branch with a verified change, and one whose README is stale
- WHEN a pull request archives the change, and one leaves the stale README as it is
- THEN the guard finds nothing in either
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the guard accepts a README the archive wrote, and one left unchanged"`

#### Scenario: A newer format
- GIVEN a base branch with a current README
- WHEN a pull request holds a README in format 2 that the base's tool does not write
- THEN the guard fails it and says to rewrite the README with `ivk init` in a pull request after the change is merged
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a README the base branch's tool does not write and says to rewrite it after the change is merged"`

### Criterion: The instructions block points agents to the README
Serves: Agents are told to read it
The instructions block `ivk init` writes into `AGENTS.md` SHALL tell the agent to read `ivk/README.md` before working on a change.

#### Scenario: The block
- GIVEN a new folder
- WHEN `ivk init` runs
- THEN the block in `AGENTS.md` says to read `ivk/README.md` before working on a change
- CHECK: `npx vitest run tests/project-readme/init.test.ts -t "the instructions block tells agents to read ivk/README.md"`

### Criterion: The documentation describes the README
Serves: The documentation describes it
The README of the repository SHALL name `ivk/README.md`; `docs/file-formats.md` SHALL have a section "The project README" that says what it holds, where the purpose comes from, the format line and the `merge=union` line; and the pages of `init`, `archive`, `validate`, `status`, `guard` and the hooks SHALL say what each does with it.

#### Scenario: The pages
- GIVEN the repository's documentation
- WHEN it is read
- THEN each page names the README as above
- CHECK: `npx vitest run tests/project-readme/docs.test.ts -t "the documentation describes the project README"`

## Constraint Checks

### Constraint: An empty project gets a valid README
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "an empty project gets a README that says each part is empty, and validate passes"`

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "no command, option or question is added"`
- BASELINE: the commands and options of today are the ones this test lists, and this change adds none

### Constraint: Decisions already made keep their state
- CHECK: `npx vitest run tests/project-readme/archive.test.ts -t "writing the README closes no gate and changes no ledger line"`

### Constraint: Nothing gets weaker
- CHECK: `npx vitest run tests/decisions/protect.test.ts`
- CHECK: `npx vitest run tests/contexts/protect.test.ts`
- CHECK: `npx vitest run tests/inherited-rules/protect.test.ts`
- BASELINE: the hooks, the guard and the ledger check protect decision records, contexts and rule sets today as these tests expect

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/contexts/layout.test.ts -t "the runtime dependencies are commander and yaml"`
- BASELINE: the package depends on commander and yaml today

## Assumptions

### Assumption: The title is fixed
The README's title is "Project overview". The design proposed the title of `ivk/rules/intent.md`, else the folder's name, but a rule set's title is `rules`, and the folder's name differs from one checkout to another, which would make the README depend on the machine.

### Assumption: A README ivk did not write is left alone
A project may already keep an `ivk/README.md` of its own. A README without the format line is not overwritten by `init` or `archive`; both say so, and `validate` warns `readme-stale`. Overwriting it would lose a person's text.

### Assumption: A newer format counts as stale for validate
A README in a format newer than the tool's, as an older installed `ivk` finds it, is reported as `readme-stale`; the intent names stale and missing only, and `readme-format-old` names the case `status` acts on.

### Assumption: The archive rewrites after a merge too
`ivk archive <change>` run again after merging the default branch (its ledger line follows, or it is already archived) rewrites the README as well, since that is the documented step that repairs a README the merge left stale.
