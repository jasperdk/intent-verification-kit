# Spec delta: first-run

## ADDED Criteria

### Criterion: Hooks name the policy a public repository needs
Serves: A public repository is told what lets the guard start
`hooks install` and `hooks status` SHALL, when the project holds the guard workflow after the command, say that a public repository on GitHub needs an Actions policy that allows `pull_request_target` for `.github/workflows/ivk-guard.yml`, that a private repository needs none, where the policy is created (Settings, Actions, Policies), and link the section of the hooks documentation that holds it. They SHALL keep their exit codes, and SHALL say nothing of it where the project holds no guard workflow.

#### Scenario: The guard workflow is installed
- GIVEN a project
- WHEN the person installs the hooks and reads their status
- THEN both name the Actions policy, `pull_request_target`, the guard workflow's path, a public repository, where to create the policy and the documentation's section, and exit as before
- CHECK: `npx vitest run tests/first-run/actions-policy.test.ts -t "hooks name the actions policy a public repository needs"`

#### Scenario: No guard workflow
- GIVEN a project whose hooks are installed and whose guard workflow is then removed
- WHEN the person reads the hooks' status
- THEN it reports the workflow as missing and says nothing of the Actions policy
- CHECK: `npx vitest run tests/first-run/actions-policy.test.ts -t "no guard workflow, no policy note"`

### Criterion: The hooks page lists the policy beside branch protection
Serves: A public repository is told what lets the guard start
The hooks documentation SHALL, in the steps that follow installing the hooks and beside the branch protection steps, say that a public repository needs the policy and a private one does not, name where it is created in the settings, and give the API request that creates it: `POST /repos/{owner}/{repo}/actions/policies` with `"target": "actions"`, the guard workflow as the only included path and a `restrict_action_events` rule that allows `pull_request_target`, as in the policy this repository uses. The README's limit on the required check SHALL name the policy, and the README stays within its line limit.

#### Scenario: The pages
- GIVEN the hooks documentation, the `hooks` command page and the README
- WHEN they are read
- THEN the hooks page holds the policy beside the branch protection steps, with the settings path and the request body, the command page names the note, and the README's limit names the policy
- CHECK: `npx vitest run tests/first-run/actions-policy.test.ts -t "the hooks page lists the actions policy"`

## ADDED Assumptions

### Assumption: The body of the policy that works
The documentation prints the body of this repository's working policy, as issue #574 gives it, `"target": "actions"` included, and says that it follows that policy. GitHub's REST reference for creating a repository policy documents `name`, `enforcement`, `conditions` and `rules`, and names `target` only in the response; the body with it is the one form known to work.

### Assumption: Only the guard workflow is allowed the event
The policy includes only `.github/workflows/ivk-guard.yml` and allows only `pull_request_target`, the one event that workflow runs on. A rule that restricts events is an allow list for the workflows it targets, so a wider path would block other events of other workflows, and a wider event list would allow more than the guard needs.

### Assumption: The note does not ask GitHub
Whether a repository is public, or already has the policy, is known only to GitHub, and `hooks status` reads only the project's files. The note is printed wherever the guard workflow is there, worded for a public repository, and `--json` gains no field for it: it is the same for every project.
