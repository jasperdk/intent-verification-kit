# landing-page

## Intent

Someone who hears of Intent Verification Kit has no page that says what it is, only a
repository. A developer or tech lead who lets a coding agent write real changes should
be able to open intentverification.dev, understand in a minute what the tool does and
who does what, see what it does not do, and know how to try it.

The page succeeds when a visitor leaves with a true picture: a person approves what
must be true, the agent writes the checks and does the work, the CLI runs the checks,
and a person judges the result in use. A page that promises more than the tool does
would harm the visitor and the tool, so what it claims and shows has to come from this
repository.

## Domain Context

- **Page:** the one public page at intentverification.dev, kept in `site/`, with the
  files served next to it.
- **Command name:** what a visitor types, `ivk`. `openintend` is its alias, and the
  project folder stays `openintend/` (the change `product-name`).
- **Excerpt:** a command, output or file shown on the page as the tool's own.
- **Announced:** the owner has said that the repository is public and the page may be
  found.

## Outcomes

### Outcome: A visitor knows what it is and how to start
The first screen says what Intent Verification Kit is and links to the install steps
and the repository. The page goes on to say what a person does and what the agent does,
from the approved intent to the verdict, and gives the steps to install the tool from
source and start a first change.

### Outcome: What the page shows is real
Every command on the page exists in the CLI, and every output is what the tool prints
when the handover example is run. A check fails when the tool changes and the page does
not.

### Outcome: The limits are on the page
The page says that a passing check proves only what the command tests, that approvals
are records and not proof, that hooks are not a security boundary, and that a spec is a
script to read before running it. It says the verdict is where a person judges whether
the intent was met.

### Outcome: Everyone can read it
The page can be read and used on a phone and on a desktop, in light and in dark, with a
keyboard, with a screen reader, and with JavaScript turned off.

### Outcome: It stays out of search until it is announced
Until the owner says the page is announced, the page itself tells search engines not to
index it (`noindex`), and `robots.txt` does not block them from reading the page, since a
crawler that cannot read it never sees that. `site/README.md` says what to change then,
and how the owner previews and deploys the page.

## Constraints

### Constraint: No claim without a source
Each claim about the tool is backed by the documentation or by a file in this
repository. Nowhere does the page say or suggest that a passing `verify` shows the
intent was met, and it names nothing as built that is not.

### Constraint: The method's name
The page writes "intent-driven development" for the practice, names the framework only
as "Intent-Driven Development" with a link to intentdrivendevelopment.org, and uses
neither "IDD" nor "intent-first".

### Constraint: Names are kept in one place
The command name and the repository's address are each set in one place, from which the
page gets them. The address is https://github.com/jasperdk/intent-verification-kit.

### Constraint: Static and self-contained
What is served is plain HTML, CSS and JavaScript, committed as it is served, with no
framework. The page loads nothing from another host, sets no cookie and has no
analytics.

### Constraint: The package does not change
The npm package contains nothing from `site/`, gets no new dependency, and no command
of the CLI changes.

## Out of Scope

The owner's steps: making the repository public, registering the domain, creating
accounts, deploying, redirecting `www` to `intentverification.dev`, and publishing to
npm. Also more pages, a blog, a documentation site, translations, and the rename itself
(the change `product-name`).
