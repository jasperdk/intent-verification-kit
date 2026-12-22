# Design: build-identity

## Approach

Two writers and one reader of a build identity: the commit a kit was built from, and
whether the tree had changes.

- **`npm run build`** runs `tsc`, then `scripts/build-identity.mjs`, which writes the
  clone's record, `dist/build.json`. `dist/` is ignored by git, and `files` in
  `package.json` leaves `dist/build.json` out of every pack (`"!dist/build.json"`), so a
  plain `npm pack` or a publish carries no record and answers as unknown.
- **`npm run pack -- <folder>`** runs `scripts/pack.mjs`. It reads the identity of the tree,
  compiles `src/` into a staged copy in the temporary folder (`tsc --outDir`), copies the
  packed folders there, stamps the staged `package.json` (version and `buildIdentity`) and
  runs `npm pack --ignore-scripts` in the staged copy, then copies the kit into the folder. It
  writes nothing in the clone, not even `dist/`, and removes the staged copy however it ends.
  Each child runs in its own process group; a signal stops the group, so a stopped pack writes
  no kit and ends by the signal.
- **`ivk --version`** reads the identity from the kit's own files
  (`src/build-identity.ts`): the `buildIdentity` of its `package.json` (a stamped pack),
  else `dist/build.json` (a clone), else none. No git runs.

## Formats

- `dist/build.json` and the `buildIdentity` key of a stamped `package.json`:
  `{ "commit": "<40 hex>", "modified": true | false }`. A record outside git is
  `{ "commit": null, "modified": null }`.
- The stamped version: `<version>+<first 12 hex of the commit>`, with `.modified` appended
  for a modified tree. The packed file is `ivk-<stamped version>.tgz`.
- `ivk --version --json`: `{ "version": "...", "commit": "<40 hex>" | null, "modified": true | false | null }`.
  A record that cannot be read, or holds anything but a 40-hex commit and a boolean,
  counts as none: the plain version, commit and modified `null`.

## A modified tree

Modified when `git status` lists a tracked file that differs from the commit (staged or
not, anywhere in the tree), or an untracked file, ignored or not, under what is packed or
built into the pack: the `files` folders, `src/`, `package.json`, `tsconfig.json`,
`README.md` and `LICENSE`. An untracked note elsewhere (say `docs/`) is not packed and
does not count. (npm packs a file under a `files` folder even when git ignores it, and `tsc` compiles an ignored source.) Then every file under those paths is compared with the commit's tree, by blob id, mode and
presence, read from the files themselves: `git status` does not show every way a tree differs
from its commit (a sparse checkout, index entries told to be left alone, filters). git runs
with the caller's `GIT_*` variables left out and with fsmonitor off, so the identity is the
checkout's own. When git cannot answer (no git, no commit, the folder is not the top of
its own checkout, `git status` fails) the identity is unknown and the pack is unstamped:
an unknown tree is never shown as a clean commit.

## Exit codes of `npm run pack`

`0` packed (the line names the file and the identity), `1` the build or the pack failed,
`2` wrong usage (no folder, or more than one argument).

## Files

`scripts/build-identity.mjs` (new), `scripts/pack.mjs` (new), `src/build-identity.ts`
(new), `src/cli.ts` (`--version`), `package.json` (`build`, `pack`, `files`), the README,
`docs/hooks.md` and `docs/commands.md`.

## Out of scope

Comparing builds in the hook, `hooks status` or the guard; signatures; the same bytes on
another npm version (see the intent).
