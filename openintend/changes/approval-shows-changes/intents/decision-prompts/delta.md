# Delta: decision-prompts

<!-- Refs #399. -->

## ADDED Outcomes

### Outcome: An approval shows what it changes
When a change alters an existing capability, `approve` shows only what the approval
changes there. A new outcome or constraint is shown in full. A changed one shows each
sentence that differs, as it was and as it will be. A changed section, such as Out of
Scope or Ethical Considerations, is shown the same way. *My call:* to give enough
context, sentences are shown whole, each with the unchanged sentence before it. A
shorter form would show only the words that differ.

### Outcome: What is removed can be read
A removed outcome or constraint is shown with its text and the reason the delta gives.
*My call:* the whole text, because a promise that goes away is a change too. The
shorter form is the name and the reason.

### Outcome: What stays is counted
For each capability the prompt says how many outcomes, constraints and sections stay as
they are, and names the files that hold their full text. Inside a changed item it says
how many sentences are left out.

## MODIFIED Outcomes

### Outcome: The approval summary reads as sections
The summary `approve` shows for each capability sets its parts out under their own
headings, such as Purpose, Outcomes and Constraints, each on a line of its own with its
text indented below it. Each outcome and constraint shown is numbered within its section,
its name (with its `[new]`, `[changed]` or `[removed]` mark) on the numbered line and its
text starting on the next line, and a blank line separates one item from the next. The
path to the full text stays, after the sections. A person can find an item by its number
and read it without following one unbroken line off the screen. `approve --all` shows its
shorter form the same way: the purpose under its heading, and the names of the outcomes
and constraints numbered under theirs. *My call:* `approve --all` keeps listing every
name, as today; showing only what changes there can be a later change.

## ADDED Constraints

### Constraint: Nothing that changes is left out
Every word the approval adds, alters or removes in the resulting intent is in the prompt
itself, never only counted or behind a path. An item or section that differs only in
line breaks, a comment or its place in the file is named as such. When the tool cannot tell what
differs, it shows the whole text.

### Constraint: The approval covers the same files as before
The approval is still bound to the whole of `change.yaml` and every file under
`intents/`, and the prompt still lists them. What is asked, what is recorded, what closes
the gate and what a person who is asked again sees last are unchanged.

## MODIFIED Constraints

### Constraint: Only the layout changes
Every word of a summary is still taken from the intent, the spec or the ledger, as
the canonical outcomes "The summary is in the prompt" and the constraint "Offered
reasons come from the files, not from an agent" require. The tool adds only headings,
item numbers, marks, counts, indentation and blank lines. No sentence it shows is cut
short or reworded, the items appear in the order of the intent, and nothing an agent
writes for the prompt is shown. Only text that stays as it is may be left out, and only
when it is counted; a new capability is shown as before. The choices, their numbers and
what is recorded are unchanged.
