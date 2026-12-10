# Spec: landing-page

## Criteria

### Criterion: The first screen says what it is and where to start
Serves: A visitor knows what it is and how to start
The page SHALL open with one main heading, a sentence that says what a person, the agent and the command each do, a link to the install steps on the same page and a link to the repository.

#### Scenario: The opening of the page
- GIVEN a visitor who opens the page
- WHEN they read its first section
- THEN it names what the person, the agent and the command do, and links to the install steps and to the repository
- CHECK: `npx vitest run tests/site/page.test.ts -t "the first screen says what it is and links to the install steps and the repository"`

### Criterion: The page tells who does what, from approval to verdict
Serves: A visitor knows what it is and how to start
The page SHALL list the steps of a change in order, each marked as the person's or the agent's: approve, write the spec and the code, verify, accept when it is asked, archive, verdict.

#### Scenario: The steps in order
- GIVEN the section on how it works
- WHEN its steps are read in order
- THEN they run from the person's approval to the person's verdict, each step says in words whose it is, and the acceptance says when it is asked
- CHECK: `npx vitest run tests/site/page.test.ts -t "the steps run from the approval to the verdict, each with who takes it"`

### Criterion: The install steps are the documented ones
Serves: A visitor knows what it is and how to start
The install steps on the page SHALL be the README's steps to install from source and start a first change, with the page's command name and repository address, and SHALL hold no comment a shell would pass on as arguments.

#### Scenario: The page and the README
- GIVEN the README's install section and the page's
- WHEN their commands are compared
- THEN they are the same commands in the same order
- CHECK: `npx vitest run tests/site/page.test.ts -t "the install steps are the README's, with the page's names and no comments"`

### Criterion: Every command exists
Serves: What the page shows is real
Every command the page shows SHALL be a command of the CLI, and every option shown with it an option of that command.

#### Scenario: The commands on the page
- GIVEN every place the page names the command
- WHEN the subcommand and the options are looked up in the CLI's help
- THEN each is there
- CHECK: `npx vitest run tests/site/page.test.ts -t "every command and option on the page is in the CLI's help"`

### Criterion: Every output is what the tool prints
Serves: What the page shows is real
Every output on the page SHALL be what the tool prints, with the exit code it gives, when the handover example is run, apart from the date, the hash of a ledger line, and the command name the page uses.

#### Scenario: The handover example is run again
- GIVEN the outputs recorded for the page
- WHEN the handover example is run from its intent to its verdict
- THEN the tool prints each recorded output and gives the recorded exit code
- CHECK: `npx vitest run tests/site/excerpts.test.ts -t "every recorded output is what the tool prints for the handover example"`

#### Scenario: The tool has changed and the page has not
- GIVEN a recorded output that differs from what the tool prints in one word, in its exit code, or by a missing line
- WHEN they are compared
- THEN the difference is reported, with the name of the output, and a different date or hash alone is not
- CHECK: `npx vitest run tests/site/excerpts.test.ts -t "a changed word, exit code or line is reported, a new date or hash is not"`

#### Scenario: The page is made from what was recorded
- GIVEN the recorded outputs, the example's files and the page's source
- WHEN the page is generated again
- THEN it is the page that is served, byte for byte
- CHECK: `npx vitest run tests/site/page.test.ts -t "the served page is the one its source and the recorded output give"`

### Criterion: The limits are stated
Serves: The limits are on the page
The page SHALL say that a passing check proves only what it tests and cannot show that the intent was met, that approvals are records and not proof, that hooks are not a security boundary, that a spec is a script to read before running it, and that the verdict is where a person judges the result.

#### Scenario: The section on limits
- GIVEN the section on what the tool does not do
- WHEN it is read
- THEN it states all four limits and points to the verdict, and it can be reached from the top of the page
- CHECK: `npx vitest run tests/site/page.test.ts -t "the limits section states the four limits and the verdict"`

### Criterion: A screen reader and a keyboard find their way
Serves: Everyone can read it
The page SHALL name its language, have one main heading and no skipped heading level, name its landmarks and sections, give every table a caption and header cells, start with a link that skips to the content, keep a visible focus mark, and never say by colour alone who takes a step.

#### Scenario: The structure of the page
- GIVEN the served page
- WHEN its structure is read without its styling
- THEN the language, headings, landmarks, section names, table headers and skip link are there, and every link inside the page leads somewhere
- CHECK: `npx vitest run tests/site/page.test.ts -t "the page has a structure a screen reader and a keyboard can follow"`

### Criterion: Text is legible in light and in dark
Serves: Everyone can read it
Every text colour SHALL have a contrast of at least 4.5 to 1 against the backgrounds it is used on, in the light theme and in the dark theme, and the dark theme SHALL be the same whether the system or the visitor chose it.

#### Scenario: The colours of both themes
- GIVEN the colours of the light and the dark theme
- WHEN the contrast of each text colour on its backgrounds is computed
- THEN every one is at least 4.5 to 1, and the two ways into the dark theme give the same colours
- CHECK: `npx vitest run tests/site/style.test.ts -t "every text colour has enough contrast in light and in dark"`

#### Scenario: At the limit and just under it
- GIVEN a pair of greys with a contrast just over 4.5 to 1 and one just under it
- WHEN the contrast is judged
- THEN the first is accepted and the second is not
- CHECK: `npx vitest run tests/site/style.test.ts -t "a contrast of 4.5 to 1 is enough, and just under it is not"`

### Criterion: It fits a phone and needs no JavaScript
Serves: Everyone can read it
The page SHALL set its width to the device's and allow zooming, change its layout by width, and hold all its content without JavaScript. A control that needs JavaScript SHALL be hidden until it works.

#### Scenario: JavaScript turned off
- GIVEN the page as it is served, with no script run
- WHEN it is read
- THEN all its text, links and commands are there, and the theme button and the copy buttons are not shown
- CHECK: `npx vitest run tests/site/page.test.ts -t "without JavaScript the content is there and no dead control shows"`

#### Scenario: A narrow screen
- GIVEN the page's layout rules
- WHEN they are read for a narrow screen
- THEN the page takes the device's width, long commands wrap, and zooming is allowed
- CHECK: `npx vitest run tests/site/style.test.ts -t "the layout follows the width of the screen, and long commands wrap"`

### Criterion: The page is not indexed before it is announced
Serves: It stays out of search until it is announced
Until the owner has said that the page is announced, the page SHALL carry `noindex`, and the crawler rules SHALL NOT stop a crawler from reading the page.

#### Scenario: Before the announcement
- GIVEN the one setting that says the page is announced, not switched on
- WHEN a search engine reads the page and the crawler rules
- THEN it may fetch the page, and the page tells it not to index it
- CHECK: `npx vitest run tests/site/search.test.ts -t "before it is announced the page says noindex and crawlers may read it"`

#### Scenario: After the announcement
- GIVEN the one setting that says the page is announced, switched on
- WHEN the page is generated
- THEN it no longer says not to index it, and nothing else in it differs
- CHECK: `npx vitest run tests/site/search.test.ts -t "once it is announced only the noindex line is gone"`

### Criterion: The owner is told how to run the page
Serves: It stays out of search until it is announced
The notes beside the page SHALL say how to preview it, how to generate it again, how the owner deploys it and sends `www` to the main address, and what to change when it is announced.

#### Scenario: The notes
- GIVEN the notes beside the page
- WHEN the owner looks for a step
- THEN preview, regeneration, deployment, the `www` redirect and the announcement are each described with the command or the setting
- CHECK: `npx vitest run tests/site/search.test.ts -t "the notes say how to preview, regenerate, deploy, redirect www and announce"`

### Criterion: Every claim has a source
Serves: No claim without a source
Every paragraph and description in the page's content SHALL be listed with a source: a passage in the documentation or another file of this repository that still says it. One that says nothing about the tool is listed as such, with the reason.

#### Scenario: The sources still say it
- GIVEN the list of claims
- WHEN each is looked up on the page and in its source
- THEN the page makes the claim and the source holds the passage
- CHECK: `npx vitest run tests/site/claims.test.ts -t "every listed claim is on the page and its source still says it"`

#### Scenario: A claim that is not listed
- GIVEN a paragraph that is not in the list
- WHEN the page is read
- THEN that paragraph is reported, and the page as it is has none
- CHECK: `npx vitest run tests/site/claims.test.ts -t "a paragraph without a source is reported, and the page has none"`

### Criterion: The page promises nothing the tool does not do
Serves: No claim without a source
The page SHALL NOT say or suggest that a passing `verify` shows the intent was met, SHALL NOT use words of proof or guarantee other than to deny them, and SHALL NOT name as built what is not.

#### Scenario: Words that promise too much
- GIVEN the text of the page, its description and its share card
- WHEN it is searched for words of proof, guarantee and certification, for an install from the package registry, and for the parts that are not built
- THEN the only ones found are where the page says what is not proven
- CHECK: `npx vitest run tests/site/claims.test.ts -t "the page uses words of proof only to deny them, and names nothing unbuilt"`

### Criterion: The method has its one name
Serves: The method's name
The page SHALL write the practice as "intent-driven development", SHALL write "Intent-Driven Development" only as the link to intentdrivendevelopment.org, and SHALL NOT use the abbreviation or the workflow's earlier name.

#### Scenario: Every spelling on the page
- GIVEN everything written for the page
- WHEN each spelling of the method is read
- THEN the practice is in lowercase, the framework is a link to its site, and neither other name is found
- CHECK: `npx vitest run tests/site/claims.test.ts -t "the method is written one way and the framework is linked"`

### Criterion: One place for each name
Serves: Names are kept in one place
The command name and the repository's address SHALL each be written once, in the page's settings, and changing one there SHALL change it everywhere on the page.

#### Scenario: Another name and address
- GIVEN settings with another command name and another address
- WHEN the page is generated
- THEN the new ones are everywhere and the old ones nowhere, and the page's source holds neither
- CHECK: `npx vitest run tests/site/page.test.ts -t "the command name and the address come from the settings alone"`

### Criterion: Nothing comes from another host
Serves: Static and self-contained
What is served SHALL be files committed to this repository, SHALL load nothing from another host, SHALL set no cookie and hold no analytics, and SHALL forbid the browser both loads from other hosts and scripts written into the page.

#### Scenario: What the page loads
- GIVEN the files that are served
- WHEN everything the page, its style and its scripts load is listed
- THEN each is one of the served files, no script sends a request or sets a cookie, and the headers allow only the page's own files
- CHECK: `npx vitest run tests/site/static.test.ts -t "the page loads only its own files, sets no cookie and sends no request"`

#### Scenario: An address that does not exist
- GIVEN a visitor who opens an address the site does not have
- WHEN the page for that is shown
- THEN it says so, links to the front page, and is kept out of search
- CHECK: `npx vitest run tests/site/static.test.ts -t "an unknown address gets a page that links home"`

## Constraint Checks

### Constraint: The package does not change
- CHECK: `npx vitest run tests/site/static.test.ts -t "the npm package holds nothing from the site and no new dependency"`
- BASELINE: the package never held the site; the check keeps it out from now on

## Assumptions

### Assumption: The page shows ivk before ivk exists
The rename (the change `product-name`) is approved and not built, and the intent says a visitor types `ivk`. The outputs are recorded from the tool as it is and shown with the page's command name in place of the present one, because the rename changes nothing else in them. The comparison accepts either name, so building the rename does not break the page.

### Assumption: Looks are judged in a browser by hand
A check reads the structure, the colours and the layout rules. Whether the page looks right at a given width, and how a screen reader reads it aloud, is seen in a browser and written in the pull request, because the project has no browser in its tests and may not add a dependency.

### Assumption: A small script writes the page
The intent asks for names in one place and for plain files committed as they are served. A script in the repository writes the served page from its source, the settings and the recorded outputs; nothing is generated when the page is deployed.
