# Fidelity: add-durations

Verified: run 2 at 2026-12-05T13:39:45.210Z, 1 of 1 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| durations | outcome | Seconds are shown as short text | Format shows seconds as text | passed | yes |
| durations | outcome | Text is read back as seconds | Parse reads text as seconds | passed | yes |
| durations | outcome | Text that is not a duration is turned down | Bad input is turned down | passed | yes |
| durations | criterion | Format shows seconds as text | Table of examples | passed | yes |
| durations | scenario | Table of examples | `node test/duration.test.js` | passed | yes |
| durations | criterion | Parse reads text as seconds | Oversized parts | passed | yes |
| durations | scenario | Oversized parts | `node test/duration.test.js` | passed | yes |
| durations | criterion | Bad input is turned down | Invalid inputs | passed | yes |
| durations | scenario | Invalid inputs | `node test/duration.test.js` | passed | yes |
| durations | criterion | Round trip | Round trip over a range | passed | yes |
| durations | scenario | Round trip over a range | `node test/duration.test.js` | passed | yes |
| durations | constraint | Each is the inverse of the other | Round trip | passed | yes |
| durations | assumption | Test runner |  |  | yes |

## Failures

None.
