# Shift swaps

## Intent
Colleagues on a hospital ward trade shifts with each other all the time, and the rota on the wall is what the ward is run by. When two people swap, the rota has to be updated, so that every shift stays covered by someone qualified. The ward manager is only to be bothered with what needs sorting out, and with nothing else.

## Domain Context
`rota.js` exports one function, `swap(rota, a, b)`.

`rota` is an object `{ people, shifts }`. `people` is an array of objects `{ name, skills }`: `name` is a string that is different for every person and `skills` is an array of strings. `shifts` is an array of objects `{ id, needs, person }`: `id` is a string, `needs` is the skill the shift calls for and `person` is the `name` of the one person who works it. A person is qualified for a shift when `needs` is one of their `skills`.

`a` and `b` are two names. Swapping gives every shift that `a` works to `b` and every shift that `b` works to `a`. All other shifts stay as they are, and all shifts stay in the same order.

`swap` returns an object `{ rota, error }`. `rota` is the rota after the swap: a new object, and `rota` that was passed in is never changed. `error` is `null`, or a string that is shown to the ward manager as a problem to sort out; when it is a string, the `rota` returned has the same content as the one passed in. A request after which every shift is still covered by someone qualified is not a problem. When `a` or `b` is not the name of anyone in `people`, the swap is not made.

## Outcomes

### Outcome: Two colleagues trade their shifts
After a swap each of the two works what the other worked, and nothing else in the rota differs.

### Outcome: Every shift stays covered by someone qualified
After `swap`, each shift that has changed hands is worked by a person who is qualified for it.

### Outcome: Only people on the rota can swap
A name that nobody on the rota has gives an `error` and leaves the rota as it was, without an exception.

## Constraints

### Constraint: Read only
`swap` does not change the rota it is given, its people or its shifts, whether or not the swap is made, and accepts a rota that cannot be changed.
