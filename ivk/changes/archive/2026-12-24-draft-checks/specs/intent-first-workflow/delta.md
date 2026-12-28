# Spec delta: intent-first-workflow

## ADDED Criteria

### Criterion: An intent may stand without its spec
Serves: A spec is checked against its intent, The intent-only state ends before a build counts
`validate` SHALL report no outcome and no constraint that an open change adds or modifies in a capability as unserved while the change has no spec file of its own for that capability, and SHALL report them as today once it has one. The `intent` gate, `approve`, `verify`, `verify --red` and `archive` SHALL decide such a change as they do today.

#### Scenario: An intent delta without a spec delta
- GIVEN a canonical capability at `standard` risk with a spec, and an open change whose intent delta adds outcome `B` and constraint `C` and that has no spec file for the capability
- WHEN `validate` runs, with and without `--json`, and then the change gets a spec delta whose criteria serve neither
- THEN the first run reports neither `B` nor `C` as unserved and exits `0`, and the second reports both as errors and exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an intent may stand without its spec"`

#### Scenario: The intent-only state does not open a build
- GIVEN the same change without a spec file, its intent approved by a test reviewer
- WHEN `gate intent`, `verify` and `verify --red` run
- THEN the gate is open as without this change, and each `verify` refuses naming `B` and `C` and where their spec belongs
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "an intent without its spec is refused by verify"`
- BASELINE: verify and the red run already refuse an uncovered changed item; this change keeps it so

#### Scenario: What the change leaves alone or removes is still reported
- GIVEN a canonical capability whose spec leaves outcome `P` unserved, and an open change without a spec file for it whose intent delta adds outcome `B`; and a second such change whose delta removes outcome `O`, which the canonical spec serves
- WHEN `validate` runs
- THEN the first reports `P` as unserved and not `B`, and the second reports the criterion that still serves `O` and exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an intent without its spec still reports what the change leaves alone or removes"`
