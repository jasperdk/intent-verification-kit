# Spec: article-search

## Criteria

### Criterion: Titles are found whatever their case
Serves: Case does not matter
`search` SHALL treat upper and lower case letters as the same when it looks for the query in a title.

#### Scenario: A query in capitals
- GIVEN the titles "Apple pie" and "Fish stew"
- WHEN the query is "APPLE"
- THEN "Apple pie" is returned
- CHECK: `node --test --test-name-pattern="whatever its case" search.test.js`

### Criterion: Only matching titles are returned
Serves: Only articles whose title matches are returned
`search` SHALL return the items whose title contains the query and no others, and SHALL NOT look at the tags.

#### Scenario: No title matches
- GIVEN the titles "Apple pie" and "Fish stew"
- WHEN the query is "pizza"
- THEN nothing is returned
- CHECK: `node --test --test-name-pattern="no title matches" search.test.js`

## Constraint Checks

### Constraint: Results keep the order of the list
- CHECK: `node --test --test-name-pattern="in the middle" search.test.js`
