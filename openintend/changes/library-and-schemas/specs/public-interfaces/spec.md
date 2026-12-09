# Spec: public-interfaces

## Criteria

### Criterion: The library entry point exports exactly the pure functions
Serves: The package exports its pure functions
`import` of the package by its name SHALL give `parseIntentFile`, `validateIntentFile`,
`parseSpec`, `validateSpec`, `parseDelta`, `checkDelta` and `loadChange`, and no other
value. The package SHALL ship type declarations for them and for the types of their
arguments and results, `Issue` and `Risk` included. A program SHALL get the same
parse and the same issues from the library as `openintend validate` reports for the
same intent. Node MUST refuse an import of any other module of the package.

#### Scenario: The exported names
- GIVEN the built package
- WHEN a program imports it by its name
- THEN it receives exactly the seven named functions, and nothing else
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "exports exactly the public functions"`

#### Scenario: The types are declared
- GIVEN the built package
- WHEN a TypeScript program imports the package's types by name
- THEN `IntentFile`, `SpecFile`, `Delta`, `Change`, `Issue` and `Risk` and the seven functions are declared, and a program that uses them compiles
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "declares the public types"`

#### Scenario: The same answer as validate
- GIVEN an intent with a missing section and an outcome without a statement, in an open change
- WHEN a program parses and validates it through the library, and `openintend validate --json` checks the same change
- THEN the library reports the same issue codes and lines as `validate`
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "library validates as validate does"`

#### Scenario: Reading a change and a missing change
- GIVEN a project with one open change
- WHEN a program reads that change through the library, and then a change that does not exist
- THEN the first read gives its id, risk and flow, and the second throws with a message that names the missing change
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "reads a change through the library"`

#### Scenario: A deep import is refused
- GIVEN the built package
- WHEN a program imports a module of the package other than its entry point or a schema
- THEN Node refuses the import as not exported
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "refuses a deep import"`

### Criterion: The file formats have schemas in the package
Serves: The file formats have published JSON Schemas
The package SHALL ship a JSON Schema (draft 2020-12, with `$id` and `title`) for
`config.yaml`, `change.yaml`, `capability.yaml`, `verify.yaml`, `loop.yaml` and one
line of `ledger.jsonl`, under `schemas/`, reachable from the package as
`<package>/schemas/<name>.schema.json`.

#### Scenario: Each file format has a schema
- GIVEN the built package
- WHEN a program resolves `<package>/schemas/<format>.schema.json` for each of the six formats
- THEN each resolves to a draft 2020-12 schema with an `$id` and a `title`, and a JSON Schema validator compiles it
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "file format schemas are shipped"`

#### Scenario: The package holds the schemas and the types
- GIVEN this repository
- WHEN the package is packed
- THEN its file list holds every schema and the type declarations of the entry point, and the `bin` entry
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "the packed package holds the schemas and types"`

### Criterion: Every command with --json has an output schema
Serves: The --json output is described by schemas
The package SHALL ship one JSON Schema for the `--json` output of each of `init`,
`validate`, `gate`, `status`, `instructions`, `show`, `verify`, `loop`, `ledger`,
`archive` and `hooks status`, as `<package>/schemas/json/<command>.schema.json`
(`hooks-status` for `hooks status`). Each schema SHALL describe the output both of a run
that passes and of a run that refuses or is used wrongly, the `{ "error": … }` answer
included.

#### Scenario: A schema per command
- GIVEN the built package
- WHEN a program resolves the `--json` schema of each of the eleven commands
- THEN each resolves and compiles, and no other command's schema is in `schemas/json/`
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "every --json command has a schema"`

### Criterion: A test fails when a schema and the code disagree
Serves: A test fails when a schema and the code disagree, The file formats have published JSON Schemas, The --json output is described by schemas
Each file of each format this repository's `openintend/` folder holds, and each file
the test projects write, SHALL match its schema, as SHALL each command's `--json`
output in a passing and in a refusing case where the command has both. The keys the
config schema allows SHALL be exactly the keys `validate` knows. A key the code writes
that the schema does not name, or a key the schema requires that the code leaves out,
MUST fail the test.

#### Scenario: The repository's own files
- GIVEN this repository's `openintend/` folder, open and archived changes and the ledger included
- WHEN every `config.yaml`, `change.yaml`, `capability.yaml`, `verify.yaml`, `loop.yaml` and ledger line is checked against its schema
- THEN each matches, and at least one file of each format was checked
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "repository files match their schemas"`

#### Scenario: Files written by the workflow
- GIVEN test projects in which changes of both flows are approved, verified, looped, blocked and archived, and a verdict line is written
- WHEN every file of each format in them is checked against its schema
- THEN each matches, and at least one file of each format was checked
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "workflow files match their schemas"`

#### Scenario: A broken file fails its schema
- GIVEN a `change.yaml` with an unknown risk, a `loop.yaml` event of an unknown type, a ledger line with a key the code never writes, and a `config.yaml` with an unknown key
- WHEN each is checked against its schema
- THEN each fails
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "a broken file fails its schema"`

#### Scenario: The config keys
- GIVEN the config schema and the keys `validate` knows
- WHEN their dotted paths are compared
- THEN the two sets are equal, in both directions
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "config schema allows exactly the known keys"`

#### Scenario: Passing --json output
- GIVEN a test project with an open, approved and verified change, an archived change and installed hooks
- WHEN each of the eleven commands runs with `--json` and succeeds
- THEN each output matches its command's schema
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "passing --json output matches its schema"`

#### Scenario: Refusing --json output
- GIVEN a test project with an open change whose intent is not approved, and a change that does not exist
- WHEN each command that can refuse or be used wrongly runs with `--json` and does
- THEN each output matches its command's schema
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "refusing --json output matches its schema"`

#### Scenario: An extra or a missing key fails
- GIVEN a passing `--json` output of `gate` and of `loop`
- WHEN a key is added to it, and separately a required key is taken out
- THEN neither matches the schema
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "an extra or a missing key fails"`

### Criterion: The documentation names what is public
Serves: The README names what is public
`README.md` SHALL list the public interface (the library's functions and types, the
schemas, and the CLI's commands, options, exit codes and `--json` output), show how to
import the library, say where the schemas are, and say that everything else may change
in any release. `docs/library.md` SHALL describe the library and every schema, and
`docs/README.md` SHALL list it.

#### Scenario: README and the docs page
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN the README names every exported function, the schemas folder and the import, and says the rest may change, and `docs/library.md`, listed in `docs/README.md`, names every function and every schema file
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "documentation names the public interface"`

## Constraint Checks

### Constraint: No recording function is exported
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "no recording function is exported or reachable"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"`
- BASELINE: the runtime dependencies were commander and yaml before this change; the check shows this change adds none (ajv is a dev dependency)

### Constraint: The CLI behaves as before
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "the bin entry stays"`
- CHECK: `npx vitest run tests/walkthrough.test.ts tests/cli.test.ts`
- BASELINE: the bin entry, the walkthrough and the CLI tests held before this change; they must keep passing unchanged

## Assumptions

### Assumption: Schema paths
The schemas live in `schemas/` at the package root and are reached as
`<package>/schemas/<name>.schema.json`, with the `--json` schemas under `schemas/json/`,
as the design says. The intent asks only for "a documented path".

### Assumption: The error answer is part of every --json schema
With `--json`, a refusal that prints nothing on stdout prints `{ "error": … }`
(`src/cli.ts`). That is `--json` output of the command, so each command's schema
accepts it beside the command's own shape, through one shared definition.

### Assumption: Schemas describe every line format still in the ledger
A ledger holds lines of every earlier format (the first unversioned lines, `v: 2` and
`v: 3`). The ledger-line schema accepts each of them, since a reader meets them all.

### Assumption: Schemas are closed where the code writes
Objects the code writes are described with `additionalProperties: false`, so a key
added to the code without the schema fails the test. Maps whose keys are names (a
change's `performers`, an approval's `bound`, `content` of an archive line) are open
in their keys and closed in their values.

### Assumption: The delta functions are the ones the intent names
The intent names `parseDelta` and `checkDelta`, which read only the delta format of the
earlier workflow; a flow 2 delta is read by `parseSectionDelta` and `checkSectionDelta`,
which it does not name. The named functions are exported and their limit is documented.
Exporting the flow 2 pair is left for the owner to decide.

### Assumption: The schema validator
The schema test uses `ajv` as a dev dependency, as the design says; the package's
runtime dependencies do not change.
