# Spec: documentation

## Criteria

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

### Criterion: Every documented detail is still documented
Serves: Nothing documented is lost
Every command and every option `--help` lists SHALL be on the command's page. Every
example block that shows the tool's real output SHALL keep its exact text on the page it
moved to, and the checks that compare such a block with the tool's output SHALL read
that page.

#### Scenario: Every option is on its command's page
- GIVEN every command and subcommand `--help` lists, with its long options
- WHEN each command's page is read
- THEN every option is on it
- CHECK: `npx vitest run tests/docs.test.ts -t "every option is on that page"`

#### Scenario: Output blocks keep their exact text
- GIVEN the approve prompts, the printed commands of an owner step and the help of each command as the tool prints them
- WHEN the pages that moved them are read
- THEN each block is there character for character
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"`

### Criterion: The README summarises and links
Serves: Each detail has one home
The workflow in brief and the command table in the README SHALL link to the pages that
hold the detail, and the README SHALL hold no section the pages also hold, apart from
those summaries and the Limits the intent keeps there.

#### Scenario: The summaries link to the detail
- GIVEN the README
- WHEN its command table and its workflow in brief are read
- THEN each command row links to `docs/commands/<command>.md` and the workflow in brief links to `docs/workflow.md`
- CHECK: `npx vitest run tests/docs.test.ts -t "the README has a row for every command|the README keeps what it is"`

### Criterion: Every link resolves
Serves: Every link resolves, Plain Markdown, no new dependency
Every relative link in the README and in the documentation pages, outside fenced
blocks, SHALL point to a file that exists, and every anchor in such a link SHALL be the
anchor GitHub gives a heading of that file outside fenced blocks.

#### Scenario: Links and anchors
- GIVEN the README and every page under `docs/` outside `docs/superpowers/`
- WHEN each relative link is followed
- THEN the file exists and, where the link has an anchor, a heading of that file has it
- CHECK: `npx vitest run tests/docs.test.ts -t "every relative link and anchor"`

### Criterion: The pages have an index
Serves: The documentation can be browsed, Page names hold no product name
`docs/README.md` SHALL link every documentation page and say that `docs/superpowers/`
is history. No file name under `docs/` outside `docs/superpowers/` SHALL hold the
product name.

#### Scenario: The index
- GIVEN the pages under `docs/`
- WHEN `docs/README.md` is read
- THEN it links each of them and `docs/superpowers/`, which it calls history
- CHECK: `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"`

#### Scenario: File names
- GIVEN the files and folders under `docs/` outside `docs/superpowers/`
- WHEN their names are read
- THEN none holds the product name
- CHECK: `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"`

### Criterion: The checks read the page the text moved to
Serves: Checks follow the text
Every test that read text of the README which moved SHALL read the page the text moved
to and assert the same strings and patterns; where a test reads text the README keeps it
SHALL still read the README. A test's title SHALL stay as it was, so that no canonical
check selects nothing.

#### Scenario: The re-pointed checks pass on the pages
- GIVEN the tests that read the README's text before this change
- WHEN they run
- THEN each passes against the page that now holds its text
- CHECK: `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "readme documents init"`
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"`

#### Scenario: No canonical check selects nothing
- GIVEN every check of a canonical spec or of this change that names a test with `-t` and runs a test file this change re-pointed
- WHEN each alternative of the name is looked up in the files the check runs
- THEN every one is the title of a test there
- CHECK: `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"`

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

### Criterion: The canonical intents point at the documentation
Serves: Canonical intents point at the documentation
Every outcome and constraint of a canonical intent in the new format that says the
README documents, describes, shows or states something SHALL be re-pointed to the
documentation by a delta of this change, or SHALL belong to a capability archived on or
after the day this change was drafted (see the assumption), whose statement the
documentation meets. The README is the `README.md` at the repository root: a mention
of another file named README, as a path with a folder before `README.md` (such as
`ivk/README.md`, `examples/handover/README.md` or `evals/README.md`), SHALL not make an
outcome or constraint a README statement.

#### Scenario: Each README statement is re-pointed or met
- GIVEN the canonical intents in the new format, and this change's deltas while it is open
- WHEN each outcome and constraint that names the README, not counting a path to another file named README, is read
- THEN it is re-pointed by a delta, says "documentation" or `docs/` itself, or belongs to a capability archived on or after the change's `created` date and not touched by a delta of this change
- CHECK: `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"`
- REPLAY: none (its test is beside its code: the rule this change makes is the test's own reading of the README, so on the code at red the present test file is already the new code)

#### Scenario: Another file named README
- GIVEN outcome texts that say "the README", `README.md`, `ivk/README.md` beside "the README", only `ivk/README.md`, only `examples/handover/README.md` and `evals/README.md`, and only a README in another folder
- WHEN each is read for whether it names the README
- THEN the first three name the README and the last three do not
- CHECK: `npx vitest run tests/docs.test.ts -t "names README.md still names the README"`
- REPLAY: none (its test is beside its code: the rule this change makes is the test's own reading of the README, so on the code at red the present test file is already the new code)

## Constraint Checks

### Constraint: History is unchanged
- CHECK: `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"`
- CHECK: `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"`

### Constraint: Documentation only
- CHECK: `npx vitest run tests/walkthrough.test.ts`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "readme documents init"`

## Assumptions

### Assumption: "Archived after this one" counts from the day the intent was drafted
The intent meets a README statement of "a change archived after this one" through the
documentation. guard-hardening, risk-zones, ledger-binding and verdict-evidence were
open when this intent was drafted (2026-12-08), the design sequenced the first three
before this build so that their README text moves once, and all four were archived on
2026-12-08 and 2026-12-09, before this change. Their intents cannot take a delta here without a new approval. The
purpose of the clause is that a statement no delta reaches is met by the README or a
page it links to, so it is read as covering every capability archived on or after the
day this intent was drafted. Their statements stay true in the documentation and the
tests that check them read the pages: "The README says what binds"
(`docs/hooks.md`, `docs/commands/hook.md`), "The README states what the check proves"
and "CI runs the check" (`docs/commands/ledger.md`, `docs/file-formats.md`), "The
README documents the zones" (`docs/workflow.md`), and "The README explains the figures
and their limits" (`docs/commands/ledger.md`).

### Assumption: Zones belong to the workflow page
The design's section map predates the section "Zones: the Autonomy Boundary", which
risk-zones added to the README. It moves to `docs/workflow.md` beside the risk classes,
because a zone raises a change's risk and is the owner's boundary on the workflow; the
section "What the chain proves" moves with the ledger to `docs/file-formats.md`.

### Assumption: Nothing documented is lost is measured once, at build time
A permanent test would need the old README in the repository. The pull request carries
the output of a line-coverage script run against the README on `main`; the permanent
checks are the option and command coverage and the re-pointed tests.

