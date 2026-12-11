# Fidelity: landing-page

Verified: run 5 at 2026-12-10T23:49:48.261Z, 24 of 24 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| landing-page | outcome | A visitor knows what it is and how to start | The first screen says what it is and where to start, The page tells who does what, from approval to verdict, The install steps are the documented ones | passed | yes |  |  |
| landing-page | outcome | What the page shows is real | Every command exists, Every output is what the tool prints | passed | yes |  |  |
| landing-page | outcome | The limits are on the page | The limits are stated | passed | yes |  |  |
| landing-page | outcome | Everyone can read it | A screen reader and a keyboard find their way, Text is legible in light and in dark, It fits a phone and needs no JavaScript | passed | yes |  |  |
| landing-page | outcome | It stays out of search until it is announced | The page is not indexed before it is announced, The owner is told how to run the page | passed | yes |  |  |
| landing-page | criterion | The first screen says what it is and where to start | The opening of the page | passed | yes |  |  |
| landing-page | scenario | The opening of the page | `npx vitest run tests/site/page.test.ts -t "the first screen says what it is and links to the install steps and the repository"` | passed | yes | new | run 2 |
| landing-page | criterion | The page tells who does what, from approval to verdict | The steps in order | passed | yes |  |  |
| landing-page | scenario | The steps in order | `npx vitest run tests/site/page.test.ts -t "the steps run from the approval to the verdict, each with who takes it"` | passed | yes | new | run 2 |
| landing-page | criterion | The install steps are the documented ones | The page and the README | passed | yes |  |  |
| landing-page | scenario | The page and the README | `npx vitest run tests/site/page.test.ts -t "the install steps are the README's, with the page's names and no comments"` | passed | yes | new | run 2 |
| landing-page | criterion | Every command exists | The commands on the page | passed | yes |  |  |
| landing-page | scenario | The commands on the page | `npx vitest run tests/site/page.test.ts -t "every command and option on the page is in the CLI's help"` | passed | yes | new | run 2 |
| landing-page | criterion | Every output is what the tool prints | The handover example is run again, The tool has changed and the page has not, The page is made from what was recorded | passed | yes |  |  |
| landing-page | scenario | The handover example is run again | `npx vitest run tests/site/excerpts.test.ts -t "every recorded output is what the tool prints for the handover example"` | passed | yes | new | run 2 |
| landing-page | scenario | The tool has changed and the page has not | `npx vitest run tests/site/excerpts.test.ts -t "a changed word, exit code or line is reported, a new date or hash is not"` | passed | yes | new | run 2 |
| landing-page | scenario | The page is made from what was recorded | `npx vitest run tests/site/page.test.ts -t "the served page is the one its source and the recorded output give"` | passed | yes | new | run 2 |
| landing-page | criterion | The limits are stated | The section on limits | passed | yes |  |  |
| landing-page | scenario | The section on limits | `npx vitest run tests/site/page.test.ts -t "the limits section states the four limits and the verdict"` | passed | yes | new | run 2 |
| landing-page | criterion | A screen reader and a keyboard find their way | The structure of the page | passed | yes |  |  |
| landing-page | scenario | The structure of the page | `npx vitest run tests/site/page.test.ts -t "the page has a structure a screen reader and a keyboard can follow"` | passed | yes | new | run 2 |
| landing-page | criterion | Text is legible in light and in dark | The colours of both themes, At the limit and just under it | passed | yes |  |  |
| landing-page | scenario | The colours of both themes | `npx vitest run tests/site/style.test.ts -t "every text colour has enough contrast in light and in dark"` | passed | yes | new | run 2 |
| landing-page | scenario | At the limit and just under it | `npx vitest run tests/site/style.test.ts -t "a contrast of 4.5 to 1 is enough, and just under it is not"` | passed | yes | new | run 2 |
| landing-page | criterion | It fits a phone and needs no JavaScript | JavaScript turned off, A narrow screen | passed | yes |  |  |
| landing-page | scenario | JavaScript turned off | `npx vitest run tests/site/page.test.ts -t "without JavaScript the content is there and no dead control shows"` | passed | yes | new | run 2 |
| landing-page | scenario | A narrow screen | `npx vitest run tests/site/style.test.ts -t "the layout follows the width of the screen, and long commands wrap"` | passed | yes | new | run 2 |
| landing-page | criterion | The page is not indexed before it is announced | Before the announcement, After the announcement | passed | yes |  |  |
| landing-page | scenario | Before the announcement | `npx vitest run tests/site/search.test.ts -t "before it is announced the page says noindex and crawlers may read it"` | passed | yes | new | run 2 |
| landing-page | scenario | After the announcement | `npx vitest run tests/site/search.test.ts -t "once it is announced only the noindex line is gone"` | passed | yes | new | run 2 |
| landing-page | criterion | The owner is told how to run the page | The notes | passed | yes |  |  |
| landing-page | scenario | The notes | `npx vitest run tests/site/search.test.ts -t "the notes say how to preview, regenerate, deploy, redirect www and announce"` | passed | yes | new | run 2 |
| landing-page | criterion | Every claim has a source | The sources still say it, A claim that is not listed | passed | yes |  |  |
| landing-page | scenario | The sources still say it | `npx vitest run tests/site/claims.test.ts -t "every listed claim is on the page and its source still says it"` | passed | yes | new | run 2 |
| landing-page | scenario | A claim that is not listed | `npx vitest run tests/site/claims.test.ts -t "a paragraph without a source is reported, and the page has none"` | passed | yes | new | run 2 |
| landing-page | criterion | The page promises nothing the tool does not do | Words that promise too much | passed | yes |  |  |
| landing-page | scenario | Words that promise too much | `npx vitest run tests/site/claims.test.ts -t "the page uses words of proof only to deny them, and names nothing unbuilt"` | passed | yes | new | run 2 |
| landing-page | criterion | The method has its one name | Every spelling on the page | passed | yes |  |  |
| landing-page | scenario | Every spelling on the page | `npx vitest run tests/site/claims.test.ts -t "the method is written one way and the framework is linked"` | passed | yes | new | run 2 |
| landing-page | criterion | One place for each name | Another name and address | passed | yes |  |  |
| landing-page | scenario | Another name and address | `npx vitest run tests/site/page.test.ts -t "the command name and the address come from the settings alone"` | passed | yes | new | run 2 |
| landing-page | criterion | Nothing comes from another host | What the page loads, An address that does not exist | passed | yes |  |  |
| landing-page | scenario | What the page loads | `npx vitest run tests/site/static.test.ts -t "the page loads only its own files, sets no cookie and sends no request"` | passed | yes | new | run 2 |
| landing-page | scenario | An address that does not exist | `npx vitest run tests/site/static.test.ts -t "an unknown address gets a page that links home"` | passed | yes | new | run 2 |
| landing-page | constraint | No claim without a source | Every claim has a source, The page promises nothing the tool does not do | passed | yes |  |  |
| landing-page | constraint | The method's name | The method has its one name | passed | yes |  |  |
| landing-page | constraint | Names are kept in one place | One place for each name | passed | yes |  |  |
| landing-page | constraint | Static and self-contained | Nothing comes from another host | passed | yes |  |  |
| landing-page | constraint | The package does not change | `npx vitest run tests/site/static.test.ts -t "the npm package holds nothing from the site and no new dependency"` | passed | yes | baseline | baseline |
| landing-page | assumption | The page shows ivk before ivk exists |  |  | yes |  |  |
| landing-page | assumption | Looks are judged in a browser by hand |  |  | yes |  |  |
| landing-page | assumption | A small script writes the page |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- landing-page / constraint / The package does not change: the package never held the site; the check keeps it out from now on

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/site/page.test.ts -t "the first screen says what it is and links to the install steps and the repository"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "the steps run from the approval to the verdict, each with who takes it"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "the install steps are the README's, with the page's names and no comments"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "every command and option on the page is in the CLI's help"` | passed | 0 | 3456 ms | 1 |
| `npx vitest run tests/site/excerpts.test.ts -t "every recorded output is what the tool prints for the handover example"` | passed | 0 | 3680 ms | 1 |
| `npx vitest run tests/site/excerpts.test.ts -t "a changed word, exit code or line is reported, a new date or hash is not"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "the served page is the one its source and the recorded output give"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "the limits section states the four limits and the verdict"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "the page has a structure a screen reader and a keyboard can follow"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/site/style.test.ts -t "every text colour has enough contrast in light and in dark"` | passed | 0 | 597 ms | 1 |
| `npx vitest run tests/site/style.test.ts -t "a contrast of 4.5 to 1 is enough, and just under it is not"` | passed | 0 | 614 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "without JavaScript the content is there and no dead control shows"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/site/style.test.ts -t "the layout follows the width of the screen, and long commands wrap"` | passed | 0 | 596 ms | 1 |
| `npx vitest run tests/site/search.test.ts -t "before it is announced the page says noindex and crawlers may read it"` | passed | 0 | 589 ms | 1 |
| `npx vitest run tests/site/search.test.ts -t "once it is announced only the noindex line is gone"` | passed | 0 | 596 ms | 1 |
| `npx vitest run tests/site/search.test.ts -t "the notes say how to preview, regenerate, deploy, redirect www and announce"` | passed | 0 | 607 ms | 1 |
| `npx vitest run tests/site/claims.test.ts -t "every listed claim is on the page and its source still says it"` | passed | 0 | 612 ms | 1 |
| `npx vitest run tests/site/claims.test.ts -t "a paragraph without a source is reported, and the page has none"` | passed | 0 | 598 ms | 1 |
| `npx vitest run tests/site/claims.test.ts -t "the page uses words of proof only to deny them, and names nothing unbuilt"` | passed | 0 | 598 ms | 1 |
| `npx vitest run tests/site/claims.test.ts -t "the method is written one way and the framework is linked"` | passed | 0 | 595 ms | 1 |
| `npx vitest run tests/site/page.test.ts -t "the command name and the address come from the settings alone"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/site/static.test.ts -t "the page loads only its own files, sets no cookie and sends no request"` | passed | 0 | 591 ms | 1 |
| `npx vitest run tests/site/static.test.ts -t "an unknown address gets a page that links home"` | passed | 0 | 591 ms | 1 |
| `npx vitest run tests/site/static.test.ts -t "the npm package holds nothing from the site and no new dependency"` | passed | 0 | 905 ms | 1 |

## Dropped checks

None.

## Failures

None.
