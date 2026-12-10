# Spec delta: naming

## MODIFIED Criteria

### Criterion: Current text writes the practice one way
Serves: The practice has one name, written one way
Current text SHALL call the practice "intent-driven development" (capitalised only at the start of a sentence or a heading), SHALL write the framework's name "Intent-Driven Development" only on a line that links it to intentdrivendevelopment.org, and SHALL write no other spelling, except the one quoted "Intent Driven Development" of ArcBlock/idd.

#### Scenario: Every spelling in current text
- GIVEN the README, the pages under `docs/` outside `docs/superpowers/`, `CLAUDE.md`, `AGENTS.md`, `package.json`, `src/`, `tests/`, `examples/`, `adapters/`, `scripts/`, `schemas/` and the evals' documentation, prompts and tasks
- WHEN every spelling of the practice's name is read
- THEN each one is "intent-driven development", "Intent-driven development", or "Intent-Driven Development" on a line with a link to intentdrivendevelopment.org, and the README names the practice in lowercase
- CHECK: `npx vitest run tests/naming.test.ts -t "the practice is written one way"`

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

## MODIFIED Assumptions

### Assumption: The verdict rates page keeps the framework but not its dials
`docs/commands/ledger.md` named "Risk Dials" outside the terminology table. It now links the framework by name and says Intent Verification Kit lowers no review by its thresholds, which says the same without the framework's term for an unbuilt feature.
