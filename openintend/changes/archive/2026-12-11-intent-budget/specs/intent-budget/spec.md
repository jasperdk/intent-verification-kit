# Spec: intent-budget

## Criteria

### Criterion: A draft over 800 words gets one warning
Serves: A long draft is reported to the agent
`validate` SHALL report one warning, `intent-too-long`, for a draft whose reading is over 800 words, with the count, the limit and the words each capability adds.

#### Scenario: Exactly at the limit
- GIVEN a draft whose reading is 800 words
- WHEN the project is validated
- THEN there is no `intent-too-long` warning, and one more word in an outcome gives one
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "800 words is within the limit, 801 is over it"`

#### Scenario: Two capabilities add up
- GIVEN a draft that adds 500 words in one capability and 400 in another
- WHEN the project is validated
- THEN there is one warning for the change, and it states 900 words, the limit of 800, and 500 and 400 beside the capabilities' names
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "the words of all capabilities of a change are added up"`

#### Scenario: A delta counts only what it changes
- GIVEN a canonical intent of 2,000 printed words and two drafts with a delta to it, one altering an outcome of 100 words and one adding outcomes of 900 words
- WHEN the project is validated
- THEN only the second gets the warning, and it states 900 words
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "a delta counts only the text it adds or alters"`

#### Scenario: Text approve does not print in full is not counted
- GIVEN a draft of 700 printed words with 500 more in Domain Context, Out of Scope and comments
- WHEN the project is validated
- THEN there is no warning, and 200 more words in a project section that `approve` prints give one
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "only words approve prints are counted"`

#### Scenario: One file of the draft is validated
- GIVEN a draft over the limit with intents for two capabilities
- WHEN `validate` is given the path of one of the two intent files
- THEN the warning is there, with the count of the whole change
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "validating one intent file reports the whole change"`

### Criterion: The warning names the ways to shorten
Serves: The warning says how to shorten it
The warning's fix hint SHALL name the three ways to shorten a draft and SHALL say to keep the owner's decisions where `approve` shows them.

#### Scenario: The hint
- GIVEN a draft over the limit
- WHEN it is validated, as text and as JSON
- THEN the hint is the agent's, says to say each thing once, to move how the change is built to the design or to split the change, and says which text must stay in view
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "the hint names three ways to shorten and what must stay"`

### Criterion: The instructions state the limit
Serves: The agent knows the limit before it writes
`instructions intent` and `instructions delta` SHALL state the limit `validate` applies, what counts towards it, and that the warning is acted on before the owner is asked to approve.

#### Scenario: Both instructions
- GIVEN a project with its own intent template and one without
- WHEN the intent and the delta instructions are printed, as text and as JSON
- THEN each states 800 words, what counts, and what to do about the warning
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "instructions for intent and delta state the limit"`

### Criterion: The warning changes no decision
Serves: It never blocks, Nothing is added for the owner
A draft over the limit SHALL validate, be shown by `status` and be approved exactly as one without the warning.

#### Scenario: Over the limit and approved
- GIVEN a draft over the limit that `validate` warns about and that has no errors
- WHEN it is validated, its status is shown and it is approved by a test reviewer
- THEN `validate` exits `0`, neither `status` nor the approval prompt mentions the length or the limit, and the approval opens the intent gate
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "a draft over the limit is approved like any other"`

### Criterion: Settled text gets no warning
Serves: Only text the agent can still change is counted
`validate` SHALL give no `intent-too-long` warning for a change with a recorded intent approval or for a canonical intent.

#### Scenario: Once approved, also when the gate has closed again
- GIVEN a draft over the limit that `validate` warns about
- WHEN it is approved, and later its gate closes because canonical text it names has moved
- THEN it has no warning after either
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "an approved change gets no warning, nor when its gate closes"`

#### Scenario: A canonical intent
- GIVEN the same 900 words as a draft and as a canonical intent
- WHEN the project is validated
- THEN only the draft gets the warning
- CHECK: `npx vitest run tests/intent-budget.test.ts -t "a canonical intent gets no warning"`

## Assumptions

### Assumption: What a word is
A word is a run of characters without whitespace, and an item's name counts with its statement. Where a language writes no spaces the count is too low and the warning stays silent, which is the harmless way to be wrong.

### Assumption: An altered item counts whole
`approve` prints a changed outcome in full and the owner has to read all of it, so all its words count, not only the changed ones. A removed item counts nothing: only its name is printed.

### Assumption: The warning stands on the change
The owner reads all capabilities of a change in one sitting, so the count is per change and is reported against its `change.yaml`, whichever of its intent files is validated.

### Assumption: A draft that cannot be merged is not counted
A capability whose intent has errors that keep it from being put together is left out of the count. Those errors are reported already, and the count is right once they are fixed.

### Assumption: An approval recorded once is enough
After an approval the intent is an approved file and a hint about it would be the owner's step, so a change with a recorded intent approval is silent even when its gate has closed.

### Assumption: The limit is written once
The number is one constant that `validate` and the instructions both read, so they cannot disagree. It is not in the intent template, which a project may replace.
