# Delta: guard-hardening

## MODIFIED Constraints

### Constraint: No finding is lost
Every finding the guard reports today it still reports, and every call the hook
refuses today it still refuses, with three exceptions. The build commands pass while
the hook's code cannot load. An intent gate that the pull request's own archive closed
in another change, whose files are untouched, is reported as a notice and does not
fail the check. And the hook lets an agent edit the files under `intents/` of a change
whose intent gate is closed because another archive altered an item it names; a person
still has to approve that change again.
