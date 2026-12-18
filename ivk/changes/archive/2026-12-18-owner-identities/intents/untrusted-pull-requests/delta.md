# Delta: untrusted-pull-requests

## MODIFIED Constraints

### Constraint: Nothing gets weaker
Today's findings and refusals remain. The guard's job gains no rights, except read-only access to what GitHub records about a pull request, where `owner-identities` needs it to see who added the label. The label covers zone findings as today; of the new kinds it covers only a weaker default.

## REPLACED Out of Scope

What still cannot be held:

- The label covers what is pushed after it: the owner merges what they read. Where a project names its owners, `owner-identities` ends that when someone else pushes.
- Look-alike letters are not marked.
- The guard binds only as a required check, and another workflow may use its name: the documentation says what to set.
- The hook does not follow scripts, aliases, variables or settings.
