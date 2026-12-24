# Spec delta: untrusted-pull-requests

## ADDED Criteria

### Criterion: A linked change folder is no change
Serves: A change folder is a plain folder
Every list of open changes (`ivk status`, `ivk verify`, `ivk validate`, the request check and the guard) SHALL leave out an entry directly under `ivk/changes/`, other than `archive`, that is a link, and they SHALL list the same open changes. A command that names such an entry SHALL exit `2`, saying the change folder is a link. `validate` SHALL report it as an error.

#### Scenario: The lists agree
- GIVEN a project with one plain change folder and one change folder that is a link to a folder inside the project, both naming a request
- WHEN `status`, `verify`, `validate`, the request check and the guard list the open changes
- THEN each lists the plain change only, and `validate` reports the link as an error
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "every list leaves out a linked change folder"`

#### Scenario: A command that names it
- GIVEN the same project
- WHEN `status`, `gate`, `verify`, `loop`, `block` and `archive` name the linked change
- THEN each exits `2`, saying the change folder is a link and to put the folder itself there
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a command that names a linked change folder exits 2"`

### Criterion: A link the pull request adds in the project folder is a finding
Serves: Nothing in the project folder is a link
The guard SHALL fail, with or without the label, when the pull request makes the project folder, or any folder or file in it, a link the base did not have, also one that leads inside the project to the same contents. It SHALL leave a link the base already holds as today.

#### Scenario: A change folder replaced by a link to the same contents
- GIVEN an open change, with and without an approval
- WHEN a pull request moves its folder elsewhere inside the project and puts a link in its place, changing no file
- THEN the guard reports the link with its path, with and without the label
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a change folder replaced by a link inside the project is a finding"`

#### Scenario: A link with an edit behind it
- GIVEN an approved open change with a loop record
- WHEN a pull request puts a link in place of its folder and edits an approved file, `loop.yaml` or `refused.yaml` behind it
- THEN the guard reports the link beside the finding of the edit, and the label covers neither the link nor an edit of a record
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link beside an edit behind it"`

#### Scenario: At every level of the project folder
- GIVEN a project
- WHEN a pull request turns the project folder, `ivk/changes`, a canonical intent's folder and a file inside a change folder, each in turn, into a link inside the project
- THEN each is reported, with and without the label
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link inside the project is reported at every level of the project folder"`

#### Scenario: A link the base holds
- GIVEN a base whose change folder is already a link inside the project
- WHEN a pull request changes a file elsewhere
- THEN the guard reports no link finding, and `validate` on the head reports the linked change folder
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link the base already holds is left to validate"`

#### Scenario: A request behind a link the base holds
- GIVEN a base whose change folder is already a link inside the project, under a policy that requires a request, and a zone
- WHEN a pull request names a request in the change.yaml behind the link that does not count, and edits code in the zone
- THEN the guard reports that the request does not count, and the zone work as covered by no change
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a request behind a link the base holds is still judged"`

## MODIFIED Criteria

### Criterion: Honest history passes
Serves: Honest work passes as before
The new rules SHALL report nothing for any pull request merged into this repository's default branch before this change, the finding for a link in the project folder included.

#### Scenario: Every merged pull request
- GIVEN every merge on the default branch's first-parent line, with the commit it started from and the tip it was merged into
- WHEN the new rules judge each: the tip's zones, commands, publish route, hooks and defaults, links (also links inside the project in the project folder), submodules and package folders, and the characters a prompt marks in each version of the project folder's text
- THEN none of them reports anything
- BASELINE: these pull requests were merged with no finding
- CHECK: `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"`

## ADDED Constraint Checks

### Constraint: Findings behind a link stay
- BASELINE: an edit of `refused.yaml`, `loop.yaml` or an approved file through a linked change folder is a finding today; the `refused.yaml` tests in `tests/ci-guard.test.ts` are not changed
- The guard SHALL judge these files by their paths under `ivk/changes/<id>/`, read through the link, not only for the changes in its list of open changes, which leaves a linked change folder out
- CHECK: `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "findings behind a linked change folder stay"`
