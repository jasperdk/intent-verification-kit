# Design: publish-new-change

## Approach

The publishing of an owner step (`src/owner-step.ts`) learns one new case: an
approval of an intent-first change whose folder has no file on the default branch.
Everything else it does is unchanged. `approve` and `approve --all` tell it which
change folders they approved; the owner step decides, against the ref it publishes
on, which of them are new.

## Interfaces

- `FinishInput.opens?: string[]`: the project-relative folders of the intent-first
  changes whose intent the step approved. Only `approve` (flow 2) and `approve --all`
  pass it. `accept`, `verdict`, `fidelity --review`, `override` and earlier-workflow
  approvals do not, so they cannot open a change.
- `OwnerStep.opening(ref, written, input)`: for each folder in `opens` with no file
  under it at `ref` (`git ls-tree`), the folder is *opened*. It returns the opened
  folders, the extra files (the `intent.md` and `delta.md` of each capability folder
  under `<folder>/intents/`, the files `changeHashes` hashes and the prompt lists, from the snapshot
  taken before the approval was recorded, that is, as shown and compared), the files
  of the folder left behind, the list of every file the commit holds, and the body.
- `WROTE_ONLY`: the sentence of the pull request body about its files, exported so
  that the opening case can replace it with one that names the approved files too.

## Publishing (`publish`)

After the fetch, `opening` is computed against the tip. For an opened folder:

- its paths are taken out of `madeOn`, so a missing `change.yaml` or intent does not
  count as differing;
- the written `change.yaml` is committed as the step left it (`w.after`): the tip has
  none to lay the record onto, and the checkout's file is what the prompt showed plus
  the approval;
- the intent files are added from the snapshot. Any other file under `intents/`
  (notes, a `capability.yaml`, a script) was neither shown nor hashed, so it is left
  behind and named like `specs/` and `design.md`.

A folder with any file on the tip is not opened and goes through the old comparison,
so a change partly on the default branch still names its missing file and publishes
nothing. `approve --all` keeps its one-commit-or-none rule: opened and known changes
go into the same commit.

The pull request body gets a first paragraph: "This pull request also opens the
change `<id>`, new to the default branch: it adds its `change.yaml` and every file
under `intents/`, as the owner approved them." The branch, subject and label stay as
for any approval (the intent's *My call*).

Once the pull request is open, `restore` removes the published files that git does
not track in the checkout and that still hold what was published (`change.yaml` with
the approval, the intent files as shown), and removes folders left empty. It does not
put the pre-approval `change.yaml` back: an untracked file at a path the merge adds
would make git refuse the pull. A published file changed since is left and named with
`rm --`. Tracked files (a folder committed on the owner's branch) are restored as
before.

Files left behind are named on one line, `Not published, as the approval does not
cover them; they stay in your checkout: …`, printed in every mode that can tell (not
outside git).

## Printed commands

`git commit -m <subject> -m <body> -- <files>`: with paths, `git commit` commits only
those paths (its `--only` mode) and leaves anything else staged as it was. This holds
for every owner step, which is what the second outcome asks. The files are those of
the commit the step would have made: for an opened change, `change.yaml` and its
intent files. Without a fetch (print mode) newness is judged against
`origin/<default>` when there is a remote, `HEAD` when there is none.

## Out of scope

- The CI guard is unchanged. A pull request labelled `owner-step` that adds a change
  folder gives notices as any owner-step pull request does; teaching the guard to
  check that such a pull request holds only `change.yaml` and `intents/` belongs with
  `guard-hardening`.
- `readable-approve` changes the same capability and is still open; an archive of it
  before this one can make this approval stale, as the issue says.
