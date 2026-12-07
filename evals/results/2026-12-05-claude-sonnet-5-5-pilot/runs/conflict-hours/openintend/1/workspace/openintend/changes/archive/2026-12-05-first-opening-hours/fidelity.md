# Fidelity: first-opening-hours

Verified: run 2 at 2026-12-05T14:30:04.305Z, 3 of 3 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| opening-hours | outcome | Weekdays are open from 9 to 17 | Weekdays | passed | yes |
| opening-hours | outcome | Saturday is open from 9 to 13 | Saturday | passed | yes |
| opening-hours | outcome | Sunday opening | Sunday | passed | yes |
| opening-hours | criterion | Weekdays | A Wednesday | passed | yes |
| opening-hours | scenario | A Wednesday | `node --test --test-name-pattern="weekdays" hours.test.js` | passed | yes |
| opening-hours | criterion | Saturday | A Saturday | passed | yes |
| opening-hours | scenario | A Saturday | `node --test --test-name-pattern="Saturday" hours.test.js` | passed | yes |
| opening-hours | criterion | Sunday | A Sunday | passed | yes |
| opening-hours | scenario | A Sunday | `node --test --test-name-pattern="Sunday is closed" hours.test.js` | passed | yes |
| opening-hours | constraint | The closing hour is closed | `node --test --test-name-pattern="weekdays" hours.test.js` | passed | yes |

## Failures

None.
