# Spec delta: owner-step-publishing

## MODIFIED Criteria

### Criterion: The publish command reads the step as JSON
Serves: A publish command gets the step as JSON on stdin
The publish command SHALL run once per run of an owner step, from the project root, and
read on stdin one JSON object with the keys `version` (`1`), `step`, `changes`, `files`,
`subject`, `body` and `branch`, in that order. `files` SHALL be the files the `github`
route would commit, relative to the project root; `subject`, `body` and `branch` SHALL
be those the `github` route would use. The step SHALL leave the written files as written.

#### Scenario: The payload of an approval
- GIVEN two equal projects in a subfolder of a repository, one that publishes with a command and one with the `github` route
- WHEN the owner approves in both, from a folder below the project root
- THEN the command ran in the project root and read the step, the change and the one written file, and its subject, body and branch are those of the pull request of the other
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"`

#### Scenario: A change new to the default branch
- GIVEN a change whose folder is not on the default branch, with a design in it
- WHEN the owner approves it
- THEN `files` holds its `change.yaml` and its intent file, the body says the change is opened, and the step names the design as not published
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"`

#### Scenario: Every owner step
- GIVEN projects that publish with a command
- WHEN the owner runs `approve --all` for two changes, `accept`, `verdict` and `override`
- THEN each ran the command once, with its own step name, its changes, its written files and its subject
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"`
- BASELINE: each has named itself this way since `publish-providers`; only the removed review left the check

#### Scenario: A branch name already taken
- GIVEN the branch `owner-step/c1-intent` exists
- WHEN the owner approves `c1`
- THEN the payload names `owner-step/c1-intent-2`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"`
