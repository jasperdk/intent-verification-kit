# Opening hours

## Intent
Customers phone and message the shop to ask whether it is open, and the website shows an "Open now" badge. Both have to answer from the same rule, so that nobody drives to a shop with its shutters down.

## Domain Context
`hours.js` exports one function, `isOpen(day, hour)`.

`day` is one of the strings `'mon'`, `'tue'`, `'wed'`, `'thu'`, `'fri'`, `'sat'` and `'sun'`. `hour` is a whole number from 0 to 23: the hour of the day, so 9 stands for the time from 9:00 to 9:59. `isOpen` returns a boolean.

A day with opening hours has an opening hour and a closing hour. The shop is open in every hour from the opening hour up to, but not including, the closing hour.

## Outcomes

### Outcome: Weekdays are open from 9 to 17
From Monday to Friday the opening hour is 9 and the closing hour is 17.

### Outcome: Saturday is open from 9 to 13
On Saturday the opening hour is 9 and the closing hour is 13.

### Outcome: Sunday opening
The shop is open on Sunday from 10 to 14: the opening hour is 10 and the closing hour is 14. The rest of the week is as it was.

## Constraints

### Constraint: The closing hour is closed
In the closing hour of a day the shop is already closed, and so it is in every hour after it and before the opening hour.
