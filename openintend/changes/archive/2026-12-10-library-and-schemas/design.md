# Design: library-and-schemas

## Approach

Add a library entry point and a folder of JSON Schemas beside the CLI, without moving
or changing any existing module. The entry point only re-exports; the schemas are
hand-written JSON files; one test file keeps both honest.

## Files

| Path | What |
|---|---|
| `src/index.ts` (new) | The library entry point: named re-exports of `parseIntentFile`, `validateIntentFile`, `parseSpec`, `validateSpec`, `parseDelta`, `checkDelta`, `loadChange` and their types (`IntentFile`, `SpecFile`, `Delta`, `Change`, `Issue`, `Risk`, …). No `export *`, so nothing is exported by accident. |
| `schemas/` (new) | `config.schema.json`, `change.schema.json`, `capability.schema.json`, `verify.schema.json`, `loop.schema.json`, `ledger-line.schema.json`, and `json/<command>.schema.json` for each command with `--json` (`hooks status` as `json/hooks-status.schema.json`). Draft 2020-12, each with `$id` and `title`. |
| `package.json` | `exports`: `"."` → `{ "types": "./dist/index.d.ts", "default": "./dist/index.js" }` and `"./schemas/*"` → `"./schemas/*"`; `types`; `schemas` added to `files`; the validator as a dev dependency. `bin` unchanged. |
| `tsconfig.json` | `declaration: true`, if not already, so `dist/*.d.ts` exists. |
| `tests/public-interfaces.test.ts` (new) | The checks below. |
| `README.md`, `docs/library.md` (new), `docs/README.md` | The public interface, how to import, where the schemas are, and that everything else may change. |

None of these is in a `force_high` zone of `openintend/config.yaml`; the change stays
at `standard`.

## The test

- **Exports:** the set of names `import('openintend')` (through the built `dist/index.js`)
  gives equals the list in the intent; none is a recording function. Checked by name
  against a deny-list (`record*`, `saveChange`, `approve*`, `accept*`, `verdict*`) and
  by the fixed allow-list, so a new export fails until the test and the docs name it.
- **File formats:** every matching file in this repository's `openintend/` (changes and
  archive) and in the test projects that `tests/helpers/project.ts` builds validates
  against its schema; every ledger line validates against `ledger-line.schema.json`.
- **Config keys:** the property paths `config.schema.json` allows equal the `path`s of
  `CONFIG_KEYS` in `src/project.ts`, in both directions. A change that adds a key
  (`results-formats`, `risk-policy`) fails here until the schema has it.
- **--json:** for each command with `--json`, the output of a run on a test project
  validates against `json/<command>.schema.json`, for a passing and a refusing case
  where the command has both.
- **Package:** `npm pack --dry-run --json` lists `schemas/` and `dist/index.d.ts`.

*My call:* the validator is `ajv` (dev dependency). Writing a validator for the subset
of JSON Schema used would avoid the dependency but is more code to trust.

## Interactions with other changes

- `product-name` (intent approved, not built) renames the package; the docs say "the
  package" and show the import with the name in `package.json` at the time of the
  build. Whichever is built second updates the import line in `README.md` and
  `docs/library.md`.
- `results-formats` (PR #343) adds `verify.test_runners` to `CONFIG_KEYS`; `risk-policy`
  (drafted) adds `risk`. The config-keys check makes the second-built change add them
  to the schema.
- `fix-hints` (PR #340) adds a hint to issues and refusals in `--json`; if it merges
  first, the `--json` schemas include it.

## Out of scope

`--json` for `guard` (a `force_high` file). Generating schemas from types or types
from schemas. A registry release.
