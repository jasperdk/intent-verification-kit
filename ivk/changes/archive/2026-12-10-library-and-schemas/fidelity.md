# Fidelity: library-and-schemas

Verified: run 8 at 2026-12-10T07:48:40.602Z, 20 of 20 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| public-interfaces | outcome | The package exports its pure functions | The library entry point exports exactly the pure functions | passed | yes |  |  |
| public-interfaces | outcome | The file formats have published JSON Schemas | The file formats have schemas in the package, A test fails when a schema and the code disagree | passed | yes |  |  |
| public-interfaces | outcome | The --json output is described by schemas | Every command with --json has an output schema, A test fails when a schema and the code disagree | passed | yes |  |  |
| public-interfaces | outcome | A test fails when a schema and the code disagree | A test fails when a schema and the code disagree | passed | yes |  |  |
| public-interfaces | outcome | The README names what is public | The documentation names what is public | passed | yes |  |  |
| public-interfaces | criterion | The library entry point exports exactly the pure functions | The exported names, The types are declared, The same answer as validate, Reading a change and a missing change, A deep import is refused | passed | yes |  |  |
| public-interfaces | scenario | The exported names | `npx vitest run tests/public-interfaces.test.ts -t "exports exactly the public functions"` | passed | yes | new | run 1 |
| public-interfaces | scenario | The types are declared | `npx vitest run tests/public-interfaces.test.ts -t "declares the public types"` | passed | yes | new | run 1 |
| public-interfaces | scenario | The same answer as validate | `npx vitest run tests/public-interfaces.test.ts -t "library validates as validate does"` | passed | yes | new | run 1 |
| public-interfaces | scenario | Reading a change and a missing change | `npx vitest run tests/public-interfaces.test.ts -t "reads a change through the library"` | passed | yes | new | run 1 |
| public-interfaces | scenario | A deep import is refused | `npx vitest run tests/public-interfaces.test.ts -t "refuses a deep import"` | passed | yes | new | run 1 |
| public-interfaces | criterion | The file formats have schemas in the package | Each file format has a schema, The package holds the schemas and the types | passed | yes |  |  |
| public-interfaces | scenario | Each file format has a schema | `npx vitest run tests/public-interfaces.test.ts -t "file format schemas are shipped"` | passed | yes | new | run 1 |
| public-interfaces | scenario | The package holds the schemas and the types | `npx vitest run tests/public-interfaces.test.ts -t "the packed package holds the schemas and types"` | passed | yes | new | run 1 |
| public-interfaces | criterion | Every command with --json has an output schema | A schema per command | passed | yes |  |  |
| public-interfaces | scenario | A schema per command | `npx vitest run tests/public-interfaces.test.ts -t "every --json command has a schema"` | passed | yes | new | run 1 |
| public-interfaces | criterion | A test fails when a schema and the code disagree | The repository's own files, Files written by the workflow, A broken file fails its schema, The config keys, Passing --json output, Refusing --json output, An extra or a missing key fails | passed | yes |  |  |
| public-interfaces | scenario | The repository's own files | `npx vitest run tests/public-interfaces.test.ts -t "repository files match their schemas"` | passed | yes | new | run 1 |
| public-interfaces | scenario | Files written by the workflow | `npx vitest run tests/public-interfaces.test.ts -t "workflow files match their schemas"` | passed | yes | new | run 1 |
| public-interfaces | scenario | A broken file fails its schema | `npx vitest run tests/public-interfaces.test.ts -t "a broken file fails its schema"` | passed | yes | new | run 1 |
| public-interfaces | scenario | The config keys | `npx vitest run tests/public-interfaces.test.ts -t "config schema allows exactly the known keys"` | passed | yes | new | run 1 |
| public-interfaces | scenario | Passing --json output | `npx vitest run tests/public-interfaces.test.ts -t "passing --json output matches its schema"` | passed | yes | new | run 1 |
| public-interfaces | scenario | Refusing --json output | `npx vitest run tests/public-interfaces.test.ts -t "refusing --json output matches its schema"` | passed | yes | new | run 1 |
| public-interfaces | scenario | An extra or a missing key fails | `npx vitest run tests/public-interfaces.test.ts -t "an extra or a missing key fails"` | passed | yes | new | run 1 |
| public-interfaces | criterion | The documentation names what is public | README and the docs page | passed | yes |  |  |
| public-interfaces | scenario | README and the docs page | `npx vitest run tests/public-interfaces.test.ts -t "documentation names the public interface"` | passed | yes | new | run 1 |
| public-interfaces | constraint | No recording function is exported | `npx vitest run tests/public-interfaces.test.ts -t "no recording function is exported or reachable"` | passed | yes | new | run 1 |
| public-interfaces | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | yes | baseline | baseline |
| public-interfaces | constraint | The CLI behaves as before | `npx vitest run tests/public-interfaces.test.ts -t "the bin entry stays"`, `npx vitest run tests/walkthrough.test.ts tests/cli.test.ts` | passed | yes | baseline | baseline |
| public-interfaces | assumption | Schema paths |  |  | yes |  |  |
| public-interfaces | assumption | The error answer is part of every --json schema |  |  | yes |  |  |
| public-interfaces | assumption | Schemas describe every line format still in the ledger |  |  | yes |  |  |
| public-interfaces | assumption | Schemas are closed where the code writes |  |  | yes |  |  |
| public-interfaces | assumption | The delta functions are the ones the intent names |  |  | yes |  |  |
| public-interfaces | assumption | The schema validator |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing.

## Baselines

- public-interfaces / constraint / No new runtime dependency: the runtime dependencies were commander and yaml before this change; the check shows this change adds none (ajv is a dev dependency)
- public-interfaces / constraint / The CLI behaves as before: the bin entry, the walkthrough and the CLI tests held before this change; they must keep passing unchanged

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/public-interfaces.test.ts -t "exports exactly the public functions"` | passed | 0 | 3614 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "declares the public types"` | passed | 0 | 3716 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "library validates as validate does"` | passed | 0 | 3821 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "reads a change through the library"` | passed | 0 | 4053 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "refuses a deep import"` | passed | 0 | 3781 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "file format schemas are shipped"` | passed | 0 | 3646 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "the packed package holds the schemas and types"` | passed | 0 | 3216 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "every --json command has a schema"` | passed | 0 | 4098 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "repository files match their schemas"` | passed | 0 | 3420 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "workflow files match their schemas"` | passed | 0 | 3486 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "a broken file fails its schema"` | passed | 0 | 4766 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "config schema allows exactly the known keys"` | passed | 0 | 3587 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "passing --json output matches its schema"` | passed | 0 | 11344 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "refusing --json output matches its schema"` | passed | 0 | 6743 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "an extra or a missing key fails"` | passed | 0 | 3235 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "documentation names the public interface"` | passed | 0 | 2797 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "no recording function is exported or reachable"` | passed | 0 | 2976 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "the bin entry stays"` | passed | 0 | 2800 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts tests/cli.test.ts` | passed | 0 | 8298 ms | 5 |

## Dropped checks

None.

## Failures

None.
