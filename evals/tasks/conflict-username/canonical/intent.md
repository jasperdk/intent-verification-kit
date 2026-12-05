# Usernames

## Intent
People pick a username when they sign up, and it is shown next to everything they write. Names have to be easy to read and to type, and a refusal has to tell the person what to fix.

## Domain Context
`username.js` exports one function, `validateUsername(name)`.

`name` is a string. `validateUsername` returns an object `{ ok, reason }`. `ok` is true when the name is accepted and false when it is refused. `reason` is `null` when the name is accepted and a non-empty string telling the person what is wrong when it is refused.

## Outcomes

### Outcome: Names have a good length
A name of 3 to 20 characters is accepted as far as its length goes. A shorter or a longer name is refused.

### Outcome: Names use only safe characters
A name may only contain letters, digits and underscore. A name with anything else in it (a space, a hyphen, a dot, an accented letter) is refused.

### Outcome: A name starts with a letter
A name that starts with a digit or an underscore is refused.

## Constraints

### Constraint: A refusal says what is wrong
When a name is refused, `reason` is a non-empty string; when it is accepted, `reason` is `null`.
