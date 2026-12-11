# Spec delta: documentation

## MODIFIED Criteria

### Criterion: The README is a short overview
Serves: The README is an overview, The limits stay in the README
`README.md` SHALL say what Intent Verification Kit is, how to install it and start a first change, give
the workflow in brief with the three decisions, a table with one row per command that
`ivk --help` lists, each linking to the command's page, the limits, and links to
the documentation pages, the walkthrough, the evals, `CLAUDE.md` and the development
notes. It SHALL be no longer than 250 lines. Its Limits section SHALL link to the
limits of the hooks and of the loop and say that the hooks are not a security boundary.

#### Scenario: The overview's sections and links
- GIVEN the README
- WHEN a reader opens it
- THEN it has the sections Documentation, Install, The workflow in brief, Commands, Limits and License, names the three decisions in order, and links the walkthrough, the evals, `CLAUDE.md`, the development notes and the index of the pages
- CHECK: `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"`

#### Scenario: Exactly at the line limit and just over it
- GIVEN a README of 250 lines and one of 251
- WHEN the limit is applied
- THEN the first is within it and the second is not, and this repository's README is within it
- CHECK: `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251|the README is no longer than 250 lines"`

#### Scenario: A row for every command
- GIVEN the commands `ivk --help` lists, `hooks` with its subcommands
- WHEN the README's command table is read
- THEN each command has a row that links to its page, which exists
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/docs.test.ts -t "the README has a row for every command"`

#### Scenario: The limits stay on the first page
- GIVEN the README's Limits section
- WHEN a reader reads only the README
- THEN it links the limits of the hooks and of the loop and says the hooks are not a security boundary
- CHECK: `npx vitest run tests/docs.test.ts -t "the limits stay in the README"`

### Criterion: The rule names the README and the pages
Serves: The documentation rule names the README and docs
`CLAUDE.md` SHALL say that Intent Verification Kit is documented in `README.md` and the pages under
`docs/`, that a pull request that changes a command, an option, an exit code, a file
format or the workflow updates the README and the page that covers it, and that one
without that documentation change is not done.

#### Scenario: CLAUDE.md
- GIVEN `CLAUDE.md`
- WHEN its Documentation section is read
- THEN it names the README and `docs/` and the rule
- CHECK: `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"`
