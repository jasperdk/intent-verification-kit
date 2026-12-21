# Delta: owner-identities

## ADDED Outcomes

### Outcome: GitHub says who made a request
Where the base branch's policy has `request` at a class, the guard asks GitHub who opened each request a pull request relies on, who changed its title or text, and whether it was closed as not planned, and judges it by the names on the base branch. *My call:* the guard workflow `ivk hooks install` writes then gets read access to issues, and nothing more.

## ADDED Constraints

### Constraint: Not knowing a request fails
If the guard cannot find out who opened or changed a request, because it is gone, moved, in another repository or out of reach, it reports a finding that says why. No file, option or environment variable an agent can set makes a request count.
