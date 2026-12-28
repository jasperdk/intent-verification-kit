# build-identity

## Intent

Until the kit is published, a project packs it from source and commits the packed file. Every commit packs as `ivk-0.1.0.tgz` and every build answers `0.1.0` to `ivk --version`, so the project cannot tell which kit it runs without a side file of its own. A lockfile that gets a new integrity for an unchanged version reads like tampering in review. Success: the packed file's name and `ivk --version` say which commit the kit was built from, and whether that tree had changes, with no side file.

## Domain Context

- **Packed kit:** the file a project installs from its `vendor/` folder (`docs/hooks.md`).
- **Pack command:** `npm run pack -- <folder>`, the command the documentation gives for packing. *My call:* a script that packs a staged copy, because plain `npm pack` names the file before any script it runs can stamp the version.
- **Build identity:** the commit a kit was built from, and whether the tree was modified: a tracked file differs from the commit, or an untracked file would be packed.

## Outcomes

### Outcome: The pack command stamps the kit
The pack command builds the kit from the tree at that moment and stamps the version with build metadata: `0.1.0+<short commit>`, or `0.1.0+<short commit>.modified` for a modified tree. The packed file is named after it, so packs of different commits, or of one commit with and without changes, get different names. `npm ls ivk` and the project's lockfile show the stamped version. *My call:* build metadata, with no version bump per merge. Outside a git checkout the pack still succeeds, unstamped.

### Outcome: ivk --version says which build
`ivk --version` prints the version, stamp included, and exits `0`. `ivk --version --json` gives the version, the full commit and whether the tree was modified, as one object. A kit without a stamp, packed outside git or by plain `npm pack`, answers with the plain version and gives the commit as unknown, never a guessed one. A clone run as `node bin/ivk.js` answers from what its last `npm run build` recorded.

### Outcome: The documentation shows it
The README and `docs/hooks.md` give the pack command and the new file name. They say how to see which kit a project runs, and to remove the old file from `vendor/` on an upgrade. They also say:
- A clone answers with the commit it was last built from, not the one checked out.
- A pack in a pull-request run of CI stamps a merge commit that exists nowhere else.
- The identity is a claim by whoever packed, not a proof.

## Constraints

### Constraint: Packing leaves the clone as it was
The pack command changes no tracked file of the clone, also when it fails or is stopped. Nothing in the repository carries a commit hash or a version that changes per merge.

### Constraint: Version comparisons see the plain version
Anything that compares versions, today or in the open change `machine-hooks`, compares the version without its build metadata. No hook, gate or guard decision depends on the build identity. *My call:* a change that owns the hook decision may decide otherwise, at its own risk.

### Constraint: Publishing is unchanged
The release check (`scripts/prepublish.mjs`) still passes and still checks that the packed CLI states the package's version. A publish carries the plain version; only the pack command stamps.

### Constraint: No git at run time
The installed kit reads its identity from its own files, runs no `git` to answer, and needs no new runtime dependency. Every command other than `--version` answers as before.

## Out of Scope

- The same bytes from one commit on another npm version. The identity is the commit, not the bytes, and a lockfile still gets a new integrity per pack.
- Signatures, provenance or a checksum the kit checks itself.
- Publishing to npm, and the version scheme after publishing.
- Comparing builds in `ivk hook`, `hooks status` or the guard.

## Ethical Considerations

The people affected are the owners and reviewers of projects that vendor the kit. The harm to avoid is false confidence. Anyone who packs can write any commit into the stamp, so it tells honest builds apart and does not prove where a file came from. The documentation says so, and a modified or unknown tree is never shown as a clean commit.
