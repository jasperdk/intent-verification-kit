# Delta: inherited-rules

## ADDED Outcomes

### Outcome: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` report each canonical intent the change does not touch that has a constraint with the name of a rule in that rule set, as the change leaves it, and other text. The change is refused before it is archived, so no canonical file it did not name becomes invalid.

### Outcome: A rule name is used once across rule sets in the change that adds it
When a change creates or alters the project rule set, the same commands report a rule whose name a context's rule set already uses, as they already do for a context's rule set, so the clash is found in the change that adds it and not after its archive.
