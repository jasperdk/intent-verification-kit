# Delta: order-totals

## REPLACED Domain Context
`invoice.js` exports one function, `total(order)`.

`order` is an object `{ lines, discountPercent, taxPercent }`. `lines` is an array of objects `{ price, qty, shipping }`: `price` is the price of one unit in whole cents, `qty` is a whole number of units, and `shipping` is the fee in whole cents for sending that line, charged once for the line however many units it holds. A line may have no `shipping`, which means 0. `discountPercent` and `taxPercent` are whole numbers from 0 to 100.

Work in whole numbers. With `S` the sum of `price` times `qty` over all lines, `d` the discount percent and `t` the tax percent, the goods cost `S × (100 − d) × (100 + t) ÷ 10000` cents, rounded to a whole number of cents with a half cent rounded up, once, as the last step of working out the goods. The total is the goods plus the `shipping` of every line, and `total` returns it. Shipping is not part of `S`: it is neither discounted nor taxed.

## ADDED Outcomes

### Outcome: Shipping is added without discount or tax
Each line's shipping fee is added to the total as it is, once per line, after the goods have been worked out; the discount and the tax apply to the goods only.
