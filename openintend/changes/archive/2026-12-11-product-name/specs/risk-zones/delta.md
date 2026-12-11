# Spec delta: risk-zones

## MODIFIED Criteria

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

## REMOVED Assumptions

### Assumption: The zones are OpenIntend's Autonomy Boundary
Renamed to "The zones are Intent Verification Kit's Autonomy Boundary"; nothing else changes.

## ADDED Assumptions

### Assumption: The zones are Intent Verification Kit's Autonomy Boundary
At the owner's request the zones are named after the Autonomy Boundary of
intent-driven development (https://intentdrivendevelopment.org/concepts/autonomy-boundary/):
the decisions and actions that are never delegated to an agent alone. The owner-only
steps `approve`, `accept` and `verdict` bound the decisions; the zones bound places
in the code, which an agent changes only within a `high` change the owner approved.
This is wording in the README and this spec; the intent is unchanged.
