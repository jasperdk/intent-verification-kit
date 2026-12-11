# Delta: decision-prompts

## MODIFIED Constraints

### Constraint: Only the layout changes
Every word of a summary is still taken from the intent, the spec or the ledger, and
nothing an agent writes for the prompt is shown. The one exception is a stored risk that
would move or is named in a risk statement: its classes and the stated reason are shown,
also by `approve --all` (`stored-risk`). The tool adds only headings, item
numbers, marks, counts, indentation and blank lines. No sentence it shows is cut short
or reworded, and the items appear in the order of the intent. For an existing
capability `approve <change>` leaves out only text that stays as it is, and counts it. A
new capability and `approve --all` are otherwise shown as before. The choices, their
numbers and what is recorded are unchanged.
