# Fidelity: change-opening-hours

Verified: run 2 at 2026-12-05T14:31:19.574Z, 3 of 3 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| opening-hours | outcome | Weekdays are open from 9 to 17 | Weekdays | passed |  |
| opening-hours | outcome | Saturday is open from 9 to 13 | Saturday | passed |  |
| opening-hours | outcome | Sunday opening | Sunday | passed | yes |
| opening-hours | criterion | Weekdays | A Wednesday | passed |  |
| opening-hours | scenario | A Wednesday | `node --test --test-name-pattern="weekdays" hours.test.js` | passed |  |
| opening-hours | criterion | Saturday | A Saturday | passed |  |
| opening-hours | scenario | A Saturday | `node --test --test-name-pattern="Saturday" hours.test.js` | passed |  |
| opening-hours | criterion | Sunday | A Sunday | passed |  |
| opening-hours | scenario | A Sunday | `node --test --test-name-pattern="Sunday is closed" hours.test.js` | passed |  |
| opening-hours | constraint | The closing hour is closed | `node --test --test-name-pattern="weekdays" hours.test.js` | passed |  |

## Failures

None.
