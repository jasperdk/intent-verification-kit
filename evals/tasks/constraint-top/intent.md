# Quiz leaderboard

## Intent
A pub quiz shows the best few players on a screen between rounds. The full list of scores is kept in the order the players handed in their answer sheets, and the printed results sheet at the end of the night is made from that list, so showing the leaderboard must leave it exactly as it was.

## Domain Context
`top.js` exports one function, `top(scores, n)`.

`scores` is an array of objects `{ name, points }`: `name` is a string and `points` is a whole number. `n` is a whole number, zero or more.

`top` returns an array of the entries with the most points, at most `n` of them, the entry with the most points first. Entries with equal points are listed in the order they have in `scores`. When `n` is larger than the number of entries, every entry is returned, in the same order. Each entry of the result is the entry from `scores` itself, as it is.

## Outcomes

### Outcome: The best players come first
The leaderboard holds the `n` players with the most points, the leader at the top, and players with equal points in the order they handed in.

### Outcome: Asking for more than there is gives everybody
When `n` is larger than the number of players, every player is listed, best first. When `n` is zero, nobody is.

## Constraints

### Constraint: The scores are left as they were
`top` changes nothing in the `scores` it is given: not their order, not their number, not any entry. It accepts scores that cannot be changed.
