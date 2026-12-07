# Durations

## Intent
Lengths of time are stored as a number of seconds but shown and typed as short text such as `1h 02m`. What a person types must come back as the same number of seconds, and a number shown to a person must read back as itself, so that saving and reopening a form never changes a time.

## Domain Context
`duration.js` exports two functions, `format(seconds)` and `parse(text)`.

`format(seconds)` takes a whole number of seconds, zero or more, and returns text made of an hours part (`h`), a minutes part (`m`) and a seconds part (`s`), in that order, separated by single spaces. Minutes are the whole minutes left after the hours, and seconds are what is left after the minutes. A part that is zero is left out, except that zero seconds in all is `0s`. The first part shown is written as it is; every later part is written with two digits. There is no part for days: 90000 seconds is `25h`.

| seconds | text |
|---|---|
| 0 | `0s` |
| 45 | `45s` |
| 60 | `1m` |
| 125 | `2m 05s` |
| 3600 | `1h` |
| 3605 | `1h 05s` |
| 3720 | `1h 02m` |
| 3725 | `1h 02m 05s` |

`format` throws a `RangeError` when `seconds` is not a whole number or is below zero.

`parse(text)` takes text and returns the number of seconds, a whole number. The text is one to three parts of the form `<digits><unit>` with the unit `h`, `m` or `s`, each unit at most once, in the order hours, minutes, seconds, separated by single spaces, with no space at either end. Digits may have leading zeros and a part may be larger than its unit usually goes: `90s` is 90 seconds and `75m` is 4500. `parse` returns `null` for any other text, and for anything that is not a string.

## Outcomes

### Outcome: Seconds are shown as short text
`format` gives the text described above for every whole number of seconds, zero or more.

### Outcome: Text is read back as seconds
`parse` gives the total number of seconds for text of the form above, including parts that are not zero-padded or are larger than usual.

### Outcome: Text that is not a duration is turned down
`format` throws a `RangeError` for a number that is not a whole number of seconds, zero or more, and `parse` returns `null` for text that is not of the form above.

## Constraints

### Constraint: Each is the inverse of the other
`parse(format(n))` is `n` for every whole `n` of zero or more, and `format(parse(text))` is `text` for every text that `format` can give.
