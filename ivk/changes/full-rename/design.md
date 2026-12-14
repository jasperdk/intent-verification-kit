# Design: full-rename

## Two pull requests

The guard that judges a pull request is the base branch's. Today's guard finds no project once the folder has moved, so it has to learn the move first.

1. **The guard and the hook learn the move.** With the tests of the items they serve, and a red run of those items before the code. Nothing moves yet.
2. **The move.** The folder and the capability by `git mv`, the code by one constant, everything else by the sweep, then the archive. With the tests of the other items, and a second red run before their code.

A change needs every new item seen red before its code. The items of the first pull request are red in the first red run; those of the second in the second, made on `main` after the first is merged and before the move's code. A replay runs today's tests on the code at red, and code from before the move reads the old folder. So a change of another worker is not between its red run and its archive while the second pull request is open.

## The folder's two names

`src/project.ts` holds the pair: the folder the code uses, and the other one. The first pull request keeps `openintend` as the folder the code uses; the second turns the pair round. Everything that names the folder uses the constant.

## The guard

Where the base and the head disagree about the folder's name, the guard does not judge the head's checkout. It makes its own copy of the head commit, from git's objects, and gives the folder there the name the base has. The capability `openintend`, under its new name `ivk`, is named back the same way. Every rule then runs as it always does, and each finding names the path as it is in the pull request.

It makes that copy only when all of these hold. Otherwise it fails, with or without the label, and says which one is not met:

- The base branch's tip, not only the commit the branch started from, still has the project under the old name. Where the tip has it under the new name, the answer is to merge the default branch.
- The new folder is a plain folder, and nothing in it is a link or a submodule.
- Nothing is left under the old name, and no other entry differs from either name only in capitals.
- The checkout of the folder is what is committed.
- The guard workflow is a plain file under its new name, with exactly the text the new version writes, and nothing is left under the old name.
- The capability `ivk` did not exist on the base, and `openintend` is gone on the head.

A move back, or to a third name, is no move the guard knows: it fails.

The guard workflow under its new name is `.github/workflows/ivk-guard.yml`, and the pull request's checkout is `.ivk-pr`. The command a hook runs may change from the old name to the new one, and only so.

## The hook

It protects the project folder under both names, whichever the project has, and reads a change's approval from the folder that is there. The guard workflow is protected under both names.

## The second pull request

- The message for an old project, from where the project is found. `hook` and `guard` go on.
- `ledger --check` reads `openintend` in lines from before the move as `ivk`.
- A replay finds the base's red runs under the old folder where the base has it.
- `hooks install` and `init` replace what the old version installed, the workflow under its old name included.
- The sweep: the scripts of `product-name`, run twice in a scratch copy before they run here.

## Alternatives

- **A new folder name in the guard's rules.** Every rule would need both names, and a rule that missed one would open a hole. Viewing the head under the base's name keeps every rule as it is.
- **Judging the checkout.** Attributes and filters in the pull request could make the checkout differ from what is merged. A copy from git's objects is what is merged.
