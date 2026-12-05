# Spec: order-totals

## Criteria

### Criterion: The tax is paid on the discounted amount
Serves: The discount comes off before the tax
`total` SHALL work out the tax on the amount left after the discount.

#### Scenario: A discount and a tax
- GIVEN an order of one line of 10000 cents, a discount of 10 percent and a tax of 20 percent
- WHEN the total is worked out
- THEN it is 10800
- CHECK: `node --test --test-name-pattern="discount comes off" invoice.test.js`

### Criterion: The total is in whole cents
Serves: The total is a whole number of cents
`total` SHALL return the amount of the whole order as an integer number of cents.

#### Scenario: Lines are added up
- GIVEN an order of two lines without discount or tax
- WHEN the total is worked out
- THEN it is the sum of the lines
- CHECK: `node --test --test-name-pattern="lines are added up" invoice.test.js`

## Constraint Checks

### Constraint: Rounded once, at the end
- CHECK: `node --test --test-name-pattern="several lines" invoice.test.js`
