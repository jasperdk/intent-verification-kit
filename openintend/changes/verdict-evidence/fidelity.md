# Fidelity: verdict-evidence

Verified: run 1 at 2026-12-09T11:36:23.791Z, 17 of 17 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| verdict-evidence | outcome | Verdict figures per risk class | Figures per effective risk class | passed | yes |  |
| verdict-evidence | outcome | Rates count only what a person judged | Shares are taken over what was judged | passed | yes |  |
| verdict-evidence | outcome | The count stands beside every rate | Every share carries its counts | passed | yes |  |
| verdict-evidence | outcome | Each class is placed against IDD's thresholds | Each class stands against IDD's thresholds | passed | yes |  |
| verdict-evidence | outcome | The same figures as JSON | The same figures as JSON | passed | yes |  |
| verdict-evidence | outcome | The README explains the figures and their limits | The README explains the figures | passed | yes |  |
| verdict-evidence | criterion | Figures per effective risk class | Three classes, An empty ledger | passed | yes |  |
| verdict-evidence | scenario | Three classes | `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed | yes | new |
| verdict-evidence | scenario | An empty ledger | `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed | yes | new |
| verdict-evidence | criterion | Shares are taken over what was judged | Unknown changes are left out of the share met, A corrected change keeps its verdict | passed | yes |  |
| verdict-evidence | scenario | Unknown changes are left out of the share met | `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed | yes | new |
| verdict-evidence | scenario | A corrected change keeps its verdict | `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed | yes | new |
| verdict-evidence | criterion | Every share carries its counts | At the minimum, Rounding never shows more than there is | passed | yes |  |
| verdict-evidence | scenario | At the minimum | `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed | yes | new |
| verdict-evidence | scenario | Rounding never shows more than there is | `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed | yes | new |
| verdict-evidence | criterion | Each class stands against IDD's thresholds | At and below 20 verdicts, At and below 85%, At and below 50 verdicts, at and below 95%, A corrected met does not count toward the standing, The thresholds are named as IDD's | passed | yes |  |
| verdict-evidence | scenario | At and below 20 verdicts | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed | yes | new |
| verdict-evidence | scenario | At and below 85% | `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed | yes | new |
| verdict-evidence | scenario | At and below 50 verdicts, at and below 95% | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed | yes | new |
| verdict-evidence | scenario | A corrected met does not count toward the standing | `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed | yes | new |
| verdict-evidence | scenario | The thresholds are named as IDD's | `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed | yes | new |
| verdict-evidence | criterion | The same figures as JSON | The JSON entry | passed | yes |  |
| verdict-evidence | scenario | The JSON entry | `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed | yes | new |
| verdict-evidence | criterion | Earlier and unknown lines are counted | Mixed versions and a line without risk | passed | yes |  |
| verdict-evidence | scenario | Mixed versions and a line without risk | `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed | yes | new |
| verdict-evidence | criterion | Nobody is named in the figures | Two implementers | passed | yes |  |
| verdict-evidence | scenario | Two implementers | `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed | yes | new |
| verdict-evidence | criterion | A report only | Figures above every threshold | passed | yes |  |
| verdict-evidence | scenario | Figures above every threshold | `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed | yes | new |
| verdict-evidence | criterion | The README explains the figures | The README section | passed | yes |  |
| verdict-evidence | scenario | The README section | `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed | yes | new |
| verdict-evidence | constraint | A report, never a decision | A report only | passed | yes |  |
| verdict-evidence | constraint | Unknown is never met | Shares are taken over what was judged, Every share carries its counts | passed | yes |  |
| verdict-evidence | constraint | Computed from the ledger as it is | Figures per effective risk class, Earlier and unknown lines are counted | passed | yes |  |
| verdict-evidence | constraint | Earlier lines are counted, not refused | Earlier and unknown lines are counted | passed | yes |  |
| verdict-evidence | constraint | Nobody is named | Nobody is named in the figures | passed | yes |  |
| verdict-evidence | constraint | No new dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | new |
| verdict-evidence | assumption | The minimum governs the whole class line |  |  | yes |  |
| verdict-evidence | assumption | The share met is rounded down |  |  | yes |  |
| verdict-evidence | assumption | The class line follows the totals |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed | 0 | 778 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed | 0 | 785 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed | 0 | 642 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed | 0 | 731 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed | 0 | 815 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed | 0 | 618 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 623 ms | 1 |

## Dropped checks

None.

## Failures

None.
