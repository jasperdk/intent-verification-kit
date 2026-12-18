# Decision: The guard asks GitHub with gh

Change: owner-identities
Date: 2026-12-18
Applies to: project

## Chosen
the guard command asks the GitHub API through the `gh` program, synchronously, and only when the label is on and the base branch names owners; `guard()` stays pure.

## Reason
commands return a `CommandResult` synchronously, `gh` is on GitHub's runners and already the program owner steps publish with, and no dependency is added.

## Rejected
`fetch` in the command, which would make the guard asynchronous for every caller; a facts file named by an environment variable, which an agent could set.

## Checks
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"`
