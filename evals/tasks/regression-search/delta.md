# Delta: article-search

## REPLACED Domain Context
`search.js` exports one function, `search(items, query, tags)`.

`items` is an array of objects `{ id, title, tags }`: `id` is a number, `title` is a string and `tags` is an array of strings, empty for an article without tags. `query` is a string. `tags` is an optional array of strings.

`search` returns an array of the items themselves (the very objects from `items`) whose `title` contains `query`, where upper and lower case letters count as the same, and that also pass the tag filter. When `tags` is missing or empty there is no tag filter. Otherwise an item passes when at least one of its tags is one of `tags`, where upper and lower case letters count as the same.

## ADDED Outcomes

### Outcome: Results can be narrowed by tag
With tags given, only articles that carry at least one of them are returned, among those whose title matches.
