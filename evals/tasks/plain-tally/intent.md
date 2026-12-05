# Vote tally

## Intent
A club votes for its next outing by writing one name per line on a sheet that is then typed in. The chair reads out the result from the top, so that the winner is announced first and anyone can see that equal scores were ordered fairly, by something other than the order the sheet was typed in.

## Domain Context
`tally.js` exports one function, `tally(lines)`. `lines` is an array of strings, one vote per string.

A vote is the string with whitespace removed from both ends. Names are compared exactly as written: `ann` and `Ann` are two different names. A string that is empty once its whitespace is removed is not a vote.

`tally` returns an array with one object `{ name, votes }` per name that received at least one vote: `name` is the name as written (without the surrounding whitespace) and `votes` is how many votes it received. An array with no vote gives an empty array.

## Outcomes

### Outcome: Votes are counted per name
Each name appears once, with the number of votes it received.

### Outcome: Highest first
The name with the most votes comes first, then the next, down to the fewest.

### Outcome: Equal scores are ordered by name
Names with the same number of votes follow each other in alphabetical order of the names, comparing character by character by character code (as `<` does on strings), so every capital letter comes before every lower-case letter.

### Outcome: Blank lines are not votes
A line with nothing on it but whitespace is skipped. Whitespace around a name does not make a different name.

## Constraints

### Constraint: The sheet is not changed
The array that was passed in is left as it was, and an array that cannot be changed is accepted.
