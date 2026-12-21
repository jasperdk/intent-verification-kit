# Documentation

## Intent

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

## Domain Context

- **README:** `README.md` at the repository root, the first page a reader sees on
  GitHub and in the package.
- **Documentation page:** a Markdown file under `docs/`, outside `docs/superpowers/`,
  that the README links to directly or through `docs/README.md`.
- **The documentation:** the README together with the documentation pages.
- **History:** files written at a date and not rewritten: `docs/superpowers/` (dated
  design specs and plans), `openintend/changes/archive/`, `openintend/ledger.jsonl`,
  research notes, reports and eval results.
- **README check:** a test or canonical check that reads the README's text, for
  example to compare an example block with the tool's real output or to find a
  sentence the invariant list quotes.
- **Anchor:** the `#fragment` GitHub gives a heading, which a link can point at.

## Outcomes

### Outcome: The README is an overview
`README.md` says what Intent Verification Kit is, how to install it, and how to start a first
change. It gives the workflow in brief with the three decisions, a table with one row
per command that links to the command's page, the limits, and links to the
documentation pages, the walkthrough, the evals and the development notes. It is no
longer than 250 lines.

### Outcome: Nothing documented is lost
Every command, option, exit code, file format, setting, refusal and limit that the
README documents on `main` before this change is documented after it, in the README
or a documentation page, with the same meaning. An example block that shows the
tool's real output keeps its exact text.

### Outcome: Each detail has one home
Each topic is written in one place, and other pages link to it rather than repeat
it. The workflow in brief and the command table in the README are summaries that link
to the pages that hold the detail.

### Outcome: Every link resolves
Every relative link in the README and in the documentation pages points to a file
that exists, and every anchor in such a link points to a heading that exists. A link
that pointed into the README now points to the page and heading that hold the text.

### Outcome: The documentation can be browsed
`docs/README.md` lists every documentation page with one line on what it holds, and
says that `docs/superpowers/` holds dated history rather than current documentation.

### Outcome: Checks follow the text
Every README check that reads text which moves reads the page the text moved to and
checks the same text, with the same strength. After the change, no canonical check
selects no test.

### Outcome: The documentation rule names the README and docs
`CLAUDE.md` says that Intent Verification Kit is documented in `README.md` and the pages under
`docs/`, and that a pull request that adds, removes or alters a command, an option, an
exit code, a file format or the workflow updates the README and the documentation page
that covers it in the same pull request. A pull request that changes behaviour without
that documentation change is not done.

### Outcome: Canonical intents point at the documentation
The outcomes and constraints of canonical intents in the new format that say the
README documents, describes, shows or states something say instead that the
documentation does, and name the page where that helps a reader. Where a canonical
intent says so in another element or in an intent in the old format, or where a
change archived after this one says so, the statement is met by the documentation:
the README or a documentation page it links to. Only the `README.md` at the
repository root is the README here: a statement about another file named README,
such as the project overview `ivk/README.md` or the README of an example or of the
evals, is not a README statement.

## Constraints

### Constraint: History is unchanged
Nothing under `docs/superpowers/`, `openintend/changes/archive/`, research notes,
reports or eval results is edited, `openintend/ledger.jsonl` is not touched by hand,
and no approved file of another open change is edited.

### Constraint: Documentation only
No command's behaviour, output, exit code or file format changes, and nothing under
`src/`, `adapters/` or `bin/` changes. Tests change only where they read text that
moves, and the walkthrough in `examples/handover/` is replayed unchanged.

### Constraint: Plain Markdown, no new dependency
The documentation pages are plain Markdown that GitHub renders, linked with relative
links. No runtime dependency, site generator or build step for the documentation is
added.

### Constraint: Page names hold no product name
No file name under `docs/` contains the product or CLI name, so that renaming the
product changes the pages' text and not their paths.

### Constraint: The limits stay in the README
The README keeps the section that states what Intent Verification Kit does not guarantee, and
links from it to the limits of the hooks and of the loop. A reader who reads only the
README learns that the hooks and the instructions bind a cooperating agent and are not
a security boundary.

## Out of Scope

- Rewriting the documentation. Text is moved, not edited, apart from links, heading
  levels and the summaries the README keeps. Correcting outdated text is a later
  change.
- A documentation site, a generator, search, or documentation built from the code.
- The renames drafted elsewhere ("intent-driven" naming and the product name); they
  rewrite the README and `docs/` when they are built.
- Converting old-format canonical intents, which cannot take a delta.
- Moving `examples/handover/README.md`, `evals/README.md` or `evals/GUARDS.md`; the
  documentation links to them where they are.
- Translations.

## Ethical Considerations

The people affected are newcomers who judge Intent Verification Kit from its README, owners who
rely on the documentation to know what an agent can and cannot do, and agents that
read the documentation to follow the process. The harm to avoid is a shorter README
that drops a limit or a refusal and so overstates what the tool guarantees: that is
why the limits stay in the README. A detail that moved where nobody finds it, or a
check that quietly stops reading the text it guarded, would also make the
documentation less trustworthy than it is today; every moved detail is linked and
every check follows its text. Nobody is harmed by the README being shorter; the change
should exist because the README is too long to serve as a first page.
