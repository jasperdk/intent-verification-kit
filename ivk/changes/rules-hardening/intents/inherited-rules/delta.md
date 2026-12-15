# Delta: inherited-rules

## ADDED Outcomes

### Outcome: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` report each canonical intent that the change does not touch, and that the rule set is in scope for, that has a constraint with the name of one of its rules, as the change leaves it, and other text. A capability outside the rule set's scope may keep its own constraint of that name. The change is refused before it is archived, so no canonical file it did not name becomes invalid.

### Outcome: A rule name is used once across rule sets in the change that adds it
When a change creates or alters a rule set, the same commands report a rule whose name another rule set uses, as the change leaves them: the project rule set's names against every context's, as a context's are already checked against the project's and each other's, also when one of the rules applies to every context. The clash is found in the change that adds it and not after its archive.
