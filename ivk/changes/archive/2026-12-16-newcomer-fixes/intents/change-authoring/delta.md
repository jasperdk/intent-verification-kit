# Delta: change-authoring

## ADDED Outcomes

### Outcome: A rule set starts from a rule-set template
`new <id> --capability rules`, and `--capability rules/<context>` for a context the project has, writes a rule-set template: the title, `## Intent` and `## Constraints` with one constraint to fill, and no other section. At a terminal it asks only for the intent and the rules. Unfilled, it fails `validate` like the other templates; filled in, it passes with no error about its sections. The rules documentation, and the project README when no purpose is written yet, name this command as the way to start a rule set.
