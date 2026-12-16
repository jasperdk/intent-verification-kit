# Spec delta: ivk

## ADDED Criteria

### Criterion: Every usage error exits 2
Serves: Wrong usage exits 2 for every command
`ivk` SHALL exit `2` for no command, an unknown command, an unknown option, a missing or extra argument and an option without its value, SHALL give the error object under `--json`, and SHALL exit `0` for `--help` and `--version`.

#### Scenario: A typo in loop is not keep working
- GIVEN a project with an open change
- WHEN `ivk loop <change> --josn` and `ivk loop` with no change run
- THEN each exits `2`, never `1`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"`

#### Scenario: Each kind of parser error
- GIVEN a project
- WHEN `ivk`, `ivk frob`, `ivk gate`, `ivk gate a b c d`, `ivk show --bogus` and `ivk new x --risk` run
- THEN each exits `2` with a message saying what is wrong
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"`

#### Scenario: JSON, help and version
- GIVEN a project
- WHEN `ivk status --json --bogus`, `ivk loop --help` and `ivk --version` run
- THEN the first exits `2` with an `error` object on stdout, and the others exit `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"`

#### Scenario: The documentation says so
- GIVEN the README and the command documentation
- WHEN they are read
- THEN they say that every usage error, the parser's included, exits `2`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"`
