# Design: strict-base

## Approach

One module, `src/guard/base-ref.ts`, reads a base name the strict way and returns a
commit or a refusal. Every place the change alters asks it once, at the start, and from
then on passes only the commit hash to git, so no later git call resolves a short name
again. It lives under `src/guard/`, a `force_high` zone, because the guard depends on it.

## The reader

`readBase(run, name)`: `run(args)` is the caller's own git (stdout on exit `0`, else
`null`), so the guard keeps its cleaned environment and the scripts keep their working
folder.

1. A name that starts with `-`, is empty, or that `git check-ref-format --allow-onelevel`
   refuses (and that is no full hash) is refused.
2. The ref it means: a full hash of the repository's object format is a commit; a name
   under `refs/` is itself; a name whose first segment is a remote `git remote` lists is
   `refs/remotes/<name>`; any other name is `refs/heads/<name>`.
3. Look-alikes: every ref git's own short-name rules would try for the name, other than
   the one it means, is looked up exactly (`git show-ref --verify` for names under
   `refs/`). For the name itself outside `refs/` the refusal is by existence: it counts when
   git takes the name as itself, or when a file of that name is in the repository's git
   folder or its common folder, whatever the installed git would do with the name. A
   security check does not rest on one git version's behaviour; whether git reads such a
   name was left unverified on purpose. Any found is a refusal that names its kind and its
   full name.
4. The ref it means is read exactly (`git show-ref --verify --hash`) and peeled to a
   commit. Missing is a refusal that says it did not resolve, and for an all-hex name
   that an abbreviated hash is refused.

`readDefaultBranch(run)`: the target of `refs/remotes/origin/HEAD` (read by
`symbolic-ref`, full name), checked for look-alikes of both its full name and its short
name (`origin/<branch>`), then read as above. No `origin/HEAD`, or a target that does
not exist, is "no default branch" as before; a look-alike is a refusal.

The reader asks git for its view of the repository once per git function it is given: one
`rev-parse` (object format and the two git folders), one `for-each-ref` (every ref under
`refs/` with its object) and one `git remote`. Look-alikes under `refs/` are matched in that
listing, not one git process each. The hooks run it on every call within a shared time
budget: one hook call measured about 470 ms on `main` and about 670 ms with the reader
(about 930 ms before the view).

A refusal carries `problem` and `fix` (fetch the branch, delete the other ref, or give a
full hash). Each caller turns it into its own failure:

| Place | Before | After |
|---|---|---|
| `ivk guard <base>` (`src/commands/guard.ts`) | `merge-base`/`rev-parse` on the name | read once; a refusal is exit `2`, nothing judged |
| `ivk verify --replay --since` (`src/verify/replay.ts`) | same | a refusal is exit `2` (`UsageError`) |
| `scripts/ci-scope.mjs --base` | `merge-base` on the name | a refusal is "the paths could not be read": class `code`, nothing skipped |
| `scripts/pending-reinstall.mjs --base` | `ls-tree`/`show`/`diff` on the name | a refusal is exit `2` |
| pre-push hook | runs `ivk guard <base>` | unchanged text; the guard's reading covers it |
| `defaultBranch()` (`src/archive/default-branch.ts`): `gate`, `status`, `new`, carried edits, `archive` follow and undo | short name from `--abbrev-ref`, then read by short name | `readDefaultBranch`; returns name and commit, git is given the commit; a refusal throws `UsageError` (exit `2`) |
| `src/hooks/intact.ts` (hook base commit) | `origin/HEAD` by short name | `readDefaultBranch`, then `refs/heads/main`, `refs/heads/master` strictly; a refusal throws, and the hook fails closed |
| `src/hooks/rules.ts` (machine hooks names) | full names | each strictly; a refusal throws, and the hook fails closed |

Places read and left as they are: the review check and the review-approval job (commit
hashes and the hosting service's API); the owner-step publishing code (full ref names
for its reads; the `git switch` line it prints is advice to a person, and the branch it
cuts is judged by the guard); `ivk hooks install --pre-push` (writes the name into the
hook, which the guard reads strictly).

## Left to the owner

`scripts/archive-job.mjs` (the branch read after a push) and `.github/workflows/ci.yml`
(the judge it extracts) are the owner's files. Their proposed edits are patches on a
branch of the implementer's own, not in this change's pull request.

## Scripts and the shared reader

`scripts/ci-scope.mjs` and `scripts/pending-reinstall.mjs` import the reader from
`../dist/guard/base-ref.js`, as `pending-reinstall.mjs` already imports from `dist/`. In
CI both run from the judge's build. A judge that cannot be built already makes the class
`code`.

## Tests

Every check is in one new file, `tests/base-refs.test.ts`, outside `tests/hooks/` and
away from the nested verify test. It builds temporary repositories with a configured
`origin`; the exact look-alike refs are only there.

## Out of scope

The two owner files above, the review check, the hosting service's rules, and
`ivk verify --affected --since` (change `verify-affected`), which takes `readBase` when it
is built.
