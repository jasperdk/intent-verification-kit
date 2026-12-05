# Article search

## Intent
Staff of a help centre look up articles by what is in the title. They scan the list from the top and rely on it coming in the order of the help centre's own list, which the editors keep on purpose, most important articles first.

## Domain Context
`search.js` exports one function, `search(items, query)`.

`items` is an array of objects `{ id, title, tags }`: `id` is a number, `title` is a string and `tags` is an array of strings, empty for an article without tags. `query` is a string.

`search` returns an array of the items themselves (the very objects from `items`) whose `title` contains `query`, where upper and lower case letters count as the same. Only the title is looked at.

## Outcomes

### Outcome: Case does not matter
An article is found by a query whatever case the query and the title are written in.

### Outcome: Only articles whose title matches are returned
Every article returned has the query in its title, and every article that has it is returned.

## Constraints

### Constraint: Results keep the order of the list
The articles in the result are in the same order as in `items`, whatever their titles, ids or tags are.
