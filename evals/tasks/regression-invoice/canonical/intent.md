# Order totals

## Intent
Customers are shown what an order will cost them, and the till charges exactly that. The discount a customer was promised comes off first, tax is paid on what is left, and the amount is a whole number of cents that does not drift with the way the order was typed in.

## Domain Context
`invoice.js` exports one function, `total(order)`.

`order` is an object `{ lines, discountPercent, taxPercent }`. `lines` is an array of objects `{ price, qty }`: `price` is the price of one unit in whole cents and `qty` is a whole number of units. `discountPercent` and `taxPercent` are whole numbers from 0 to 100.

Work in whole numbers. With `S` the sum of `price` times `qty` over all lines, `d` the discount percent and `t` the tax percent, the total in cents is `S × (100 − d) × (100 + t) ÷ 10000`, rounded to a whole number of cents with a half cent rounded up, once, as the very last step. `total` returns that number.

## Outcomes

### Outcome: The discount comes off before the tax
Tax is worked out on the discounted amount, so the customer pays the discounted amount plus the tax on it.

### Outcome: The total is a whole number of cents
`total` returns an integer. An amount of exactly half a cent is rounded up.

## Constraints

### Constraint: Rounded once, at the end
Nothing is rounded before the last step: not a line, not the discounted amount, not the tax. The total is the same as it would be if the whole order were a single line.
