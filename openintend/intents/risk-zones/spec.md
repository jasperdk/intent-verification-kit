# Spec: risk-zones

## Criteria

### Criterion: force_high is a list of path patterns
Serves: The zones of a project are read and checked, Zones are decided by paths only, No new runtime dependency
Intent Verification Kit SHALL read `force_high` in `openintend/config.yaml` as a list of path
patterns, where `*` and `?` match within one segment, `**` across segments, and a
pattern also matches every file under a folder it matches. Matching MUST follow from
the path and the patterns alone, with Intent Verification Kit's own code.

#### Scenario: Reading the list
- GIVEN a config with a list of patterns, with no key, with an empty value and with `[]`
- WHEN the zones are read
- THEN the list gives its patterns and the other three give no zones
- CHECK: `npx vitest run tests/guard/zones.test.ts -t "reading force_high"`

#### Scenario: Matching paths
- GIVEN patterns with `*`, `?`, `**`, a `**` segment in the middle and a plain folder
- WHEN paths inside and outside them are matched
- THEN each path is in or out exactly as the syntax says, and the same path and patterns always give the same answer
- CHECK: `npx vitest run tests/guard/zones.test.ts -t "matching"`

### Criterion: validate reports a broken or empty zone
Serves: The zones of a project are read and checked
`openintend validate` SHALL report a `force_high` that is not a list of patterns,
an entry that is not a non-empty string, or a pattern that is absolute, holds a
backslash, an empty segment or a `.` or `..` segment, as the error
`force-high-invalid`, and a pattern that matches no file of the project as the
warning `force-high-no-match`, both against `openintend/config.yaml`.

#### Scenario: Not a list of patterns
- GIVEN a config whose `force_high` is a string, a map, a list holding a number, an empty string, `/abs`, `a/../b` and `a//b`
- WHEN `validate` runs on the project
- THEN each is an error `force-high-invalid` on `openintend/config.yaml` and validate exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"`

#### Scenario: A pattern that matches nothing
- GIVEN a config with one pattern that matches a file and one that matches none
- WHEN `validate` runs on the project
- THEN the second is a warning `force-high-no-match` naming the pattern, and validate exits `0`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"`

### Criterion: A zone path needs a covering change
Serves: A pull request that touches a zone needs a change at high risk, Zones are decided by paths only
The guard SHALL report one finding for each file a pull request adds, changes or
removes that matches a zone of the base or the head, unless a covering change backs
the pull request: a change with `flow: 2`, risk `high` and an approved intent that is
open on the head with a file in its folder changed by the pull request, or that the
pull request archives. The finding SHALL name the path, the zone and what to do.

#### Scenario: No change behind the pull request
- GIVEN a project with a zone and a pull request that adds, changes and removes a file in it, with no change touched
- WHEN the guard compares base and head
- THEN there is one finding per file naming the file, the zone and that the change's risk must be raised to high with the owner's approval
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"`

#### Scenario: A covering change
- GIVEN a pull request touching zone paths that also works on an open `flow: 2` change at `high` risk with an approved intent, and one that archives such a change
- WHEN the guard compares base and head
- THEN neither has a finding
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"`

#### Scenario: Changes that do not cover
- GIVEN a pull request touching a zone path that works on a change at `standard` risk, one whose intent is not approved, one without `flow: 2`, or only has an approved `high` change open that it does not touch
- WHEN the guard compares base and head
- THEN each has the zone finding
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"`

#### Scenario: A zone removed in the same pull request
- GIVEN a pull request that deletes a zone from the list and changes a file in it
- WHEN the guard compares base and head
- THEN the file is still a zone path and is reported
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"`

#### Scenario: Through the built binary
- GIVEN a git repository with a zone and a branch that changes a file in it
- WHEN `ivk guard main` runs, then with `GUARD_ALLOW_OWNER_STEP=1`
- THEN it exits `1` naming the zone, then `0` with it as a notice
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/commands/guard.test.ts -t "zone"`

### Criterion: Shrinking the zones is a finding
Serves: The zones cannot be shrunk unnoticed, Never an agent-settable bypass
The guard SHALL report a finding for each zone of the base that no zone of the head
covers, which includes removing a zone, narrowing it, and removing `force_high` or
making it invalid. Adding or widening a zone SHALL NOT be a finding. Only the
owner's `owner-step` label SHALL turn zone findings into notices.

#### Scenario: Removing, narrowing and dropping the key
- GIVEN a base with zones and heads that remove one, narrow `src/**` to `src/a/**` or `src/*`, remove `force_high`, and set it to a string
- WHEN the guard compares base and head
- THEN each is a finding naming the zone and the owner's label
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"`

#### Scenario: Adding and widening
- GIVEN a base with zones and heads that add a zone, widen `src/a/**` to `src/**`, widen a file to its folder, and reorder the list
- WHEN the guard compares base and head
- THEN none is a finding
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "growing"`
- CHECK: `npx vitest run tests/guard/zones.test.ts -t "covers"`

#### Scenario: The owner's label and nothing else
- GIVEN a pull request with a zone finding and a narrowed zone, and the same pull request with a change at `high` risk written into config keys, an unapproved change and a local environment variable an agent could set
- WHEN the guard runs without and with the owner's label
- THEN without the label both findings stay; with it they are notices and the guard passes
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"`

### Criterion: This repository's zones are its enforcement
Serves: This repository's zones cover its enforcement
This repository's `force_high` SHALL list the guard, the hooks and their
configuration, the CI workflows and the code that decides gates and approvals, and
every pattern SHALL match a file.

#### Scenario: The list
- GIVEN this repository's `openintend/config.yaml`
- WHEN its zones are read and matched against the repository
- THEN the guard, the hook, the Claude Code settings, both CI workflows, the gate and approval code are each in a zone, and no pattern matches nothing
- CHECK: `npx vitest run tests/self.test.ts -t "zones"`

### Criterion: The README documents the zones as the Autonomy Boundary
Serves: The README documents the zones
The documentation (`docs/workflow.md`, linked from `README.md`) SHALL describe `force_high`, its pattern syntax, the two guard findings
and how to resolve them, and SHALL present the zones as Intent Verification Kit's Autonomy
Boundary (with a link to
https://intentdrivendevelopment.org/concepts/autonomy-boundary/) alongside the
owner-only steps `approve`, `accept` and `verdict`, suggest security and compliance
paths as example zones, advise keeping the list short, and SHALL no longer list
`force_high` as not built.

#### Scenario: The section
- GIVEN `docs/workflow.md` and `docs/not-built-yet.md`
- WHEN they are read
- THEN the workflow page has the zones section with the Autonomy Boundary link, the syntax, both findings, the two validate codes and the advice, and the not-built list no longer names `force_high`
- CHECK: `npx vitest run tests/readme.test.ts -t "zones"`

### Criterion: Without zones nothing changes
Serves: A project without zones behaves as before, Nothing changes outside the zones, Existing records stay valid
With no `force_high`, an empty one, or a pull request that touches no zone path, the
guard and `validate` SHALL report exactly what they reported before, and a change
archived before the zones existed SHALL never be reported for the paths it touched.

#### Scenario: No zones
- GIVEN projects with no `force_high`, with `force_high:` empty and with `[]`, and a pull request that changes source files
- WHEN the guard and `validate` run
- THEN neither reports anything new
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"`

#### Scenario: Outside the zones
- GIVEN a project with zones and a pull request that touches only other files
- WHEN the guard compares base and head
- THEN there is no finding
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"`

#### Scenario: Archived before the zones
- GIVEN a change at `standard` risk archived with files in what is now a zone, and a later pull request that adds that zone
- WHEN the guard compares base and head
- THEN the archived change is not reported
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

## Assumptions

### Assumption: "Works on" means the pull request touches the change's folder
The intent defines a covering change as one "the pull request works on: one that is
open on the branch, or one the pull request archives". Read as any approved `high`
change present on the branch, every pull request would pass while one such change is
open on `main`. So an open change covers a pull request only when the pull request
adds, changes or removes a file in its folder; an archived change always does.

### Assumption: The risk is the change's declared risk
"A change at high risk" is the `risk:` of its `change.yaml` (the project's
`default_risk` when absent), which the intent's approval covers. A higher effective
risk from a capability's stored risk does not count: the finding tells the owner to
raise the change's own risk, which is what the owner approves.

### Assumption: Narrowing is decided from the patterns
Whether a head zone covers a base zone is decided from the two patterns, not from the
files that exist now, so the same diff always gives the same answer. Where the check
cannot show that a rewritten pattern covers the old one it reports it, and the
owner's label lets a real widening through.

### Assumption: The zones are the union of base and head
A pull request that removes a zone is still judged by it, and a zone it adds applies
to it at once. Removing is reported as shrinking; adding is not a finding, but a file
in the new zone needs a covering change like any other zone path.

### Assumption: The zones are Intent Verification Kit's Autonomy Boundary
At the owner's request the zones are named after the Autonomy Boundary of
intent-driven development (https://intentdrivendevelopment.org/concepts/autonomy-boundary/):
the decisions and actions that are never delegated to an agent alone. The owner-only
steps `approve`, `accept` and `verdict` bound the decisions; the zones bound places
in the code, which an agent changes only within a `high` change the owner approved.
This is wording in the README and this spec; the intent is unchanged.
