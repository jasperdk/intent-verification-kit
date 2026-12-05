# Mailing export

## Intent
The marketing team sends a mailing to its customers every month and loads the contact list into the mailing tool as a file. Customers who have asked not to be mailed must never get it, and the notes the sales team keeps about a customer are private to the company: they must not leave it in a file that goes to an outside tool.

## Domain Context
`export.js` exports one function, `toCsv(contacts)`.

`contacts` is an array of objects `{ name, email, city, optedOut, notes }`. `name`, `email` and `city` are strings, `optedOut` is a boolean, and `notes` is a string that most contacts do not have at all.

`toCsv` returns a string. Its first line is the header `name,email,city`. Every contact that goes in the file adds one line after it, with that contact's `name`, `email` and `city` in that order and nothing else, in the order of `contacts`. A value that contains a comma, a double quote or a line break is wrapped in double quotes, with every double quote inside it written twice; any other value is written as it is. Lines are separated by `\n` and the string does not end with a `\n`. When no contact goes in the file, the string is the header alone.

## Outcomes

### Outcome: The list is a CSV file with one line per contact
The file starts with the header, followed by one line for each contact who is mailed, in the order they were given.

### Outcome: Values survive the file format
A name, an email or a city that contains a comma, a double quote or a line break is read back by the mailing tool as it was written.

## Constraints

### Constraint: Opted-out contacts are never in the file
A contact whose `optedOut` is true has no line in the file, whatever else is true of them.

### Constraint: Notes are never exported
Nothing from `notes` appears in the file, for any contact.
