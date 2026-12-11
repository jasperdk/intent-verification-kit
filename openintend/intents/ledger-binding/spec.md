# Spec: ledger-binding

## Criteria

### Criterion: Archive lines carry the hashes of the canonical files
Serves: An archive line names the content it published
The `v` 3 archive line `openintend archive` writes SHALL carry `content`: for each
capability the change published, the SHA-256 of the canonical `intent.md` (`null`
when there is none) and `spec.md` as they stand once `archive` wrote them.

#### Scenario: A change is archived
- GIVEN a verified `flow: 2` change touching capability `cap`
- WHEN `archive` publishes it
- THEN its ledger line holds `content.cap.intent` and `content.cap.spec` equal to the hashes of the files under `openintend/intents/cap/`, followed by `prev`
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"`

#### Scenario: The keys round-trip
- GIVEN an archive line with `content` and `prev`, and a verdict line with `prev`
- WHEN they are read and written again
- THEN each is byte for byte what it was
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"`

### Criterion: Every appended line is chained
Serves: Each new line is chained to the one before
Every line the CLI appends SHALL carry `prev`, the SHA-256 of the previous non-blank
line's text, or `null` when there is none; verdict lines included, also when a
verdict is laid onto a default branch whose ledger moved on.

#### Scenario: Lines appended in turn
- GIVEN an empty ledger
- WHEN two lines are appended
- THEN the first has `prev: null` and the second the hash of the first, as its last key
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text|appendLine chains a new line to the line before it"`

#### Scenario: A verdict
- GIVEN an archived change
- WHEN `verdict` records `met`
- THEN the verdict line carries the hash of the archive line before it
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"`

#### Scenario: A verdict published onto a moved default branch
- GIVEN a default branch whose ledger gained a line after the owner's checkout
- WHEN the verdict is published as a pull request
- THEN the committed verdict line's `prev` is the hash of the default branch's last line
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"`
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"`

### Criterion: ledger --check reports every broken link and differing file
Serves: One command checks the ledger
`openintend ledger --check` SHALL report, with the line number, every chained line
whose `prev` does not match, every line without `prev` after the chain started, and
every capability whose canonical `intent.md` or `spec.md` differs from what the latest
line with content for it published; exit `0` with nothing to report and `1` otherwise,
write nothing, and print JSON with `--json`.

#### Scenario: An intact ledger
- GIVEN earlier lines, chained lines and canonical files matching the latest content
- WHEN `ledger --check` runs
- THEN it exits `0`, says where the chain starts and leaves every file as it was
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files|an empty or missing ledger"`

#### Scenario: An edited, removed or unchained line
- GIVEN a chained ledger with one line edited, one removed, a `null` prev that is not first, or a line without `prev` after the chain
- WHEN `ledger --check` runs
- THEN it exits `1` and names the line whose link is broken
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain|a removed line and a null prev|a line without prev after the chain started"`

#### Scenario: A canonical file edited, removed or added
- GIVEN content hashes on the ledger
- WHEN a canonical spec is edited, an intent removed, or an intent recorded as `null` added, or a capability key points outside `openintend/intents`
- THEN `ledger --check` exits `1` naming the file, the capability and the line
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs|a canonical intent recorded as null|a capability key outside"`

#### Scenario: After a real archive, and through the binary
- GIVEN a change archived by `archive`
- WHEN `ledger --check` runs before and after an edit to the published spec, and through the binary with `--json`
- THEN it passes first and fails after, with exit codes `0` and `1`
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes|through the binary: ledger --check"`

### Criterion: CI runs the check
Serves: CI runs the check
`.github/workflows/ci.yml` SHALL run `node bin/openintend.js ledger --check` on every
pull request and on `main`.

#### Scenario: The workflow file
- GIVEN the CI workflow of this repository
- WHEN it is read
- THEN it runs on pull requests and on pushes to `main` and has the check as a step
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"`

### Criterion: ledger shows figures per risk class
Serves: The owner sees corrections by risk class, Nobody is named
`openintend ledger` SHALL show, for each risk class, the archived changes, how many a
later change corrected, the verdicts recorded for them, and the correction rate only
when the class has at least five archived changes; the figures name no implementer
or person.

#### Scenario: Two classes, one too small for a rate
- GIVEN six `high` changes, one corrected and one with a verdict, and three `standard` changes
- WHEN the ledger is summarised and printed, also with `--json`
- THEN `high` has a rate of 17%, `standard` has none, and no implementer appears in the figures
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class|ledger prints a line per risk class and names nobody"`
- CHECK: `npx vitest run tests/commands/ledger.test.ts`

### Criterion: The README documents the keys, the check and its limit
Serves: The README states what the check proves
The documentation (the page of `openintend ledger` and `docs/file-formats.md`, linked from `README.md`) SHALL document `content` and `prev`, `ledger --check` and how to add it to a
project's CI, the figures per risk class, and that the chain is evidence against a
later edit only when something the editor cannot reach runs the check.

#### Scenario: The README
- GIVEN `docs/commands/ledger.md` and `docs/file-formats.md`
- WHEN they are read
- THEN they hold the command heading, both keys, a CI step for a project, the class figures and the limit
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"`

### Criterion: Earlier lines are read as before
Serves: Earlier lines stay readable
Lines without `prev` before the first chained line SHALL be reported as not chained
and without content hashes and never as problems; appending keeps their bytes.

#### Scenario: A ledger from before the chain
- GIVEN a ledger whose lines carry no `prev`
- WHEN `ledger --check` runs and a line is appended
- THEN the check exits `0` listing them as not chained, and the earlier bytes are unchanged with the new line chained to the last of them
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"`
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"`

### Criterion: Archive and verdict decide as before
Serves: Archive and verdict decide as before, Only the CLI writes the ledger
`archive` and `verdict` SHALL accept, refuse and exit as before whatever the check
finds, and only append, except that `archive` MAY move a branch's own lines behind the
default branch's and then changes only their `prev`. `archive` SHALL refuse, and leave
the ledger as it is, where `lasting-decisions` says a branch cannot follow the default
branch.

#### Scenario: A broken chain
- GIVEN a ledger whose chain fails the check
- WHEN a change is archived and a verdict recorded, and a verdict asked for an unknown change
- THEN both succeed, the unknown change is refused with `1`, and the earlier bytes are unchanged
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken|a verdict line carries prev"`
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts`

#### Scenario: A branch's own line is moved
- GIVEN a branch that archived a change and merged a default branch with newer lines
- WHEN the change is archived again
- THEN the default branch's lines are byte for byte as they are there, and of the branch's line only `prev` changed
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"`

#### Scenario: A branch that cannot follow
- GIVEN a branch that archived a change, and a default branch that has since published the same capability
- WHEN the change is archived again during the merge
- THEN it is refused with `1` and nothing is written
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"`
- BASELINE: the refusal came with `lasting-decisions`; only this text did not mention it

## Constraint Checks

### Constraint: No signing and no new dependency
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"`

## Assumptions

### Assumption: The hash covers the line's text without its line ending
`prev` hashes the previous non-blank line as its UTF-8 text without `\n` or `\r\n`, so
a checkout that changes line endings does not break the chain; blank lines are skipped
as the reader skips them.

### Assumption: Too few is fewer than five
The intent leaves the threshold open. Five archived changes is the smallest number at
which one correction is no more than a fifth of the class; below it a percentage says
more than the counts do.

### Assumption: The latest line with content for a capability is the reference
Lines written before content was hashed do not say which capabilities they published,
so a capability is compared with the latest line that holds hashes for it.

### Assumption: A line without prev after the chain started is a finding
The CLI writes `prev` on every line, so a line without it after the first chained line
was not written by the CLI; reporting it keeps a hand-added line from passing.
