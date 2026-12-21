# Delta: owner-identities

## ADDED Outcomes

### Outcome: GitHub says who marked a request
Where the base branch's policy requires a request, the guard asks GitHub what each request a pull request relies on is, where, who labelled it and who changed it when, and how it was closed, and judges it by the names on the base branch. *My call:* the guard workflow `ivk hooks install` writes then gets read access to issues, and nothing more.

## ADDED Constraints

### Constraint: Not knowing a request fails
If the guard cannot find out what a request is or who marked or changed it, it reports a finding that says why. No file, option or environment variable an agent can set makes a request count.
