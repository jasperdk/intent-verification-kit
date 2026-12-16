# Spec delta: project-readme

## MODIFIED Criteria

### Criterion: Only the tool changes the README
Serves: Nobody edits it by hand
The hook SHALL refuse an edit of `ivk/README.md`, in any upper and lower case, under Rule 4, naming `ivk init`. The guard SHALL fail a pull request whose README differs both from the base branch's and from what the base branch's tool writes from the pull request's canonical files, with a message that says how to rewrite it after a format change. The label `owner-step` SHALL not waive it, and a finding the label waives, such as one for a path in a `force_high` zone, SHALL not turn it off.

#### Scenario: The hook
- GIVEN a project with a README
- WHEN an agent edits `ivk/README.md`, `ivk/readme.md` or the README by its absolute path
- THEN each edit is refused under Rule 4, and the message names `ivk init`
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the hook refuses an edit of the project README"`

#### Scenario: A hand edit
- GIVEN a base branch with a current README
- WHEN a pull request adds a line to it, empties it, or puts in the README of another project, with and without the label
- THEN the guard reports one finding on `ivk/README.md` each time
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a pull request that edits the README by hand"`

#### Scenario: A hand edit beside a finding the label waives
- GIVEN a base branch with a current README, a verified change at standard risk and a `force_high` zone over `ivk/intents/**`
- WHEN a pull request archives the change, which writes a canonical intent in the zone, and adds a line to the README by hand, with the label
- THEN the guard still fails it with one finding on `ivk/README.md`, while the zone finding is a notice
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "a finding the label waives does not turn off the README finding"`

#### Scenario: Written by archive, or left alone
- GIVEN a base branch with a verified change, and one whose README is stale
- WHEN a pull request archives the change, and one leaves the stale README as it is
- THEN the guard finds nothing in either
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the guard accepts a README the archive wrote, and one left unchanged"`

#### Scenario: A newer format
- GIVEN a base branch with a current README
- WHEN a pull request holds a README in format 2 that the base's tool does not write
- THEN the guard fails it and says to rewrite the README with `ivk init` in a pull request after the change is merged
- CHECK: `npx vitest run tests/project-readme/protect.test.ts -t "the guard fails a README the base branch's tool does not write and says to rewrite it after the change is merged"`
