# Delta: inherited-rules

## ADDED Outcomes

### Outcome: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` report each canonical intent that the change does not touch, and that the rule set is in scope for, that has a constraint with the name of one of its rules, as the change leaves it, and other text. A capability outside the rule set's scope may keep its own constraint of that name. The change is refused before it is archived, so no canonical file it did not name becomes invalid.

### Outcome: A rule name is used once across rule sets in the change that adds it
When a change creates or alters the project rule set, the same commands report a rule whose name a context's rule set already uses, as they already do for a context's rule set, so the clash is found in the change that adds it and not after its archive.
