# base-refs

## Intent

The guard and other steps of the kit take the base of a comparison, or the default
branch, as a short ref name such as `origin/main`. Git resolves a short name through
several kinds of ref in a fixed order, and a remote-tracking branch is not the first
kind it tries, so a ref of another kind with the same short name is read in its place.
The guard then compares a pull request with a commit that is not the base branch's,
the difference can be empty, and the guard passes without judging anything (issue
#843). Success: every step of the kit's code that takes a base, apart from the two
places left to the owner (see What Is Not Protected), reads exactly the ref it means, or
fails and says why; none of them ever passes on a commit it was not meant to read.

## Domain Context

- **Base name:** the ref a step compares with, as its caller names it: the guard's
  `<base>`, `ivk verify --replay --since <ref>`, the `--base` of `scripts/ci-scope.mjs`
  and `scripts/pending-reinstall.mjs`, the pre-push hook's base, and the default branch
  (`origin/HEAD`) that `gate`, `status` and the hooks read the risk policy from.
- **Strict reading:** a base name is read as exactly one ref, peeled to a commit. A
  name whose first segment is a configured remote (`<remote>/<branch>`) is read only as
  `refs/remotes/<remote>/<branch>`; any other name (`main`, `feature/x`) only as the
  local branch `refs/heads/<name>`; a full ref name (`refs/…`) as itself; a full commit
  hash as that commit. An abbreviated hash is refused. In every case a look-alike ref
  that shares the name makes it fail.
- **Look-alike ref:** a ref of another kind whose short name equals a base name.

## Outcomes

### Outcome: The guard judges against the base branch

`ivk guard <base>` reads its base strictly. When the base name does not resolve that
way, or a look-alike ref shares its name, the guard fails with exit `2` and judges
nothing; it never passes. Projects keep their copy of `ivk-guard.yml` unchanged.

### Outcome: Every other step reads its base the same way

`ivk verify --replay --since`, `scripts/ci-scope.mjs`, `scripts/pending-reinstall.mjs`,
the pre-push hook and the default-branch reads behind `gate`, `status` and the hooks
resolve a base name by the strict reading, through one shared function, and fail in the
same cases. The pull request lists each place that takes a base or a ref by name, what
it did before and what it does now, including places that needed no change (the review
check and the review-approval job, which work from commit hashes) and the two places
left to the owner (see What Is Not Protected).

### Outcome: A failure says what it found

A refusal names the base name, says whether it did not resolve or which kinds of ref
share it, and says how to put it right (fetch the branch, or delete the look-alike ref).

### Outcome: Each place is tested with a look-alike ref

For each place this change alters, a test in a temporary repository plants a look-alike ref and shows the
step fails, not passes, and a second shows it still works with a plain remote-tracking
branch or a commit hash.

### Outcome: Projects are told to guard their tags

The documentation tells projects that use the kit to restrict who may create, move and
delete tags on the hosting service, as a second line beside the strict reading.

## Constraints

### Constraint: Fail closed

A base name that does not resolve strictly, or that a look-alike ref shares, is never
read another way and never turned into a pass, a skipped step or a narrower run.

### Constraint: No workflow edit is needed

The fix is in the kit's code and scripts. The arguments the workflows pass today
(`origin/$BASE_REF`, a full commit hash) keep working, and no project has to copy a new
workflow file. A local branch name given today (`ivk guard main`, `--base main`, the
pre-push hook's `--base`) keeps working, read as that local branch; callers and tests
that pass an abbreviated hash change to a full one. The `ci.yml` patch handed to the
owner lies outside this change.

### Constraint: The way in stays in the tests

The intent, the spec, the documentation, commit messages and the pull request describe
the finding by category. The exact refs that stand in for a base appear only in tests.

### Constraint: One reading, used everywhere

Every place this change alters resolves a base through the same function, so a step added later, such as
`ivk verify --affected --since` of the open change `verify-affected`, takes it too.
*My call.*

## What Is Protected

- The base commit of `ivk guard`, locally and in `ivk-guard.yml`
- The base commit of `ivk verify --replay --since`
- The base of `scripts/ci-scope.mjs` and `scripts/pending-reinstall.mjs`
- The base of the pre-push hook
- The default branch that `gate`, `status` and the hooks read the risk policy from

## What Is Not Protected

- The archive job's read of the branch after a push: its file is the owner's, and this change hands over the proposed edit as a patch for the owner to land separately on main; until it is in, the tag rule on the hosting service covers it
- The judge's code that `ci.yml` extracts from the base: its file is the owner's, and this change hands over the proposed edit as a patch for the owner to land separately on main; until it is in, the tag rule on the hosting service covers it

- A remote-tracking branch that is itself moved in the local clone; the hooks refuse the git commands that do it, and the hosting service's branch rules guard the remote
- A base name that is wrong at its source, such as a workflow that names the wrong branch
- The review check, which reads the hosting service's API by commit hash and is unchanged
- The hosting service's tag rules, which are the owner's setting; the kit only documents them

## Out of Scope

Editing any file under `.github/workflows/` or `scripts/archive-job.mjs` (the owner
lands those edits from the handed-over patches), changing the review check, and setting the
hosting service's tag or branch rules. Refs a person names to `ivk` for other purposes
than a comparison base are not changed.

## Ethical Considerations

Owners rely on the guard to keep their decisions theirs; a guard that passes without
judging takes that control away silently, which is worse than a failure. A strict
reading can fail a run in a clone that happens to hold a look-alike ref for an innocent
reason; the message says how to clear it, and a blocked run is the safe error. The
finding is described by category so the public record does not hand out the way in.
