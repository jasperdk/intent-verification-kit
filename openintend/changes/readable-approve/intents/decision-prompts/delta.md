# Delta: decision-prompts

## ADDED Outcomes

### Outcome: The approval summary reads as sections
The summary `approve` shows for each capability sets its parts out under their own
headings, Purpose, Outcomes and Constraints, each on a line of its own with its text
indented below it. Each outcome and constraint is numbered within its section, its
name (with its `[new]` or `[changed]` mark) on the numbered line and its statement
starting on the next line, and a blank line separates one item from the next. The
line naming what the change removes and the path to the full text stay, after the
sections. A person can find an item by its number and read it without following one
unbroken line off the screen. `approve --all` shows its shorter form the same way:
the purpose under its heading, and the names of the outcomes and constraints
numbered under theirs.

### Outcome: Long text is wrapped to the terminal
Every decision prompt (`approve`, `approve --all`, `accept`, `verdict`) wraps the
text it takes from the files at spaces, to the width of the terminal and never wider
than 80 columns, so no statement runs on as one long line. When standard output is
not a terminal the width is a fixed 80 columns, so the same files always give the
same output. A word longer than the width is not broken. *My call:* a terminal
narrower than 40 columns is wrapped at 40, and a code span in backticks is not split
across lines when it fits on one. `README.md` shows the prompts as they now look.

## ADDED Constraints

### Constraint: Only the layout changes
Every word of a summary is still taken from the intent, the spec or the ledger, as
the canonical outcomes "The summary is in the prompt" and the constraint "Offered
reasons come from the files, not from an agent" require. Wrapping and the new layout
add only headings, item numbers, indentation and blank lines: no statement is cut
short, reworded or left out, the items appear in the same order as before, and
nothing an agent writes for the prompt is shown. The choices, their numbers and what
is recorded are unchanged.

### Constraint: A resize does not void a decision, an edit still does
A decision is recorded only if the files it was made on are unchanged since the
prompt was shown, as the constraint "The decision is tied to what was shown"
requires; the layout does not weaken that check. A summary changed by an edit to a
shown file is still refused. The width the prompt was wrapped to is not part of what
the check compares, so a terminal resized while the person answers does not by
itself make the tool refuse.
