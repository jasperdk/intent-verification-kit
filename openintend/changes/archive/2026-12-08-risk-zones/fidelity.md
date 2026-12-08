# Fidelity: risk-zones

Verified: run 3 at 2026-12-08T20:43:26.673Z, 20 of 20 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| risk-zones | outcome | The zones of a project are read and checked | force_high is a list of path patterns, validate reports a broken or empty zone | passed | yes |  |
| risk-zones | outcome | A pull request that touches a zone needs a change at high risk | A zone path needs a covering change | passed | yes |  |
| risk-zones | outcome | The zones cannot be shrunk unnoticed | Shrinking the zones is a finding | passed | yes |  |
| risk-zones | outcome | This repository's zones cover its enforcement | This repository's zones are its enforcement | passed | yes |  |
| risk-zones | outcome | The README documents the zones | The README documents the zones as the Autonomy Boundary | passed | yes |  |
| risk-zones | criterion | force_high is a list of path patterns | Reading the list, Matching paths | passed | yes |  |
| risk-zones | scenario | Reading the list | `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed | yes | new |
| risk-zones | scenario | Matching paths | `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed | yes | new |
| risk-zones | criterion | validate reports a broken or empty zone | Not a list of patterns, A pattern that matches nothing | passed | yes |  |
| risk-zones | scenario | Not a list of patterns | `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed | yes | new |
| risk-zones | scenario | A pattern that matches nothing | `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed | yes | new |
| risk-zones | criterion | A zone path needs a covering change | No change behind the pull request, A covering change, Changes that do not cover, A zone removed in the same pull request, Through the built binary | passed | yes |  |
| risk-zones | scenario | No change behind the pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed | yes | new |
| risk-zones | scenario | A covering change | `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed | yes | new |
| risk-zones | scenario | Changes that do not cover | `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed | yes | new |
| risk-zones | scenario | A zone removed in the same pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed | yes | new |
| risk-zones | scenario | Through the built binary | `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed | yes | new |
| risk-zones | criterion | Shrinking the zones is a finding | Removing, narrowing and dropping the key, Adding and widening, The owner's label and nothing else | passed | yes |  |
| risk-zones | scenario | Removing, narrowing and dropping the key | `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed | yes | new |
| risk-zones | scenario | Adding and widening | `npx vitest run tests/guard/zone-findings.test.ts -t "growing"`, `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed | yes | new |
| risk-zones | scenario | The owner's label and nothing else | `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed | yes | new |
| risk-zones | criterion | This repository's zones are its enforcement | The list | passed | yes |  |
| risk-zones | scenario | The list | `npx vitest run tests/self.test.ts -t "zones"` | passed | yes | new |
| risk-zones | criterion | The README documents the zones as the Autonomy Boundary | The section | passed | yes |  |
| risk-zones | scenario | The section | `npx vitest run tests/readme.test.ts -t "zones"` | passed | yes | new |
| risk-zones | criterion | Without zones nothing changes | No zones, Outside the zones, Archived before the zones | passed | yes |  |
| risk-zones | scenario | No zones | `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"`, `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed | yes | new |
| risk-zones | scenario | Outside the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed | yes | new |
| risk-zones | scenario | Archived before the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed | yes | new |
| risk-zones | constraint | A project without zones behaves as before | Without zones nothing changes | passed | yes |  |
| risk-zones | constraint | Nothing changes outside the zones | Without zones nothing changes | passed | yes |  |
| risk-zones | constraint | Zones are decided by paths only | force_high is a list of path patterns, A zone path needs a covering change | passed | yes |  |
| risk-zones | constraint | Never an agent-settable bypass | Shrinking the zones is a finding | passed | yes |  |
| risk-zones | constraint | Existing records stay valid | Without zones nothing changes | passed | yes |  |
| risk-zones | constraint | No new runtime dependency | force_high is a list of path patterns, `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | new |
| risk-zones | assumption | The zones are OpenIntend's Autonomy Boundary |  |  | yes |  |
| risk-zones | assumption | "Works on" means the pull request touches the change's folder |  |  | yes |  |
| risk-zones | assumption | The risk is the change's declared risk |  |  | yes |  |
| risk-zones | assumption | Narrowing is decided from the patterns |  |  | yes |  |
| risk-zones | assumption | The zones are the union of base and head |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed | 0 | 1615 ms | 14 |
| `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed | 0 | 1644 ms | 21 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed | 0 | 2383 ms | 7 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed | 0 | 1920 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed | 0 | 2024 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed | 0 | 2022 ms | 2 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed | 0 | 2192 ms | 4 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed | 0 | 2096 ms | 1 |
| `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed | 0 | 3119 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed | 0 | 2080 ms | 6 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "growing"` | passed | 0 | 1818 ms | 4 |
| `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed | 0 | 1752 ms | 25 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed | 0 | 1616 ms | 1 |
| `npx vitest run tests/self.test.ts -t "zones"` | passed | 0 | 1956 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "zones"` | passed | 0 | 1795 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"` | passed | 0 | 1987 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed | 0 | 2665 ms | 3 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed | 0 | 1885 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed | 0 | 2016 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 1636 ms | 1 |

## Dropped checks

None.

## Failures

None.
