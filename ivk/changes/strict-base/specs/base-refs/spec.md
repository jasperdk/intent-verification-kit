# Spec: base-refs

## Criteria

### Criterion: The guard reads its base strictly
Serves: The guard judges against the base branch, Fail closed, Each place is tested with a look-alike ref
`ivk guard <base>` SHALL read its base as the one ref the name means, peeled to a commit,
and SHALL exit `2` without judging when the name does not resolve that way or a ref of
another kind shares it.

#### Scenario: A look-alike of the base
- GIVEN a pull request that breaks a rule, and a ref of another kind that shares the base's name and points at the pull request's own commit
- WHEN the guard runs with that base name
- THEN it exits 2 and judges nothing; it does not pass
- AND with the look-alike gone the same guard finds the broken rule
- CHECK: `npx vitest run tests/base-refs.test.ts -t "guard: a look-alike of the base fails the guard instead of judging against it"`

#### Scenario: A base that does not resolve as the ref it means
- GIVEN a base name whose remote-tracking branch is missing, or whose first segment is no configured remote
- WHEN the guard runs with it
- THEN it exits 2 and judges nothing
- CHECK: `npx vitest run tests/base-refs.test.ts -t "guard: a base that does not resolve as the ref it means fails the guard"`

#### Scenario: The forms in use still name the base
- GIVEN a pull request that breaks a rule
- WHEN the guard runs with a remote-tracking branch, a local branch, a full ref name or a full commit hash of the base
- THEN each time it judges against the base's commit and finds the broken rule, and the shared reader gives that commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "guard: a remote-tracking branch, a local branch, a full ref name and a full hash still name the base"`

#### Scenario: A hash one character short of full
- GIVEN the base's commit hash, one character short of its full length
- WHEN the guard runs with it
- THEN it exits 2 and says that an abbreviated hash is refused
- CHECK: `npx vitest run tests/base-refs.test.ts -t "guard: a hash one character short of full is refused"`

### Criterion: Every other place reads its base the same way
Serves: Every other step reads its base the same way, Fail closed, Each place is tested with a look-alike ref
`ivk verify --replay --since`, `scripts/ci-scope.mjs`, `scripts/pending-reinstall.mjs`,
the pre-push hook and the default-branch reads behind `gate`, `status`, `new` and the
hooks SHALL read their base strictly and SHALL fail, never pass or narrow, when a
look-alike shares its name.

#### Scenario: Replay since a look-alike
- GIVEN a look-alike of the base
- WHEN `ivk verify --replay --since` runs with the base name
- THEN it exits 2
- CHECK: `npx vitest run tests/base-refs.test.ts -t "replay since: a look-alike of the base fails the replay"`

#### Scenario: Replay since the base
- GIVEN no look-alike
- WHEN `ivk verify --replay --since` runs with a remote-tracking branch or a full hash
- THEN it exits 0, and the shared reader gives the base's commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "replay since: a remote-tracking branch or a full hash still names the base"`

#### Scenario: The CI class with a look-alike
- GIVEN a pull request and a look-alike of its base
- WHEN the class step decides the run's class
- THEN the class is code: nothing is skipped
- CHECK: `npx vitest run tests/base-refs.test.ts -t "ci scope: a look-alike of the base makes the class code"`

#### Scenario: The CI class with the base
- GIVEN no look-alike
- WHEN the class step decides the run's class
- THEN it reads the paths against the base, and the shared reader gives the base's commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "ci scope: a remote-tracking branch still names the base"`

#### Scenario: The pending-reinstall check with a look-alike
- GIVEN a look-alike of the base
- WHEN the pending hook reinstall check runs against the base
- THEN it exits 2
- CHECK: `npx vitest run tests/base-refs.test.ts -t "pending reinstall: a look-alike of the base fails the check"`

#### Scenario: The pending-reinstall check with the base
- GIVEN no look-alike
- WHEN the pending hook reinstall check runs against the base
- THEN it exits 0, and the shared reader gives the base's commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "pending reinstall: a remote-tracking branch still names the base"`

#### Scenario: The pre-push hook with a look-alike
- GIVEN a pre-push hook as `ivk hooks install --pre-push` writes it, and a look-alike of its base
- WHEN the hook runs
- THEN it exits non-zero: the push stops
- CHECK: `npx vitest run tests/base-refs.test.ts -t "pre-push hook: a look-alike of the base stops the push"`

#### Scenario: The pre-push hook with the base
- GIVEN the same hook and no look-alike, on a branch that breaks no rule
- WHEN the hook runs
- THEN it exits 0, and the shared reader gives the base's commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "pre-push hook: a remote-tracking branch still names the base"`

#### Scenario: The default branch with a look-alike
- GIVEN `origin/HEAD` naming the default branch, and a look-alike of the default branch's name
- WHEN `ivk gate`, `ivk status` or `ivk new` reads the default branch, or a hook reads its base commit
- THEN each fails (exit 2, or the hook's read throws); none reads the look-alike
- CHECK: `npx vitest run tests/base-refs.test.ts -t "default branch: a look-alike of the default branch stops what reads it"`

#### Scenario: The default branch without a look-alike
- GIVEN `origin/HEAD` naming the default branch, whose config differs from the checkout's
- WHEN `ivk new` takes its default risk, and a hook reads its base commit
- THEN both read the default branch's commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "default branch: the default branch is still read from its remote-tracking branch"`

### Criterion: A refusal says what it found
Serves: A failure says what it found
A refusal SHALL name the base name, say whether it did not resolve or which kinds of ref
share it (with their full names), and say how to put it right.

#### Scenario: A look-alike is named
- GIVEN a look-alike of each kind the reader knows
- WHEN the guard refuses the base
- THEN the message names the base, the kind and full name of the look-alike, and says to delete it or name the base by a full hash
- CHECK: `npx vitest run tests/base-refs.test.ts -t "refusal: a look-alike is named by kind and full name with how to clear it"`

#### Scenario: A missing base is named
- GIVEN a remote-tracking branch that is missing
- WHEN the guard refuses the base
- THEN the message says the base does not resolve as that remote-tracking branch and says to fetch it
- CHECK: `npx vitest run tests/base-refs.test.ts -t "refusal: a base that does not resolve says so and says to fetch it"`

### Criterion: Projects are told to guard their tags
Serves: Projects are told to guard their tags
The guard's documentation and the README SHALL tell projects to restrict who may create,
move and delete tags on the hosting service, beside the strict reading.

#### Scenario: The documentation says it
- GIVEN the README and the guard's command page
- WHEN a reader looks for how the base is read
- THEN both say the base is read strictly and tell projects to restrict who may create, move and delete tags
- CHECK: `npx vitest run tests/base-refs.test.ts -t "docs: projects are told to restrict who may create, move and delete tags"`

### Criterion: The workflows' arguments keep working
Serves: No workflow edit is needed
The base the workflows pass today SHALL read as the remote-tracking branch it names.

#### Scenario: The workflows' base
- GIVEN the base argument of the guard workflow `ivk hooks install` writes, of this repository's guard workflow and of its CI replay step
- WHEN it is read for a base branch in a clone with a configured `origin`
- THEN it reads as that remote-tracking branch's commit
- CHECK: `npx vitest run tests/base-refs.test.ts -t "workflows: the base the workflows name still reads as the remote-tracking branch"`

### Criterion: No public text of the change holds an exact input
Serves: The way in stays in the tests
The change's folder and the documentation pages it edits SHALL hold none of the exact
refs the tests plant.

#### Scenario: The change's text
- GIVEN the look-alike refs the tests plant
- WHEN the change's files, the README and the pages the change edits are read
- THEN none of those refs appears there
- CHECK: `npx vitest run tests/base-refs.test.ts -t "public text: the change and the pages it edits name no planted ref"`

### Criterion: One reader
Serves: One reading, used everywhere
Every place the change alters SHALL read its base through the one shared reader.

#### Scenario: Each place takes the reader
- GIVEN the source of each place the change alters
- WHEN it is read
- THEN each takes its base from the shared reader and none hands git the name itself
- CHECK: `npx vitest run tests/base-refs.test.ts -t "one reading: every place the change alters reads its base through the shared reader"`

## Constraint Checks

## Assumptions

### Assumption: What counts as a look-alike
A look-alike is any ref git's own short-name rules would try for the name, other than the
one the name means: the name itself outside `refs/`, directly under `refs/`, as a tag, as
a local branch, as a remote-tracking branch and as a remote's `HEAD`. Those are exactly
the refs that could be read in its place.

### Assumption: The default branch is read by its full name
The default-branch reads take the target of `refs/remotes/origin/HEAD` by its full name,
and fail on a look-alike of that full name or of its short name (`origin/<branch>`). So
they need no configured remote, as they did not before, and fail in the same cases as a
base name.

### Assumption: Commit messages and the pull request
The constraint on public text also covers commit messages and the pull request, which no
test of the repository can read before they are written; the implementer writes them by
category, and the review reads them.

### Assumption: A hook that cannot read its base
A look-alike found while a hook reads the default branch is an error of the hook, which
fails closed (refuses the call), as the hook does for any git failure.
