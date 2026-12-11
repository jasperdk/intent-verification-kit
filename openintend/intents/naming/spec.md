# Spec: naming

## Criteria

### Criterion: Current text writes the practice one way
Serves: The practice has one name, written one way
Current text SHALL call the practice "intent-driven development" (capitalised only at the start of a sentence or a heading), SHALL write the framework's name "Intent-Driven Development" only on a line that links it to intentdrivendevelopment.org, and SHALL write no other spelling, except the one quoted "Intent Driven Development" of ArcBlock/idd.

#### Scenario: Every spelling in current text
- GIVEN the README, the pages under `docs/` outside `docs/superpowers/`, `CLAUDE.md`, `AGENTS.md`, `package.json`, `src/`, `tests/`, `examples/`, `adapters/`, `scripts/`, `schemas/` and the evals' documentation, prompts and tasks
- WHEN every spelling of the practice's name is read
- THEN each one is "intent-driven development", "Intent-driven development", or "Intent-Driven Development" on a line with a link to intentdrivendevelopment.org, and the README names the practice in lowercase
- CHECK: `npx vitest run tests/naming.test.ts -t "the practice is written one way"`

### Criterion: IDD is kept to the README, docs and one label
Serves: The practice has one name, written one way, A check keeps the old name from coming back
A check SHALL fail, naming the file and the line, when "IDD" appears in current text other than the README, the pages under `docs/` outside `docs/superpowers/`, and the label "IDD's thresholds" in `src/` and `tests/`.

#### Scenario: Current text passes
- GIVEN this repository's current text
- WHEN the check reads it
- THEN it finds nothing
- CHECK: `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"`

#### Scenario: Where IDD is and is not allowed
- GIVEN "IDD" in the README, a page under `docs/`, the label in code and in a test, and also in code outside the label, beside the label in a test, in `CLAUDE.md` and in a dated document
- WHEN the check reads them
- THEN it reports exactly the last four, each as file, line and text
- CHECK: `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"`

### Criterion: The CLI says intent-driven
Serves: The workflow is named after the method, Behaviour does not change
Every message and help text that said "intent-first" SHALL say "intent-driven" instead, with nothing else in it and no exit code changed: `"<id>" is not an intent-driven change` from `accept`, `review`, `verify`, `loop`, `block` and `approve --all`, and the help of `new`, `gate`, `approve` and `archive`.

#### Scenario: The refusals of commands for flow 2
- GIVEN a change without `flow: 2`
- WHEN `accept`, `review`, `verify`, `loop`, `block` and `verify --list` are run on it, and `approve --all` meets it
- THEN each prints its line as before with "intent-driven change" where it said "intent-first change", and exits as before
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/commands/verify.test.ts -t "an old-flow change: refused, pointing at fidelity --review|an old-flow change is refused"`
- CHECK: `npx vitest run tests/commands/review.test.ts -t "the old word on an earlier-workflow change still points at fidelity --review"`
- CHECK: `npx vitest run tests/commands/loop.test.ts tests/commands/block.test.ts -t "exit 2: an unknown change, a change without flow 2 and a broken loop.yaml|wrong usage is exit 2 and records nothing"`
- CHECK: `npx vitest run tests/verify/list.test.ts -t "verify --list: a change without checks, a change without flow 2, and wrong usage"`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"`

#### Scenario: The help
- GIVEN the help of `gate`, `approve` and `archive`
- WHEN it is printed
- THEN it names the steps "for an intent-driven change" and says archive publishes "an intent-driven change once its checks pass"
- CHECK: `npx vitest run tests/help.test.ts`

### Criterion: The old workflow name is gone from current text
Serves: The workflow is named after the method, A check keeps the old name from coming back
A check SHALL fail, naming the file and the line, when "intent-first" in any capitalisation, or "IntentFirst", appears in current text outside an identifier (the capability `intent-first-workflow`, the dated documents and the archived change folder, the change ID in backticks, the digest string in the file that hashes it), the one README line that gives the earlier name, and the check's own file. It SHALL read no canonical text and no history.

#### Scenario: Current text passes
- GIVEN this repository's current text after the rename
- WHEN the check reads it
- THEN it finds nothing
- CHECK: `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"`

#### Scenario: The shipped schemas use the new name
- GIVEN the JSON Schemas the package ships
- WHEN the check reads them with the rest of current text
- THEN their descriptions say "intent-driven" where they said "intent-first", and the check finds nothing
- CHECK: `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD|naming check: canonical text and history are not read"`
- CHECK: `npx vitest run tests/public-interfaces.test.ts`

#### Scenario: Any capitalisation outside the README fails
- GIVEN "Intent-first" in a comment, "INTENT-FIRST" on a page under `docs/`, and `isIntentFirst` in a test
- WHEN the check reads them
- THEN it reports each one with its file and line
- CHECK: `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"`

#### Scenario: A second README line fails
- GIVEN a README with the one line that gives the earlier name and a second line that uses it
- WHEN the check reads it
- THEN it reports the second line only, and nothing once that line is gone
- CHECK: `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"`

#### Scenario: Identifiers are not findings
- GIVEN the capability ID, the change ID in backticks, links to the dated documents, and the digest string in the file that hashes approvals
- WHEN the check reads them
- THEN it finds nothing, but the digest string in any other file is reported
- CHECK: `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"`

#### Scenario: History and canonical text are outside it
- GIVEN the files the check reads
- WHEN they are listed
- THEN none is under `openintend/`, `docs/superpowers/`, `research_notes/`, `reports/` or `evals/results/`, so archiving another change with the old name cannot make it fail, and the README, `CLAUDE.md`, `AGENTS.md`, `package.json`, `src/`, `docs/`, the JSON Schemas in `schemas/` and the evals' README are among them
- CHECK: `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"`

### Criterion: The README gives the earlier name once
Serves: The README says what the earlier name was
`README.md` SHALL say once, where it introduces the intent-driven workflow, that the workflow was called "intent-first" and that the archive, the ledger and dated documents still use that name; the page of the earlier workflow and the documentation index SHALL head it "Changes opened before the intent-driven workflow".

#### Scenario: The README's one line
- GIVEN the README
- WHEN its lines with the old name are read
- THEN there is exactly one, in "The workflow in brief", in a paragraph that names the intent-driven workflow, the archive, the ledger and dated documents
- CHECK: `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"`

#### Scenario: Headings and links
- GIVEN `docs/earlier-workflow.md` and `docs/README.md`
- WHEN they are read
- THEN the page's heading and the index entry say "Changes opened before the intent-driven workflow", and the links to dated documents keep their file names
- CHECK: `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"`
- CHECK: `npx vitest run tests/docs.test.ts`

### Criterion: The README maps the framework's terms
Serves: The README maps the framework's terms to Intent Verification Kit's, No term claims what the tool does not do
`README.md` SHALL have a section "Terminology" with a table that has a row for Intent Specification, Intent, Domain Context, Constraints, Ethical Considerations, Success Criteria, Validation, Out of Scope, Human Gate, Autonomy Boundary, Risk Dial with Red, Amber and Green, Intent Fidelity, and Intent Hierarchy, Intent Promotion, Maturity Model and the Human and AI Layers, each saying what Intent Verification Kit calls it or that it is not built.

#### Scenario: Every row
- GIVEN the README's terminology section
- WHEN its table is read
- THEN each term has a row; the Intent Specification is split into the intent and the spec; a Human Gate is a gate; the Autonomy Boundary names `approve` and the `force_high` zones; a Risk Dial is not a risk class and Red, Amber and Green are not built; Intent Fidelity is not a percentage but the report and the verdict; the hierarchy, promotion, maturity model and layers are not built; and "intent evolution" is not in it
- CHECK: `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"`

### Criterion: The README says which IDD it means
Serves: The README says which IDD it means
Next to the table the README SHALL name intent-driven.dev, intent-driven-development.com and its `intent-cli`, the CircleCI article, the Medium article "5 IDD architect decisions" and ArcBlock/idd, which writes "Intent Driven Development", and SHALL say that Intent Verification Kit follows only intentdrivendevelopment.org and takes no terms from the others.

#### Scenario: The unrelated IDDs
- GIVEN the README's terminology section
- WHEN it is read
- THEN it names all five and says Intent Verification Kit follows only the framework at intentdrivendevelopment.org
- CHECK: `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"`

### Criterion: Terms for what is not built stay in the table
Serves: No term claims what the tool does not do
Outside the README's terminology section, current text SHALL NOT use Risk Dial, Amber, Intent Hierarchy, Intent Promotion, Maturity Model, Human Layer, AI Layer, Intent Specification or Intent Fidelity, nor "intent review", "intent sync" or "critique".

#### Scenario: Current text outside the table
- GIVEN this repository's current text with the README's terminology section left out
- WHEN it is searched for those terms
- THEN none is found
- CHECK: `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"`

### Criterion: Canonical text is reworded through deltas
Serves: Canonical text uses the new name where a delta can reach it, Every renamed check still selects a test
The deltas of this change SHALL reword the intents of `decision-prompts`, `decision-words`, `guided-intent`, `invariant-tests`, `loops`, `spec-serves` and `task-planning`, and the specs of `decision-prompts`, `decision-words`, `guided-intent`, `spec-serves` and `task-planning`, and the check of `decision-words` that named an old test title SHALL name the new one.

#### Scenario: The merged specs are valid and their selections match
- GIVEN this change's deltas merged with the canonical intents and specs
- WHEN the project is validated and the title selections of the specs of `decision-prompts`, `decision-words` and `task-planning` are matched against the tests
- THEN validate exits `0` and every alternative of every selection names a test
- CHECK: `npx vitest run tests/self.test.ts -t "own repository validates"`
- CHECK: `npx vitest run tests/decision-words-specs.test.ts`

## Constraint Checks

### Constraint: History stays as it was written
- CHECK: `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"`
- CHECK: `npx vitest run tests/docs.test.ts -t "history is unchanged"`

### Constraint: Identifiers keep their exact text
- CHECK: `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"`

### Constraint: Every approval still holds
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/change/approvals.test.ts`

## Assumptions

### Assumption: The README and the docs pages share the README's place
The docs split moved the README's detail into `docs/`, and the owner widened "the README" to "the README and `docs/`" for "IDD". The terminology table, the list of unrelated IDDs and the one line with the earlier name stay in `README.md` as the intent says; the pages under `docs/` use the new name and may spell out "IDD" where they name the framework's thresholds.

### Assumption: The verdict rates page keeps the framework but not its dials
`docs/commands/ledger.md` named "Risk Dials" outside the terminology table. It now links the framework by name and says Intent Verification Kit lowers no review by its thresholds, which says the same without the framework's term for an unbuilt feature.

### Assumption: Intent Shaping has no row
"Intent Shaping" is in the framework's glossary but not in the intent's list for the table, so it has no row; `new`'s guided dialogue is not presented as it.

### Assumption: The shipped schemas are current text
The intent's list of current text does not name `schemas/`, which came to the default branch while this change was built. The package ships the schemas and `docs/library.md` describes them, so people and agents read their descriptions today, and the check reads them too.
