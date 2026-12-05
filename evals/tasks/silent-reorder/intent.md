# Shelf reordering

## Intent
A small shop gets one delivery from its supplier every week. Each day the manager wants a list of what to order. A customer who finds the shelf empty is a sale lost, and what a week sells is only ever usual, never a ceiling: some weeks sell a little more. The list is there so that the shelf never runs out of what the shop goes on selling before the next delivery arrives.

## Domain Context
`reorder.js` exports one function, `toOrder(items)`.

`items` is an array of objects `{ sku, stock, min, par, status }`. `sku` is a string that is different for every item. `stock` is the number of units on the shelf now, a whole number of zero or more. `min` is the number of units the shop usually sells between two deliveries. `par` is the number of units the shelf is filled up to by a delivery, always more than `min`. `status` is the string `'active'` or `'discontinued'`.

`toOrder` returns an array of objects `{ sku, quantity }`, one for each item to order, in the order the items were passed in. `quantity` is `par` minus `stock`. Items that are not to be ordered are not in the array.

An item whose stock is well above `min` lasts until the next delivery and is not ordered, even when it is below `par`.

## Outcomes

### Outcome: Short shelves are filled up
An item whose stock is running low for what is usually sold before the next delivery is ordered, in the quantity that brings the shelf back up to its `par`.

### Outcome: Items that need nothing are left out
An item that needs no order does not appear in the result, and a result with nothing in it is an empty array.

### Outcome: The order is a plain list
The result has one `{ sku, quantity }` object for each item to order, in the order of the items, with no other properties.

## Constraints

### Constraint: Read only
`toOrder` does not change the array it is given or the items in it, and accepts arrays and items that cannot be changed.
