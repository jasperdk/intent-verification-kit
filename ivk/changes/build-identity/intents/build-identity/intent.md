# build-identity

## Intent

Until the kit is published, a project packs it from source and commits the packed file. Every commit packs as `ivk-0.1.0.tgz` and every build answers `0.1.0` to `ivk --version`, so the project cannot tell which kit it runs. It needs a side file with the commit and a checksum to know. A lockfile that gets a new integrity for an unchanged version reads like tampering in review. An agent's machine and the repository can also run different builds that both say `0.1.0`. Success: the packed file, its name and `ivk --version` say which commit the kit was built from, and whether that tree had uncommitted changes, with no side file.

## Domain Context

- **Packed kit:** the file `npm pack` writes from a clone of this repository, which a project installs from its `vendor/` folder (`docs/hooks.md`).
- **Build identity:** the full hash of the commit a kit was built from, and whether the working tree differed from that commit.
- **Version:** the `version` of `package.json`, today `0.1.0` on every commit.

## Outcomes

### Outcome: The packed kit names its commit
A kit packed from a clone holds its build identity, and its code is built from that tree when it is packed, never a `dist/` left from an earlier build. A tree with uncommitted changes is marked as modified, never passed off as the clean commit. *My call:* a pack outside a git checkout still succeeds and says the commit is unknown, never a guessed one.

### Outcome: ivk --version says which build
`ivk --version` prints the version and the commit, with a mark when the tree was modified, and still exits `0`. `ivk --version --json` gives the version, the full commit and the modified mark as one object. *My call:* a clone run with `node bin/ivk.js` answers the same way, from what its last `npm run build` recorded.

### Outcome: The file name tells builds apart
Two packs of different commits get different file names, so a lockfile diff shows another file and not only a new integrity. *My call (the issue's first open point):* the commit goes on the version as build metadata (`0.1.0+<short commit>`) at pack time, with no version bump per merge. npm 11 keeps it in the packed manifest and in the file name.

### Outcome: The documentation shows it
The README and `docs/hooks.md` show the new file name in the install steps, how to see which kit a project runs, and that the identity is a claim of whoever packed it, not a proof.

## Constraints

### Constraint: Packing leaves the clone as it was
A pack changes no tracked file of the clone, and nothing in the repository carries a commit hash or a version that changes per merge.

### Constraint: No git at run time
The installed kit reads its identity from its own files. It runs no `git` to answer, and needs no new runtime dependency.

### Constraint: Existing answers stay
Every command other than `--version` answers as before, and `--version` still begins with the version.

## Out of Scope

- The same bytes from one commit on another npm version (the issue's second open point). The identity is the commit, not the bytes, and a lockfile still gets a new integrity per pack.
- Signatures, provenance or a checksum the kit checks itself.
- Publishing to npm, and the version scheme after publishing.
- Comparing builds in `ivk hook`, `hooks status` or the guard. The open change `machine-hooks` compares versions and may use this identity later.

## Ethical Considerations

The people affected are the owners and reviewers of projects that vendor the kit. The harm to avoid is false confidence. Anyone who packs can write any commit into the identity, so it tells honest builds apart and does not prove where a file came from. The documentation says so, and a modified or unknown tree is never shown as a clean commit.
