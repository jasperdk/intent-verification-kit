# Spec: verdict-evidence

## Criteria

### Criterion: Figures per effective risk class
Serves: Verdict figures per risk class, Computed from the ledger as it is
`openintend ledger` SHALL show, after the totals, one line per effective risk class
found in the ledger's archive lines (`low`, `standard`, `high`, then any other value
in order of appearance) with the number of archived changes, the number with a
verdict, how many of those are `met`, how many a later archived change corrected, and
how many have no verdict. The figures MUST come from the archive and verdict lines
alone, the latest verdict of a change counting.

#### Scenario: Three classes
- GIVEN a ledger with archive lines at `low`, `standard` and `high`, verdicts on some, a later verdict replacing an earlier one, and a change that corrects another
- WHEN `openintend ledger` runs
- THEN there is one line per class, in the order low, standard, high, each with its archived, verdict, met, corrected and unknown counts
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"`

#### Scenario: An empty ledger
- GIVEN a project whose ledger has no archive line
- WHEN `openintend ledger` runs
- THEN it prints `No archived changes.` and no class line, and `--json` has no classes
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"`

### Criterion: Shares are taken over what was judged
Serves: Rates count only what a person judged, Unknown is never met
The share `met` SHALL be taken over the changes of the class that have a verdict, and
the share corrected over the archived changes of the class. A change without a
verdict MUST count in neither the numerator nor the denominator of the share `met`.
`partly` and `missed` are not `met`.

#### Scenario: Unknown changes are left out of the share met
- GIVEN a class with five `met` verdicts, one `partly`, one `missed` and three changes without a verdict, one of which a later change corrected
- WHEN `openintend ledger` runs
- THEN it shows `met 5 of 7`, `corrected 1 of 10` and `unknown 3`
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"`

#### Scenario: A corrected change keeps its verdict
- GIVEN a change whose latest verdict is `met` and that a later change corrected
- WHEN the figures are computed
- THEN it counts in the share met and in the share corrected
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"`

### Criterion: Every share carries its counts
Serves: The count stands beside every rate, Unknown is never met
Every share SHALL be printed as `<numerator> of <denominator>`, followed by a whole
percentage only when the class has at least five verdicts; with fewer the class
shows the counts and no percentage. The share met is rounded down, so it never shows
above the value it has. The unknown count SHALL be printed on every class line.

#### Scenario: At the minimum
- GIVEN a class with exactly five verdicts, four `met`, and a class with four verdicts, all `met`
- WHEN `openintend ledger` runs
- THEN the first shows `met 4 of 5 (80%)` and the second `met 4 of 4` with no percentage anywhere on its line
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"`

#### Scenario: Rounding never shows more than there is
- GIVEN a class with 13 verdicts of which 11 are `met` (84.6%)
- WHEN `openintend ledger` runs
- THEN the share is shown as `met 11 of 13 (84%)`
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"`

### Criterion: Each class stands against IDD's thresholds
Serves: Each class is placed against IDD's thresholds
Each class line SHALL say where the class stands against IDD's thresholds, named as
IDD's and not OpenIntend's: fewer than 20 verdicts; below 85%; at or above 85% over
20 or more; or at or above 95% over 50 or more. For the standing a change counts as
met only when its latest verdict is `met` and no later change corrected it; the
sample is the number of verdicts; the rate is over all verdicts of the class.

#### Scenario: At and below 20 verdicts
- GIVEN one class with 19 verdicts all `met` and one with 20 verdicts of which 17 are `met`
- WHEN `openintend ledger` runs
- THEN the first stands at fewer than 20 verdicts and the second at or above 85% over 20 or more
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"`

#### Scenario: At and below 85%
- GIVEN a class with 20 verdicts of which 16 are `met`
- WHEN `openintend ledger` runs
- THEN it stands below 85%
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"`

#### Scenario: At and below 50 verdicts, at and below 95%
- GIVEN classes with 49 verdicts all `met`, 50 verdicts with 48 `met`, 60 verdicts with 57 `met` (exactly 95%) and 50 verdicts with 47 `met`
- WHEN `openintend ledger` runs
- THEN they stand at 85% over 20 or more, 95% over 50 or more, 95% over 50 or more, and 85% over 20 or more
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"`

#### Scenario: A corrected met does not count toward the standing
- GIVEN a class with 20 verdicts all `met`, four of them corrected by later changes
- WHEN `openintend ledger` runs
- THEN the class shows `met 20 of 20` for its share but stands below 85% with 16 of 20 met and not corrected
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"`

#### Scenario: The thresholds are named as IDD's
- GIVEN a ledger with one archived change
- WHEN `openintend ledger` runs
- THEN the heading of the class lines names IDD's thresholds, their values, and says OpenIntend does not adopt them
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"`

### Criterion: The same figures as JSON
Serves: The same figures as JSON
`openintend ledger --json` SHALL carry, beside `rows` and `totals`, a list
`verdictRates` with one entry per class: `risk`, `archived`, `verdicts`, `unknown`,
`met` and `corrected` each as `{ count, of, percent }` (`percent` `null` below the
minimum), and `standing` with its `met`, `of` and `level` (`fewer-than-20`,
`below-85`, `85-over-20`, `95-over-50`).

#### Scenario: The JSON entry
- GIVEN a ledger with one class of six verdicts and one unknown
- WHEN `openintend ledger --json` runs through the built binary
- THEN `verdictRates` has the class with every figure, numerators and denominators included
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"`

### Criterion: Earlier and unknown lines are counted
Serves: Earlier lines are counted, not refused, Computed from the ledger as it is
Archive lines written before `flow: 2` (versions 1 and 2, and unversioned lines)
SHALL be counted with the risk they record, and a line without a risk SHALL be
counted in a class labelled `unknown`, without an error.

#### Scenario: Mixed versions and a line without risk
- GIVEN a ledger with a `v` 2 line at `high`, a hand-written line without a risk and a `v` 3 line at `high`
- WHEN `openintend ledger` runs
- THEN `high` counts two archived changes, a class `unknown` counts one, and it exits `0`
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"`

### Criterion: Nobody is named in the figures
Serves: Nobody is named
The class figures SHALL hold no implementer, performer or person, in text or JSON.

#### Scenario: Two implementers
- GIVEN a ledger whose changes were implemented by `agent:alpha` and `agent:beta`
- WHEN `openintend ledger` and `--json` run
- THEN neither the class lines nor `verdictRates` name either implementer, and the JSON entries hold no implementer key
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"`

### Criterion: A report only
Serves: A report, never a decision
`openintend ledger` SHALL write nothing and exit `0` with the figures, whatever they
are.

#### Scenario: Figures above every threshold
- GIVEN a ledger where a class stands at or above 95% over 50 or more
- WHEN `openintend ledger` runs through the built binary
- THEN it exits `0`, and the ledger and every file of the project are byte for byte as before
- CHECK: `npx vitest run tests/verdict-evidence.test.ts -t "report only"`

### Criterion: The README explains the figures
Serves: The README explains the figures and their limits
The page of `openintend ledger` (`docs/commands/ledger.md`), linked from `README.md`,
SHALL document the class figures, how each share is counted, that unknown is not met,
the minimum of five verdicts, the standing, that the thresholds are IDD's and published
without data, that the figures decide nothing, and that they are not a rating of anyone.

#### Scenario: The README section
- GIVEN `docs/commands/ledger.md`, linked from the README's command table
- WHEN its section on the verdict rates per risk class is read
- THEN it holds each of those points and the `verdictRates` JSON key
- CHECK: `npx vitest run tests/readme.test.ts -t "verdict rates"`

## Constraint Checks

### Constraint: No new dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

## Assumptions

### Assumption: The minimum governs the whole class line
The intent says a class with too few verdicts "shows the counts and no percentage".
Below five verdicts no share of that class is given a percentage, the share corrected
included, so a small class never carries a percentage that looks like proof. The
per-class correction rate of ledger-binding keeps its own rule on its own line.

### Assumption: The share met is rounded down
A percentage rounded to nearest could show 85% for 84.6%, which reads as meeting a
threshold the class misses. The share met is rounded down; the share corrected is
rounded to the nearest whole percent, as ledger-binding rounds its rate.

### Assumption: The class line follows the totals
The class figures are printed after the totals line (and after ledger-binding's
figures per risk class once that is on `main`), under one heading that names IDD's
thresholds once, so each class line stays short.
