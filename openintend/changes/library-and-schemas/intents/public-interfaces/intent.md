# public-interfaces

## Intent

Other tools can drive the CLI through `--json`, but they cannot use OpenIntend's
parsers, and nothing states the shape of its files or of that JSON. `package.json` has
no `main`, `exports` or types, so another program cannot `import` the pure functions
under `src/intent/`, and an editor, a linter or another harness has to re-implement the
formats from the README and keep up with them by hand.

This capability makes the package's edges usable from code: it exports the functions
that parse and validate intents, specs and deltas and that read a change, with their
types, and it ships a JSON Schema for each machine-read file and for each command's
`--json` output. Success is that a tool can parse an intent with the same code
`validate` uses, and check a `config.yaml` or a `--json` answer against a schema that a
test keeps true to the code.

## Domain Context

- **The package:** what `npm install` of this repository gives: today `bin/`, `dist/`
  and `adapters/`. Its name is the `name` in `package.json`; the `product-name` change
  may rename it, and the library is imported under whatever that name is.
- **Library entry point:** the one module a program gets from `import` of the package.
  Only what it exports is the library.
- **Public interface:** the library's exports and their types, the JSON Schemas, and the
  CLI's commands, options, exit codes and `--json` output. Everything else in the
  package may change in any release.
- **File format:** a file under `openintend/` that a program reads: `config.yaml`, a
  change's `change.yaml`, `verify.yaml` and `loop.yaml`, a canonical `capability.yaml`,
  and a line of `ledger.jsonl`.
- **JSON Schema:** a file in the package that describes one file format or one
  command's `--json` output, in JSON Schema (draft 2020-12).
- **Recording function:** a function that writes an approval, an acceptance, a review
  or a verdict, or saves a `change.yaml` (`recordApproval`, `recordIntentApproval`,
  `recordDecision`, `recordReview`, `saveChange` and anything that calls them).

## Outcomes

### Outcome: The package exports its pure functions
`import` of the package gives the functions that parse and validate an intent file, a
spec and a delta (`parseIntentFile`, `validateIntentFile`, `parseSpec`, `validateSpec`,
`parseDelta`, `checkDelta`), the function that reads a change (`loadChange`), and the
TypeScript types of their arguments and results, including `Issue` and `Risk`.
*My call:* the old-format parsers (`parseIntent`, `validateIntent`) are not exported:
the old format is on its way out. *My call:* the package's `exports` names only the
entry point and the schemas, so a deep import of `dist/...` is refused by Node.

### Outcome: The file formats have published JSON Schemas
The package ships a JSON Schema for `config.yaml`, `change.yaml`, `capability.yaml`,
`verify.yaml`, `loop.yaml` and one line of `ledger.jsonl`, each reachable from the
package by a documented path.

### Outcome: The --json output is described by schemas
Each command that has `--json` today (`init`, `validate`, `gate`, `status`,
`instructions`, `show`, `verify`, `loop`, `ledger`, `archive`, `hooks status`) has a
JSON Schema for that output in the package. *My call:* no `--json` is added in this
change. The one command that reads and has none, `guard`, is code in a `force_high`
zone; giving it `--json` would make this change high risk, so it is left for its own
change.

### Outcome: A test fails when a schema and the code disagree
A test checks each schema against what the code reads and writes: the files of this
repository's `openintend/` folder and of the test projects match their schemas, each
command's `--json` output in the tests matches its schema, and the keys the config
schema allows are exactly the keys `validate` knows. A change to a format or to a
`--json` output without the matching schema change fails that test.

### Outcome: The README names what is public
`README.md` lists the public interface, says how to import the library and where the
schemas are, and says that everything else may change in any release.
`docs/` has a page for the library and the schemas, listed in `docs/README.md`.

## Constraints

### Constraint: No recording function is exported
Nothing the library entry point exports is, or calls, a recording function, and a test
fails if one is added.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`. *My call:* the schema test may
use a JSON Schema validator as a dev dependency only.

### Constraint: The CLI behaves as before
Every command gives the same output, files and exit codes as before for the same
input. The `bin` entry stays as it is.

## Out of Scope

A plugin loader. A stability promise or semantic-versioning policy before version 1.
Adding `--json` to `guard` or to any other command. Publishing the package to a
registry. Exporting the old-format parsers, the gate and approval code, the verify
runner, the loop or the archive. Generating the schemas or the types from each other.
