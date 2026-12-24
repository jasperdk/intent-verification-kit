# Delta: decision-prompts

## ADDED Outcomes

### Outcome: An owner prompt can be read as JSON
The owner's words, 23 December 2026: the owner's steps are "still too technical", and non-technicians should have "a better chance of taking part". A page or an app can only show a person what they decide on if it can read it. So a read-only call prints as JSON everything `ivk approve`, `ivk accept` or `ivk verdict` would show or offer for a change, from its first line to its last question: for an approval the outcomes and constraints with their text, what the approval changes and the digest; for an acceptance the verify run, whether the files are the verified ones, the counts, every row no check shows with its reason and the assumptions; for a verdict the ledger row, the current verdict and the outcomes; for each, the answers and the reasons on offer with what each leads to. It needs no terminal and asks nothing. Where the command would refuse because of the change, it prints that reason and exits `1`; what the command asks of the computer (a terminal, a way to publish) is not asked here. *My call:* the call is `ivk show <change> --prompt approve|accept|verdict --json`; without `--json` it prints the same as text.

### Outcome: The JSON and the terminal say the same
What the JSON holds and what the terminal prompt prints come from one source: a test fails when a prompt shows or offers something the JSON lacks, or the other way round.

### Outcome: The prompt shapes have schemas and a page
Each of the three shapes has a JSON Schema in the package, and the command's page and the library page name them.

## ADDED Constraints

### Constraint: Reading a prompt records nothing
The call writes no file, commits, pushes and opens nothing, and gives no way to answer: every route that records a decision stays as it is. `approve`, `accept` and `verdict` behave as before and still need a terminal. The tool-call hook lets an agent run the call, as it lets `ivk status` through. The pages say that a tool which shows a person less than this output, or other words, lets them decide on what they did not see. The output also makes it easier to build a tool that answers for a person; it gives that tool nothing to answer with.
