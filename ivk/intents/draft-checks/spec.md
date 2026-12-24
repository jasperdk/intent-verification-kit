# Spec: draft-checks

## Criteria

### Criterion: Validate names a draft's mechanical faults
Serves: A draft's mechanical faults are named
`ivk validate`, with and without `--json`, SHALL report four draft findings as warnings on the intent file of a draft, each with its code, the line and name of the item, and a hint that is the agent's step: `outcome-not-observable`, `vague-word`, `outcome-after-merge` and `zone-path-not-high`. It SHALL report none for an intent with a recorded approval or for a canonical intent.

#### Scenario: An outcome that names nothing observable
- GIVEN a draft whose outcome holds no term in backticks, no number and no word of the list of what is seen to happen
- WHEN `validate --json` runs
- THEN the outcome gets one warning `outcome-not-observable` with its line and its name
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: an outcome that names nothing observable"`

#### Scenario: An observable outcome
- GIVEN drafts whose outcome holds a term in backticks, a number, or one of "prints", "refused", "shows" and "exits"
- WHEN `validate --json` runs
- THEN none of them gets a draft finding
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: a term in backticks, a number or a seen word is observable"`

#### Scenario: A vague word
- GIVEN a draft whose outcome says "quickly" and whose constraint says "reliable" and "fast"; a draft that names `fast` in backticks; and one that says "breakfast"
- WHEN `validate --json` runs
- THEN the first gets one `vague-word` warning per item, naming the item and its words, and the other two get none
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: a vague word in an outcome or a constraint"`

#### Scenario: A result that shows only after the merge
- GIVEN a draft whose outcome says only that adoption rises; one whose outcome names fewer tickets and, in another sentence, what a command prints; and one whose constraint names adoption
- WHEN `validate --json` runs
- THEN only the first gets `outcome-after-merge`
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: an outcome whose only result shows after the merge"`

#### Scenario: A zone path at and below high risk
- GIVEN a project with the zone `src/guard/**`, and drafts that name a path in it in backticks: at `standard` risk, at `high` risk, and at `standard` in a capability stored at `high`; a draft that names a path no zone matches; and the first draft in a project without zones
- WHEN `validate --json` runs
- THEN only the `standard` draft in the project with the zone gets `zone-path-not-high`, naming the path, the zone and the risk
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: a zone path in a draft below high risk"`

#### Scenario: A delta
- GIVEN a draft delta that adds an unobservable outcome, modifies one with a vague word, and removes one with a vague word in its reason, against a canonical intent with an unobservable outcome the delta leaves alone
- WHEN `validate --json` runs
- THEN the added and the modified outcome each get their finding on the delta file with their line, and nothing else is reported
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: a delta is checked for what it adds or modifies"`

#### Scenario: Only drafts
- GIVEN a draft with two findings and a canonical intent with the same text
- WHEN `validate --json` runs, then a test reviewer approves the intent, then an edit closes the gate again
- THEN the first run reports the findings on the draft only, and the runs after the approval report none
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: an approved intent and a canonical intent get none"`

#### Scenario: What a finding shows
- GIVEN a draft with all four findings
- WHEN `validate` runs with and without `--json`, on the project, on the change's folder and on the one file
- THEN every finding is a warning with its code, a line and a hint that begins "Next (agent):", the plain output prints each as a line with the hint under it and counts it as a warning, and the exit code is `0`
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "draft finding: each finding has its code, its item and the agent's step, also with --json"`

### Criterion: Status and new list the changes in flight
Serves: The changes in flight are listed
`ivk status <change>` SHALL list, in its output and as `in_flight` with `--json`, every other open change in the checkout that touches a capability of the change or names a zone path in a zone the change also names, each with the capabilities and zones they share, and SHALL say so when there is none. `ivk new` SHALL print the same list after the files it wrote when the list is not empty. The list SHALL say that it does not tell whether two changes conflict.

#### Scenario: A shared capability
- GIVEN open changes `c1`, `c2` and `c4` that touch capability `cap` (one only by a spec), `c3` that touches another, and an archived change that touched `cap`
- WHEN `status c1` runs with and without `--json`
- THEN it lists `c2` and `c4` with "capability cap" and neither `c3` nor the archived change, and says the list does not say whether they conflict
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "in flight: a change that touches the same capability is listed"`

#### Scenario: A shared zone
- GIVEN zones `src/guard/**` and `docs/ci.md`, a change that names a path of the first in its intent, others that name one in a design, a task list and a spec, one that names only a path no zone matches, one that names only the second zone, and one that names the path outside backticks
- WHEN `status` runs for the first change, with and without `--json`
- THEN it lists the three that name a path in `src/guard/**` with that zone and none of the others, and a change that shares both a capability and a zone is listed with both
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "in flight: a change that names a path in the same zone is listed"`

#### Scenario: Nothing in flight
- GIVEN two open changes that share no capability and no zone, and then a third whose `change.yaml` cannot be read and whose folders name the first's capability
- WHEN `status` runs for the first
- THEN it prints "In flight: no other open change shares a capability or a zone" and `in_flight` is empty, and with the third it exits `0` and lists it
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "in flight: status says when there are none"`

#### Scenario: New prints the list
- GIVEN an open change that touches canonical capability `cap`
- WHEN `new` opens a change for `cap`, and another for a capability nobody touches
- THEN the first prints the list after its files, the same list `status` gives, and the second prints only its files
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "in flight: new prints the list after writing the change"`

### Criterion: The guides name what to run before review
Serves: The guides say what to run before review
`ivk instructions intent` and `ivk instructions elicit`, with and without `--json`, SHALL hold a rule that tells the agent to run `ivk validate` and `ivk status <change>` before asking for review, to fix each draft finding or answer it in the pull request, never to quiet one by taking information out of the draft, and to name each change in flight in the pull request with how the draft fits beside it.

#### Scenario: The rule in both guides
- GIVEN a project
- WHEN `instructions intent` and `instructions elicit` run, with and without `--json`
- THEN each holds the rule, with both commands and the three duties
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "guides: intent and elicit say what to run before review"`

### Criterion: The documentation states what the check cannot judge
Serves: The documentation says what the check cannot judge
`docs/commands/validate.md` SHALL list the four draft findings with their codes, `docs/commands/status.md` the list of changes in flight, and `README.md` both in brief. Each of the three SHALL say that a draft with no finding is not a reviewed draft, that no fixed rule tells whether a promise can be kept, whether two changes really conflict or whether an outcome can be evaded, and that a check that finds nothing may mean only that the text was worded around its rules.

#### Scenario: The three pages
- GIVEN the repository's documentation
- WHEN the three pages are read
- THEN each code has a row in the page of `validate`, the page of `status` describes the list and `in_flight`, the README names both, and each page holds the sentences about what the check cannot judge
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "docs: the pages list the findings and the in-flight list and say what they cannot judge"`

### Criterion: Findings and the list change no decision
Serves: A warning is never a gate
A draft finding SHALL be a warning in every output, and neither a draft finding nor the in-flight list SHALL change an exit code of `validate`, `approve`, `gate`, `verify`, `loop`, `archive`, `guard` or the hook, or the next step `status` names. `validate` SHALL have no option that reports a draft finding as an error.

#### Scenario: A faulty draft beside a clean one
- GIVEN two projects that differ only in the outcome's text: one draft has all four findings and a change in flight, the other has neither
- WHEN `validate`, `status`, `gate`, `verify`, `verify --red`, `loop`, `archive`, `archive --queue` and the hook run in both, before and after a test reviewer approves each intent, and the guard reads a branch that adds each draft
- THEN every exit code and the next step of `status` are the same in both, the approval is recorded in both, and the guard passes both
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "never a gate: a draft with every finding is decided like one with none"`

#### Scenario: No option turns a finding into an error
- GIVEN the same two drafts
- WHEN `validate` runs with `--risk low`, `standard` and `high`, with and without `--json`
- THEN every draft finding is a warning, the exit code is that of the clean draft at the same risk, and `validate --help` lists only `--risk` and `--json`
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "never a gate: no option makes a finding an error"`

### Criterion: The rules are fixed text read from the checkout
Serves: Fixed rules from the checkout
The draft findings and the in-flight list SHALL be found by fixed rules and word lists in the tool, from files of the checkout alone; the vague-word and after-the-merge lists SHALL be the guided dialogue's. `validate` and `status` SHALL write nothing, and the runtime dependencies SHALL stay `commander` and `yaml`.

#### Scenario: Every word of the dialogue's lists
- GIVEN a draft with one constraint per word of the dialogue's vague-word list and one outcome per word of its after-the-merge list
- WHEN `validate --json` runs
- THEN each constraint gets `vague-word` naming its word and each outcome gets `outcome-after-merge`
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "fixed rules: every word of the dialogue's lists is found"`

#### Scenario: Nothing is written
- GIVEN a project with a faulty draft and a change in flight
- WHEN `validate` and `status` run, with and without `--json`
- THEN every file of the project is as it was
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "fixed rules: validate and status write nothing"`

#### Scenario: No model, no network, no new dependency
- GIVEN the package and the two source files that hold the rules and the list
- WHEN their imports are read
- THEN the package's runtime dependencies are `commander` and `yaml`, the files import only files of the tool and Node's file modules, the word lists come from the dialogue's module, and no copy of them is in the rules
- CHECK: `npx vitest run tests/draft-checks.test.ts -t "fixed rules: no model, no network, no new dependency"`

## Assumptions

### Assumption: What an outcome's text is
The observable rule and the vague-word rule read an item's name and its text under the heading, without HTML comments; the after-the-merge rule reads the text alone, sentence by sentence, as the guided dialogue reads an answer. An item that is still empty or a placeholder gets only `empty-item`, which already says so.

### Assumption: Terms in backticks are names
A word of the vague-word list inside backticks is not reported: there it is a name the draft quotes (an option, a value), and a term in backticks is what the intent calls observable. The dialogue's own matching decides what a word is, so "breakfast" does not hold "fast".

### Assumption: One finding per item
`vague-word` is reported once per outcome or constraint and names every vague word of it, so a long draft does not bury its other findings. `zone-path-not-high` is reported once per path and file, at the first line that names it.

### Assumption: A delta's items
Of a delta only the outcomes and constraints it adds or modifies are checked, as `intent-too-long` counts only what a delta adds or alters. The reason of a removal and the canonical items the delta leaves alone are not the draft's text.

### Assumption: The risk a zone path is judged at
The risk is the change's effective risk, which `status` prints, or the class `validate --risk` names, since that option overrides every risk `validate` uses. A path counts when the whole term in backticks, without a leading `./`, is a path that a `force_high` pattern matches; the file need not exist.

### Assumption: New is silent when nothing is in flight
The intent has `status` say when there are none and `new` print the list. `new` prints it only when it is not empty, so that its output stays the files it wrote; `status <change>` gives the answer either way.

### Assumption: A change that cannot be read is still in flight
An open change whose `change.yaml` does not read, or that is of the earlier workflow, is listed by the capabilities its `intents/` and `specs/` folders name and the paths its files hold: leaving it out would hide work in flight, and `status` of another change does not fail over it.

### Assumption: The rule is in the delta guide too
`ivk instructions delta` gets the same rule as `intent` and `elicit`: a delta is a draft too, and it is the guide a drafter of an existing capability reads. The intent names the other two; this adds to them and takes nothing away.

### Assumption: Where the unserved rule is lifted
In the intent-only state `validate` drops only `outcome-not-served` and `constraint-not-covered` for the items the change's intent adds or modifies, the items `verify` asks the change's own spec to cover. An item the change leaves alone is reported as today.
