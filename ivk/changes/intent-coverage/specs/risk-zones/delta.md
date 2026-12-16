# Spec delta: risk-zones

## ADDED Criteria

### Criterion: The coverage rule is read and checked
Serves: Exempt paths are named by the project, Zones are decided by paths only
Intent Verification Kit SHALL read `require_intent` in `ivk/config.yaml` as `true` or `false`, absent meaning `false`, and `intent_exempt` as a list of path patterns in the syntax of `force_high`. `ivk validate` SHALL report any other `require_intent`, an `intent_exempt` that is not a list, or an entry that is no valid pattern, as the error `require-intent-invalid`, and an exempt pattern that matches no file of the project as the warning `intent-exempt-no-match`, both against `ivk/config.yaml`.

#### Scenario: Reading the keys
- GIVEN configs with `require_intent: true` and two exempt patterns, with `false`, and with neither key
- WHEN the rule is read
- THEN the first is on with both patterns, the others are off
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: reading the keys"`

#### Scenario: Broken values
- GIVEN configs whose `require_intent` is `"yes"` or a list, and whose `intent_exempt` is a string, holds a number, `/abs` or `a/../b`
- WHEN `validate` runs
- THEN each is the error `require-intent-invalid` on `ivk/config.yaml` and validate exits `1`
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: broken values"`

#### Scenario: An exempt pattern that matches nothing
- GIVEN an exempt pattern that matches a file and one that matches none
- WHEN `validate` runs
- THEN the second is the warning `intent-exempt-no-match` naming the pattern, and validate exits `0`
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: an exempt pattern that matches nothing"`

### Criterion: A covered path needs a covering change
Serves: A project can require an intent for all its work, What covers is settled
With the rule on, the guard SHALL report one finding for each covered path of a pull request unless a covering change backs it: a `flow: 2` change at any risk whose `intent` gate is open, open on the head with a file in its folder changed by the pull request, or that the pull request archives. A change archived before the pull request SHALL NOT back it. The finding SHALL name the path and what to do.

#### Scenario: Product code with no change
- GIVEN a project with the rule on and a pull request that adds, changes and removes files outside `ivk/`, with no change touched
- WHEN the guard compares base and head
- THEN there is one finding per file, naming it and that the work needs a change with an open intent gate
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: product code with no change"`

#### Scenario: Covering changes at every risk
- GIVEN pull requests with the same files that work on an open change with an open intent gate at `low`, at `standard` and at `high`, and one that archives such a change
- WHEN the guard compares base and head
- THEN none has a coverage finding
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: covering changes at every risk"`

#### Scenario: Changes that do not cover
- GIVEN pull requests with the same files that work on a change whose intent gate is closed, on one without `flow: 2`, that leave an open approved change untouched, or that follow a change archived on the base
- WHEN the guard compares base and head
- THEN each has the coverage finding
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: changes that do not cover"`

#### Scenario: Exempt and ivk/ paths
- GIVEN a project with the rule on, `intent_exempt: ["docs/**"]`, and a pull request that changes only `docs/a.md` and files under `ivk/`
- WHEN the guard compares base and head
- THEN there is no coverage finding
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: exempt and ivk paths"`

#### Scenario: Through the built binary
- GIVEN a git repository with the rule on and a branch that adds `src/hello.js` and nothing else
- WHEN `ivk guard main` runs, then with `GUARD_ALLOW_OWNER_STEP=1`
- THEN it exits `1` naming the path, then `0` with it as a notice
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"`

### Criterion: Only the owner weakens the coverage rule
Serves: Only the owner switches the rule off or widens it, Never an agent-settable bypass
The guard SHALL report a finding when a pull request turns `require_intent` from `true` to anything else or removes it, or adds an exempt pattern no exempt pattern of the base covers. It SHALL judge covered paths by the rule if any of base, tip and head switches it on, and by only those exempt patterns all three hold. Only the owner's `owner-step` label SHALL turn these and the coverage findings into notices.

#### Scenario: Switching off and widening
- GIVEN a base with the rule on and `docs/**` exempt, and heads that set `false`, remove the key, set `"yes"`, add `src/**` to the exemptions, and widen `docs/**` to `**`; and a base with the rule off and heads that add an exemption, alone and while switching the rule on
- WHEN the guard compares base and head
- THEN each is a finding naming the key and the owner's label
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: switching off and widening"`

#### Scenario: A pull request cannot free itself
- GIVEN a base with the rule on and a pull request that exempts `src/**` and adds `src/hello.js`, and one that switches the rule on and adds `src/hello.js`
- WHEN the guard compares base and head
- THEN both report the new file as uncovered
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: a pull request cannot free itself"`

#### Scenario: Strengthening
- GIVEN a base with the rule off, and heads that switch it on, narrow an exemption and remove one
- WHEN the guard compares base and head
- THEN none is a weakening finding
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: strengthening"`

#### Scenario: The owner's label and nothing else
- GIVEN a pull request with a coverage finding and a weakening, with and without an environment variable an agent could set
- WHEN the guard runs without and with the owner's label
- THEN without the label both findings stay; with it they are notices and the guard passes
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: only the owner label"`

#### Scenario: The hook
- GIVEN edits of `ivk/config.yaml` that set `require_intent: false`, that add an exempt pattern with the rule on, and that add one with the rule off, and an edit that adds `require_intent: true`
- WHEN the hook judges them
- THEN it refuses the first three naming the rule, and lets the last through
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: the hook refuses a weaker rule"`

### Criterion: The coverage rule is documented
Serves: The documentation describes the coverage rule
`README.md` and `docs/workflow.md` SHALL describe `require_intent`, `intent_exempt`, what covers for an open and an archived change, both findings, the two validate codes and how to resolve them.

#### Scenario: The section
- GIVEN `README.md` and `docs/workflow.md`
- WHEN they are read
- THEN both name the two keys, the workflow page has the coverage section with the findings, the codes and what covers
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: documented"`

## MODIFIED Criteria

### Criterion: Without zones nothing changes
Serves: A project without zones behaves as before, Nothing changes outside the zones, Existing records stay valid, Off unless the owner switches it on
With the coverage rule off, and with no `force_high`, an empty one, or a pull request that touches no zone path, the guard, the hook and `validate` SHALL report exactly what they reported before, and a change archived before the zones existed SHALL never be reported for the paths it touched; the one exception is a pull request that changes `require_intent` or `intent_exempt` themselves, which is judged by *Only the owner weakens the coverage rule*.

#### Scenario: No zones
- GIVEN projects without the coverage rule, with no `force_high`, with `force_high:` empty and with `[]`, and a pull request that changes source files
- WHEN the guard and `validate` run
- THEN neither reports anything new
- BASELINE: without the coverage rule this is what the guard and validate do today; only the wording says the rule is off
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"`

#### Scenario: Outside the zones
- GIVEN a project with zones, without the coverage rule, and a pull request that touches only other files
- WHEN the guard compares base and head
- THEN there is no finding
- BASELINE: without the coverage rule this is what the guard does today; only the wording says the rule is off
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"`

#### Scenario: Archived before the zones
- GIVEN a change at `standard` risk archived with files in what is now a zone, and a later pull request that adds that zone
- WHEN the guard compares base and head
- THEN the archived change is not reported
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"`

#### Scenario: The coverage rule off, its keys untouched
- GIVEN projects with `require_intent: false` and without the key, and a pull request that adds a source file with no change and leaves `require_intent` and `intent_exempt` as they are
- WHEN the guard, the hook and `validate` run
- THEN none reports anything new
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: rule off and keys untouched, nothing new"`
