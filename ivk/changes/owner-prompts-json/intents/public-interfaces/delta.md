# Delta: public-interfaces

## ADDED Outcomes

### Outcome: An owner prompt can be read as JSON
The owner's words, 23 December 2026: the owner's steps are "still too technical", and non-technicians should have "a better chance of taking part". A page or an app can only show a person what they decide on if it can read it. So a read-only call prints as JSON what `ivk approve`, `ivk accept` or `ivk verdict` would show for a change before it asks: for an approval the outcomes and constraints with their text, what the approval changes and the digest; for an acceptance the verify run, whether the files are the verified ones, the counts, every row no check shows with its reason, the assumptions, and the answers on offer with what each leads to; for a verdict the ledger row, the current verdict and the outcomes. It needs no terminal and asks nothing. For a change the command would refuse, it prints the refusal's reason and exits `1`. *My call:* the call is `ivk show <change> --prompt approve|accept|verdict --json`.

### Outcome: The JSON and the terminal say the same
What the JSON holds and what the terminal prompt prints come from one source: a test fails when a prompt shows something the JSON lacks, or the other way round.

### Outcome: The prompt shapes have schemas and a page
Each of the three shapes has a JSON Schema in the package, and the command's page and the library page name them.

## ADDED Constraints

### Constraint: Reading a prompt records nothing
The call writes no file, commits, pushes and opens nothing, and gives no way to answer. `approve`, `accept` and `verdict` behave as before and still need a terminal. The tool-call hook lets an agent run the call, as it lets `ivk status` through.

## REPLACED Ethical Considerations

Who is affected: an owner who decides from a page or an app built on this output instead of at a terminal, and everyone who later relies on that owner's decision.

What harm could arise: a tool that shows the owner less than the JSON holds, or other words, lets them decide on something they did not see. The kit cannot prevent that; it can only give the whole prompt, in the terminal's words, so that a tool has no reason to write its own. The output also makes it easier to build a tool that answers for a person. It gives no way to answer, and every route that records a decision stays as it is.

Should this exist: yes. A person who cannot use a terminal can today decide only through someone who can, and then the record names a decision they did not read themselves.
