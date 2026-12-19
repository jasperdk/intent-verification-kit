# Spec delta: close-in-one-pr

## MODIFIED Criteria

### Criterion: A refused archive stays queued with its reason
Serves: A refused archive is reported, not lost
When a queued change is refused on the default branch, the job SHALL keep nothing of its
archive, leave the change open and queued, commit a refusal record with the reason and the
queuing commit outside the queue record, still push the archives of the other changes that
passed, exit non-zero and name the reason. `ivk status <change>` SHALL show the reason and
the next step while the record names the current queuing commit: the agent's fix, or the
owner's step when a standing block, a spent budget, a loop without progress or a gate that
waits for the owner comes first. A refusal already
recorded SHALL make the job commit and push nothing.

#### Scenario: Main moved a named item
- GIVEN a queued change whose named item another archive altered after it was queued
- WHEN the job runs and `ivk status <change>` is asked
- THEN the job fails naming the item, and status shows the refusal and, since the item's move closed the change's intent gate, the owner's step to approve again rather than the agent's fix
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"`

#### Scenario: Re-queued after a squash landing
- GIVEN a change the job refused because its queuing commit is a squash, and nothing else about the change moved, so its passing run is still reusable
- WHEN the agent runs `ivk archive <change> --queue` on a new branch from the default branch
- THEN the queue record changes, so the pull request that carries it makes a new queuing commit
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"`

#### Scenario: One refused, one archived
- GIVEN two queued changes, the first of which `archive` refuses
- WHEN the job runs
- THEN the push holds the refusal record of the first and the archive of the second, the queue record of the first is unchanged, and the job exits non-zero naming the first
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"`

#### Scenario: The same refusal again
- GIVEN a refusal record for the current queuing commit
- WHEN the job runs again and is refused for the same reason
- THEN it commits nothing and pushes nothing
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"`

#### Scenario: A refused change whose loop is blocked
- GIVEN a refused queued change with a refusal record for its current queuing commit and a standing block
- WHEN `ivk status <change>` is asked
- THEN it shows the refusal and the owner's step, to read the block
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"`
