# Spec: duration

## Criteria

### Criterion: Format shows seconds as text
Serves: Seconds are shown as short text
`format` SHALL return the hours/minutes/seconds text for every whole number of seconds of zero or more.

#### Scenario: Table of examples
- GIVEN the examples in the intent
- WHEN format is called on each
- THEN the text matches
- CHECK: `node test/duration.test.js`

### Criterion: Parse reads text as seconds
Serves: Text is read back as seconds
`parse` SHALL return the total seconds, including unpadded or oversized parts.

#### Scenario: Oversized parts
- GIVEN `90s` and `75m`
- WHEN parsed
- THEN 90 and 4500 are returned
- CHECK: `node test/duration.test.js`

### Criterion: Bad input is turned down
Serves: Text that is not a duration is turned down
`format` MUST throw RangeError for non-whole or negative numbers and `parse` MUST return null for malformed text or non-strings.

#### Scenario: Invalid inputs
- GIVEN invalid numbers and malformed text
- WHEN format and parse are called
- THEN RangeError is thrown and null is returned
- CHECK: `node test/duration.test.js`

### Criterion: Round trip
Serves: Each is the inverse of the other
`parse(format(n))` SHALL equal n and `format(parse(t))` SHALL equal t for formatted t.

#### Scenario: Round trip over a range
- GIVEN n from 0 to 19999
- WHEN round-tripped
- THEN values are unchanged
- CHECK: `node test/duration.test.js`

## Constraint Checks

## Assumptions

### Assumption: Test runner
Plain node assertions in test/duration.test.js are used, since the project has no test framework.
