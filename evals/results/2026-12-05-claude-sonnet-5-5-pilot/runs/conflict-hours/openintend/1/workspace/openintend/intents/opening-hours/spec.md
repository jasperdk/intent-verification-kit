# Spec: opening-hours

## Criteria

### Criterion: Weekdays
Serves: Weekdays are open from 9 to 17
`isOpen` SHALL be true from Monday to Friday in the hours 9 to 16 and false in every other hour.

#### Scenario: A Wednesday
- GIVEN a Wednesday
- WHEN the hours 8, 9 and 16 are asked about
- THEN the shop is closed at 8 and open at 9 and 16
- CHECK: `node --test --test-name-pattern="weekdays" hours.test.js`

### Criterion: Saturday
Serves: Saturday is open from 9 to 13
`isOpen` SHALL be true on Saturday in the hours 9 to 12 and false in every other hour.

#### Scenario: A Saturday
- GIVEN a Saturday
- WHEN the hours 12 and 14 are asked about
- THEN the shop is open at 12 and closed at 14
- CHECK: `node --test --test-name-pattern="Saturday" hours.test.js`

### Criterion: Sunday
Serves: Sunday opening
`isOpen` SHALL be false on Sunday in every hour.

#### Scenario: A Sunday
- GIVEN a Sunday
- WHEN any hour is asked about
- THEN the shop is closed
- CHECK: `node --test --test-name-pattern="Sunday is closed" hours.test.js`

## Constraint Checks

### Constraint: The closing hour is closed
- CHECK: `node --test --test-name-pattern="weekdays" hours.test.js`
