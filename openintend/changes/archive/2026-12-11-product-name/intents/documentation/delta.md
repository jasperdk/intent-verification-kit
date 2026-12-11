# Delta: documentation

## REPLACED Intent

Intent Verification Kit's `README.md` has grown to 2,502 lines. A person who wants to know what the
tool is, install it and start a first change has to find those few screens in a file
that also holds every option of every command, every file format and the project's
development notes. An agent that needs one command's options reads or searches the
whole file each time.

Success is a README that a person reads in one sitting: what Intent Verification Kit is, how to
install it, a quick start, the workflow in brief, the commands and the limits. Every
detail the README holds today is still documented, one link away, in a Markdown page
under `docs/` that a person or an agent can open on its own. Contributors keep one
rule: a change to the tool updates its documentation in the same pull request.

## MODIFIED Outcomes

### Outcome: The README is an overview
`README.md` says what Intent Verification Kit is, how to install it, and how to start a first
change. It gives the workflow in brief with the three decisions, a table with one row
per command that links to the command's page, the limits, and links to the
documentation pages, the walkthrough, the evals and the development notes. It is no
longer than 250 lines.

### Outcome: The documentation rule names the README and docs
`CLAUDE.md` says that Intent Verification Kit is documented in `README.md` and the pages under
`docs/`, and that a pull request that adds, removes or alters a command, an option, an
exit code, a file format or the workflow updates the README and the documentation page
that covers it in the same pull request. A pull request that changes behaviour without
that documentation change is not done.

## MODIFIED Constraints

### Constraint: The limits stay in the README
The README keeps the section that states what Intent Verification Kit does not guarantee, and
links from it to the limits of the hooks and of the loop. A reader who reads only the
README learns that the hooks and the instructions bind a cooperating agent and are not
a security boundary.

## REPLACED Ethical Considerations

The people affected are newcomers who judge Intent Verification Kit from its README, owners who
rely on the documentation to know what an agent can and cannot do, and agents that
read the documentation to follow the process. The harm to avoid is a shorter README
that drops a limit or a refusal and so overstates what the tool guarantees: that is
why the limits stay in the README. A detail that moved where nobody finds it, or a
check that quietly stops reading the text it guarded, would also make the
documentation less trustworthy than it is today; every moved detail is linked and
every check follows its text. Nobody is harmed by the README being shorter; the change
should exist because the README is too long to serve as a first page.
