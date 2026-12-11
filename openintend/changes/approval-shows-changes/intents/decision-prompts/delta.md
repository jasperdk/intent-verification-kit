# Delta: decision-prompts

<!-- Refs #399. -->

## ADDED Outcomes

### Outcome: An approval shows what it changes
When a change alters an existing capability, `approve <change>` shows only what the
approval changes there. A new outcome or constraint is shown in full. A changed one
shows each sentence that differs, as it was and as it will be. A changed section, such
as Out of Scope or Ethical Considerations, is shown the same way. *My call:* for
context, sentences are shown whole, each with the unchanged sentence before it. The
shorter form would show only the words that differ.

### Outcome: What is removed can be read
`approve <change>` shows a removed outcome or constraint with its text and the reason
the delta gives.
*My call:* the whole text, because a promise that goes away is a change too. The
shorter form would be the name and the reason.

### Outcome: What stays is counted
For each existing capability `approve <change>` says how many outcomes, constraints and
sections stay as they are, and names the files that hold their full text. Inside a
changed item it says how many sentences are left out.

## MODIFIED Outcomes

### Outcome: The approval summary reads as sections
The summary `approve` shows for each capability sets its parts out under their own
headings, such as Purpose, Outcomes and Constraints, with the text indented below. Each
outcome and constraint shown is numbered within its section, its name and its `[new]`,
`[changed]` or `[removed]` mark on the numbered line and its text starting on the next,
with a blank line between items. The path to the full text follows the sections. A
person can find an item by its number and read it without following one unbroken line
off the screen. `approve --all` shows the purpose under its heading, and the names of
the outcomes and constraints numbered under theirs. *My call:* it keeps listing every
name, as today; showing only what changes there can be a later change.

## ADDED Constraints

### Constraint: Nothing that changes is left out
Every word the approval adds, alters or removes in an existing capability is in the
prompt of `approve <change>` itself, never only counted or behind a path. An item or
section that differs only in line breaks, a comment or its place in the file is named as
such. When the tool cannot tell what differs, it shows the whole text. `approve --all`
still lists names and the path, as today.

### Constraint: The approval covers the same files as before
The approval is still bound to the whole of `change.yaml` and every file under
`intents/`, and `approve <change>` still lists them. What is asked, what is recorded,
what closes the gate and what a person who is asked again sees last are unchanged.

## MODIFIED Constraints

### Constraint: Only the layout changes
Every word of a summary is still taken from the intent, the spec or the ledger, and
nothing an agent writes for the prompt is shown. The tool adds only headings, item
numbers, marks, counts, indentation and blank lines. No sentence it shows is cut short
or reworded, and the items appear in the order of the intent. For an existing
capability `approve <change>` leaves out only text that stays as it is, and counts it. A
new capability and `approve --all` are shown as before. The choices, their numbers and
what is recorded are unchanged.
