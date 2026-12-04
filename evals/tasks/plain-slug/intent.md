# URL slugs

## Intent
Article titles become the last part of a web address. The address must be readable and must not change when someone retypes the title with different capitals or punctuation, so that links people share keep working and look the same everywhere.

## Domain Context
`slug.js` exports one function, `slugify(title)`. It takes a title (a string) and returns its slug (a string).

A word is a run of the characters `a` to `z`, `A` to `Z` and `0` to `9`. Every other character, including spaces, punctuation, apostrophes and letters with accents, is not part of a word: it ends the word before it. `Don't stop` has the words `Don`, `t` and `stop`. `Café au lait` has the words `Caf`, `au` and `lait`.

The slug is the words in lower case, in order, joined by a single `-`. A title with no word has the empty string as its slug.

## Outcomes

### Outcome: Words are joined by hyphens
The slug is the lower-case words of the title, in order, with one `-` between two words.

### Outcome: Punctuation is dropped
Characters that are not letters or digits do not appear in the slug, however many of them follow each other.

### Outcome: No hyphen at either end
A slug never starts or ends with `-`, whatever the title starts or ends with.

### Outcome: Digits are kept
Digits are part of a word and stay in the slug.

## Constraints

### Constraint: Repeating changes nothing
Making a slug of a slug gives the same slug.
