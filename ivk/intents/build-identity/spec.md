# Spec: build-identity

## Criteria

### Criterion: The pack command stamps the version with the commit
Serves: The pack command stamps the kit
`npm run pack -- <folder>` SHALL build the kit from the tree as it is, stamp the version `<version>+<short commit>` (with `.modified` for a modified tree) and write `ivk-<stamped version>.tgz` into the folder, creating the folder when it is missing. Outside a git checkout it SHALL still pack, unstamped.

#### Scenario: A clean commit
- GIVEN a clone with no changes since its last commit
- WHEN `npm run pack -- vendor` runs
- THEN it exits 0, and `vendor/` holds `ivk-0.1.0+<first 12 hex of the commit>.tgz`, whose package says that version and the full commit, unmodified
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a clean commit packs stamped with the commit"`

#### Scenario: A modified tree
- GIVEN a clone with a changed tracked file
- WHEN it is packed
- THEN the file is `ivk-0.1.0+<short commit>.modified.tgz` and the package says modified
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a modified tree packs stamped modified"`

#### Scenario: What counts as modified
- GIVEN one clone with a staged change, one with an untracked file under `src/`, one with an ignored file under `adapters/`, one with an untracked file under `docs/`, and one with an ignored file at the root
- WHEN the identity of each tree is read
- THEN the first three are modified, and the last two are the clean commit, because neither file would be packed
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a change counts when it reaches the pack"`

#### Scenario: A tree git status does not show in full
- GIVEN a clone with a sparse checkout that leaves a packed file out, and a clone whose packed source differs from the commit in a way `git status` does not list
- WHEN the identity of each tree is read
- THEN each is modified: what the pack would hold differs from the commit
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a tree git status does not show in full is modified"`

#### Scenario: A git environment from outside
- GIVEN a copy of the source with no git checkout of its own, run where the environment points git at another repository, as inside a git hook
- WHEN its identity is read and it is packed
- THEN the identity is unknown and the pack is unstamped
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a git environment from outside is not the kit's"`

#### Scenario: Different builds get different names
- GIVEN two commits of a clone, and the second one with a change
- WHEN the stamp of each is read
- THEN the three stamps differ
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: two commits and a change give three names"`

#### Scenario: Outside a git checkout
- GIVEN a copy of the source that is not a git checkout, and one that is a folder inside another project's checkout
- WHEN each is packed
- THEN each exits 0 and writes `ivk-0.1.0.tgz`, unstamped, and says the kit is unstamped
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: outside its own git checkout the pack is unstamped"`

#### Scenario: The project's lockfile shows it
- GIVEN a stamped pack in a project's `vendor/`
- WHEN the project installs it with `npm install --save-dev`
- THEN `npm ls ivk` and `package-lock.json` show the stamped version
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: npm ls and the lockfile show the stamp"`

#### Scenario: Wrong usage
- GIVEN a clone
- WHEN `npm run pack` runs with no folder, or with two
- THEN it exits 2, names the usage and writes no file
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: pack without one folder is wrong usage"`

### Criterion: ivk --version answers with the build
Serves: ivk --version says which build
`ivk --version` SHALL print the version, stamp included, and exit 0; `ivk --version --json` SHALL print one object with `version`, the full `commit` and `modified`. A kit without a stamp SHALL answer with the plain version and `commit` and `modified` as `null`. A clone SHALL answer from the record its last `npm run build` wrote.

#### Scenario: A stamped kit
- GIVEN a kit packed by the pack command from a clean commit, and one from a modified tree
- WHEN `ivk --version` and `ivk --version --json` run from each
- THEN each prints its stamped version and exits 0, and the object gives that version, the full commit and `modified` false or true
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a stamped kit answers with its stamp"`

#### Scenario: A kit without a stamp
- GIVEN a kit packed by plain `npm pack` from a built clone, and one packed outside git
- WHEN `ivk --version` and `ivk --version --json` run from each
- THEN each prints `0.1.0`, and the object gives `commit` and `modified` as `null`, never the clone's commit
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a kit without a stamp answers plain and unknown"`

#### Scenario: A clone answers from its last build
- GIVEN a clone built at one commit, then a second commit made without a build
- WHEN `node bin/ivk.js --version --json` runs
- THEN it gives the first commit, and after `npm run build` the second
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a clone answers from its last build"`

#### Scenario: A record that cannot be read
- GIVEN a clone whose build record is broken, or names a commit that is not 40 hex
- WHEN `node bin/ivk.js --version --json` runs
- THEN it exits 0 with the plain version and `commit` and `modified` as `null`
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a broken record answers unknown"`

### Criterion: The documentation says how to pack and what the identity is
Serves: The documentation shows it
The README and `docs/hooks.md` SHALL give the pack command and the stamped file name, say how to see which kit a project runs and to remove the old file from `vendor/` on an upgrade, and say that a clone answers with the commit of its last build, that a pack in a pull-request run of CI stamps a merge commit that exists nowhere else, and that the identity is a claim by whoever packed, not a proof.

#### Scenario: The pages say it
- GIVEN the README and `docs/hooks.md`
- WHEN they are read
- THEN they hold the pack command, the stamped name, `ivk --version`, the step that removes the old file, and the three limits
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: the README and the hooks page show it"`

### Criterion: Packing changes nothing in the clone
Serves: Packing leaves the clone as it was
The pack command SHALL change no file of the clone, tracked or built, when it passes, fails or is stopped, a stopped pack SHALL write no kit, and the repository SHALL hold no commit hash or stamped version.

#### Scenario: Passed, failed and stopped
- GIVEN a clone
- WHEN a pack passes, a pack fails because its folder cannot be made, and a pack is stopped while it builds
- THEN after each `git status` and the files of the clone are as before, and the stopped pack exits non-zero and writes no kit
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a pack that passes, fails or is stopped leaves the clone as it was"`

#### Scenario: Nothing per merge in the repository
- GIVEN this repository after `npm run build`
- WHEN its tracked files are read
- THEN `package.json` holds the plain version and no `buildIdentity`, and the build record is ignored by git
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: the repository carries no build identity"`

### Criterion: Comparisons see the plain version
Serves: Version comparisons see the plain version
Where the kit compares versions it SHALL compare the version without build metadata, and the build identity SHALL be read only to answer `--version`.

#### Scenario: The plain version of a stamp
- GIVEN the versions `0.1.0`, `0.1.0+abc`, `0.1.0+abc.modified`
- WHEN their plain version is read
- THEN each is `0.1.0`
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: the plain version drops the build metadata"`

#### Scenario: No decision reads it
- GIVEN the source of the kit
- WHEN it is searched for readers of the build identity
- THEN only the code that answers `--version` reads it: no hook, gate or guard module does
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: only --version reads the identity"`

### Criterion: A publish carries the plain version
Serves: Publishing is unchanged
A publish and a plain `npm pack` SHALL carry the plain version and no build record, and the release check SHALL still pass and check that the packed CLI states the package's version.

#### Scenario: A plain pack of a built clone
- GIVEN a clone after `npm run build`, which wrote its build record
- WHEN it is packed by plain `npm pack`
- THEN the package has the plain version, no `buildIdentity` and no build record
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a plain pack carries the plain version and no record"`

#### Scenario: The release check
- GIVEN a committed copy of the package
- WHEN the release check runs
- THEN it passes and states the plain version the packed CLI printed
- CHECK: `npx vitest run tests/prepublish.test.ts -t "prepublish: from an unbuilt clone it builds dist from scratch and checks the packed CLI in a new project"`
- BASELINE: the release check passes before this change; this change keeps it passing with the build record its build now writes, which the plain pack scenario checks stays out of the package

### Criterion: The kit answers without git
Serves: No git at run time
The installed kit SHALL read its identity from its own files and run no `git` to answer `--version`, add no runtime dependency, and answer every other command as before.

#### Scenario: No git on the path
- GIVEN a stamped kit and a built clone, and a path whose `git` records that it ran
- WHEN `ivk --version --json` runs from each
- THEN each answers its identity and `git` did not run
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: --version runs no git"`

#### Scenario: Other commands as before
- GIVEN a stamped kit and a kit without a stamp, each in a new project
- WHEN `ivk init` and `ivk validate` run with each
- THEN both kits print the same and exit the same, and the package's runtime dependencies are still `commander` and `yaml`
- CHECK: `npx vitest run tests/build-identity.test.ts -t "build-identity: a stamp changes no other command"`

## Assumptions

### Assumption: The short commit is 12 hex characters
The intent says "short commit" without a length. Git's own short form grows with the repository, so two packs of one commit could get different names; a fixed 12 characters keeps one name per commit and makes a collision unlikely. The full commit is in `--version --json`.

### Assumption: A modified tree is one whose pack would differ
A tracked file that differs anywhere counts, as the intent says. What the pack is built from is also compared byte for byte with the commit, because `git status` does not show every way a tree can differ from its commit (a sparse checkout, for one): a tree whose pack would differ is never shown as a clean commit. An untracked file, ignored or not, counts only under what is packed or compiled into the pack (the `files` folders, `src/`, `package.json`, `tsconfig.json`, `README.md`, `LICENSE`): the intent's "an untracked file would be packed", read with the build, since an untracked source file ends up in `dist/`, and npm packs a file under a `files` folder even when git ignores it.

### Assumption: Unknown when git cannot answer
When git is missing, there is no commit, `git status` fails, or the clone is a folder inside another project's checkout (git runs with the caller's git environment left out, so a variable that points git elsewhere does not count), the pack is unstamped and the identity unknown. The ethical considerations rule out showing an unknown tree as a clean commit, and another project's commit is not the kit's.

### Assumption: The JSON form is `--version --json`
The intent leaves the spelling to the build. The documentation writes `ivk --version --json`, as other commands take `--json` after the command; `ivk --json --version` answers the same.
