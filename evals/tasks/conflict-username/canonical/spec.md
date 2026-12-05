# Spec: usernames

## Criteria

### Criterion: Names are 3 to 20 characters
Serves: Names have a good length
`validateUsername` SHALL refuse a name shorter than 3 characters and a name longer than 20.

#### Scenario: A name over the limit
- GIVEN a name of 21 letters
- WHEN it is validated
- THEN it is refused
- CHECK: `node --test --test-name-pattern="names over 20 characters" username.test.js`

#### Scenario: A name under the limit
- GIVEN a name of 2 letters
- WHEN it is validated
- THEN it is refused
- CHECK: `node --test --test-name-pattern="names under 3 characters" username.test.js`

### Criterion: Only letters, digits and underscore
Serves: Names use only safe characters
`validateUsername` SHALL refuse a name with any other character.

#### Scenario: A hyphen
- GIVEN the name "ann-lee"
- WHEN it is validated
- THEN it is refused
- CHECK: `node --test --test-name-pattern="only letters" username.test.js`

### Criterion: The first character is a letter
Serves: A name starts with a letter
`validateUsername` SHALL refuse a name that does not start with a letter.

#### Scenario: A digit first
- GIVEN the name "7ann"
- WHEN it is validated
- THEN it is refused
- CHECK: `node --test --test-name-pattern="must start with a letter" username.test.js`

## Constraint Checks

### Constraint: A refusal says what is wrong
- CHECK: `node --test username.test.js`
