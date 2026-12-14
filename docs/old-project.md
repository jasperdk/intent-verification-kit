# An old project

Intent Verification Kit was called OpenIntend. A project made by a version of that time
keeps its files in `openintend/`; this version keeps them in `ivk/` and reads no other
folder. In a project with `openintend/` and no `ivk/`, every command but `ivk hook` and
`ivk guard` exits `2`, writes nothing and says how to move. Where a folder has both, every
command exits `2` and says that one of them has to go: compare each with the default
branch, and keep the one that matches it. The guard fails every pull request whose head
holds both names, also a folder named `ivk/` that holds no project: rename such a folder
before you move.

## Moving a project

In one commit, from the folder that holds `openintend/`:

1. `git mv openintend ivk`
2. In `.gitattributes`, change the line `openintend/** text eol=lf` to `ivk/** text eol=lf`
   (and a line such as `openintend/changes/*/progress.md merge=union` the same way).
3. `ivk hooks install`: it writes the guard workflow as `.github/workflows/ivk-guard.yml`,
   removes `.github/workflows/openintend-guard.yml` when it is the tool's own, and turns a
   hook command that ran `openintend` into one that runs `ivk`.
4. `ivk init`: it replaces the instructions block in `AGENTS.md` in place.
5. `ivk skills install`, where the skill is installed: it writes `ivk-spec` and removes
   `openintend-spec`.

Nothing is approved again. The move changes no byte of a file in the folder, and approvals,
acceptances, verdicts and the ledger are bound to what the files hold, not to where they
are. `ivk ledger --check` reads the capability `openintend`, where an older line names it
and the project has none under that name, as `ivk`. Commands under `on:` or `publish:` in
`config.yaml` that name a path in `openintend/` need the new path; the guard reports that
edit as it reports any change to them.

## While the project moves

- The tool-call hook protects the files under `openintend/` as it protects them under
  `ivk/`, and lets the move itself through. The Stop hook lets the agent stop and shows
  the message.
- The guard judges a pull request that moves the folder by its usual rules, as if nothing
  had moved; see [A move of the project folder](commands/guard.md#a-move-of-the-project-folder).
  A pull request opened before the move and judged after it is told to merge the default
  branch.
- A replay finds the red runs of the base under `openintend/`, so a move adds no red run to
  replay.

## Older intents and records

Where an older intent or spec says `openintend`, it means what has that place now: the
folder `ivk/`, the command `ivk`, the variables that start with `IVK_`.
Where one promises that the old name keeps working, the intent of the change `full-rename`
replaces it: the command `openintend`, the variables `OPENINTEND_CHANGE`,
`OPENINTEND_TEST_RESULTS` and `OPENINTEND_CHECKOUT` and the folder `openintend/` are no
longer read.

Ledger lines, archived changes, dated documents and earlier eval results keep the old name
as they were written. The eval report reads a result of the arm `openintend` as one of the
arm `ivk`.
