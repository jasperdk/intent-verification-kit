# Delta: intent-format

## ADDED Outcomes

### Outcome: An item with no text or a placeholder name is refused
`validate` reports an error, with its line, for an outcome or a constraint in an open change (an intent, a delta or a rule set) whose text is empty once comments are removed, or whose name is still a template placeholder: a name written wholly in angle brackets, such as `<name>`. `status` then names fixing it, not the owner's approval, so an empty item never reaches the owner. *My call:* a canonical file with such an item gets a warning, not an error, so that complete files stay valid; and the `new` interview still skips an empty answer, as `guided-intent` says.
