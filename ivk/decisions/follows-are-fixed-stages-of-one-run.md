# Decision: Follows are fixed stages of one run

Change: archive-follows-main
Date: 2026-12-22
Applies to: project

## Chosen
The archive workflow holds its first attempt and each follow as a fixed set of jobs (four attempts of five jobs, then a report job), with the per-attempt values in a one-entry job matrix and the steps shared by YAML aliases.

## Reason
A workflow cannot loop; a fixed layout keeps the push credential in one job per attempt, and a matrix keeps the per-attempt values out of the environment the tests run in.

## Rejected
A reusable workflow called once per attempt (a new file the guard does not protect would hold the credential's job); dispatching a new run per follow (a run that dispatches needs a credential that may start workflows, and the queue order would depend on GitHub's pending-run replacement); job-level env for the parameters (it reaches the tests).

## Checks
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"`
