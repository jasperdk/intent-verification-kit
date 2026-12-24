# Fidelity: zone-no-match

Verified: run 6 at 2026-12-22T09:35:32.236Z, 49 of 49 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| risk-zones | outcome | The zones of a project are read and checked | force_high is a list of path patterns, validate reports a broken or empty zone | passed |  |  |  |
| risk-zones | outcome | A pull request that touches a zone needs a change at high risk | A zone path needs a covering change | passed |  |  |  |
| risk-zones | outcome | The zones cannot be shrunk unnoticed | Shrinking the zones is a finding | passed |  |  |  |
| risk-zones | outcome | This repository's zones cover its enforcement | This repository's zones are its enforcement | passed |  |  |  |
| risk-zones | outcome | The README documents the zones | The README documents the zones as the Autonomy Boundary | passed |  |  |  |
| risk-zones | outcome | A project can require an intent for all its work | A covered path needs a covering change | passed |  |  |  |
| risk-zones | outcome | What covers is settled | A covered path needs a covering change | passed |  |  |  |
| risk-zones | outcome | Exempt paths are named by the project | The coverage rule is read and checked | passed |  |  |  |
| risk-zones | outcome | Only the owner switches the rule off or widens it | Only the owner weakens the coverage rule | passed |  |  |  |
| risk-zones | outcome | The documentation describes the coverage rule | The coverage rule is documented | passed |  |  |  |
| risk-zones | outcome | A zone may name a path that does not exist yet | A zone that matches nothing is the agent's step to go on, The documentation shows the new step | passed | yes |  |  |
| risk-zones | outcome | A pull request that empties a zone is a finding | Emptying a zone is a finding, The documentation shows the new step | passed | yes |  |  |
| risk-zones | criterion | force_high is a list of path patterns | Reading the list, Matching paths | passed |  |  |  |
| risk-zones | scenario | Reading the list | `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed |  | regression | regression |
| risk-zones | scenario | Matching paths | `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed |  | regression | regression |
| risk-zones | criterion | validate reports a broken or empty zone | Not a list of patterns, A pattern that matches nothing | passed |  |  |  |
| risk-zones | scenario | Not a list of patterns | `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed |  | regression | regression |
| risk-zones | scenario | A pattern that matches nothing | `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed |  | regression | regression |
| risk-zones | criterion | A zone path needs a covering change | No change behind the pull request, A covering change, Changes that do not cover, A zone removed in the same pull request, Through the built binary | passed |  |  |  |
| risk-zones | scenario | No change behind the pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed |  | regression | regression |
| risk-zones | scenario | A covering change | `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed |  | regression | regression |
| risk-zones | scenario | Changes that do not cover | `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed |  | regression | regression |
| risk-zones | scenario | A zone removed in the same pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed |  | regression | regression |
| risk-zones | scenario | Through the built binary | `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed |  | regression | regression |
| risk-zones | criterion | Shrinking the zones is a finding | Removing, narrowing and dropping the key, Adding and widening, The owner's label and nothing else | passed |  |  |  |
| risk-zones | scenario | Removing, narrowing and dropping the key | `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed |  | regression | regression |
| risk-zones | scenario | Adding and widening | `npx vitest run tests/guard/zone-findings.test.ts -t "growing"`, `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed |  | regression | regression |
| risk-zones | scenario | The owner's label and nothing else | `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed |  | regression | regression |
| risk-zones | criterion | This repository's zones are its enforcement | The list | passed |  |  |  |
| risk-zones | scenario | The list | `npx vitest run tests/self.test.ts -t "zones"` | passed |  | regression | regression |
| risk-zones | criterion | The README documents the zones as the Autonomy Boundary | The section | passed |  |  |  |
| risk-zones | scenario | The section | `npx vitest run tests/readme.test.ts -t "zones"` | passed |  | regression | regression |
| risk-zones | criterion | Without zones nothing changes | No zones, Outside the zones, Archived before the zones, The coverage rule off, its keys untouched | passed |  |  |  |
| risk-zones | scenario | No zones | `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"`, `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed |  | regression | regression |
| risk-zones | scenario | Outside the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed |  | regression | regression |
| risk-zones | scenario | Archived before the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed |  | regression | regression |
| risk-zones | scenario | The coverage rule off, its keys untouched | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: rule off and keys untouched, nothing new"` | passed |  | regression | regression |
| risk-zones | criterion | The coverage rule is read and checked | Reading the keys, Broken values, An exempt pattern that matches nothing | passed |  |  |  |
| risk-zones | scenario | Reading the keys | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: reading the keys"` | passed |  | regression | regression |
| risk-zones | scenario | Broken values | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: broken values"` | passed |  | regression | regression |
| risk-zones | scenario | An exempt pattern that matches nothing | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: an exempt pattern that matches nothing"` | passed |  | regression | regression |
| risk-zones | criterion | A covered path needs a covering change | Product code with no change, Covering changes at every risk, Changes that do not cover, Exempt and ivk/ paths, Through the built binary | passed |  |  |  |
| risk-zones | scenario | Product code with no change | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: product code with no change"` | passed |  | regression | regression |
| risk-zones | scenario | Covering changes at every risk | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: covering changes at every risk"` | passed |  | regression | regression |
| risk-zones | scenario | Changes that do not cover | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: changes that do not cover"` | passed |  | regression | regression |
| risk-zones | scenario | Exempt and ivk/ paths | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: exempt and ivk paths"` | passed |  | regression | regression |
| risk-zones | scenario | Through the built binary | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  | regression | regression |
| risk-zones | criterion | Only the owner weakens the coverage rule | Switching off and widening, A pull request cannot free itself, Strengthening, The owner's label and nothing else, The hook | passed |  |  |  |
| risk-zones | scenario | Switching off and widening | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: switching off and widening"` | passed |  | regression | regression |
| risk-zones | scenario | A pull request cannot free itself | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: a pull request cannot free itself"` | passed |  | regression | regression |
| risk-zones | scenario | Strengthening | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: strengthening"` | passed |  | regression | regression |
| risk-zones | scenario | The owner's label and nothing else | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: only the owner label"` | passed |  | regression | regression |
| risk-zones | scenario | The hook | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: the hook refuses a weaker rule"` | passed |  | regression | regression |
| risk-zones | criterion | The coverage rule is documented | The section | passed |  |  |  |
| risk-zones | scenario | The section | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: documented"` | passed |  | regression | regression |
| risk-zones | criterion | A zone that matches nothing is the agent's step to go on | A zone for a path that does not exist yet | passed | yes |  |  |
| risk-zones | scenario | A zone for a path that does not exist yet | `npx vitest run tests/commands/validate.test.ts -t "force_high: a zone that matches no file is the agent's step to go on"` | passed | yes | new | run 1 |
| risk-zones | criterion | Emptying a zone is a finding | The zoned file is removed or moved, The owner's label | passed | yes |  |  |
| risk-zones | scenario | The zoned file is removed or moved | `npx vitest run tests/guard/zone-findings.test.ts -t "emptying a zone"` | passed | yes | new | run 1 |
| risk-zones | scenario | The owner's label | `npx vitest run tests/guard/zone-findings.test.ts -t "an emptied zone with the owner label"` | passed | yes | new | run 1 |
| risk-zones | criterion | Every other config issue keeps the owner's step | An exemption that matches nothing | passed | yes |  |  |
| risk-zones | scenario | An exemption that matches nothing | `npx vitest run tests/commands/validate.test.ts -t "intent_exempt: a pattern that matches no file stays the owner's step"` | passed | yes | baseline | baseline |
| risk-zones | criterion | The documentation shows the new step | The pages say it | passed | yes |  |  |
| risk-zones | scenario | The pages say it | `npx vitest run tests/docs.test.ts -t "a zone that matches no file is documented as the agent's step to go on"` | passed | yes | new | run 1 |
| risk-zones | constraint | A project without zones behaves as before | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | Nothing changes outside the zones | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | Zones are decided by paths only | force_high is a list of path patterns, A zone path needs a covering change, The coverage rule is read and checked | passed |  |  |  |
| risk-zones | constraint | Never an agent-settable bypass | Shrinking the zones is a finding, Only the owner weakens the coverage rule | passed |  |  |  |
| risk-zones | constraint | Existing records stay valid | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | No new runtime dependency | force_high is a list of path patterns, `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| risk-zones | constraint | Off unless the owner switches it on | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | A typo stays in sight | A zone that matches nothing is the agent's step to go on, Emptying a zone is a finding | passed | yes |  |  |
| risk-zones | constraint | Only the zone warning moves | Every other config issue keeps the owner's step | passed | yes |  |  |
| risk-zones | assumption | "Works on" means the pull request touches the change's folder |  |  |  |  |  |
| risk-zones | assumption | The risk is the change's declared risk |  |  |  |  |  |
| risk-zones | assumption | Narrowing is decided from the patterns |  |  |  |  |  |
| risk-zones | assumption | The zones are the union of base and head |  |  |  |  |  |
| risk-zones | assumption | The zones are Intent Verification Kit's Autonomy Boundary |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- risk-zones / scenario / An exemption that matches nothing: validate already gives this warning the owner's step; this change keeps it so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed | 0 | 0 ms | 14 |
| `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed | 0 | 0 ms | 21 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed | 0 | 0 ms | 7 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed | 0 | 0 ms | 6 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "growing"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed | 0 | 0 ms | 25 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/self.test.ts -t "zones"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "zones"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: rule off and keys untouched, nothing new"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: reading the keys"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: broken values"` | passed | 0 | 0 ms | 6 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: an exempt pattern that matches nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: product code with no change"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: covering changes at every risk"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: changes that do not cover"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: exempt and ivk paths"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: switching off and widening"` | passed | 0 | 0 ms | 7 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: a pull request cannot free itself"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: strengthening"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: only the owner label"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: the hook refuses a weaker rule"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: documented"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: a zone that matches no file is the agent's step to go on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "emptying a zone"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "an emptied zone with the owner label"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "intent_exempt: a pattern that matches no file stays the owner's step"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "a zone that matches no file is documented as the agent's step to go on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

None.

## Failures

None.
